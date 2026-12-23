import hashlib
import os
import secrets
import sqlite3
import time
from datetime import date
from collections import defaultdict, deque
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, Request, Response, HTTPException, Depends
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, StringConstraints, Field, StrictBool, AfterValidator
from starlette.middleware.trustedhost import TrustedHostMiddleware
from typing_extensions import Annotated

load_dotenv(Path(__file__).with_name(".env"))
import ai

ROOT = Path(__file__).parent
Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
]
Phone = Annotated[str, StringConstraints(pattern=r"^[0-9]{10}$")]
Service = Literal["rath", "freezer", "rites", "blood", "plantation", "help"]
Group = Literal["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]


def require_consent(value):
    if value is not True:
        raise ValueError("Explicit confirmation required")
    return value


Confirmed = Annotated[StrictBool, AfterValidator(require_consent)]
Identifier = Annotated[int, Field(gt=0, le=2**63 - 1)]


def check(ok, msg="Invalid input", code=400):
    if not ok:
        raise HTTPException(code, msg)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def password(value, salt=None):
    salt = salt or secrets.token_hex(16)
    return (
        salt
        + ":"
        + hashlib.pbkdf2_hmac(
            "sha256", value.encode(), bytes.fromhex(salt), 600000
        ).hex()
    )


@contextmanager
def connection():
    db = sqlite3.connect(
        os.getenv("MUKTI_DB", "mukti.db"), timeout=10, check_same_thread=False
    )
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    try:
        with db:
            yield db
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app):
    with connection() as db:
        db.executescript((ROOT / "schema.sql").read_text(encoding="utf8"))
        if not db.execute("SELECT 1 FROM users").fetchone():
            pw = os.getenv("MUKTI_ADMIN_PASSWORD", "")
            if len(pw) < 12:
                raise RuntimeError(
                    "Set MUKTI_ADMIN_PASSWORD (12+ characters) in .env before first launch"
                )
            for branch in ["Lalitpur", "Mahroni", "Talbehat"]:
                db.execute("INSERT INTO branches VALUES (?)", (branch,))
                for name, kind in [
                    ("Demo Rath", "rath"),
                    ("Demo freezer", "freezer"),
                    ("Demo helper", "volunteer"),
                ]:
                    db.execute(
                        "INSERT INTO resources(name,kind,location) VALUES(?,?,?)",
                        (name, kind, branch),
                    )
            db.execute(
                "INSERT INTO users VALUES('admin',?,'admin','Lalitpur',NULL)",
                (password(pw),),
            )
    yield


app = FastAPI(title="Mukti", lifespan=lifespan)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"], www_redirect=False
)
hits = defaultdict(deque)


@app.middleware("http")
async def guard(req: Request, call_next):
    if req.method == "POST":
        if (
            req.headers.get("sec-fetch-site") in ("cross-site", "same-site")
            or req.headers.get("origin", str(req.base_url).rstrip("/"))
            != str(req.base_url).rstrip("/")
            or req.headers.get("content-type", "").split(";")[0] != "application/json"
        ):
            return JSONResponse({"detail": "Same-origin JSON required"}, 403)
        if (
            not req.headers.get("content-length", "").isdigit()
            or len(req.headers["content-length"]) > 7
            or int(req.headers["content-length"])
            > (1500000 if req.url.path in ("/api/manage", "/api/member") else 32768)
        ):
            return JSONResponse({"detail": "Invalid body size"}, 413)
        bucket = hits[
            (
                req.client.host,
                req.url.path
                if req.url.path in ("/api/login", "/api/chat", "/api/intake")
                else "other",
            )
        ]
        now = time.monotonic()
        while bucket and now - bucket[0] > 60:
            bucket.popleft()
        if len(bucket) >= (10 if req.url.path == "/api/login" else 60):
            return JSONResponse({"detail": "Try again in a minute"}, 429)
        bucket.append(now)
    response = await call_next(req)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if req.url.path not in ("/docs", "/docs/oauth2-redirect", "/redoc"):
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; base-uri 'none'; object-src 'none'; "
            "frame-ancestors 'none'; form-action 'self'; img-src 'self' data:"
        )
    return response


@app.exception_handler(RequestValidationError)
async def invalid(req, exc):
    return JSONResponse(
        {
            "detail": "Check fields: "
            + ", ".join(str(e["loc"][-1])[:40] for e in exc.errors())
        },
        422,
    )


@app.exception_handler(sqlite3.IntegrityError)
async def conflict(req, exc):
    return JSONResponse({"detail": "Duplicate or unavailable record"}, 409)


@app.exception_handler(sqlite3.OperationalError)
async def unavailable(req, exc):
    return JSONResponse({"detail": "Storage unavailable. Please retry."}, 503)


@app.get("/health")
def health():
    with connection() as db:
        db.execute("SELECT 1 FROM branches LIMIT 1")
    return {"status": "ok"}


@app.get("/")
def home():
    return FileResponse(ROOT / "static/index.html")


@app.get("/admin")
def admin():
    return FileResponse(ROOT / "static/admin.html")


PUBLIC_SERVICES = {"rath", "freezer", "rites", "blood", "plantation", "help"}


@app.get("/services/{slug}")
def service_page(slug: str):
    check(slug in PUBLIC_SERVICES, "Unknown service", 404)
    return FileResponse(ROOT / "static/service.html")


ADMIN_PORTAL_LINKS = {
    "rath-records": {
        "key": "rath-records",
        "title": "Mukti Rath Records",
        "description": "Administrator-only Mukti Rath operational ledger and dispatch history.",
        "url": os.getenv(
            "MUKTI_RATH_RECORDS_URL", "https://tinyurl.com/MuktiRathRecords"
        ),
    },
    "freezer-records": {
        "key": "freezer-records",
        "title": "Mukti Freezer Records",
        "description": "Administrator-only Freezer preservation equipment records and history.",
        "url": os.getenv(
            "MUKTI_FREEZER_RECORDS_URL", "https://tinyurl.com/MuktiFreezerRecords"
        ),
    },
    "dashboard": {
        "key": "dashboard",
        "title": "Mukti External Dashboard",
        "description": "Administrator-only external oversight dashboard.",
        "url": os.getenv(
            "MUKTI_ADMIN_DASHBOARD_URL", "https://tinyurl.com/MuktiDashboard"
        ),
    },
}


app.mount("/static", StaticFiles(directory=ROOT / "static"))


class Message(BaseModel):
    text: Annotated[
        str, StringConstraints(min_length=2, max_length=2000, strip_whitespace=True)
    ]


@app.post("/api/intake")
def intake(body: Message):
    return ai.intake(body.text)


@app.post("/api/chat")
def chat(body: Message):
    with connection() as db:
        answer = community.published_answer(db, body.text)
    return answer or ai.chat(body.text)


def branches(db):
    return [r[0] for r in db.execute("SELECT name FROM branches")]


@app.get("/api/impact")
def impact():
    with connection() as db:
        return dict(
            completed=db.execute(
                "SELECT count(*) FROM requests WHERE status='completed'"
            ).fetchone()[0],
            branches=branches(db),
        )


class Case(Message):
    phone: Phone
    location: Name
    blood_group: Group = ""
    service: Service
    confirmed: Confirmed


def record(db, rid, status, note="", actor="public"):
    db.execute(
        "INSERT INTO history(request_id,status,note,actor) VALUES(?,?,?,?)",
        (rid, status, note, actor),
    )


@app.post("/api/requests")
def submit(b: Case):
    token = secrets.token_urlsafe(20)
    with connection() as db:
        check(b.location in branches(db), "Unknown branch")
        rid = db.execute(
            "INSERT INTO requests(token,text,phone,service,location,blood_group) VALUES(?,?,?,?,?,?)",
            (
                digest(token),
                b.text,
                b.phone,
                b.service,
                b.location,
                b.blood_group if b.service == "blood" else "",
            ),
        ).lastrowid
        record(db, rid, "submitted")
    return dict(token=token, status="submitted")


class Tracking(BaseModel):
    token: Name


@app.post("/api/track")
def track(b: Tracking):
    with connection() as db:
        row = db.execute(
            "SELECT id,service,location,status FROM requests WHERE token=?",
            (digest(b.token),),
        ).fetchone()
        check(row, "Tracking code not found", 404)
        return dict(
            service=row["service"],
            location=row["location"],
            status=row["status"],
            history=[
                dict(r)
                for r in db.execute(
                    "SELECT status,created FROM history WHERE request_id=? ORDER BY id",
                    (row["id"],),
                )
            ],
        )


class Registration(BaseModel):
    skills: str = Field(default="", max_length=160)
    last_donation: date | None = None
    kind: Literal["volunteer", "donor", "member"]
    name: Name
    phone: Phone
    location: Name
    blood_group: Group = ""
    consent: Confirmed


@app.post("/api/register")
def register(b: Registration):
    with connection() as db:
        check(
            b.location in branches(db) and (b.kind != "donor" or b.blood_group),
            "Check branch and group",
        )
        check(not b.last_donation or b.last_donation <= date.today())
        cursor = db.execute(
            "INSERT OR IGNORE INTO registrations(kind,name,phone,location,blood_group) VALUES(?,?,?,?,?)",
            (
                b.kind,
                b.name,
                b.phone,
                b.location,
                b.blood_group if b.kind == "donor" else "",
            ),
        )
        token = secrets.token_urlsafe(24)
        if cursor.rowcount:
            db.execute(
                "INSERT INTO participant_details(registration,skills,last_donation,control_hash) VALUES(?,?,?,?)",
                (
                    cursor.lastrowid,
                    b.skills if b.kind == "volunteer" else "",
                    b.last_donation.isoformat()
                    if b.kind == "donor" and b.last_donation
                    else None,
                    digest(token) if b.kind == "donor" else None,
                ),
            )
    return {"ok": True, "control": token if b.kind == "donor" else ""}


class DonorChoice(BaseModel):
    token: str = Field(min_length=32, max_length=32)
    choice: Literal["pause", "available", "withdraw"]


@app.post("/api/donor-choice")
def donor_choice(b: DonorChoice):
    with connection() as db:
        db.execute("BEGIN IMMEDIATE")
        r = db.execute(
            "SELECT registration FROM participant_details WHERE control_hash=? AND withdrawn IS NULL",
            (digest(b.token),),
        ).fetchone()
        check(r, "Invalid code")
        if b.choice == "withdraw":
            db.execute(
                "UPDATE participant_details SET withdrawn=CURRENT_TIMESTAMP,last_donation=NULL,control_hash=NULL WHERE registration=?",
                (r[0],),
            )
        db.execute(
            "DELETE FROM donor_pauses WHERE id=?"
            if b.choice == "available"
            else "INSERT OR IGNORE INTO donor_pauses VALUES(?)",
            (r[0],),
        )
        audit(db, {"username": "donor"}, "donor " + b.choice, r[0])
    return {"ok": True}


class Login(BaseModel):
    username: Name
    password: str = Field(min_length=1, max_length=256)


@app.post("/api/login")
def login(b: Login, response: Response):
    with connection() as db:
        row = db.execute(
            "SELECT password FROM users WHERE username=?", (b.username,)
        ).fetchone()
        encoded = password(b.password, row[0].split(":")[0] if row else None)
        check(row and secrets.compare_digest(row[0], encoded), "Invalid login", 401)
        token = secrets.token_urlsafe(32)
        db.execute("DELETE FROM sessions WHERE expires<?", (time.time(),))
        # Recheck the observed hash inside the write transaction. A password
        # reset during the slow comparison must also invalidate this login.
        created = db.execute(
            "INSERT INTO sessions SELECT ?,username,? FROM users WHERE username=? AND password=?",
            (digest(token), time.time() + 28800, b.username, encoded),
        )
        check(created.rowcount == 1, "Invalid login", 401)
    response.set_cookie(
        "mukti",
        token,
        httponly=True,
        samesite="strict",
        secure=os.getenv("MUKTI_SECURE_COOKIE") == "1",
        max_age=28800,
    )
    return {"ok": True}


@app.post("/api/logout")
def logout(req: Request, response: Response):
    with connection() as db:
        db.execute(
            "DELETE FROM sessions WHERE hash=?", (digest(req.cookies.get("mukti", "")),)
        )
    response.delete_cookie("mukti")
    return {"ok": True}


def session(req: Request):
    with connection() as db:
        db.execute("BEGIN IMMEDIATE" if req.method == "POST" else "BEGIN")
        row = db.execute(
            "SELECT username,role,location,resource_id FROM users JOIN sessions USING(username) WHERE hash=? AND expires>?",
            (digest(req.cookies.get("mukti", "")), time.time()),
        ).fetchone()
        check(row, "Sign in required", 401)
        if req.method == "POST":
            check(row["role"] != "volunteer", "Read only", 403)
        yield db, dict(row)


Auth = Annotated[tuple, Depends(session, scope="function")]


def allowed(u, location=None):
    check(u["role"] == "admin" or u["location"] == location, "Outside your scope", 403)


def audit(db, u, action, subject):
    db.execute(
        "INSERT INTO audit(actor,action,subject) VALUES(?,?,?)",
        (u["username"], action, subject),
    )


def rows(db, sql, args=()):
    return [dict(r) for r in db.execute(sql, args)]


def inventory(db):
    return rows(
        db,
        """SELECT id,name,kind,location,CASE WHEN resource_id IS NULL THEN state ELSE 'busy' END state
                    FROM resources LEFT JOIN assignments ON id=resource_id AND released=0""",
    )


@app.get("/api/admin/links")
def admin_links(auth: Auth):
    _, u = auth
    allowed(u)
    return {
        "links": [
            {
                "key": v["key"],
                "title": v["title"],
                "description": v["description"],
                "href": f"/admin/portal/{v['key']}",
            }
            for v in ADMIN_PORTAL_LINKS.values()
        ]
    }


@app.get("/admin/portal/{key}")
def admin_portal(key: str, auth: Auth):
    _, u = auth
    allowed(u)
    entry = ADMIN_PORTAL_LINKS.get(key)
    check(entry is not None, "Unknown admin link", 404)
    return RedirectResponse(
        url=entry["url"],
        status_code=302,
        headers={
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
        },
    )


@app.get("/api/dashboard")
def dashboard(auth: Auth):
    db, u = auth
    admin = u["role"] == "admin"
    volunteer = u["role"] == "volunteer"
    where, args = ("", ()) if admin else (" WHERE location=?", (u["location"],))
    resources = [
        r
        for r in inventory(db)
        if admin
        or (
            r["location"] == u["location"]
            and (not volunteer or r["id"] == u["resource_id"])
        )
    ]
    registrations = (
        []
        if volunteer
        else rows(
            db,
            "SELECT registrations.*,skills,last_donation FROM registrations LEFT JOIN participant_details ON registration=registrations.id WHERE withdrawn IS NULL"
            + ("" if admin else " AND location=?"),
            args,
        )
    )
    if volunteer:
        where, args = (
            " WHERE id IN (SELECT request_id FROM assignments WHERE resource_id=? AND released=0)",
            (u["resource_id"],),
        )
    cases = rows(
        db,
        "SELECT id,text,service,location,phone,blood_group,status,created FROM requests"
        + where
        + " ORDER BY id DESC",
        args,
    )
    for r in registrations:
        if r["kind"] == "donor":
            r["available"] = not db.execute(
                "SELECT 1 FROM donor_pauses WHERE id=?", (r["id"],)
            ).fetchone()
        if r["kind"] == "volunteer":
            r["participation"] = rows(
                db,
                "SELECT request_id,released FROM assignments a JOIN resources s ON s.id=a.resource_id WHERE s.name=? AND s.location=? AND s.kind='volunteer'",
                (r["name"] + " #" + str(r["id"]), r["location"]),
            )
        if r["kind"] == "member":
            r["payments"] = rows(
                db,
                "SELECT * FROM contributions WHERE member=? ORDER BY id DESC",
                (r["id"],),
            )
    plots = [] if volunteer else rows(db, "SELECT * FROM plots" + where, args)
    for plot in plots:
        plot["visits"] = rows(
            db, "SELECT * FROM inspections WHERE plot=? ORDER BY id DESC", (plot["id"],)
        )
    duplicate_groups = defaultdict(list)
    if not volunteer:
        for case in cases:
            duplicate_groups[case["phone"], case["service"]].append(case)
    for c in cases:
        rid = c["id"]
        c["resources"] = [
            r[0]
            for r in db.execute(
                "SELECT resource_id FROM assignments WHERE request_id=?", (rid,)
            )
        ]
        c["history"] = rows(
            db,
            "SELECT status,created,note,actor FROM history WHERE request_id=? ORDER BY id",
            (rid,),
        )
        c["recommendations"] = [
            r["id"]
            for r in resources
            if r["location"] == c["location"]
            and r["state"] == "available"
            and r["kind"] in ("volunteer", c["service"])
        ]
        c["duplicates"] = []
        c["donors"] = [
            r["id"]
            for r in registrations
            if r["kind"] == "donor"
            and r["available"]
            and r["verified"]
            and r["location"] == c["location"]
            and c["service"] == "blood"
            and r["blood_group"] == c["blood_group"]
        ]
        if volunteer:
            c.update(
                phone="",
                text="",
                blood_group="",
                history=[],
                resources=[u["resource_id"]],
            )
        else:
            for other in duplicate_groups[c["phone"], c["service"]]:
                if (
                    other["id"] != rid
                    and other["phone"] == c["phone"]
                    and other["service"] == c["service"]
                ):
                    same = other["location"] == c["location"]
                    c["duplicates"].append(
                        dict(
                            id=other["id"],
                            score=1 if same else 0.8,
                            reason="Same phone and service"
                            + (", same branch" if same else ""),
                        )
                    )
    return dict(
        user=u,
        requests=cases,
        branches=branches(db),
        resources=resources,
        registrations=registrations,
        plots=plots,
        users=rows(db, "SELECT username,role,location FROM users") if admin else [],
    )


class Record(BaseModel):
    id: Identifier


class Update(Record):
    status: Name
    resources: list[Identifier] = Field(default_factory=list, max_length=30)
    note: str = Field(default="", max_length=1000)
    service: Service | None = None
    location: Name | None = None


NEXT = {
    "submitted": "review",
    "review": "verified",
    "verified": "assigned",
    "assigned": "active",
    "active": "completed",
}


@app.post("/api/status")
def change(b: Update, auth: Auth):
    db, u = auth
    c = db.execute("SELECT * FROM requests WHERE id=?", (b.id,)).fetchone()
    check(c, "Unknown request", 404)
    allowed(u, c["location"])
    current = c["status"]
    check(
        current in NEXT and b.status in (NEXT[current], "cancelled"),
        "Refresh and check transition",
        409,
    )
    service, location = b.service or c["service"], b.location or c["location"]
    allowed(u, location)
    check(location in branches(db))
    if service != c["service"] or location != c["location"]:
        check(current in ("submitted", "review"), "Already verified")
        audit(
            db,
            u,
            "correct",
            f"{b.id} from {c['service']} {c['location']} to {service} {location}",
        )
    if b.status == "assigned":
        valid = {
            r["id"]
            for r in inventory(db)
            if r["location"] == location
            and r["state"] == "available"
            and r["kind"] in (service, "volunteer")
        }
        check(
            b.resources and set(b.resources) <= valid,
            "Select available local resources",
            409,
        )
        db.executemany(
            "INSERT INTO assignments(request_id,resource_id) VALUES(?,?)",
            [(b.id, i) for i in b.resources],
        )
    if b.status in ("completed", "cancelled"):
        db.execute("UPDATE assignments SET released=1 WHERE request_id=?", (b.id,))
    db.execute(
        "UPDATE requests SET status=?,service=?,location=?,blood_group=CASE WHEN ?='blood' THEN blood_group ELSE '' END WHERE id=?",
        (b.status, service, location, service, b.id),
    )
    record(db, b.id, b.status, b.note, u["username"])
    return {"ok": True}


class Resource(BaseModel):
    id: Identifier | None = None
    state: Literal["maintenance", "available"] | None = None
    name: Name | None = None
    kind: Literal["rath", "freezer", "volunteer"] | None = None
    location: Name | None = None


@app.post("/api/resource")
def resource(b: Resource, auth: Auth):
    db, u = auth
    if b.id is not None:
        r = next((r for r in inventory(db) if r["id"] == b.id), None)
        check(r and b.state)
        allowed(u, r["location"])
        check(r["state"] != "busy", "Already assigned", 409)
        db.execute("UPDATE resources SET state=? WHERE id=?", (b.state, b.id))
        audit(db, u, b.state, b.id)
    else:
        check(b.location in branches(db) and b.kind and b.name)
        allowed(u, b.location)
        rid = db.execute(
            "INSERT INTO resources(name,kind,location) VALUES(?,?,?)",
            (b.name, b.kind, b.location),
        ).lastrowid
        audit(db, u, "resource", rid)
    return {"ok": True}


@app.post("/api/verify")
def verify(b: Record, auth: Auth):
    db, u = auth
    r = db.execute("SELECT * FROM registrations WHERE id=?", (b.id,)).fetchone()
    check(
        r
        and not r["verified"]
        and not db.execute(
            "SELECT 1 FROM participant_details WHERE registration=? AND withdrawn IS NOT NULL",
            (b.id,),
        ).fetchone()
    )
    allowed(u, r["location"])
    if r["kind"] == "volunteer":
        db.execute(
            "INSERT INTO resources(name,kind,location) VALUES(?,'volunteer',?)",
            (r["name"] + " #" + str(b.id), r["location"]),
        )
    db.execute("UPDATE registrations SET verified=1 WHERE id=?", (b.id,))
    audit(db, u, "verify", b.id)
    return {"ok": True}


class Branch(BaseModel):
    name: Name


@app.post("/api/branch")
def branch(b: Branch, auth: Auth):
    db, u = auth
    allowed(u)
    db.execute("INSERT INTO branches VALUES(?)", (b.name,))
    audit(db, u, "branch", b.name)
    return {"ok": True}


class User(Login):
    role: Literal["admin", "coordinator", "volunteer"]
    location: Name
    resource_id: Identifier | None = None


@app.post("/api/user")
def user(b: User, auth: Auth):
    db, u = auth
    allowed(u)
    check(
        b.location in branches(db)
        and len(b.password) >= 12
        and (b.username != u["username"] or b.role == "admin")
    )
    if b.role == "volunteer":
        check(
            db.execute(
                "SELECT id FROM resources WHERE id=? AND kind='volunteer' AND location=?",
                (b.resource_id, b.location),
            ).fetchone(),
            "Link local volunteer",
        )
    else:
        check(b.resource_id is None)
    db.execute(
        """INSERT INTO users VALUES(?,?,?,?,?) ON CONFLICT(username) DO UPDATE SET
        password=excluded.password,role=excluded.role,location=excluded.location,resource_id=excluded.resource_id""",
        (b.username, password(b.password), b.role, b.location, b.resource_id),
    )
    db.execute("DELETE FROM sessions WHERE username=?", (b.username,))
    audit(db, u, "user " + b.role, b.username)
    return {"ok": True}


class Availability(Record):
    available: bool


@app.post("/api/donor")
def donor(b: Availability, auth: Auth):
    db, u = auth
    r = db.execute(
        "SELECT location FROM registrations WHERE kind='donor' AND verified AND id=? AND NOT EXISTS(SELECT 1 FROM participant_details WHERE registration=registrations.id AND withdrawn IS NOT NULL)",
        (b.id,),
    ).fetchone()
    check(r)
    allowed(u, r[0])
    db.execute(
        "DELETE FROM donor_pauses WHERE id=?"
        if b.available
        else "INSERT OR IGNORE INTO donor_pauses VALUES(?)",
        (b.id,),
    )
    audit(db, u, "donor availability " + str(b.available), b.id)
    return {"ok": True}


class Contribution(Record):
    rupees: int = Field(ge=1, le=1000000)
    renewal: date


@app.post("/api/contribution")
def contribution(b: Contribution, auth: Auth):
    db, u = auth
    r = db.execute(
        "SELECT location FROM registrations WHERE kind='member' AND verified AND id=?",
        (b.id,),
    ).fetchone()
    check(r)
    allowed(u, r[0])
    rid = db.execute(
        "INSERT INTO contributions(member,rupees,renewal) VALUES(?,?,?)",
        (b.id, b.rupees, b.renewal.isoformat()),
    ).lastrowid
    audit(db, u, "demo receipt", rid)
    return {"ok": True}


class Plot(BaseModel):
    site: Name
    location: Name
    planted: int = Field(ge=1, le=100000)
    volunteer: Identifier


@app.post("/api/plot")
def plot(b: Plot, auth: Auth):
    db, u = auth
    allowed(u, b.location)
    check(
        any(
            r["kind"] == "volunteer"
            and r["location"] == b.location
            and r["id"] == b.volunteer
            and r["state"] == "available"
            for r in inventory(db)
        ),
        "Choose an available local volunteer",
    )
    rid = db.execute(
        "INSERT INTO plots(location,site,planted,volunteer) VALUES(?,?,?,?)",
        (b.location, b.site, b.planted, b.volunteer),
    ).lastrowid
    audit(db, u, "plot", rid)
    return {"ok": True}


class Visit(Record):
    living: int = Field(ge=0)
    note: Name


@app.post("/api/visit")
def visit(b: Visit, auth: Auth):
    db, u = auth
    p = db.execute("SELECT * FROM plots WHERE id=?", (b.id,)).fetchone()
    check(p and b.living <= p["planted"])
    allowed(u, p["location"])
    db.execute(
        "INSERT INTO inspections(plot,living,note) VALUES(?,?,?)",
        (b.id, b.living, b.note),
    )
    audit(db, u, "maintenance", b.id)
    return {"ok": True}


import community

community.install(app, Auth, connection, password, digest, rows, audit)


@app.get("/mukti-ready")
def launcher_ready():
    health()
    return Response("mukti-8000")

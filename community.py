import hashlib
import base64, io, json, re, secrets, sqlite3, time
from datetime import date, timedelta
from fastapi import Request, Response, HTTPException
from PIL import Image, ImageOps
from qr_svg import qr_svg
import xlsx_io

KINDS = "Introduction Mission Vision Founder Committee Branch Contact Service Milestone Activity Campaign Album Gallery Newspaper Announcement FAQ Impact Document".split()
PUBLIC = "id,kind,title_en,title_hi,body_en,body_hi,meta_json"
MEMBER = "id,member_code,full_name,phone,branch,category_id,case when status='active' and valid_until<date('now') then 'expired' else status end status,valid_from,valid_until,staff_note"
PAY = "id,member_id,amount,period_label,txn_ref,status,note,receipt_media_id,created_at"
CATS = "select id,name_en,name_hi,annual_fee from member_categories where active=1"


def need(ok, msg="Check the fields", status=400):
    if not ok:
        raise HTTPException(status, msg)


def field(b, key, n=120):
    v = b.get(key)
    need(isinstance(v, str) and 0 < len(v.strip()) <= n and "\0" not in v, key)
    return v.strip()


def number(b, key, minimum=1):
    v = field(b, key, 9)
    need(v.isascii() and v.isdigit() and minimum <= int(v) <= 100000000, key)
    return int(v)


def image(db, b):
    if not b.get("file"):
        return None
    try:
        with Image.open(
            io.BytesIO(base64.b64decode(field(b, "file", 1400000), validate=True)),
            formats=["PNG", "JPEG"],
        ) as im:
            need(im.width * im.height <= 10000000)
            im.thumbnail((1600, 1600))
            out = io.BytesIO()
            clean = ImageOps.exif_transpose(im).convert("RGB")
            clean.info.clear()
            clean.save(out, "JPEG", quality=85, optimize=True)
    except Exception:
        raise HTTPException(400, "Invalid image")
    return db.execute(
        "insert into attachments(jpeg) values(?)", (out.getvalue(),)
    ).lastrowid


def proof_upload(db, b, i):
    attachment = image(db, b)
    if attachment is None:
        return None
    jpeg = db.execute(
        "select jpeg from attachments where id=?", (attachment,)
    ).fetchone()[0]
    return db.execute(
        "insert into cms_media(filename,stored_name,mime_type,size_bytes,sha256,owner_kind,owner_id) values('proof.jpg',?,'image/jpeg',?,?,'proof',?)",
        (f"blob-{attachment}", len(jpeg), hashlib.sha256(jpeg).hexdigest(), i),
    ).lastrowid


def payment(db, b, i, offline=False):
    period = field(b, "period")
    need(period in ("monthly", "annual", "once"))
    ref = b.get("ref") or "DEMO-" + secrets.token_hex(8)
    need(isinstance(ref, str) and re.fullmatch("DEMO-[A-Za-z0-9-]{3,40}", ref))
    need(
        not db.execute(
            "select 1 from member_payments where upper(txn_ref)=?", (ref.upper(),)
        ).fetchone(),
        "Duplicate reference",
        409,
    )
    db.execute(
        "insert into member_payments(member_id,amount,period_label,txn_ref,receipt_media_id,note) values(?,?,?,?,?,?)",
        (
            i,
            number(b, "amount"),
            period,
            ref.upper(),
            proof_upload(db, b, i),
            "Offline demo" if offline else "Demo",
        ),
    )


def sheet(db, b, user):
    try:
        h, rr = xlsx_io.parse_table_bytes(
            field(b, "filename"),
            base64.b64decode(field(b, "file", 1400000), validate=True),
        )
        keys = [field(b, k) for k in ("service", "location", "reference")]
        assert_unique = len(set(keys)) == 3 and all(h.count(k) == 1 for k in keys)
        if not assert_unique or not 0 < len(rr) <= 500:
            raise ValueError()
        cols = [h.index(k) for k in keys]
    except Exception:
        raise HTTPException(400, "Check workbook, headers and mapping")
    seen = set()
    result = []
    valid = []
    for n, row in enumerate(rr, 2):
        s, l, r = [row[j] if j < len(row) else "" for j in cols]
        r = r.upper()
        error = ""
        if (
            s not in ("rath", "freezer")
            or not db.execute("select 1 from branches where name=?", (l,)).fetchone()
            or not re.fullmatch("[A-Z0-9_-]{1,64}", r)
        ):
            error = "Invalid service, branch or reference"
        elif (s, r) in seen or db.execute(
            "select 1 from import_rows where service=? and external_ref=?", (s, r)
        ).fetchone():
            error = "Duplicate"
        else:
            seen.add((s, r))
            valid.append((n, s, l, r))
        result.append(dict(row=n, service=s, branch=l, reference=r, error=error))
    if b["action"] == "import":
        need(len(valid) == len(rr), "Fix all rows before import")
        batch = db.execute(
            "insert into import_batches(source_kind,filename,total_rows,valid_rows,imported_rows,status,actor) values('manual',?,?,?,?,'complete',?)",
            (b["filename"], len(rr), len(rr), len(rr), user),
        ).lastrowid
        db.executemany(
            "insert into import_rows(batch_id,row_number,service,location,external_ref) values(?,?,?,?,?)",
            [(batch, *v) for v in valid],
        )
    return result


def published_answer(db, text):
    words = set(re.findall(r"[^\s?!।,]+", text.casefold()))
    if len(words) < 2:
        return
    for r in db.execute(
        "select "
        + PUBLIC
        + " from cms_content where status='published' and kind in ('FAQ','Service','Introduction','Mission','Vision')"
    ):
        for lang in ("hi", "en"):
            title = r["title_" + lang]
            if words == set(re.findall(r"[^\s?!।,]+", title.casefold())):
                return dict(
                    answer=r["body_" + lang],
                    sources=[title + " (#" + str(r["id"]) + ")"],
                    mode="Published",
                )


def install(app, Auth, connection, password, digest, rows, audit):
    @app.get("/api/community")
    def public():
        with connection() as db:
            return dict(
                posts=rows(
                    db,
                    "select " + PUBLIC + ",album_id from public_posts order by id desc",
                ),
                categories=rows(db, CATS),
                branches=[r[0] for r in db.execute("select name from branches")],
            )

    @app.get("/api/photo/{i}")
    def photo(i: int):
        with connection() as db:
            r = db.execute(
                "select jpeg from attachments join public_posts c on json_extract(c.meta_json,'$.image')=attachments.id where c.id=?",
                (i,),
            ).fetchone()
            need(r, "Unavailable", 404)
            return Response(r[0], media_type="image/jpeg")

    @app.get("/api/preview/{i}")
    def preview(i: int, auth: Auth):
        db, u = auth
        need(u["role"] == "admin", "Administrator only", 403)
        row = db.execute(
            "select jpeg from attachments join cms_content c on json_extract(c.meta_json,'$.image')=attachments.id where c.id=?",
            (i,),
        ).fetchone()
        need(row, "Unavailable", 404)
        return Response(row[0], media_type="image/jpeg")

    @app.get("/api/proof/{i}")
    def proof(i: int, auth: Auth):
        db, u = auth
        need(u["role"] == "admin", "Administrator only", 403)
        r = db.execute(
            "select jpeg from attachments a join cms_media m on m.stored_name='blob-'||a.id join member_payments p on p.receipt_media_id=m.id and p.member_id=m.owner_id where m.owner_kind='proof' and p.id=?",
            (i,),
        ).fetchone()
        need(r, "Unavailable", 404)
        return Response(r[0], media_type="image/jpeg")

    @app.get("/api/verify/{token}")
    def verify(token: str):
        with connection() as db:
            return {
                "valid": bool(
                    db.execute(
                        "select 1 from members where card_token_hash=? and status='active' and valid_until>=date('now')",
                        (digest(token),),
                    ).fetchone()
                )
            }

    @app.post("/api/member")
    def member(b: dict, request: Request, response: Response):
        with connection() as db:
            db.execute("begin immediate")
            a = field(b, "action")
            need(
                a
                in ("apply", "login", "me", "logout", "renew", "profile", "pay", "card")
            )
            if a in ("apply", "login"):
                phone = field(b, "phone")
                pw = field(b, "password", 128)
                need(re.fullmatch("[0-9]{10}", phone) and len(pw) >= 12)
                if a == "apply":
                    cat = number(b, "category")
                    need(
                        b.get("consent") == "yes"
                        and db.execute(CATS + " and id=?", (cat,)).fetchone()
                    )
                    code = "MK-" + secrets.token_hex(6).upper()
                    try:
                        db.execute(
                            "insert into members(member_code,full_name,phone,password,branch,category_id,status,card_token_hash) values(?,?,?,?,?,?,'pending',?)",
                            (
                                code,
                                field(b, "name"),
                                phone,
                                password(pw),
                                field(b, "branch"),
                                cat,
                                secrets.token_hex(32),
                            ),
                        )
                    except sqlite3.IntegrityError:
                        raise HTTPException(409, "Check phone and branch")
                r = db.execute(
                    "select id,password from members where phone=?", (phone,)
                ).fetchone()
                encoded = password(pw, r[1].split(":")[0] if r else None)
                need(r and secrets.compare_digest(encoded, r[1]), "Sign in failed", 401)
                token = secrets.token_urlsafe(32)
                db.execute(
                    "delete from member_sessions where expires<=?", (time.time(),)
                )
                db.execute(
                    "insert into member_sessions values(?,?,?)",
                    (digest(token), r[0], time.time() + 3600),
                )
                response.set_cookie(
                    "member", token, httponly=True, samesite="strict", max_age=3600
                )
                if a == "apply":
                    db.execute(
                        "insert into member_history(member,event) values(?,'Applied')",
                        (r[0],),
                    )
            else:
                token = request.cookies.get("member", "")
            row = db.execute(
                "select member_id from member_sessions where hash=? and expires>?",
                (digest(token), time.time()),
            ).fetchone()
            need(row, "Sign in", 401)
            i = row[0]
            if a == "logout":
                db.execute("delete from member_sessions where hash=?", (digest(token),))
                response.delete_cookie("member")
                return {}
            db.execute(
                "update members set status='expired' where id=? and status='active' and valid_until<date('now')",
                (i,),
            )
            status = db.execute(
                "select status from members where id=?", (i,)
            ).fetchone()[0]
            if a == "profile":
                db.execute(
                    "update members set full_name=? where id=?", (field(b, "name"), i)
                )
                db.execute(
                    "insert into member_history(member,event) values(?,'Profile updated')",
                    (i,),
                )
            if a == "renew":
                need(status in ("active", "expired"))
                if db.execute(
                    "insert or ignore into renewal_queue values(?)", (i,)
                ).rowcount:
                    db.execute(
                        "insert into member_history(member,event) values(?,'Renewal requested')",
                        (i,),
                    )
            if a == "pay":
                need(status in ("active", "expired"))
                payment(db, b, i)
            if a == "card":
                need(status == "active")
                key = secrets.token_urlsafe(24)
                db.execute(
                    "update members set card_token_hash=? where id=?", (digest(key), i)
                )
                return Response(
                    qr_svg(str(request.base_url) + "api/verify/" + key),
                    media_type="image/svg+xml",
                )
            return dict(
                member=rows(db, "select " + MEMBER + " from members where id=?", (i,))[
                    0
                ],
                payments=rows(
                    db,
                    "select " + PAY + " from member_payments where member_id=?",
                    (i,),
                ),
                history=rows(
                    db, "select event,created from member_history where member=?", (i,)
                ),
                renewing=bool(
                    db.execute(
                        "select 1 from renewal_queue where member=?", (i,)
                    ).fetchone()
                ),
            )

    @app.get("/api/document/{i}")
    def document(i: int, language: str = "en"):
        need(language in ("hi", "en"))
        with connection() as db:
            row = db.execute(
                "select * from cms_content where id=? and kind='Document' and status='published'",
                (i,),
            ).fetchone()
            need(row, "Unavailable", 404)
            return Response(
                row["title_" + language] + "\n\n" + row["body_" + language],
                media_type="text/plain",
                headers={
                    "Content-Disposition": f"attachment; filename=mukti-{i}-{language}.txt"
                },
            )

    @app.get("/api/manage")
    def manage(auth: Auth):
        db, u = auth
        need(u["role"] == "admin", "Administrator only", 403)
        return dict(
            kinds=KINDS,
            posts=rows(
                db,
                "select "
                + PUBLIC
                + ",status,updated_by,(select album_id from album_entries where entry_id=cms_content.id) album_id from cms_content",
            ),
            categories=rows(db, CATS),
            members=rows(
                db,
                "select "
                + MEMBER
                + ",exists(select 1 from renewal_queue q where q.member=members.id) renewing from members",
            ),
            payments=rows(db, "select " + PAY + " from member_payments"),
            imports=rows(db, "select * from import_batches order by id desc"),
            audit=rows(db, "select * from audit order by rowid desc limit 200"),
        )

    @app.get("/api/export/{kind}/{fmt}")
    def export(kind: str, fmt: str, auth: Auth):
        db, u = auth
        need(u["role"] == "admin", "Administrator only", 403)
        need(kind in ("payments", "imports") and fmt in ("csv", "xlsx"))
        cursor = db.execute(
            "select " + PAY + " from member_payments"
            if kind == "payments"
            else "select service,location,external_ref from import_rows"
        )
        write = xlsx_io.write_csv_bytes if fmt == "csv" else xlsx_io.write_xlsx_bytes
        return Response(
            write([d[0] for d in cursor.description], list(cursor)),
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename={kind}.{fmt}"},
        )

    @app.post("/api/manage")
    def change(b: dict, auth: Auth):
        db, u = auth
        need(u["role"] == "admin", "Administrator only", 403)
        who = u["username"]
        a = field(b, "action")
        i = number(b, "id") if b.get("id") else 0
        if a in ("preview", "import"):
            result = sheet(db, b, who)
            if a == "preview":
                return result
        elif a == "category":
            en, hi, fee = field(b, "en"), field(b, "hi"), number(b, "fee", 0)
            if i:
                need(
                    db.execute(
                        "update member_categories set name_en=?,name_hi=?,annual_fee=?,fee_configured=1 where id=?",
                        (en, hi, fee, i),
                    ).rowcount
                )
            else:
                i = db.execute(
                    "insert into member_categories(slug,name_en,name_hi,annual_fee,fee_configured) values(?,?,?,?,1)",
                    (secrets.token_hex(8), en, hi, fee),
                ).lastrowid
        elif a == "draft":
            kind = field(b, "kind")
            need(kind in KINDS)
            old = db.execute(
                "select meta_json from cms_content where id=?", (i,)
            ).fetchone()
            pic = image(db, b) or (json.loads(old[0]).get("image") if old else None)
            album = number(b, "album") if b.get("album") else None
            if album:
                need(
                    kind == "Gallery"
                    and album != i
                    and db.execute(
                        "select 1 from cms_content where kind='Album' and id=?",
                        (album,),
                    ).fetchone(),
                    "Choose an album only for Gallery entries",
                )
            if i and kind != "Album":
                need(
                    not db.execute(
                        "select 1 from album_entries where album_id=?", (i,)
                    ).fetchone(),
                    "Move album entries first",
                )
            args = (
                kind,
                field(b, "title_en"),
                field(b, "title_hi"),
                field(b, "body_en", 4000),
                field(b, "body_hi", 4000),
                json.dumps(dict(image=pic)),
                who,
            )
            if i:
                need(
                    db.execute(
                        "update cms_content set kind=?,title_en=?,title_hi=?,body_en=?,body_hi=?,meta_json=?,updated_by=?,status='draft',updated_at=CURRENT_TIMESTAMP where id=?",
                        (*args, i),
                    ).rowcount
                )
            else:
                i = db.execute(
                    "insert into cms_content(kind,title_en,title_hi,body_en,body_hi,meta_json,updated_by,slug) values(?,?,?,?,?,?,?,?)",
                    (*args, secrets.token_hex(12)),
                ).lastrowid
            db.execute("delete from album_entries where entry_id=?", (i,))
            if album:
                db.execute(
                    "insert into album_entries(entry_id,album_id) values(?,?)",
                    (i, album),
                )
        elif a in ("published", "archived", "unpublish"):
            need(
                db.execute(
                    "update cms_content set status=?,updated_by=?,updated_at=CURRENT_TIMESTAMP where id=?",
                    ("draft" if a == "unpublish" else a, who, i),
                ).rowcount
            )
        elif a == "offline":
            need(
                db.execute(
                    "select 1 from members where id=? and status in ('active','expired')",
                    (i,),
                ).fetchone()
            )
            payment(db, b, i, True)
        elif a in ("completed", "declined"):
            need(
                db.execute(
                    "update member_payments set status=?,note=?,verified_by=?,verified_at=CURRENT_TIMESTAMP where id=? and status='pending'",
                    (a, field(b, "reason"), who, i),
                ).rowcount
            )
        elif a in ("approve", "reject", "suspend", "extend", "resume", "deny"):
            reason = field(b, "reason")
            r = db.execute(
                "select status,valid_from,valid_until from members where id=?", (i,)
            ).fetchone()
            need(
                r
                and r[0]
                in dict(
                    approve=["pending"],
                    reject=["pending"],
                    suspend=["active"],
                    resume=["suspended"],
                    extend=["active", "expired"],
                    deny=["active", "expired"],
                )[a]
            )
            start, end = r[1], r[2]
            if a in ("extend", "deny"):
                need(
                    db.execute(
                        "delete from renewal_queue where member=?", (i,)
                    ).rowcount
                )
            today = date.today()
            if a == "approve":
                start = today.isoformat()
            if a in ("approve", "extend"):
                end = (
                    max(today, date.fromisoformat(end) if end else today)
                    + timedelta(days=365)
                ).isoformat()
            state = dict(reject="rejected", suspend="suspended", deny=r[0]).get(
                a, "active"
            )
            db.execute(
                "update members set status=?,staff_note=?,valid_from=?,valid_until=? where id=?",
                (state, reason, start, end, i),
            )
            db.execute(
                "insert into member_history(member,event) values(?,?)",
                (i, a + " · " + reason),
            )
        else:
            need(False)
        if a == "suspend":
            db.execute(
                "update members set card_token_hash=? where id=?",
                (secrets.token_hex(32), i),
            )
        audit(db, u, a, i)
        return {"ok": True}

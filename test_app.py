import pytest
from fastapi.testclient import TestClient
import app

PW = "test-only-password"
CASE = dict(
    text="Rath chahiye Lalitpur",
    service="rath",
    phone="0000000000",
    location="Lalitpur",
    confirmed=True,
)


@pytest.fixture
def client(monkeypatch):
    dbfile = app.Path("test-" + app.secrets.token_hex(8) + ".db")
    monkeypatch.setenv("MUKTI_DB", str(dbfile))
    monkeypatch.setenv("MUKTI_ADMIN_PASSWORD", PW)
    monkeypatch.setenv("MUKTI_SECURE_COOKIE", "0")
    app.hits.clear()
    with TestClient(app.app, base_url="http://127.0.0.1") as c:
        yield c
    dbfile.unlink(missing_ok=True)


def login(c, user="admin"):
    assert c.post("/api/login", json=dict(username=user, password=PW)).is_success


def dash(c):
    return c.get("/api/dashboard").json()


def test_boundaries(client):
    c = client
    assert c.get("/health").json() == {"status": "ok"}
    assert c.get("/health", headers={"Host": "unknown.example"}).status_code == 400
    assert (
        c.post(
            "/api/requests", json=CASE, headers={"Origin": "https://other.example"}
        ).status_code
        == 403
    )
    assert c.post("/api/requests", json={**CASE, "confirmed": 1}).status_code == 422
    assert (
        c.post("/api/requests", json={**CASE, "text": "a" * 33000}).status_code == 413
    )
    assert (
        c.post(
            "/api/register",
            json=dict(
                kind="member",
                consent=1,
                phone=CASE["phone"],
                name="Synthetic",
                location="Lalitpur",
            ),
        ).status_code
        == 422
    )
    login(c)
    response = c.get("/api/dashboard")
    assert response.headers["cache-control"] == "no-store"
    assert "frame-ancestors 'none'" in response.headers["content-security-policy"]
    assert not response.json()["requests"]
    assert (
        c.post("/api/resource", json={"id": 2**64, "state": "available"}).status_code
        == 422
    )
    assert c.post("/api/requests", json={**CASE, "blood_group": "O+"}).is_success
    assert dash(c)["requests"][0]["blood_group"] == ""
    with app.connection() as db:
        db.execute("UPDATE sessions SET expires=0")
    assert c.get("/api/dashboard").status_code == 401


def test_password_change_during_login(client, monkeypatch):
    original = app.password

    def interrupted(value, salt):
        with app.connection() as db:
            db.execute(
                "UPDATE users SET password=? WHERE username='admin'",
                (original("another-test-password"),),
            )
        return original(value, salt)

    monkeypatch.setattr(app, "password", interrupted)
    assert (
        client.post("/api/login", json=dict(username="admin", password=PW)).status_code
        == 401
    )
    assert client.get("/api/dashboard").status_code == 401


def test_staff_scope_across_programs(client):
    c = client
    login(c)
    assert c.post(
        "/api/user",
        json=dict(
            role="coordinator", username="branch", password=PW, location="Talbehat"
        ),
    ).is_success
    for i, kind in enumerate(["donor", "member"], 1):
        assert c.post(
            "/api/register",
            json=dict(
                kind=kind,
                consent=True,
                name="Demo",
                phone=CASE["phone"],
                location="Lalitpur",
                blood_group="A+",
            ),
        ).is_success
        assert c.post("/api/verify", json={"id": i}).is_success
    assert not dash(c)["registrations"][1]["blood_group"]
    login(c, "branch")
    assert dash(c)["registrations"] == []
    for path, body in [
        ("resource", dict(id=1, state="maintenance")),
        ("user", dict(username="demo", password=PW, role="admin", location="Talbehat")),
        ("donor", dict(id=1, available=False)),
        ("contribution", dict(id=2, rupees=20, renewal="2027-10-01")),
        ("plot", dict(site="Garden", planted=10, location="Lalitpur", volunteer=3)),
    ]:
        assert c.post("/api/" + path, json=body).status_code == 403


def status(c, i, s, code=200, **kw):
    r = c.post("/api/status", json=dict(id=i, status=s, **kw))
    assert r.status_code == code, r.text


def test_flow(client):
    c = client
    assert c.get("/").is_success and c.get("/admin").is_success
    assert c.get("/api/dashboard").status_code == 401
    assert c.post("/api/requests", json={**CASE, "confirmed": False}).status_code == 422
    tokens = [c.post("/api/requests", json=CASE).json()["token"] for _ in range(2)]
    status(c, 1, "review", 401)
    login(c)
    assert dash(c)["requests"][0]["duplicates"][0]["id"] == 1
    for i in (1, 2):
        status(c, i, "assigned", 409, resources=[1])
        status(c, i, "review")
        status(c, i, "verified")
    status(c, 1, "assigned", 409, resources=[2])
    status(c, 1, "assigned", 200, resources=[1, 3])
    status(c, 2, "assigned", 409, resources=[1])
    assert (
        c.post("/api/resource", json=dict(id=1, state="maintenance")).status_code == 409
    )
    status(c, 1, "active")
    status(c, 1, "completed", note="private")
    status(c, 2, "assigned", resources=[1])
    status(c, 2, "cancelled")
    assert c.get("/api/impact").json()["completed"] == 1
    tracked = c.post("/api/track", json=dict(token=tokens[0]))
    assert (
        tracked.json()["status"] == "completed" and len(tracked.json()["history"]) == 6
    )
    assert "private" not in tracked.text and CASE["phone"] not in tracked.text
    assert c.post("/api/logout", json={}).is_success
    assert c.get("/api/dashboard").status_code == 401


def test_scopes(client):
    c = client
    login(c)
    for role in ("coordinator", "volunteer"):
        assert c.post(
            "/api/user",
            json=dict(
                role=role,
                username=role,
                password=PW,
                location="Lalitpur",
                resource_id=3 if role == "volunteer" else None,
            ),
        ).is_success
    for location in ("Mahroni", "Lalitpur"):
        c.post("/api/requests", json={**CASE, "location": location})
    login(c, "coordinator")
    assert len(dash(c)["requests"]) == 1
    status(c, 1, "review", 403)
    status(c, 2, "review", 403, location="Mahroni")
    assert c.post("/api/branch", json=dict(name="New")).status_code == 403
    status(c, 2, "review")
    status(c, 2, "verified")
    status(c, 2, "assigned", resources=[3])
    login(c, "volunteer")
    assert len(dash(c)["requests"]) == 1 and not dash(c)["requests"][0]["phone"]
    status(c, 2, "active", 403)


def test_registry(client):
    c = client
    payload = dict(
        name="Synthetic",
        kind="volunteer",
        phone="0000000000",
        location="Lalitpur",
        consent=True,
    )
    assert c.post("/api/register", json=payload).is_success
    login(c)
    assert c.post("/api/verify", json={"id": 1}).is_success
    assert len(dash(c)["resources"]) == 10
    assert c.post("/api/resource", json=dict(id=10, state="maintenance")).is_success
    assert c.post("/api/branch", json=dict(name="Test")).is_success
    assert c.post(
        "/api/resource", json=dict(location="Test", kind="rath", name="demo")
    ).is_success


def test_programs(client):
    c = client
    login(c)
    for i, kind in enumerate(["donor", "member"], 1):
        assert c.post(
            "/api/register",
            json=dict(
                kind=kind,
                name="Demo",
                location="Lalitpur",
                phone="0000000000",
                blood_group="O+",
                consent=True,
            ),
        ).is_success
        assert c.post("/api/verify", json=dict(id=i)).is_success
    c.post("/api/requests", json={**CASE, "service": "blood", "blood_group": "O+"})
    assert dash(c)["requests"][0]["donors"] == [1]
    assert c.post("/api/donor", json=dict(id=1, available=False)).is_success
    assert not dash(c)["requests"][0]["donors"]
    assert c.post(
        "/api/contribution", json=dict(id=2, rupees=10, renewal="2027-01-01")
    ).is_success
    assert dash(c)["registrations"][1]["payments"][0]["rupees"] == 10
    assert c.post(
        "/api/plot",
        json=dict(location="Lalitpur", site="Garden", planted=10, volunteer=3),
    ).is_success
    assert (
        c.post("/api/visit", json=dict(id=1, living=11, note="count")).status_code
        == 400
    )
    assert c.post("/api/visit", json=dict(id=1, living=8, note="watered")).is_success
    assert dash(c)["plots"][0]["visits"][0]["living"] == 8


def test_chat(client, monkeypatch):
    monkeypatch.setattr(app.ai, "LLM", "")
    monkeypatch.setattr(app.ai, "EMBED", "")
    assert client.post("/api/chat", json={"text": "Mukti Rath"}).json()["sources"]
    assert (
        client.post("/api/intake", json={"text": "ललितपुर में रक्त चाहिए"}).json()[
            "service"
        ]
        == "blood"
    )
    assert client.get("/openapi.json").is_success


def test_parallel_dispatch(client):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier

    login(client)
    for i in [1, 2]:
        client.post("/api/requests", json=CASE)
        status(client, i, "review")
        status(client, i, "verified")
    gate = Barrier(2)

    def assign(i):
        gate.wait(timeout=5)
        return client.post(
            "/api/status", json=dict(id=i, status="assigned", resources=[1])
        ).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(assign, [1, 2])) == [200, 409]
    assert sorted(c["status"] for c in dash(client)["requests"]) == [
        "assigned",
        "verified",
    ]


def test_access_revocation(client):
    c = client
    login(c)
    original = c.cookies.get("mukti")
    assert c.post(
        "/api/user",
        json=dict(
            username="admin", password=PW + "changed", role="admin", location="Lalitpur"
        ),
    ).is_success
    assert (
        c.cookies.get("mukti") == original
        and c.get("/api/dashboard").status_code == 401
    )
    assert (
        c.post("/api/login", json=dict(username="admin", password=PW)).status_code
        == 401
    )
    assert (
        c.post(
            "/api/login",
            json=dict(username="admin", password=PW + "changed"),
            headers={"Sec-Fetch-Site": "cross-site"},
        ).status_code
        == 403
    )


def test_admin_links_and_service_pages(client):
    c = client
    for slug in ("rath", "freezer", "rites", "blood", "plantation", "help"):
        assert c.get(f"/services/{slug}").status_code == 200
    assert c.get("/services/unknown").status_code == 404
    # Anonymous cannot view admin links or follow portal redirects.
    assert c.get("/api/admin/links").status_code == 401
    assert c.get("/admin/portal/rath-records", follow_redirects=False).status_code == 401
    # Static public assets must not leak administrator-only URLs.
    for path in ("/", "/static/site.js", "/static/admin.js"):
        body = c.get(path).text
        for secret_slug in (
            "MuktiRathRecords",
            "MuktiFreezerRecords",
            "MuktiDashboard",
        ):
            assert secret_slug not in body
    login(c)
    # Coordinator cannot access administrator-only links.
    assert c.post(
        "/api/user",
        json=dict(
            role="coordinator",
            username="coord",
            password=PW,
            location="Lalitpur",
        ),
    ).is_success
    links_resp = c.get("/api/admin/links")
    assert links_resp.status_code == 200
    keys = [item["key"] for item in links_resp.json()["links"]]
    assert keys == ["rath-records", "freezer-records", "dashboard"]
    redir = c.get("/admin/portal/rath-records", follow_redirects=False)
    assert redir.status_code == 302
    assert redir.headers["location"] == "https://tinyurl.com/MuktiRathRecords"
    assert redir.headers["referrer-policy"] == "no-referrer"
    assert c.get("/admin/portal/missing", follow_redirects=False).status_code == 404
    login(c, "coord")
    assert c.get("/api/admin/links").status_code == 403
    assert c.get("/admin/portal/dashboard", follow_redirects=False).status_code == 403

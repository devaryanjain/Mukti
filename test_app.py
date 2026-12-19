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
    monkeypatch.setenv("MUKTI_DB", "test-" + app.secrets.token_hex(8) + ".db")
    monkeypatch.setenv("MUKTI_ADMIN_PASSWORD", PW)
    monkeypatch.setenv("MUKTI_SECURE_COOKIE", "0")
    app.hits.clear()
    with TestClient(app.app) as c:
        yield c


def login(c, user="admin"):
    assert c.post("/api/login", json=dict(username=user, password=PW)).is_success


def dash(c):
    return c.get("/api/dashboard").json()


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

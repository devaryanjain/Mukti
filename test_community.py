from test_app import client, login
import io, base64
from PIL import Image
from xlsx_io import write_xlsx_bytes, write_csv_bytes, parse_table_bytes
import app


def encoded(data):
    return base64.b64encode(data).decode()


def test_content(client):
    c = client

    def manage(action, **kw):
        return c.post("/api/manage", json=dict(action=action, **kw))

    assert manage("published", id="1").status_code == 401
    login(c)
    buf = io.BytesIO()
    Image.new("RGB", (20, 20)).save(buf, "PNG")
    b = dict(
        kind="FAQ",
        title_en="What is demo?",
        title_hi="डेमो क्या है?",
        body_en="Sample only",
        body_hi="केवल उदाहरण",
    )
    assert manage("draft", **b, file="bad").status_code == 400
    assert manage("draft", **b, file=encoded(buf.getvalue())).is_success
    assert not c.get("/api/community").json()["posts"]
    assert c.get("/api/photo/1").status_code == 404
    assert manage("published", id="1").is_success
    assert c.get("/api/photo/1").headers["content-type"] == "image/jpeg"
    assert (
        c.post("/api/chat", json={"text": b["title_hi"]}).json()["answer"]
        == b["body_hi"]
    )
    assert manage("unpublish", id="1").is_success
    assert c.get("/api/photo/1").status_code == 404
    with app.connection() as db:
        assert app.community.published_answer(db, b["title_en"]) is None


def test_members(client):
    c = client

    def member(a, **kw):
        return c.post("/api/member", json=dict(action=a, **kw))

    def review(a):
        return c.post("/api/manage", json=dict(action=a, id="1", reason="Synthetic"))

    creds = dict(phone="0000000001", password="fictional-demo-only")
    b = dict(name="Test", branch="Lalitpur", category="1", **creds)
    assert member("apply", **b).status_code == 400
    assert member("apply", **b, consent="yes").json()["member"]["status"] == "pending"
    assert member("card").status_code == 400
    login(c)
    assert review("approve").is_success
    assert review("approve").status_code == 400
    assert member("card").text.startswith("<svg")
    assert member("renew").is_success and review("extend").is_success
    pay = dict(amount="42", period="annual", ref="DEMO-abc")
    assert member("pay", **pay).is_success
    assert member("pay", **pay).status_code == 409
    assert review("completed").is_success
    assert review("declined").status_code == 400
    assert member("logout").is_success
    assert member("me").status_code == 401
    assert member("login", **creds).json()["payments"][0]["status"] == "completed"
    assert review("suspend").is_success
    assert member("card").status_code == 400


def test_sheets(client):
    login(client)
    for ext, writer in [("csv", write_csv_bytes), ("xlsx", write_xlsx_bytes)]:

        def upload(a, rr):
            return client.post(
                "/api/manage",
                json=dict(
                    action=a,
                    filename="demo." + ext,
                    service="s",
                    location="l",
                    reference="r",
                    file=encoded(writer(["l", "s", "r"], rr)),
                ),
            )

        r = ["Lalitpur", "rath", ext]
        assert upload("preview", [r, r]).json()[1]["error"] == "Duplicate"
        assert upload("import", [r, r]).status_code == 400
        assert upload("import", [r]).is_success
        assert upload("import", [r]).status_code == 400
        assert client.get("/api/export/imports/" + ext).is_success
        assert parse_table_bytes("demo." + ext, writer(["name"], [["=1"]]))[1] == [
            ["'=1"]
        ]


def test_donor_withdrawal(client):
    c = client
    b = dict(
        kind="donor",
        name="Sample",
        location="Lalitpur",
        blood_group="O+",
        phone="0000000001",
        consent=True,
        last_donation="2024-01-01",
    )
    token = c.post("/api/register", json=b).json()["control"]
    other = c.post("/api/register", json=b).json()["control"]
    login(c)
    assert c.post("/api/verify", json={"id": 1}).is_success
    assert (
        c.post(
            "/api/donor-choice", json=dict(token=other, choice="withdraw")
        ).status_code
        == 400
    )
    assert c.post(
        "/api/donor-choice", json=dict(token=token, choice="pause")
    ).is_success
    assert not c.get("/api/dashboard").json()["registrations"][0]["available"]
    assert c.post(
        "/api/donor-choice", json=dict(token=token, choice="withdraw")
    ).is_success
    assert not c.get("/api/dashboard").json()["registrations"]
    assert c.post("/api/donor", json=dict(id=1, available=True)).status_code == 400


def test_upgrade_keeps_original_tables():
    import sqlite3
    from pathlib import Path

    baseline = """
    CREATE TABLE branches(name TEXT PRIMARY KEY COLLATE NOCASE);
    CREATE TABLE registrations(id INTEGER PRIMARY KEY,kind TEXT,name TEXT,phone TEXT,location TEXT REFERENCES branches,blood_group TEXT,verified INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(kind,phone));
    """
    new = Path("schema.sql").read_text(encoding="utf8")
    with sqlite3.connect(":memory:") as db:
        db.execute("PRAGMA foreign_keys=ON")
        db.executescript(baseline)
        db.execute("INSERT INTO branches VALUES('Synthetic')")
        db.execute(
            "INSERT INTO registrations(kind,name,location) VALUES('donor','Test','Synthetic')"
        )
        for _ in range(2):
            db.executescript(new)
        assert db.execute("SELECT name FROM registrations").fetchone() == ("Test",)
        assert db.execute("SELECT count(*) FROM member_categories").fetchone() == (1,)
        assert not list(db.execute("PRAGMA foreign_key_check"))


def test_admin_only_and_proofs(client):
    c = client
    login(c)
    pw = "test-only-password"
    assert c.post(
        "/api/user",
        json=dict(
            username="localstaff", role="coordinator", password=pw, location="Lalitpur"
        ),
    ).is_success
    buf = io.BytesIO()
    Image.new("RGB", (50, 50)).save(buf, "PNG")

    def member(action, **kw):
        return c.post("/api/member", json=dict(action=action, **kw))

    assert member(
        "apply",
        phone="0000000000",
        password=pw,
        category="1",
        branch="Mahroni",
        name="Test",
        consent="yes",
    ).is_success
    assert c.post(
        "/api/manage", json=dict(action="approve", id="1", reason="Test")
    ).is_success
    assert member(
        "pay", amount="100", period="once", file=encoded(buf.getvalue())
    ).is_success
    assert c.get("/api/proof/1").headers["content-type"] == "image/jpeg"
    assert c.get("/api/photo/1").status_code == 404
    login(c, "localstaff")
    for path in (
        "manage",
        "proof/1",
        "preview/1",
        "export/payments/xlsx",
        "export/imports/csv",
    ):
        assert c.get("/api/" + path).status_code == 403
    assert (
        c.post(
            "/api/manage", json=dict(action="completed", reason="Demo", id="1")
        ).status_code
        == 403
    )
    assert member("me").json()["payments"][0]["status"] == "pending"


def test_sheet_adapter_never_writes():
    from unittest.mock import MagicMock
    import pytest
    from sheets_reader import synthetic_sheet_csv

    client = MagicMock()
    with pytest.raises(PermissionError):
        synthetic_sheet_csv(client, "fictional")
    assert not client.mock_calls
    values = client.spreadsheets.return_value.values.return_value
    values.get.return_value.execute.return_value = {
        "values": [
            ["service", "location", "external_ref"],
            ["rath", "Lalitpur", "demo"],
        ]
    }
    assert b"rath,Lalitpur,demo" in synthetic_sheet_csv(
        client, "fictional", authorized_synthetic=True
    )
    assert values.get.call_count == 1
    assert not values.update.called


def test_sheet_safety():
    import pytest
    from xlsx_io import _safe_cell

    for text in ["=1", "+1", "-1", "@demo", "  =2", "＝1", "\t1"]:
        assert _safe_cell(text).startswith("'")
    with pytest.raises(ValueError):
        parse_table_bytes("a.csv", b"x," * 70)
    with pytest.raises(ValueError):
        parse_table_bytes("a.csv", b"x\n" * 502)


def test_album_visibility(client):
    login(client)

    def save(action, **kw):
        r = client.post("/api/manage", json=dict(action=action, **kw))
        assert r.is_success, r.text

    title = dict(title_en="Sample", title_hi="नमूना", body_en="Demo", body_hi="डेमो")
    save("draft", kind="Album", **title)
    buf = io.BytesIO()
    Image.new("RGB", (10, 10)).save(buf, "PNG")
    save("draft", kind="Gallery", album="1", file=encoded(buf.getvalue()), **title)
    save("published", id="2")
    assert client.get("/api/photo/2").status_code == 404
    assert not client.get("/api/community").json()["posts"]
    save("published", id="1")
    assert client.get("/api/photo/2").is_success
    assert client.get("/api/community").json()["posts"][0]["album_id"] == 1
    assert client.get("/api/manage").json()["posts"][1]["album_id"] == 1
    save("archived", id="1")
    assert client.get("/api/photo/2").status_code == 404
    assert not client.get("/api/community").json()["posts"]

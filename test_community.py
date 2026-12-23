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

"""Disposable Chrome checks. Requires zxing-cpp in the browser environment."""

import os, threading, time, secrets, io
from pathlib import Path
from PIL import Image
import uvicorn, zxingcpp
from playwright.sync_api import sync_playwright, expect
from xlsx_io import write_xlsx_bytes

out = Path("local/phase3")
out.mkdir(parents=True, exist_ok=True)
pw = secrets.token_urlsafe()
db = out / (secrets.token_hex(8) + ".db")
os.environ.update(
    MUKTI_DB=str(db), MUKTI_ADMIN_PASSWORD=pw, MUKTI_EMBED_MODEL="", MUKTI_LLM_MODEL=""
)
server = uvicorn.Server(uvicorn.Config("app:app", port=8194, access_log=False))
threading.Thread(target=server.run, daemon=True).start()
base = "http://127.0.0.1:8194"
try:
    for _ in range(100):
        if server.started:
            break
        time.sleep(0.1)
    assert server.started
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page()
        page.set_default_timeout(4500)
        errors = []
        page.on("pageerror", lambda ex: errors.append(str(ex)))
        page.on(
            "dialog",
            lambda d: (
                d.accept("Synthetic review") if d.type == "prompt" else d.accept()
            ),
        )
        page.goto(base)

        width = int(os.getenv("MUKTI_TEST_WIDTH", "0"))

        def capture(key):
            for w in [width] if width else [320, 375, 768, 1366, 1440]:
                page.set_viewport_size(dict(width=w, height=850))
                page.wait_for_timeout(120)
                page.screenshot(path=out / f"{key}-{w}.png")
                assert page.evaluate(
                    "document.documentElement.scrollWidth<=innerWidth"
                ), (key, w)

        for lang in ("hi", "en"):
            page.evaluate("lang=>localStorage.lang=lang", lang)
            page.goto(base)
            page.wait_for_selector("#impact", state="attached")
            capture(lang)
            page.goto(base + "/static/member.html")
            page.wait_for_selector("[name=consent]")
            capture(lang + "-apply")
        f = page.locator("[data-action=apply]")
        for k, v in dict(
            name="Sample", phone="0000000001", password="sample-only-123"
        ).items():
            f.locator("[name=" + k + "]").fill(v)
        f.locator("[name=consent]").check()
        f.locator("button").click()
        expect(page.locator("article").first).to_contain_text("pending")
        assert page.request.post(
            base + "/api/login", data=dict(username="admin", password=pw)
        ).ok

        def click(a):
            page.locator('[data-action="' + a + '"]').first.click()

        page.goto(base + "/static/manage.html")
        click("approve")
        page.wait_for_selector("[data-action=suspend]")
        capture("admin")
        page.goto(base + "/static/member.html")
        click("card")
        img = page.locator("#card img")
        token = zxingcpp.read_barcode(Image.open(io.BytesIO(img.screenshot())))
        assert token and token.text.startswith(base + "/api/verify/")
        assert page.request.get(token.text).json() == {"valid": True}
        capture("card")
        with page.expect_download() as download:
            click("save")
        assert "<svg" in download.value.path().read_text(encoding="utf8")
        click("renew")
        expect(page.locator("body")).to_contain_text("Renewal requested")
        page.fill("[name=amount]", "100")
        page.set_input_files(
            "form[data-action=pay] [type=file]", str(out / f"hi-{width or 320}.png")
        )
        page.locator("[data-action=pay] button").click()
        expect(page.locator("body")).to_contain_text("DEMO-")
        page.goto(base + "/static/manage.html")
        page.click("[data-id=payments]")
        expect(page.locator("#rows a")).to_have_text("Private proof")
        assert page.request.get(base + "/api/proof/1").ok
        click("completed")
        expect(page.locator("#rows")).to_contain_text("completed")
        page.goto(base + "/static/member.html")
        with page.expect_download() as receipt:
            click("receipt")
        assert "DEMO ONLY" in receipt.value.path().read_text(encoding="utf8")
        page.goto(base + "/static/manage.html")
        click("extend")
        expect(page.locator("[data-action=extend]")).to_have_count(0)
        page.click("[data-id=imports]")
        page.set_input_files(
            'form[data-action="preview"] [type=file]',
            dict(
                name="demo.xlsx",
                mimeType="application/octet-stream",
                buffer=write_xlsx_bytes(
                    ["service", "location", "external_ref"],
                    [["rath", "Lalitpur", "DEMO1"]],
                ),
            ),
        )
        page.click("[data-action=preview] button")

        click("commit")
        expect(page.locator("#rows")).to_contain_text("demo.xlsx")
        page.click("[data-id=members]")
        click("suspend")
        page.wait_for_selector("[data-action=resume]")
        assert page.request.get(token.text).json() == {"valid": False}
        page.click("[data-id=posts]")
        page.select_option("[name=kind]", "Document")
        for key, value in {
            "title_en": "Sample note",
            "title_hi": "उदाहरण",
            "body_en": "Review me",
            "body_hi": "समीक्षा करें",
        }.items():
            page.fill("[name=" + key + "]", value)
        page.click("[data-action=draft] button")
        expect(page.locator("#rows")).to_contain_text("Sample note")
        assert not page.request.get(base + "/api/community").json()["posts"]
        click("published")
        page.wait_for_selector("[data-action=unpublish]")
        page.goto(base + "/static/community.html")
        expect(page.locator("article")).to_contain_text("Review me")
        assert (
            "समीक्षा करें" in page.request.get(base + "/api/document/1?language=hi").text()
        )
        assert not errors, errors
        browser.close()
    print("Community checks passed")
finally:
    server.should_exit = True
    db.unlink(missing_ok=True)

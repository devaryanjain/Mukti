"""Bilingual public route and form regression tests with a disposable database."""

import os, secrets, threading, time
from pathlib import Path
import uvicorn
from playwright.sync_api import sync_playwright, expect

root = Path("local")
root.mkdir(exist_ok=True)
database = root / (secrets.token_hex(10) + ".db")
os.environ.update(
    MUKTI_DB=str(database),
    MUKTI_ADMIN_PASSWORD=secrets.token_urlsafe(),
    MUKTI_LLM_MODEL="",
    MUKTI_EMBED_MODEL="",
)
server = uvicorn.Server(uvicorn.Config("app:app", port=8196, access_log=False))
worker = threading.Thread(target=server.run, daemon=True)
worker.start()
try:
    for _ in range(100):
        if server.started:
            break
        time.sleep(0.1)
    assert server.started
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page()
        page.set_default_timeout(3500)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:8196")

        def click(key):
            page.locator('a[href="#' + key + '"]:visible').first.click()

        def send():
            page.click("dialog form button")

        def fits():
            assert page.evaluate(
                "document.documentElement.scrollWidth<=innerWidth && (!document.querySelector('dialog').open || document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth)"
            )

        custom = int(os.getenv("MUKTI_TEST_WIDTH", "0"))
        for hi, width in enumerate([custom, custom] if custom else [1366, 320]):
            page.set_viewport_size(dict(width=width, height=760))
            if hi:
                page.click("#lang")
                expect(page.locator("html")).to_have_attribute("lang", "hi")
            expect(page.locator("#impact")).to_contain_text(
                "ललितपुर" if hi else "Lalitpur"
            )
            page.screenshot(path=str(root / f"public-{width}.png"))
            for key in ["services", "about", "contact", "main"]:
                click(key)
                expect(page.locator("#" + key)).to_be_in_viewport()
                fits()
            for key in ["rath", "freezer", "rites", "plantation", "help", "blood"]:
                click(key)
                click("request/" + key)
                page.fill(
                    "textarea",
                    "ललितपुर में सहायता चाहिए" if hi else "Need help in Lalitpur",
                )
                send()
                expect(page.locator("[name=service]")).to_have_value(key)
                expect(page.locator("[name=location]")).to_have_value("Lalitpur")
                assert page.locator("[name=blood_group]").is_visible() == (
                    key == "blood"
                )
                fits()
                if key != "blood":
                    page.click("#close")
                    continue
                page.select_option("[name=blood_group]", "B+")
                page.fill("[name=phone]", "0000000000")
                page.check("[name=confirmed]")
                send()
                expect(page.locator("output").last).to_contain_text(
                    "दर्ज हुआ" if hi else "submitted"
                )
                token = page.locator("output").inner_text().splitlines()[-1]
                page.click('dialog a[href="#track"]')
                expect(page.locator("[name=token]")).to_have_value(token)
                send()
                expect(page.locator("output")).to_contain_text("UTC")
                page.fill("[name=token]", "invalid")
                send()
                expect(page.locator("dialog [role=alert]")).to_contain_text(
                    "नहीं मिला" if hi else "not found"
                )
                page.click("#close")
            for kind in ["donor", "volunteer", "member"]:
                click(kind)
                page.fill("[name=name]", "Test")
                page.select_option("[name=location]", "Talbehat")
                page.fill("[name=phone]", str(hi) * 10)
                if kind == "donor":
                    page.select_option("[name=blood_group]", "A+")
                page.check("[name=consent]")
                send()
                expect(page.locator("output")).to_contain_text(
                    "पंजीकरण" if hi else "Registration"
                )
                fits()
                page.click("#close")
            click("chat")
            page.fill("textarea", "मुक्ति रथ" if hi else "Is a hearse free?")
            send()
            expect(page.locator("output")).to_contain_text("services.txt")
            fits()
            page.click("#close")
        page.click("footer a")
        expect(page.locator("#login")).to_be_visible()
        assert not errors, errors
        print("Bilingual public checks passed")
        browser.close()
finally:
    server.should_exit = True
    worker.join(timeout=5)
    database.unlink(missing_ok=True)

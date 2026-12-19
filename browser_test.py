"""Run with Playwright and installed Chrome. Uses isolated synthetic records."""

import os, secrets, threading, time
import sys
from pathlib import Path
import uvicorn
from playwright.sync_api import sync_playwright

path = Path("local")
path.mkdir(exist_ok=True)
pw = secrets.token_urlsafe(24)
os.environ.update(
    MUKTI_ADMIN_PASSWORD=pw,
    MUKTI_DB=str(path / (secrets.token_hex(8) + ".db")),
    MUKTI_LLM_MODEL="",
    MUKTI_EMBED_MODEL="",
    MUKTI_SECURE_COOKIE="0",
)
real = "--ai" in sys.argv
if real:
    from start_ai import configure

    configure()
server = uvicorn.Server(uvicorn.Config("app:app", port=8197, access_log=False))
threading.Thread(target=server.run, daemon=True).start()
for _ in range(100):
    if server.started:
        break
    time.sleep(0.1)
assert server.started
url = "http://127.0.0.1:8197"
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 1280, "height": 850})
    page.set_default_timeout(35000 if real else 5000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(url)
    page.screenshot(path="local/home.png")
    page.set_viewport_size({"width": 375, "height": 800})
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.screenshot(path="local/mobile.png")
    page.click('a[href="#request"].btn')
    page.fill("textarea", "Lalitpur mein Mukti Rath chahiye")
    page.click("dialog form button")
    page.fill("[name=phone]", "0000000000")
    if real:
        mode = page.locator("output").first.inner_text().splitlines()[0]
        print(mode)
        assert "LLM" in mode or "minilm" in mode
    page.check("[name=confirmed]")
    page.click("dialog form button")
    token = (
        page.locator("output")
        .filter(has_text="submitted")
        .inner_text()
        .splitlines()[-1]
    )
    page.set_viewport_size({"width": 1280, "height": 850})
    page.goto(url + "/admin")
    page.fill("[name=username]", "admin")
    page.fill("[name=password]", pw)
    page.click("#login button")
    page.click("details summary")
    for state in ["review", "verified", "assigned", "active", "completed"]:
        if state == "assigned":
            page.check('[name=resources][value="1"]')
            page.screenshot(path="local/admin.png")
        page.click('button[value="' + state + '"]')
    page.wait_for_selector('details:has-text("completed")')
    for section in ["Resources", "Registrations", "Plantations", "Reports", "Settings"]:
        page.click(f'[data-tab="{section}"]')
        page.locator("h1").filter(has_text=section).wait_for()
    page.click('[data-action="logout"]')
    page.wait_for_selector("#login")
    page.goto(url + "/#track")
    page.fill("[name=token]", token)
    page.click("dialog form button")
    page.locator("output").filter(has_text="completed").wait_for()
    page.goto(url + "/#chat")
    page.fill("textarea", "मुक्ति रथ")
    page.click("dialog form button")
    page.locator("output").filter(has_text="services.txt").wait_for()
    if real:
        assert "LLM · minilm+concepts" in page.locator("output").inner_text()
        page.screenshot(path="local/chat.png")
    assert not errors, errors
    print("Browser lifecycle passed")
    browser.close()
server.should_exit = True

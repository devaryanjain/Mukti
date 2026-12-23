"""Isolated browser coverage for staff roles and program management."""

import os, secrets, threading, time
from pathlib import Path
import uvicorn
from playwright.sync_api import sync_playwright, expect

root = Path("local")
root.mkdir(exist_ok=True)
pw = secrets.token_urlsafe(18)
os.environ.update(
    MUKTI_ADMIN_PASSWORD=pw,
    MUKTI_DB=str(root / (secrets.token_hex(8) + ".db")),
    MUKTI_SECURE_COOKIE="0",
    MUKTI_LLM_MODEL="",
    MUKTI_EMBED_MODEL="",
)
url = "http://127.0.0.1:8195"
server = uvicorn.Server(uvicorn.Config("app:app", port=8195, access_log=False))
threading.Thread(target=server.run, daemon=True).start()
for _ in range(100):
    if server.started:
        break
    time.sleep(0.1)
assert server.started


def login(user, password=pw):
    page.fill("[name=username]", user)
    page.fill("[name=password]", password)
    page.click("#login button")
    if password == pw:
        page.wait_for_selector("#filters")


def logout():
    page.click("[data-action=logout]")
    page.wait_for_selector("#login")


def tab(name):
    page.click(f"[data-tab={name}]")
    expect(page.locator("h1")).to_have_text(name)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), name


def submit(selector):
    with page.expect_response(lambda r: r.url.endswith("/api/dashboard")) as response:
        page.click(selector)
    assert response.value.ok
    page.wait_for_load_state("networkidle")


with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    page = browser.new_page(
        viewport={"width": int(os.getenv("MUKTI_TEST_WIDTH", "360")), "height": 800}
    )
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    for branch in ["Lalitpur", "Mahroni"]:
        assert page.request.post(
            url + "/api/requests",
            data=dict(
                location=branch,
                service="rath",
                text="Sample " + branch,
                confirmed=True,
                phone="0000000000",
            ),
        ).ok
    assert page.request.post(
        url + "/api/register",
        data=dict(
            kind="donor",
            name="Synthetic",
            phone="0000000000",
            blood_group="A+",
            location="Lalitpur",
            consent=True,
        ),
    ).ok
    page.goto(url + "/admin")
    login("admin", "wrong")
    expect(page.locator("#message")).to_contain_text("Invalid")
    login("admin")
    tab("Requests")
    page.select_option("#filters [name=sort]", "oldest")
    expect(page.locator("details").first).to_have_attribute("data-id", "1")
    page.fill("[name=search]", "Mahroni")
    expect(page.locator("details")).to_have_count(1)
    with page.expect_download() as dl:
        page.click("[data-action=export]")
    csv = dl.value.path().read_text(encoding="utf-8-sig")
    assert "Mahroni" in csv and "Lalitpur" not in csv and "0000000000" not in csv
    tab("Settings")
    page.fill("[data-api=branch] input", "Demo branch")
    submit("[data-api=branch] button")
    for role in ["coordinator", "volunteer"]:
        page.fill("[name=username]", role)
        page.fill("[name=password]", pw)
        page.select_option("[name=role]", role)
        if role == "volunteer":
            expect(page.locator("[name=resource_id] option")).to_have_count(2)
            page.select_option("[name=resource_id]", "3")
        submit("[data-api=user] button")
    tab("Registrations")
    submit("[data-api=verify] button")
    submit("[data-api=donor] button")
    expect(page.locator("[data-api=donor] button")).to_contain_text("Restore")
    tab("Plantations")
    page.fill("[name=site]", "Demo park")
    page.fill("[name=planted]", "5")
    page.select_option("[name=volunteer]", "3")
    submit("[data-api=plot] button")
    page.fill("[name=living]", "4")
    page.fill("[name=note]", "Counted")
    submit("[data-api=visit] button")
    expect(page.locator("main")).to_contain_text("80%")
    tab("Resources")
    page.fill("[name=name]", "Synthetic transport")
    submit("form.panel button")
    submit('[data-api=resource][data-id="10"] button')
    submit('[data-api=resource][data-id="10"] button[value=available]')
    tab("Reports")
    assert page.locator("progress").count() > 0
    page.screenshot(path="local/staff-mobile.png")
    if os.getenv("MUKTI_TEST_WIDTH"):
        page.screenshot(path=f"local/phase3/staff-{page.viewport_size['width']}.png")
    logout()
    login("coordinator")
    expect(page.locator("details")).to_have_count(1)
    assert not page.locator("[data-tab=Settings]").count()
    page.click("summary")
    for state in ["review", "verified", "assigned"]:
        if state == "assigned":
            page.check('[name=resources][value="3"]')
        submit(f"button[value={state}]")
    logout()
    login("volunteer")
    expect(page.locator("[data-tab]")).to_have_count(1)
    page.click("summary")
    assert not page.locator("[data-api=status],[data-action=export]").count()
    expect(page.locator("details")).not_to_contain_text("0000000000")
    logout()
    assert not errors, errors
    browser.close()
server.should_exit = True
print("Staff browser checks passed")

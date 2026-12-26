"""Offline cross-links and CSV tests in Chromium. Pass a URL to smoke-test a deployment."""

import csv
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def copyfile(self, *a):
        try:
            super().copyfile(*a)
        except (BrokenPipeError, ConnectionResetError):
            pass


if len(sys.argv) > 1:
    url = sys.argv[1].rstrip("/") + "/"
else:
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0),
        partial(Quiet, directory=str(Path(__file__).resolve().parents[1] / "dist")),
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"


def test(p, width, language):
    errors = []
    p.on("pageerror", lambda e: errors.append(e.stack))
    p.set_viewport_size(dict(width=width, height=890))
    if url.startswith("http://127."):
        p.route("https://**", lambda route: route.abort())
    p.set_default_timeout(12000)
    p.goto(url + "mapa.html?lang=" + language)
    p.click("[data-act=atlas]")
    p.wait_for_selector("#atlasMap")

    def click(s):
        p.locator('[data-do="' + s + '"]').first.click()

    def check(view):
        assert not errors, errors
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), view
        if os.getenv("ATLAS_SHOTS"):
            p.screenshot(path="/tmp/atlas/" + language + view + ".png")

    def download():
        with p.expect_download() as dl:
            click("export")
        return list(
            csv.reader(
                dl.value.path().read_text(encoding="utf-8-sig").splitlines(),
                delimiter=";",
            )
        )

    check("home")
    assert len(download()) == 53
    assert p.locator("#atlasMap path.leaflet-interactive").count() == 51
    p.select_option("#zone", "ai")
    assert p.locator("#body tbody tr").count() == 5
    p.select_option("#metric", "industryGWh")
    p.select_option("#against", "an")
    p.select_option("#year", "2016")
    assert p.locator(".reading b").count() == 2
    check("compare")
    p.locator(".home button").click()
    assert p.input_value("#zone") == "01"
    p.select_option("#layer", "power")
    p.select_option("#layer", "parks")
    click("tab:parks")
    check("parks")
    assert len(download()) == 100
    p.fill("#search", "jundiz")
    assert len(download()) == 4
    click("park:80")
    assert p.locator("#parkMap").is_visible()
    p.locator(".siteList button").first.click()
    check("park")
    p.keyboard.press("Escape")
    click("tab:firms")
    check("sites")
    assert len(download()) == 305
    click("next")
    click("prev")
    p.select_option("#filter", "21")
    assert 1 < len(download()) < 305
    click("sub:sectors")
    assert len(download()) == 27
    check("sectors")
    click("sub:prtr")
    assert len(download()) == 98
    p.select_option("#filter", "2023")
    p.fill("#search", "mercedes")
    assert len(download()) == 2
    click("sub:sales")
    assert p.locator("#body tbody tr").count() == 10
    check("rank")
    click("tab:power")
    assert len(download()) == 24
    p.select_option("#filter", "chp")
    assert len(download()) == 7
    check("power")
    click("sub:phases")
    assert len(download()) == 730
    click("sub:mix")
    assert len(download()) == 5
    click("tab:prices")
    assert len(download()) == 39
    check("prices")
    click("tab:future")
    assert len(download()) == 36
    n = p.inner_text("#sim")
    p.locator("#rate").press("ArrowRight")
    assert n != p.inner_text("#sim")
    check("future")
    click("sources")
    assert p.locator("#detail[open]").is_visible()
    click("close")
    click("tab:overview")
    p.select_option("#zone", "01059")
    for key in p.locator("#metric option").evaluate_all("(opts)=>opts.map(o=>o.value)"):
        p.select_option("#metric", key)
        assert p.locator("#body tbody tr").count() == 1
    check("final")
    print("PASS", language, width)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, language in [(1440, "es"), (390, "eu")]:
        page = browser.new_page()
        test(page, width, language)
        page.close()
    browser.close()

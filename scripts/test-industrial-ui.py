"""Industrial model, cadastral, transport and financial workflows."""

import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass


root = Path(__file__).resolve().parents[1] / "dist"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Static, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM"),
        args=[
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
        ],
    )
    for lang, width in [("es", 1400), ("eu", 390), ("es", 320)]:
        page = browser.new_page(
            viewport={"width": width, "height": 920}, locale="es-ES"
        )
        errors = []
        page.on("pageerror", lambda e: errors.append(e.stack))
        page.on(
            "console",
            lambda e: (
                errors.append(e.text)
                if e.type == "error"
                and not e.location.get("url", "").startswith("https://")
                else None
            ),
        )
        page.route("https://**", lambda route: route.abort())
        page.set_default_timeout(12000)

        def visit(name, selector):
            page.goto(base + "?lang=" + lang + "#" + name)
            check(selector)

        def check(selector):
            page.wait_for_selector(selector)
            assert not errors, errors
            assert page.evaluate(
                "document.documentElement.scrollWidth <= innerWidth"
            ), (selector, width)

        def field(name, val):
            page.fill(f'[data-field="{name}"]', str(val))

        visit("proyecto", "[data-field=purpose]")
        page.select_option("[data-field=purpose]", "expand")
        field("homeRef", "59070135")
        check("#expansion .firm")
        visit("entorno/GILJ21M18", "#industryMap.leaflet-container")
        check("#linkedRefs h3")
        assert "59070283" in page.locator("#linkedRefs").inner_text()
        page.fill("#refSearch", "05900100224")
        page.click("#lookup button")
        check("#refResult .parcel-line")
        assert "PA=224&E=1" in page.locator("#refResult a").first.get_attribute("href")
        page.fill("#companyQuery", "Mercadona")
        check("#companyList .firm")
        page.select_option("#unitChoice", "GILJ21G18")
        page.wait_for_url("**#entorno/GILJ21G18")
        check("#industryMap.leaflet-container")
        assert "05:49" in page.locator(".stops").inner_text()
        page.locator('.pickers a[href*="estudio/"]').click()
        check("#stage canvas")
        page.click("#compareNow")
        page.click("#compareNow")
        page.click("[data-view=entry]")
        page.fill("#numw", "220")
        assert page.is_disabled("#keepModel")
        page.click("#autoFit")
        assert page.is_enabled("#keepModel")
        if width == 1400:
            with page.expect_download() as downloaded:
                page.click("#saveImage")
            assert downloaded.value.path().stat().st_size > 10000
        page.fill("#buildPrice", "500")
        page.fill("#yardPrice", "50")
        cost = 500 * 70 * 35 + 50 * 70 * 14
        page.click("#postCost")
        page.click("button[value=yes]")
        check("[data-field=construction]")
        assert page.input_value("[data-field=construction]") == str(cost)
        page.click('.tabs a[href="#solvencia"]')
        check("#health")
        for k, v in dict(
            ownLoan=1500000,
            existingService=38000,
            assets=1400000,
            netAssets=590000,
            funds=450000,
            shortAssets=485000,
            shortLiabilities=295000,
            debt=180000,
            ebitda=600000,
        ).items():
            field(k, v)
        check("#health .v0")
        field("funds", 1000)
        check("#health .v2")
        visit("informe", "#sketch svg")
        check("#quickData .pair")
        check(".v2")
        visit("estudio", "#stage canvas")
        assert page.input_value("#numw") == "70"
        page.close()
        print("PASS", lang, width, flush=True)
    browser.close()

"""Regression suite for enterprise offers, cadastre, treasury and dossiers."""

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

        from zipfile import ZipFile
        from io import BytesIO

        def field(name, value):
            page.fill("[data-field=" + name + "]", str(value))

        def pick(name, value):
            page.select_option(f'[data-field="{name}"]', value)

        def click(selector):
            page.locator(selector).first.click()

        def screen(name):
            if os.environ.get("CHECK_DIR"):
                page.screenshot(
                    path=os.environ["CHECK_DIR"] + "/" + name + str(width) + ".png"
                )

        visit("proyecto/M-SU032", ".planPlace")
        pick("activity", "industry")
        pick("profile", "small")
        pick("soilType", "industrial")
        field("premises", 600)
        visit("parcela/59070094", "#pairLot")
        screen("lot")
        click("#pairLot")
        click("#prompt [value=yes]")
        check("#stage canvas")
        assert "59070094" in page.locator("body").inner_text()
        assert page.is_enabled("#keepModel")
        page.locator("#stage").scroll_into_view_if_needed()
        page.wait_for_function('document.querySelector("#stage canvas")?.width>50')
        screen("plant")
        click("#keepModel")
        check("#sketch svg")
        assert page.locator("#sketch image").count() == 0
        visit("costes", "#feeResults")
        pick("levyYear", "2027")
        pick("workKind", "major")
        field("pem", 200000)
        assert "480,00" in page.locator("#feeResults").inner_text()
        field("ibiBase", 100000)
        assert "345,00" in page.locator("#taxOutput").inner_text()
        pick("taxGroup", "small")
        field("taxable", 100000)
        assert "20.000" in page.locator("#taxOutput").inner_text()
        click("[data-field=includeIbi]")
        click("[data-field=includeFees]")
        check("[data-action=askcity]")
        with page.expect_download() as downloaded:
            click("[data-action=askcity]")
        assert downloaded.value.suggested_filename.endswith("Udala.docx")
        visit("bancos", "#bankCards")
        pick("financeUse", "building")
        field("valuation", 300000)
        assert "210.000" in page.locator("#bankCards").inner_text()
        screen("lender")
        click('[data-action="lender:bb2"]')
        pick("lenderB", "ku1")
        with page.expect_download() as letter:
            click('[data-action="askbank:ku1"]')
        assert letter.value.suggested_filename.endswith("ku1.docx")
        visit("asesor", ".briefStats")
        assert "Kutxabank" in page.locator("body").inner_text()
        with page.expect_download() as downloaded:
            click("[data-action=pack]")
        with ZipFile(downloaded.value.path()) as files:
            assert {"Entidad-ku1.docx", "Entidad-bb2.docx"}.issubset(files.namelist())
            with ZipFile(BytesIO(files.read("Entidad-bb2.docx"))) as doc:
                b = doc.read("word/document.xml")
                assert b"59070094" in b and b"SU032" in b and b"BBVA" in b
            with ZipFile(BytesIO(files.read("02-Udala.docx"))) as doc:
                assert b"@vitoria-gasteiz.org" in doc.read("word/document.xml")
        visit("proyecto/M-92434850", ".planPlace")
        visit("costes", "#feeResults")
        assert page.input_value("[data-field=ibiBase]") == ""
        field("ibiBase", 100000)
        assert "346,00" in page.locator("#taxOutput").inner_text()
        assert "@amurrio.eus" in page.locator('a[href^="mailto:"]').first.get_attribute(
            "href"
        )
        visit("parcela/59070094", "#soloLot")
        assert not page.locator("#pairLot").count()
        click("#soloLot")
        click("#prompt [value=yes]")
        check("#stage canvas")
        assert not errors, errors
        print("PASS", lang, width)
        page.close()
    browser.close()
server.shutdown()

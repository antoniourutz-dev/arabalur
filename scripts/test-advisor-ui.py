"""Map-to-project integration, advisory workflow and Office export."""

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
from io import BytesIO
from zipfile import ZipFile
from xml.etree import ElementTree as ET

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for lang, width in [("es", 1440), ("eu", 390), ("es", 320)]:
        page = browser.new_page(
            viewport={"width": width, "height": 920}, locale="es-ES"
        )
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("https://**", lambda route: route.abort())
        page.set_default_timeout(5800)

        def click(s):
            page.locator(s).first.click()

        def visit(s):
            page.goto(base + "?lang=" + lang + "#" + s)
            page.wait_for_function(
                'document.querySelector(".crumb") && window.scrollY < 10'
            )

        def change(k, v):
            page.fill("[data-field=" + k + "]", str(v))

        def pick(k, v):
            page.select_option("[data-field=" + k + "]", v)

        def check(name):
            assert not errors, (name, errors)
            assert page.evaluate(
                "document.documentElement.scrollWidth <= innerWidth"
            ), (width, name)
            if os.environ.get("CHECK_DIR"):
                page.screenshot(
                    path=os.environ["CHECK_DIR"] + "/" + name + str(width) + ".png"
                )

        page.goto(base + "mapa.html?ref=GILJ21G18&lang=" + lang)
        page.wait_for_selector(".here")
        check("map")
        click(".here")
        page.wait_for_selector(".planPlace")
        assert page.url.endswith("#proyecto")
        assert "G18" in page.locator(".planPlace").inner_text()
        change("title", "Taller <A> & B")
        pick("activity", "workshop")
        pick("profile", "small")
        pick("paint", "no")
        pick("soilType", "industrial")
        for k, v in dict(
            mechanical=25, floorArea=301, premises=600, ageMonths=20, staff=3
        ).items():
            change(k, v)
        click("[data-field=innovation]")
        page.evaluate("window.scrollTo(0,0)")
        check("project")
        click('.pagehead a[href="#asesor"]')
        page.wait_for_selector(".briefStats")
        check("desk")
        visit("costes")
        click("[data-field=works]")
        pick("workKind", "major")
        change("pem", 200000)
        click("[data-field=includeFees]")
        assert "14.019" in page.locator("#feeResults").inner_text(), page.locator(
            "#feeResults"
        ).inner_text()
        change("construction", 260000)
        click("details:has(#costOffer) summary")
        for k, v in dict(
            concept="Acometida", eur="3400", source="Proveedor", until="2029-01-21"
        ).items():
            page.fill("#costOffer [name=" + k + "]", v)
        click("#costOffer button")
        assert "3400" in page.locator("#quoteSummary").inner_text().replace(".", ""), (
            page.locator("#quoteSummary").inner_text(),
            errors,
        )
        check("costs")
        visit("tramites")
        for k, v in dict(
            target="2028-01-31", tech=1, permit=4, build=3, supply=8, launch=1
        ).items():
            change(k, v)
        check("timeline")
        visit("ayudas")
        page.wait_for_selector("#grantQuery", state="attached")
        assert page.locator(".match").count() >= 3
        assert "Descarboniza" in page.locator("body").inner_text()
        check("aid")
        page.select_option("#grantScope", "all")
        page.fill("#grantQuery", "industria")
        assert page.locator("#grantHits .parcel-line").count() > 0
        extra = {
            "name": "Programa industria piloto",
            "start": "2026-01-01",
            "end": "2029-12-19",
            "open": True,
            "org": "Euskadi",
            "url": "https://www.euskadi.eus/ayuda_subvencion/test/",
        }
        page.route(
            "**/api/convocatorias",
            lambda r: r.fulfill(json={"date": "2026-12-28", "items": [extra]}),
        )
        click("#refreshCatalog")
        page.fill("#grantQuery", "industria piloto")
        click("[data-monitor]")
        page.wait_for_selector("#aid-extra1")
        with page.expect_download() as document:
            click('#aid-extra1 [data-action^="draft:"]')
        assert document.value.suggested_filename.endswith(".docx")
        visit("asesor")
        page.reload()
        page.wait_for_selector(".briefStats")
        assert "industria piloto" in page.locator("body").inner_text()
        with page.expect_download() as downloaded:
            click("[data-action=pack]")
        with ZipFile(downloaded.value.path()) as files:
            assert "20280131" in files.read("ArabaLur.ics").decode()
            assert (
                "05-Banco.docx" in files.namelist()
                and "Ayuda-extra1.docx" in files.namelist()
            )
            assert "20291219" in files.read("ArabaLur.ics").decode()
            for item in files.namelist():
                if item.endswith(".ics"):
                    continue
                with ZipFile(BytesIO(files.read(item))) as inner:
                    for part in inner.namelist():
                        rootpart = ET.fromstring(inner.read(part))
                        if part == "word/document.xml":
                            content = "".join(rootpart.itertext())
                            assert (
                                "G18" in content and "Taller <A> & B" in content
                            ), item
                        if part == "xl/worksheets/sheet1.xml":
                            assert "277419.74" in "".join(rootpart.itertext())
            if os.environ.get("CHECK_DIR"):
                downloaded.value.save_as(
                    os.environ["CHECK_DIR"] + "/export" + str(width) + ".zip"
                )
        visit("informe")
        check("summary")
        visit("mercado")
        page.wait_for_selector(".listing")
        check("inventory")
        page.fill("#search", "SU032")
        click(".listing .direct")
        page.wait_for_selector(".planPlace")
        assert "SU032" in page.locator(".planPlace").inner_text()
        assert "290.000" in page.locator(".planPlace").inner_text()
        assert page.input_value("[data-field=mechanical]") == "25"
        visit("asesor")
        assert "550.000" in page.locator(".briefStats").inner_text(), page.locator(
            ".briefStats"
        ).inner_text()
        visit("informe")
        check("private")
        visit("mercado")
        click(".sourcePicker summary")
        for k, v in dict(
            name="Una <i>oferta</i>", area="1300", amount="230000"
        ).items():
            page.fill("#personalOffer [name=" + k + "]", v)
        page.select_option("#personalOffer [name=town]", "01059")
        click("#personalOffer button")
        page.wait_for_selector("#singleMatrix")
        assert page.locator("h1 i").count() == 0
        click('.launch [href^="#proyecto/"]')
        page.wait_for_selector(".planPlace")
        assert "230.000" in page.locator(".planPlace").inner_text()
        check("custom")
        page.goto(base + "mapa.html?mercado=1&lang=" + lang)
        page.wait_for_selector(".zoneBadge")
        assert page.locator(".zoneBadge").count() >= 7
        check("zones")
        page.locator(".zoneBadge").first.dispatch_event("click")
        page.wait_for_selector(".zoneOffer a.here")
        click(".zoneOffer a.here")
        page.wait_for_selector(".planPlace")
        assert (
            "SU" in page.locator(".planPlace").inner_text()
            or "IAJ" in page.locator(".planPlace").inner_text()
        )
        visit("proyecto/p12")
        assert "GAMARRA" in page.locator(".planPlace").inner_text().upper()
        visit("entorno")
        page.wait_for_selector("#parkChoice")
        assert page.input_value("#parkChoice") == "p12"
        page.close()
        print("PASS", width, lang)
    browser.close()
server.shutdown()

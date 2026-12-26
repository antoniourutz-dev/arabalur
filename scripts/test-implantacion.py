"""Integration test for the fixed bilingual comparison. Run after build-static.sh."""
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
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for lang, width in [('es', 1440), ('eu', 390), ('es', 320), ('eu', 1024)]:
        page = browser.new_page(viewport={"width": width, "height": 850})
        page.route("https://**", lambda route: route.abort())
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.set_default_timeout(8000)
        page.goto(base + 'mapa.html?lang=' + lang)
        page.locator('#query').wait_for()
        page.locator('[data-act=locationStudy]').click()
        page.wait_for_url('**/implantacion.html?lang=' + lang)
        assert page.locator('html').get_attribute('lang') == lang
        assert page.evaluate("""() => [...document.querySelectorAll('a[href^="#"]')].every(
           el => document.getElementById(el.hash.slice(1)))""")
        assert page.evaluate("""() => [...document.querySelectorAll('.line:not(.headrow)')].every(
           el => el.querySelector('a') && el.children.length === 3)""")
        with page.expect_download() as downloaded:
            page.locator('.pdf:visible').click()
        assert downloaded.value.path().read_bytes() == (root / "implantacion.pdf").read_bytes()
        for i in [1, 2, 0]:
            page.locator('.menu:visible button').nth(i).click()
            assert page.locator('.sheet:visible').count() == 3
            page.locator('.box:visible').first.click()
            page.reload()
            assert page.locator('.case:visible').get_attribute('data-j') == str(i)
            for summary in page.locator('.sheet:visible summary').all():
                summary.click()
            assert page.locator('.line:not(.headrow):visible').count() == 90
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('.lang:visible').click()
        assert page.locator('html').get_attribute('lang') != lang
        page.goto(base + 'atlas.html?lang=' + lang)
        page.locator('.navlinks a[href^="implantacion"]').click()
        page.wait_for_url('**/implantacion.html?lang=' + lang)
        page.locator('.box:visible').first.click()
        page.locator('a[href^="./?ref=GILJ21M19"]:visible').first.click()
        page.locator('.data a[href*="#f1-"]').click()
        page.locator('#f1-' + lang).wait_for()
        assert page.locator('.case:visible').get_attribute('data-j') == '1'
        assert not errors, errors
        print("PASS", lang, width, flush=True)
        page.close()
    browser.close()
server.shutdown()

"""Bilingual portal, inventory, privacy, bank and export smoke tests."""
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
    for lang,width in [('es',1440), ('eu',390), ('es',320), ('eu',1100)]:
        page=browser.new_page(viewport={"width":width,"height":920},locale="es-ES")
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.on("console",lambda e: errors.append(e.text) if e.type=="error" and not e.location.get("url","").startswith("https://") else None)
        page.route("https://**",lambda route:route.abort())
        page.on("requestfailed",lambda req:errors.append(req.url) if req.url.startswith(base) and req.failure!="net::ERR_ABORTED" else None)
        page.set_default_timeout(5000)
        def click(s):
            page.locator(s).first.click()
        def visit(s):
            page.goto(base+'?lang='+lang+'#'+s)
            page.wait_for_function('document.querySelector(".crumb") && window.scrollY < 10')
        def change(k,v):
            page.fill('[data-field='+k+']',str(v))
        def check(name):
            assert not errors, (name,errors)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,name)
        page.goto(base+'?lang='+lang)
        page.wait_for_selector(".hero")
        check("hero")
        click('.hero a[href="#proyecto"]')
        page.wait_for_selector('[data-field=jobs]')
        change('title','<i>ArabaLur</i>')
        change('jobs',60)
        change('min',1000)
        page.select_option('[data-field=kind]','0')
        click('.layout details summary')
        change('demand',5000)
        click('[data-action=saveplan]')
        page.wait_for_selector('[data-action="load:0"]')
        assert page.locator('[data-action="load:0"] i').count()==0
        click('.cta a[href="#espacios"]')
        page.wait_for_selector('.listing')
        page.fill('#search','jundiz')
        assert page.locator('.listing').count()>2
        click('.listing [data-action^="star:"]')
        for i in [0,1]:
            page.locator('.listing [data-action^="compare:"]').nth(i).click()
        click('#cmp a')
        page.wait_for_selector('table.matrix')
        assert page.locator('.matrix tbody tr').count()==30
        for i in [0,1]:
            page.locator('[data-price]').nth(i).fill(str(120000+20000*i))
        assert page.locator('#comparecost td').first.inner_text() not in ('Por confirmar','Egiaztatzeko')
        assert page.locator('#comparecost tbody tr:first-child td').nth(1).inner_text()!=page.locator('#comparecost tbody tr:last-child td').nth(1).inner_text()
        check("comparison")
        click('.grid4 .out')
        page.wait_for_selector('#singleMatrix')
        assert page.locator('.matrix tbody tr').count()==30
        assert page.locator('[data-price]').input_value()=='120000'
        click('[data-action^="costsite:"]')
        page.wait_for_selector('#financials')
        change('equipment',20000)
        change('equity',20000)
        change('rate',0)
        change('term',10)
        change('fee',0)
        assert page.locator('#financials .stat strong').inner_text().startswith('1000,00') or page.locator('#financials .stat strong').inner_text().startswith('1.000,00'),page.locator('#financials').inner_text()
        change('grace',120)
        assert page.locator('#financials .warn').count()
        change('grace',0)
        click('#banks summary')
        with page.expect_download() as downloaded:
            click('[data-action=schedule]')
        assert len(downloaded.value.path().read_text().splitlines())==122
        check("banks")
        click('.tabs [href="#ayudas"]')
        page.wait_for_selector('[data-field=allowed]')
        page.select_option('[data-field=allowed]','yes')
        change('eligible',10000)
        change('aid',12000)
        change('chance',50)
        assert '5.000' in page.locator('#financials .stat').inner_text()
        click('.tabs [href="#costes"]')
        page.wait_for_selector('[data-field=overhead]')
        change('pay',35000)
        change('usage',10000)
        change('unitPower',0.15)
        assert '2.101.500' in page.locator('#financials').inner_text()
        check("costs")
        visit('tramites')
        page.wait_for_selector('#tasks')
        n=page.locator('.task').count()
        click('[data-field=chemicals]')
        click('[data-field=food]')
        assert page.locator('.task').count()==n+2
        for k,v in dict(tech=1,permit=4,build=3,supply=8,launch=1).items():change(k,v)
        assert '10' in page.locator('#eta .stat strong').inner_text()
        click('.task input')
        check("permits")
        visit('informe')
        page.wait_for_selector('#count')
        assert '1 /' in page.locator('#count').inner_text()
        assert page.locator('.matrix tbody tr').count()==30
        check('report')
        if width==1440:
            report=page.pdf(format="A4",print_background=True)
            assert len(report)>10000
            if os.environ.get("CHECK_PDF"):
                Path(os.environ["CHECK_PDF"]).write_bytes(report)
        visit('territorio')
        page.wait_for_selector('#zone')
        assert page.locator('#zone option').count()==52
        page.select_option('#zone','01059')
        page.wait_for_url('**#territorio/01059')
        page.select_option('#against','01002')
        assert page.locator('tbody tr:first-child td').count()==2
        check("territory")
        for r in ['fuentes','energia','guardados']:
            visit(r)
            page.wait_for_selector('.pagehead')
            check(r)
        assert page.locator('.listing').count()==1
        visit('proyecto')
        click('[data-action="load:0"]')
        click('button[value=yes]')
        assert page.locator('[data-field=jobs]').input_value()=='60'
        click('.language')
        click('#language a[data-lang='+('es' if lang=='eu' else 'eu')+']')
        page.wait_for_selector('[data-field=jobs]')
        assert page.locator('html').get_attribute('lang')!=lang
        assert page.locator('[data-field=jobs]').input_value()=='60'
        page.goto(base+'?ref=GILJ21M19&lang='+lang)
        page.wait_for_selector('.data a[href*="#ficha/"]')
        click('portal-menu button')
        click('portal-menu a[href*="#bancos"]')
        page.wait_for_selector('#banks')
        check('bridge')
        print('PASS',lang,width,flush=True)
        page.close()
    browser.close()
server.shutdown()

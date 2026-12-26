"""Run after sh scripts/build-static.sh with Playwright and Chromium installed."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright


class Local(SimpleHTTPRequestHandler):
    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass  # The browser cancels base tiles during page navigation.

    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1] / "dist"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Local, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
pw = sync_playwright().start()
b = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
p = b.new_page(viewport=dict(width=1440, height=960))
p.route("https://**", lambda route: route.abort())

p.set_default_timeout(6000)
errors = []
p.on("pageerror", lambda error: errors.append(str(error)))
import csv
def click(q):
    p.locator(q).first.click()
def shot(name):
    if os.getenv('SHOT'): p.screenshot(path='/tmp/'+name+'.png')
def arrive(s=''):
    p.goto(url+'mapa.html'+s)
    p.wait_for_selector('#query')
def check():
    assert not errors,errors
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth && document.getElementById('panel').scrollWidth<=document.getElementById('panel').offsetWidth+1")
def save(q):
    with p.expect_download() as dl:
        click(q)
    return list(csv.DictReader(dl.value.path().read_text(encoding="utf-8-sig").splitlines(),delimiter=';'))
p.set_default_timeout(5000)
p.on('pageerror',lambda e: print(e))
arrive()
check()
shot('home')
assert p.evaluate('visible.length')==147
for q in ['jundiz','M12','subillabide','parcelas júndiz ≥ 5.000 m²','lursailak gehienez 0,5 ha','oficinas','pabellones']:
    p.fill('#query',q)
    print(q,p.evaluate('visible.length'))
    assert p.evaluate('visible.length')>0
    if '5.000' in q: assert p.evaluate('visible.every(a=>a.area>=5000 && a.type===0)')
    if 'ha' in q: assert p.evaluate('visible.every(a=>a.area<=5000 && a.type===0)')
p.fill('#query','')
click('[data-act=group]')
assert p.locator('.park7').count()>5
click('.park7')
assert p.evaluate('new Set(visible.map(a=>a.park)).size')==1
click('[data-act=reset]')
click('[data-act="sites:open"]')
check()
shot('match')
count=p.evaluate('visible.length')
print('fit',count)
assert count>20
click('[name=grow][value="50"]')
click('.qRun')
assert 0<p.evaluate('visible.length')<count
assert p.evaluate('visible.every(a=>a.type===0&&!/no urbaniza/i.test(a.ref))')
check()
click('.qOpen')
shot('focus')
assert p.evaluate('map.getZoom()>=15')
assert p.evaluate("shapeLayer.getLayers().some(layer=>layer instanceof L.Polygon)")
click('.qBtns .check')
p.locator('.qBtns .check').nth(1).click()
click('[data-act=compare]')
click('[data-act=compareLink]')
shared=p.input_value('#comparisonLink')
assert shared.count('compare=')==2
p.keyboard.press('Escape')
click('[data-act="sites:out"]')
assert p.locator('.qReject').count()>0
click('[data-act="sites:out"]')
data=save('[data-act="sites:csv"]')
assert len(data)==99
click('.qBtns [data-act^="sites:fit"]')
assert abs(float(p.input_value('#ft-w'))*float(p.input_value('#ft-l'))-2250)<.01
p.keyboard.press('Escape')
click('[data-act=back]')
assert p.locator('.qOpen').count()>0
p.goto(shared)
p.wait_for_selector('.compare[open]')
assert p.locator('.tablelink').count()==2
p.keyboard.press('Escape')
click('[data-act=energy]')
p.wait_for_selector('.eRow')
data=save('[data-e=csv]')
print('energy',len(data))
assert len(data)>40
assert all(x['Máximo firme MW']=='' and x['Estado máximo firme de la referencia cartográfica']=='Sin dato' and x['Marca 0* de la referencia cartográfica']=='Sin dato' for x in data)
assert all(x['CNMC máximo demanda MW']=='0' and x['CNMC periodo']=='2026-11' for x in data)
click('.eRow')
p.wait_for_selector('.energy5 .dcBox')
click('.energy5 .dcBox summary')
target=p.locator('.energy5 .dcBox a').get_attribute('href')
p.goto(url+target)
p.wait_for_selector('#obsDetail[open]')
p.keyboard.press('Escape')
check()
for w in [1280,820,390,360,320]:
    p.set_viewport_size(dict(width=w,height=810))
    arrive('?lang=eu' if w in [820,360] else '')
    check()
    shot('home'+str(w))
    p.fill('#query','M12')
    p.press('#query','Enter')
    p.wait_for_selector('.data .dcBox')
    shot('detail'+str(w))
    check()
    click('[data-act=back]')
    assert p.input_value('#query')=='M12'
    p.fill('#query','')
    click('[data-act="sites:open"]')
    shot('match'+str(w))
    check()
    click('.qOpen')
    if w<761:click('#mobile')
    click('.qBtns [data-act^="sites:detail"]')
    check()
    click('[data-act=back]')
    assert p.locator('#qForm').count()==1
    click('[data-act="sites:back"]')
    check()
p.set_viewport_size(dict(width=1360,height=920))
p.goto(url+'?industria=optimizar&caso=lotes&lang=es')
p.wait_for_selector('.stress7',timeout=25000)
assert p.locator('.stressCase').count()==4
assert p.locator('.lab6 .dcBox').count()==1
print(p.locator('.stress7').inner_text()[:620])
costs=save('[data-lab=export]')
assert len(costs)>40
for row in costs:
    v=lambda k:float(row[k].replace(',','.'))
    assert v('Actualizado_precio_menos25')<=v('Actualizado')<=v('Actualizado_precio_mas25')<=v('Actualizado_precio_mas50')
    assert abs((v('Actualizado_precio_mas50')+v('Actualizado'))/2-v('Actualizado_precio_mas25'))<.01
p.goto(url+'?encaje=1&w=30&l=50&grow=20')
p.wait_for_selector('.qCard')
click('.qOpen')
p.wait_for_selector('.localCoverage',state='attached')
check()
print('PASS')
b.close()
pw.stop()
server.shutdown()

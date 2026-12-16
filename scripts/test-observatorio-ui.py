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


root = Path(__file__).resolve().parents[1] / 'dist'
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Local, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
pw = sync_playwright().start()
b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
p = b.new_page(viewport=dict(width=1440, height=960))
p.route('https://**', lambda route: route.abort())

p.set_default_timeout(6000)
errors=[]
p.on('pageerror',lambda error:errors.append(str(error)))
p.goto(url+'observatorio.html')
p.wait_for_selector('#stationList .open')
p.locator('#cut').select_option('2026-11')
assert p.locator('#stationList .open').count()==24
p.locator('#band').select_option('high')
assert p.locator('#stationList .open').count()==4
p.locator('#free').check()
assert p.locator('#stationList .open').count()==0
p.locator('#band').select_option('low')
assert p.locator('#stationList .open').count()==2
p.locator('#free').uncheck()
p.locator('.seg [data-value=demand]').click()
assert p.locator('#stationList .zero').count()==24
p.locator('#kv').select_option('132')
assert p.locator('#stationList .open').count()==3
p.locator('#kv').select_option('')
p.locator('#metric').select_option('pv')
p.locator('#year').select_option('2005')
p.locator('#plants').check()
assert p.locator('#atlas .marker').count()==33
p.locator('#stations').uncheck()
assert p.locator('#atlas .marker').count()==9
p.locator('#lines').uncheck()
with p.expect_download() as dl:
 p.locator('[data-action=csv]').click()
assert len(dl.value.path().read_text().splitlines())==66
p.locator('#search').fill('Júndiz')
assert 'ST JUNDIZ' in p.locator('#results').inner_text()
p.locator('#search').fill('PFOT-1042')
p.locator('#results .open').first.click()
assert '107,525' in p.locator('dialog').inner_text()
p.locator('[data-action=watch]').click()
p.reload()
assert 'Ekienea' in p.locator('#modalName').inner_text()
p.keyboard.press('Escape')
p.locator('nav [data-value=radar]').click()
p.locator('#filter').select_option('boe')
assert p.locator('.event').count()>=9
p.locator('#filter').select_option('saved')
assert 'Ekienea' in p.locator('#results').inner_text()
p.locator('nav [data-value=index]').click()
p.wait_for_selector('#results .open')
p.locator('#kind').select_option('dfa')
assert p.locator('#results .open').count()==100
p.locator('[data-action=more]').click()
assert p.locator('#results .open').count()==200
p.locator('#kind').select_option('')
assert p.locator('#found').inner_text().split()[0].isdigit()
checks=p.evaluate("""() => {
 const rows=Array.from(document.querySelectorAll('#results .open')), bad=[]
 for(const row of rows){
   row.click()
   const d=document.querySelector('dialog')
   if(!d.open||d.innerText.includes('undefined')||d.innerText.includes('NaN'))bad.push(row.dataset.value)
   d.close()
 }
 return {rows:rows.length,bad}
}""")
print(checks)
assert not checks['bad']
p.goto(url+'?ref=GILJ21M12')
p.locator('.gridObservatory').first.click()
assert p.locator('#modalName').inner_text()=='GILJ21M12'
assert 'ST JUNDIZ' in p.locator('dialog').inner_text()
p.goto(url+'?lang=eu')
p.locator('[data-act=observatory]').click()
p.wait_for_selector('#stationList .open')
assert 'behatoki elektrikoa' in p.title().lower(),p.title()
for w in [1440,1260,1140,1032,914,785,768,728,550,402,360,320]:
 p.set_viewport_size(dict(width=w,height=810))
 assert p.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth"),w
p.set_viewport_size(dict(width=390,height=844))

print('ERRORS',errors)
assert not errors
p.goto(url+'?red=1&elemento=cart-bta-4764')
anchor = p.locator('a.gridObservatory[href*="cart-bta-4764"]').first
anchor.wait_for(state='attached')
if not anchor.is_visible():
    p.locator('#mobile').click()
anchor.click()
p.wait_for_selector('#modalName')
assert 'Jundiz' in p.locator('#modalName').inner_text()
assert 'ST JUNDIZ' in p.locator('dialog').inner_text()
assert not errors
b.close()
pw.stop()
server.shutdown()
print('PASS bilingual navigation, map, filters, cross-links, CSV and local watchlist')

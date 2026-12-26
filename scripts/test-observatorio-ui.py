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
p.goto(url + "observatorio.html?uso=demand&corte=2026-11")
p.wait_for_selector("#stationList .open")
assert "observatorio.html" not in p.url and "red=1" in p.url
assert p.locator("#stationList .zero").count() == 24
p.locator(".grTabs [data-value=generation]").click()
p.evaluate("window.initialMap=map")
assert p.locator(".leaflet-container").count() == 1
assert p.locator("#atlas").count() == 0


def view():
    return p.evaluate("[map.getZoom(),map.getCenter().lat,map.getCenter().lng,base]")


def same_view(before):
    # invalidateSize can round the center to the nearest CSS pixel.
    assert p.evaluate(
        """([z,lat,lng,b]) => map.getZoom()===z && b===base &&
        map.project([lat,lng]).distanceTo(map.project(map.getCenter()))<1""",
        before,
    ), (view(), before)


def same_map():
    assert p.evaluate(
        'window.initialMap===map && map.getContainer()===document.querySelector("#map")'
    )
    assert p.locator(".leaflet-container").count() == 1


# Real wheel, buttons, base switch and filters on the same Leaflet object.
z = view()[0]
p.locator("#map").hover()
p.mouse.wheel(0, -450)
p.wait_for_function("z=>map.getZoom()>z && !map._animatingZoom", arg=z)
for _ in range(7):
    z = view()[0]
    if z >= 19:
        break
    p.locator("[data-act=plus]").click()
    p.wait_for_function("z=>map.getZoom()>z && !map._animatingZoom", arg=z)
assert view()[0] >= 19, view()
assert p.evaluate("map.hasLayer(standard)")
z = view()[0]
p.locator("[data-act=minus]").click()
p.wait_for_function("z=>map.getZoom()<z && !map._animatingZoom", arg=z)
p.locator('[data-act="base:ortho"]').click()
assert p.evaluate("map.hasLayer(aerial)")
before = view()
for tab in ["network", "index", "radar", "sources", "home"]:
    p.locator(f'[data-act="grid:section:{tab}"]').first.click()
    same_map()
    same_view(before)
p.locator('[data-act="lang:eu"]').click()
assert p.locator("#obsPanel").is_visible()
p.locator('[data-act="lang:es"]').click()
same_view(before)

p.wait_for_selector("#stationList .open")
p.locator("#cut").select_option("2026-11")
assert p.locator("#stationList .open").count() == 24
p.locator("#band").select_option("high")
assert p.locator("#stationList .open").count() == 4
p.locator("#free").check()
assert p.locator("#stationList .open").count() == 0
p.locator("#band").select_option("low")
assert p.locator("#stationList .open").count() == 2
p.locator("#free").uncheck()
p.locator(".grTabs [data-value=demand]").click()
assert p.locator("#stationList .zero").count() == 24
p.locator("#kv").select_option("132")
assert p.locator("#stationList .open").count() == 3
p.locator("#kv").select_option("")
p.locator("#metric").select_option("pv")
p.locator("#year").select_option("2005")
p.locator("#lineSource").select_option("m")
p.locator("[data-act=layers]").click()
p.locator('[data-act="grid:layer:plants"]').click()
assert p.locator("#plants").is_checked()
p.locator("[data-act=dismiss]").click()
p.locator('[data-act="grid:section:network"]').click()
assert p.locator("[data-grid-input=src]").input_value() == "m"
p.locator('[data-act="grid:section:home"]').click()
assert p.locator("#lineSource").input_value() == "m"
p.locator("#lineSource").select_option("h")
assert p.locator("#map .capacityPin").count() == 33
p.locator("#stations").uncheck()
assert p.locator("#map .capacityPin").count() == 9
p.locator("#lines").uncheck()
same_view(before)
p.locator('[data-act="base:map"]').click()
p.locator("[data-act=recenter]").click()
same_map()
with p.expect_download() as dl:
    p.locator("[data-action=csv]").click()
assert len(dl.value.path().read_text().splitlines()) == 66
p.locator("#obsSearch").fill("Júndiz")
assert "ST JUNDIZ" in p.locator("#results").inner_text()
p.locator("#obsSearch").fill("PFOT-1042")
p.locator("#results .open").first.click()
assert "107,525" in p.locator("#obsDetail").inner_text()
p.locator("[data-action=watch]").click()
p.reload()
assert "Ekienea" in p.locator("#modalName").inner_text()
p.keyboard.press("Escape")
p.locator('[data-act="grid:section:radar"]').click()
p.locator("#filter").select_option("boe")
assert p.locator(".event").count() >= 9
p.locator("#filter").select_option("saved")
assert "Ekienea" in p.locator("#results").inner_text()
p.locator('[data-act="grid:section:index"]').click()
p.wait_for_selector("#results .open")
p.locator("#kind").select_option("dfa")
assert p.locator("#results .open").count() == 100
p.locator("[data-action=more]").click()
assert p.locator("#results .open").count() == 200
p.locator("#kind").select_option("")
assert p.locator("#found").inner_text().split()[0].isdigit()
checks = p.evaluate("""() => {
 const rows=Array.from(document.querySelectorAll('#results .open')), bad=[]
 for(const row of rows){
   row.click()
   const d=document.querySelector('#obsDetail')
   if(!d.open||d.innerText.includes('undefined')||d.innerText.includes('NaN'))bad.push(row.dataset.value)
   d.close()
 }
 return {rows:rows.length,bad}
}""")
print(checks)
assert not checks["bad"]
p.goto(url + "?ref=GILJ21M12")
p.locator(".gridObservatory").first.click()
assert p.locator("#modalName").inner_text() == "GILJ21M12"
assert "ST JUNDIZ" in p.locator("#obsDetail").inner_text()
p.goto(url + "mapa.html?lang=eu")
p.wait_for_selector("#map.leaflet-container")
p.evaluate("window.initialMap=map")
p.locator("[data-act=grid]").click()
p.locator('[data-act="grid:section:home"]').click()
p.wait_for_selector("#stationList .open")
same_map()
p.locator("#stationList .open").first.click()
p.locator("#obsDetail [data-action=locate]").click()
assert view()[0] >= 16
p.locator("[data-act=plus]").click()
p.wait_for_function("map.getZoom()>=17 && !map._animatingZoom")
same_map()
assert "Sare elektrikoa" in p.locator("#panel").inner_text()
for w in [1440, 1260, 1140, 1032, 914, 785, 768, 728, 550, 402, 360, 320]:
    p.set_viewport_size(dict(width=w, height=810))
    assert p.evaluate(
        "() => document.documentElement.scrollWidth <= window.innerWidth"
    ), w
p.set_viewport_size(dict(width=390, height=844))

print("ERRORS", errors)
assert not errors
p.goto(url + "?red=1&elemento=cart-bta-4764")
anchor = p.locator('button.gridObservatory[data-act*="cart-bta-4764"]').first
anchor.wait_for(state="attached")
if not anchor.is_visible():
    p.locator("#mobile").click()
anchor.click()
p.wait_for_selector("#modalName")
assert "Jundiz" in p.locator("#modalName").inner_text()
assert "ST JUNDIZ" in p.locator("#obsDetail").inner_text()
assert not errors

# Exercise genuine multi-touch events through Chromium's DevTools protocol.
p = b.new_page(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True)
p.set_default_timeout(7000)
p.on("pageerror", lambda error: errors.append(str(error)))
p.route("https://**", lambda route: route.abort())
p.goto(url + "?red=1")
p.wait_for_selector("#gridSearch", state="attached")
p.evaluate("window.initialMap=map")
p.locator("[data-act=layers]").tap()
p.locator('.gridLayers [data-act="grid:section:home"]').tap()
p.wait_for_selector("#map .capacityPin")
z = view()[0]
cdp = p.context.new_cdp_session(p)


def touch(typ, dist=0):
    cdp.send(
        "Input.dispatchTouchEvent",
        dict(
            type=typ,
            touchPoints=(
                [{"x": 190 + i * dist, "y": 443, "id": i + 1} for i in [-1, 1]]
                if dist
                else []
            ),
        ),
    )


touch("touchStart", 30)
for d in range(34, 136, 6):
    touch("touchMove", d)
    p.wait_for_timeout(22)
touch("touchEnd")
p.wait_for_function("z=>map.getZoom()>z+1 && !map._animatingZoom", arg=z)
before = view()
p.locator("#mobile").tap()
p.locator("#metric").select_option("industryGWh")
p.locator("#mobile").tap()
same_map()
same_view(before)
p.locator("#mobile").tap()
p.locator('[data-act="grid:section:network"]').tap()
p.locator("[data-act=all]").tap()
assert p.locator(".capacityPin").count() == 0
assert "red=" not in p.url
same_map()
assert not errors, errors
b.close()
pw.stop()
server.shutdown()
print("PASS bilingual navigation, map, filters, cross-links, CSV and local watchlist")

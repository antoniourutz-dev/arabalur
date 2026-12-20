"""Rebuild comparable ArabaLur series and directories. Use a fresh cache for a new edition.
python scripts/atlas.py /tmp/atlas YYYY-MM-DD
"""

from datetime import datetime
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import subprocess
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

from bs4 import BeautifulSoup
from openpyxl import load_workbook
from shapely import from_geojson, make_valid
from shapely.ops import transform
from pyproj import Transformer

dist = Path(__file__).resolve().parents[1] / "dist"
cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True, parents=True)
date = datetime.strptime(sys.argv[2], "%Y-%m-%d").date().isoformat()
sources = {}


def fetch(name, url):
    f = cache / name
    if not f.exists():
        tmp = cache / (name + ".part")
        subprocess.run(
            ["curl", "-fsSL", "--retry", "2", "--max-time", "240", url, "-o", tmp],
            check=True,
        )
        tmp.rename(f)
    sources[name] = dict(url=url, sha256=hashlib.sha256(f.read_bytes()).hexdigest())
    return f


def read(name):
    return json.loads((dist / name).read_text())


def fold(s):
    return re.sub("[^0-9a-z]", "", unicodedata.normalize("NFKD", s.lower()))


balance = read("geo/balance.json")
towns = {a["code"]: a["name"] for a in balance["areas"][1:]}
codes = {fold(v): k for k, v in towns.items()}
codes.update({fold("Agurain/Salvatierra"): "01051", "lanciego": "01032"})
# Norma Foral, BOTHA 125 (3 Nov 2025). Administrative districts differ from Eustat comarcas.
districts = {
    "vg": [59],
    "ai": [2, 4, 10, 36, 42],
    "ll": [1, 9, 13, 21, 27, 51, 53, 61],
    "ri": [11, 22, 23, 19, 28, 31, 32, 33, 34, 39, 41, 43, 52, 57, 60],
    "go": [3, 8, 58, 54, 18, 63],
    "an": [49, 6, 14, 901, 20, 902, 46, 47, 55, 62],
    "mo": [37, 16, 17, 30, 44, 56],
}
districts = {k: [f"01{x:03}" for x in v] for k, v in districts.items()}
assert sorted(sum(districts.values(), [])) == sorted(towns) and len(towns) == 51
sources["districts"] = {
    "url": "https://www.araba.eus/BOTHA/Boletines/2025/125/2025_125_03138_C.pdf#page=2"
}
sources["parks"] = {
    "url": "https://geoaraba.maps.arcgis.com/home/item.html?id=429fe47626e049e8b739b7bebdd6c40b"
}


def series(n):
    url = f"https://opendata.euskadi.eus/webopd00-dataset/es/contenidos/estadistica/udalmap_indicador_{n}/es_def/adjuntos/indicator.shtml"
    name = "i" + str(n)
    if n == 162:
        name = "pop"
        url = balance["sources"]["population"]
    raw = fetch(name, url).read_text("latin1")
    years = re.findall(r'<th\s+id="entidad_cod">(\d{4})', raw)
    assert len(set(years)) == len(years) > 2 and years == sorted(years, reverse=True)
    data = {}
    for row in re.findall(r"<tr>(.*?)</tr>", raw, re.S):
        cells = [unescape(t.strip()) for t in re.findall(r"<td[^>]*>([^<]*)</td>", row)]
        if not cells:
            continue
        if cells[0] == "Araba/Álava":
            code, values = "01", cells[1:]
        elif cells[0] in towns:
            code, values = cells[0], cells[2:]
            assert re.findall('header="year_([0-9]{4})"', row) == years
        else:
            continue
        assert code not in data and len(values) == len(years)
        data[code] = [
            (
                float(x.replace(".", "").replace(",", "."))
                if x not in ("", "-", "..")
                else None
            )
            for x in values[::-1]
        ]
    assert sorted(data) == sorted(["01", *towns])
    return dict(years=list(map(int, years[::-1])), values=data)


indicators = {
    str(n): series(n) for n in (162, 2, 3, 18, 19, 26, 27, 43, 56, 61, 153, 198)
}
pop = indicators["162"]["values"]
assert all(sum(pop[c][j] for c in towns) == v for j, v in enumerate(pop["01"]))
for a in balance["areas"]:
    assert [
        pop[a["code"]][indicators["162"]["years"].index(y)] for y in balance["years"]
    ] == a["population"]
# Use point-in-polygon for OSM only. GeoAraba's offers have explicit park identifiers.
parcels = read("geo/listings.json")
listing = {
    a["properties"]["CODIGO_INTERNO"]: a["properties"]["Poligono_Industrial"]
    for a in parcels["mapped"] + parcels["other"]
}
geo = read("geo/parks.json")["features"]
assert len(geo) == 101 and geo[99]["properties"]["Munic"] == "Logroño"
assert (
    geo[98]["properties"]["CODPOLIG"]
    == geo[100]["properties"]["CODPOLIG"]
    == "01CENTRO LOGISTICO FORONDA"
)


def geom(x):
    return make_valid(from_geojson(json.dumps(x["geometry"])))


assert geom(geo[98]).intersection(geom(geo[100])).area / geom(geo[98]).area > 0.99
project = Transformer.from_crs(4326, 25830, always_xy=True).transform
parks = []
for i, x in enumerate(geo[:99], 1):
    p = x["properties"]
    assert p["OBJECTID"] == i

    def number(field):
        raw = (p[field] or "").replace("%", "").strip()
        return int(raw) if raw else None

    parks.append(
        dict(
            id=i,
            name=p["POLIGONOS"],
            code=codes[fold(p["Munic"])],
            ha=round(transform(project, geom(x)).area / 10000, 2),
            companies=number("Empresas"),
            jobs=number("No_trab"),
            occupancy=number("Ocupacion"),
            offers=list(listing.values()).count(p["POLIGONOS"]),
        )
    )
assert sum(x["offers"] for x in parks) == len(listing) == 147

prtrBase = "https://prtr-es.miteco.gob.es/informes/descargas/PRTR_Espana_MITECO_"


def records(name, suffix):
    z = zipfile.ZipFile(fetch(name, prtrBase + suffix + ".zip"))
    [member] = [
        f for f in z.namelist() if f.lower().startswith("prtr") and f.endswith(".xml")
    ]
    for _, node in ET.iterparse(z.open(member)):
        if node.tag in ("Complejo", "Emision"):
            yield {c.tag: (c.text or "").strip() for c in node}
            node.clear()


facilities = {}
for r in records("prtr.zip", "Complejos"):
    if fold(r["Provincia"]) != "alava":
        continue
    i = r["CodigoPRTR"]
    assert i not in facilities and r["CodPostal"].startswith("01")
    # No contact details or natural persons.
    if i == "10525":
        name = "Granja San Martín"
    else:
        name = r["NombreDelComplejo"].split(" (")[0].strip()
    facilities[i] = dict(
        id=i, code=codes[fold(r["Municipio"])], name=name, cnae=r["CNAE-2009"], air={}
    )
assert len(facilities) >= 90
for year in range(2022, 2025):
    for r in records(f"air{year}.zip", "emisiones" + str(year)):
        assert r["AnyoReferencia"] == str(year)
        if r["CodigoPRTR"] not in facilities or r["MedioReceptor"] != "Aire":
            continue
        pollutant = {
            "Dióxido de carbono (CO2)": "CO2",
            "Partículas (PM10)": "PM10",
            "Óxidos de nitrógeno (NOx/NO2)": "NOx",
        }.get(r["Contaminante"])
        if pollutant:
            dest = facilities[r["CodigoPRTR"]]["air"].setdefault(year, {})
            assert pollutant not in dest
            dest[pollutant] = round(float(r["CantidadTotalkgporaño"]), 5)
    assert sum(year in a["air"] for a in facilities.values()) > 15

ecvi = "https://apps.euskadi.eus/contenidos/estadistica/182415_tablas_estadistica/opendata/ECVI_"
wb = load_workbook(
    fetch("otros_inmuebles_2025T4.xlsx", ecvi + "otros_inmuebles_2025T4.xlsx"),
    read_only=True,
    data_only=True,
)
market = {}
for k, s in enumerate(["T3.1", "T3.2", "T3.3"]):
    rows = list(wb[s].values)
    assert (
        "naves" in rows[0][0]
        and "Araba" in rows[1][2]
        and rows[2][3] == "Vitoria-Gasteiz"
    )
    for i, r in enumerate(rows):
        if r[0] != "IV":
            continue
        year = int(rows[i - 1][0])
        for code, col in [("01", 2), ("01059", 3)]:
            data = market.setdefault(code, {}).setdefault(year, [])
            assert len(data) == k
            data.append(r[col] if isinstance(r[col], (int, float)) else None)
wb.close()
assert sorted(market["01"]) == list(range(2007, 2026))
projection = {}
page = fetch("proj", "https://es.eustat.eus/elementos/tbl0027180_c.html")
rows = BeautifulSoup(page.read_text("utf8"), "lxml").select("tr")
assert "Araba" in rows[0].get_text()
for row in rows[2:]:
    values = row.get_text(" ", strip=True).split()
    if values and values[0].isdigit():
        projection[int(values[0])] = int(values[4]) * 1000
assert list(projection) == [2026, 2031, 2036, 2041, 2045]
# ELECTRA only publishes region, not province, in this file. Retain the 01 code as a proxy.
# Keep the phase key, dates and net power. The names field can contain personal data.
plants = read("geo/plants.json")
path = fetch("raw.xlsx", plants["download"])
assert sources["raw.xlsx"]["sha256"] == plants["sha256"]
wb = load_workbook(path, read_only=True)
it = wb["Fases"].values
assert next(it)[9] == "NumeroRegistro"
phases = []


def iso(v):
    return datetime.strptime(v[:10], "%d/%m/%Y").date().isoformat() if v else None


for r in it:
    if (
        r[-1] == "País Vasco"
        and r[4]
        and not r[5]
        and re.search(r"(?<!\d)01/", r[9] or "")
    ):
        phases.append([r[9], r[8], iso(r[4]), iso(r[3]), float(r[1].replace(",", "."))])
wb.close()
assert len(phases) > 700


# The 2026 edition of 5854 disagrees with 5834 for Barakaldo and Basauri.
# Do not impute values to Baños de Ebro or Barrundia. Keep the two reconciled tables only.
def eustat(name, domain, table, language):
    html = fetch(
        name, f"https://{domain}.eustat.eus/elementos/tbl000{table}_{language}.html"
    )
    doc = BeautifulSoup(html.read_text("utf8"), "lxml")
    assert "2026" in doc.title.get_text()
    return [
        [c.get_text(" ", strip=True) for c in r.select("td,th")]
        for r in doc.select("tr")
    ]


def count(v):
    return int(v.replace(".", "")) if v not in ("-", "x", "") else None


sectors = eustat("d5835", "es", 5835, "c")
labels = eustat("b5835", "eu", 5835, "e")
directory = eustat("dir2", "es", 5834, "c")
assert "Araba" in sectors[0][2] and sectors[7][0].startswith("02 Industria")
production = []
for row, basque in zip(sectors[8:31], labels[8:31]):
    assert row[0][:2] == basque[0][:2] and row[3:5] == basque[3:5]
    production.append([row[0], basque[0], count(row[3]), count(row[4])])
assert (
    [sum(x[i] or 0 for x in production) for i in [2, 3]]
    == [count(x) for x in sectors[7][3:5]]
    == [1844, 40012]
)
large = []
for row in directory[2:]:
    code = codes.get(fold(row[0]))
    if code:
        large.append([code, *[count(row[j]) for j in (5, 6, 1, 2)]])
assert sorted(r[0] for r in large) == ["01002", "01036", "01059"]
census = dict(
    date="2026-01-01",
    industry=production,
    towns=large,
    total=[count(x) for x in sectors[2][3:5]],
)

out = dict(
    date=date,
    census=census,
    sources=sources,
    districts=districts,
    indicators=indicators,
    projection=projection,
    market=market,
    parks=parks,
    prtr=list(facilities.values()),
    phases=phases,
)
print(len(parks), len(facilities), len(phases), market["01"][2025], projection)
(dist / "atlas/data.json").write_text(
    json.dumps(out, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n"
)

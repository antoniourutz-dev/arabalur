"""Generate municipal PV time series and low-resolution contextual boundaries.
python scripts/territorio.py /tmp/territorio
Dependencies: pyshp, shapely >= 2.1, pyproj, curl. Use a fresh cache to update.
"""
from pathlib import Path
from html import unescape
import re
import hashlib
import json
import subprocess
import sys
import datetime
import shapefile
import shapely
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1] / 'dist'
FV = 'https://opendata.euskadi.eus/webopd00-dataset/es/contenidos/estadistica/udalmap_indicador_96/es_def/adjuntos/indicator.shtml'
GEO = 'https://www.geo.euskadi.eus/cartografia/DatosDescarga/Limites/MUNICIPIOS_5000_ETRS89.zip'


def load(cache, name, url):
    path = cache / name
    if not path.exists():
        tmp = path.with_suffix('.tmp')
        subprocess.run(['curl', '-fsSL', '--retry', '2', url, '-o', str(tmp)], check=True)
        tmp.rename(path)
    return path, dict(url=url, sha256=hashlib.sha256(path.read_bytes()).hexdigest())


def solar(path, codes):
    try:
        text = path.read_text('utf8')
    except UnicodeDecodeError:
        text = path.read_text('latin1')
    header = re.findall(r'<th\s+id="entidad_cod">(\d{4})', text)
    series = {}
    for tr in re.findall(r'<tr>(.*?)</tr>', text, re.S):
        cells = [unescape(s.strip()) for s in re.findall(r'<td[^>]*>([^<]*)</td>', tr)]
        if not cells:
            continue
        if cells[0] == 'Araba/Álava':
            code, years, nums = '01', header, cells[1:]
        elif cells[0] in codes:
            code, years, nums = cells[0], re.findall(r'header="year_(\d{4})"', tr), cells[2:]
        else:
            continue
        assert code not in series and years == header and len(years) == len(nums), (code, years, nums)
        series[code] = [float(n.replace('.', '').replace(',', '.')) if n not in ('', '-', '..') else None
                        for n in reversed(nums)]
    assert set(series) == codes and len(header) >= 20
    return list(map(int, reversed(header))), series


def shapes(path, codes):
    geometries = {}
    with shapefile.Reader(str(path)) as rd:
        for obj in rd.iterShapeRecords():
            code = obj.record.EUSTAT
            if code in codes:
                geometries.setdefault(code, []).append(shapely.geometry.shape(obj.shape.__geo_interface__))
    assert set(geometries) == codes
    # Keep shared edges coincident while simplifying for a provincial overview.
    keys = sorted(geometries)
    geo = [shapely.union_all(geometries[k]) for k in keys]
    project = Transformer.from_crs(25830, 4326, always_xy=True).transform
    simple = shapely.coverage_simplify(geo, 85)
    result = {}
    for key, poly in zip(keys, simple):
        out = shapely.transform(poly, project, interleaved=False)
        obj = json.loads(shapely.to_geojson(out), parse_float=lambda v: round(float(v), 5))
        assert shapely.geometry.shape(obj).is_valid, key
        result[key] = obj
    return result


if __name__ == '__main__':
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True, exist_ok=True)
    codes = {a['code'] for a in json.loads((ROOT / 'geo/balance.json').read_text())['areas']}
    fv, pvSource = load(cache, 'fv', FV)
    geo, mapSource = load(cache, 'mun.zip', GEO)
    years, pv = solar(fv, codes)
    out = dict(years=years, pv=pv, pvSource=pvSource, mapSource=mapSource,
               retrieved=datetime.date.today().isoformat(), polygons=shapes(geo, codes - {'01'}))
    (ROOT / 'observatorio/territory.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
    print(years, len(pv), len(out['polygons']))

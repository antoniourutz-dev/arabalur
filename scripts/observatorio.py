"""Append a complete monthly CNMC cut. No external Python dependencies.

python scripts/observatorio.py                 # download, archive, validate and append
python scripts/observatorio.py --check         # verify the entire archive offline
"""
import argparse
import concurrent.futures
import datetime as dt
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'data/cnmc'
HISTORY = ROOT / 'dist/observatorio/history.json'
BASE = 'https://services9.arcgis.com/F9FmuOlj5xjEjPRZ/arcgis/rest/services/'
SERVICES = {
    'period': 'Capacidad_Periodo',
    'demand': 'Demanda_en_Distribucion',
    'generation': 'Generacion_en_Distribucion',
    'td': 'Demanda_en_Transporte_v2',
    'tg': 'Generacion_en_Transporte',
}
GEOGRAPHY = "PROVINCIA='Araba/Álava'"
# Public attributes of CNMC's integrated maps. Never sum access margins.
COMMON = dict(id='OBJECTID', operator='GESTOR_RED', company='DESCRIPCION',
              town='MUNICIPIO', name='SUBESTACION', kv='NIVEL_TENSION',
              occupied='CAP_OCUPADA', reserved='CAP_COMPROMETIDA')
DIST = dict(available='CAP_DISPONIBLE', zero='NUDO_0', x='COORDENADA_UTM_X', y='COORDENADA_UTM_Y')
TRANS = dict(used='POSICIONES_OCUPADAS', free='POSICIONES_LIBRES')
DEMAND = dict(pending='CAP_ADMITIDA_NO_EVALUADA')
GEN = dict(pending='CAP_ADMITIDA_NO_RESUELTA', upstream='NUDO_AFECCION_RDT', scc='NUDO_LIMITADO_SCC')
FIELDS = {
    'demand': {**COMMON, **DIST, **DEMAND},
    'generation': {**COMMON, **DIST, **GEN},
    'td': dict(**COMMON, **TRANS, **DEMAND, cad1='CAP_DEMANDA_CEP_CAD1', cad2='CAP_DEMANDA_CEP_CAD2',
               noCep='CAP_DEMANDA_NOCEP', storageCep='CAP_ALM_CEP', storageNoCep='CAP_ALM_NOCEP',
               storageOccupied='CAP_ALM_OCUPADA', storagePending='CAP_ALM_ADMITIDA_NO_EVALUADA'),
    'tg': dict(**COMMON, **TRANS, **GEN, mpe='CAP_DISPONIBLE_MPE', mges='CAP_DISPONIBLE_MGES',
               storageMpe='CAP_ALM_DISPONIBLE_MPE', storageMges='CAP_ALM_DISPONIBLE_MGES'),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def encode(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def fetch(url, **params):
    url += '?' + urlencode(dict(f='json', **params))
    raw = subprocess.check_output(['curl', '-fsS', '--max-time', '65', '--retry', '2', url])
    obj = json.loads(raw)
    require('error' not in obj and not obj.get('exceededTransferLimit'), f'Incomplete response {url}')
    return obj, raw, url


def download(key, folder):
    base = BASE + SERVICES[key] + '/FeatureServer'
    period = key == 'period'
    layers = fetch(base)[0]['tables' if period else 'layers']
    require(len(layers) == 1 and type(layers[0]['id']) is int, base)
    url = base + '/' + str(layers[0]['id'])
    meta = fetch(url)[0]
    fields = {field['name'] for field in meta['fields']}
    required = {'PERIODO', 'ANIO'} if period else set(FIELDS[key].values()) | {'PROVINCIA'}
    require(required <= fields, f'{key}: missing {required - fields}')
    query = {'where': '1=1' if period else GEOGRAPHY}
    count = fetch(url + '/query', **query, returnCountOnly='true')[0]['count']
    query.update(outFields='*', returnGeometry='false' if period else 'true')
    if not period:
        query.update(outSR=4326)
    obj, raw, link = fetch(url + '/query', **query)
    (folder / (key + '.json')).write_bytes(raw)
    require(count == len(obj['features']), f'{key}: count mismatch')
    return dict(count=count, sha256=sha(raw), url=link, edited=meta['editingInfo']['dataLastEditDate'])


def normalize(key, features):
    rows = []
    ids = set()
    for feature in features:
        a = feature['attributes']
        require(a['PROVINCIA'] == 'Araba/Álava', 'Wrong province')
        row = {name: a[attr] for name, attr in FIELDS[key].items()}
        require(type(row['id']) is int and row['id'] not in ids, 'Duplicate OBJECTID')
        ids.add(row['id'])
        for name, value in row.items():
            if name in ('operator', 'company', 'name', 'town', 'upstream'):
                require((name == 'upstream' and value is None) or
                        (isinstance(value, str) and value.strip()), f'Bad text {name}')
            elif name in ('zero', 'reserved', 'scc'):
                require(value in (0, 1, None), f'Bad flag {name}')
            else:
                require(value is None or (type(value) in (float, int) and math.isfinite(value) and value >= 0),
                        f'Bad measure {name}')
        require(row['kv'] and row['kv'] > 0, 'Missing voltage')
        geo = feature.get('geometry')
        if geo:
            require(-3.4 < geo['x'] < -2.0 and 42.38 < geo['y'] < 43.26, 'Unexpected coordinates')
            row['xy'] = [round(geo['x'], 6), round(geo['y'], 6)]
        rows.append(row)
    return sorted(rows, key=lambda x: (x['operator'], x['name'], x['kv'], x['id']))


def period_of(features):
    require(len(features) == 1, 'Expected one CNMC publication period')
    a = features[0]['attributes']
    p = str(a['PERIODO']).zfill(6)
    require(re.fullmatch(r'(0[1-9]|1[0-2])20\d\d', p) and int(p[2:]) == a['ANIO'], 'Bad period')
    return p[2:] + '-' + p[:2]


def read_cut(folder):
    meta = json.loads((folder / 'manifest.json').read_text())
    features = {}
    for key in SERVICES:
        raw = (folder / (key + '.json')).read_bytes()
        src = meta['sources'][key]
        require(sha(raw) == src['sha256'] and src['url'].startswith(BASE + SERVICES[key] + '/'), key)
        doc = json.loads(raw)
        features[key] = doc['features']
        require(not doc.get('exceededTransferLimit') and len(features[key]) == src['count'], key)
    period = period_of(features.pop('period'))
    require(period <= meta['retrieved'][:7], 'Unexpected future period')
    datasets = {k: normalize(k, v) for k, v in features.items()}
    for key in ('demand', 'generation'):
        require(len(datasets[key]) >= 50, f'{key}: review coverage loss')
    return dict(period=period, **meta, **datasets)


def fingerprint(cut):
    # Object IDs are only keys inside one layer of one edition. Retain the
    # multiplicity of identical observations, including repeated voltage levels.
    return sha(encode({k: sorted(encode({a: v for a, v in row.items() if a != 'id'})
                                 for row in cut[k]) for k in FIELDS}).encode())


def validate_next(previous, cut):
    if previous:
        require(previous['period'] < cut['period'], 'Earlier or revised period. Review source before import.')
        for key in FIELDS:
            require(len(cut[key]) >= len(previous[key]) * 0.9, f'{key}: review unexpected drop')
            if cut[key]:
                require(cut['sources'][key]['edited'] > previous['sources'][key]['edited'],
                        f'{key}: source not yet refreshed')


def archive(folder, previous):
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        sources = dict(zip(SERVICES, pool.map(lambda k: download(k, folder), SERVICES)))
    # Reject a refresh during the download, even if row counts still match.
    def check_version(src):
        url = src['url'].split('/query?')[0]
        require(fetch(url)[0]['editingInfo']['dataLastEditDate'] == src['edited'], 'Layer changed during import')
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        list(pool.map(check_version, sources.values()))
    meta = dict(retrieved=dt.datetime.now(dt.timezone.utc).date().isoformat(), sources=sources)
    (folder / 'manifest.json').write_text(json.dumps(meta, indent=2, ensure_ascii=False) + '\n')
    cut = read_cut(folder)
    if previous and previous['period'] == cut['period'] and fingerprint(previous) == fingerprint(cut):
        return None
    validate_next(previous, cut)
    return cut


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    ARCHIVE.mkdir(exist_ok=True, parents=True)
    history = []
    for path in sorted(ARCHIVE.glob('????-??')):
        cut = read_cut(path)
        require(cut['period'] == path.name, 'Bad archive path')
        validate_next(history[-1] if history else None, cut)
        history.append(cut)
    if args.check:
        require(history and HISTORY.read_text() == encode(history) + '\n', 'Published series differs from archive')
    else:
        with tempfile.TemporaryDirectory(dir=ARCHIVE) as tmp:
            folder = Path(tmp) / 'new'
            folder.mkdir()
            cut = archive(folder, history[-1] if history else None)
            if cut:
                folder.rename(ARCHIVE / cut['period'])
                history.append(cut)
        HISTORY.parent.mkdir(exist_ok=True, parents=True)
        stage = HISTORY.with_suffix('.tmp')
        stage.write_text(encode(history) + '\n')
        stage.replace(HISTORY)
    print([(c['period'], {k: len(c[k]) for k in FIELDS}) for c in history])


if __name__ == '__main__':
    main()

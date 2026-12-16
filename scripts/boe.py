"""Incremental, title-only BOE watch for electrical projects in Álava.

Usage: python scripts/boe.py [--since 2026-08-01] [--until YYYY-MM-DD] [--cache DIR]
Matches are leads. Never advance project status automatically.
"""
import argparse
import concurrent.futures
import datetime as dt
import hashlib
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from zoneinfo import ZoneInfo

OUT = Path(__file__).resolve().parents[1] / 'dist/observatorio/boe.json'
BASE = 'https://www.boe.es/datosabiertos/api/boe/sumario/'
PLACE = r'\b(alava|araba|vitoria.gasteiz|gasteiz|jundiz|puentelarra|ekienea|azazeta|amurrio|llodio|laudio|oyon.oion|barrundia|lantaron|aram[a]io|arminon|ribera baja|elgea)\b'
POWER = r'\b(fotovoltaic\w*|eolic\w*|electri\w+|subestaci\w+|autoconsumo|evacuacion|almacenamiento de energia|[0-9]+\s*k[vw]|[0-9]+\s*mw)\b'


def matches(title):
    clean = ''.join(c for c in unicodedata.normalize('NFD', title.lower()) if not unicodedata.combining(c))
    return bool(re.search(PLACE, clean) and re.search(POWER, clean))


def items(obj):
    if isinstance(obj, dict):
        if 'identificador' in obj and 'titulo' in obj:
            yield obj
        else:
            for v in obj.values():
                yield from items(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from items(v)


def query(day, cache):
    slug = day.strftime('%Y%m%d')
    path = cache / ('boe' + slug) if cache else None
    if path and path.is_file() and path.stat().st_size:
        raw = path.read_bytes()
    else:
        response = subprocess.check_output(['curl', '--max-time', '65', '--retry', '2', '-sSL',
                                            '-H', 'Accept: application/json', '-w', '%{http_code}', BASE + slug])
        raw, status = response[:-3], response[-3:]
        if status == b'404':
            return None
        if status != b'200':
            raise ValueError(f'{slug}: HTTP {status}')
    summary = json.loads(raw)['data']['sumario']
    if summary['metadatos']['fecha_publicacion'] != slug:
        raise ValueError(slug)
    records = list(items(summary['diario']))
    if not records:
        raise ValueError('Empty bulletin ' + slug)
    if path:
        path.write_bytes(raw)
    hits = []
    for r in records:
        if matches(r['titulo']) and re.fullmatch('BOE-[AB]-[0-9]{4}-[0-9]+', r['identificador']):
            hits.append(dict(id=r['identificador'], date=day.isoformat(), title=r['titulo']))
    return dict(sha256=hashlib.sha256(raw).hexdigest(), count=len(records), hits=hits)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--since', type=dt.date.fromisoformat)
    parser.add_argument('--until', type=dt.date.fromisoformat, default=dt.datetime.now(ZoneInfo('Europe/Madrid')).date())
    parser.add_argument('--cache', type=Path)
    opts = parser.parse_args()
    if opts.cache:
        opts.cache.mkdir(exist_ok=True, parents=True)
    state = json.loads(OUT.read_text()) if OUT.exists() else {'base': BASE, 'issues': {}}
    issues = state['issues']
    start = opts.since or (dt.date.fromisoformat(max(issues)) - dt.timedelta(days=7) if issues else dt.date(2026, 8, 1))
    dates = [start + dt.timedelta(days=i) for i in range((opts.until - start).days + 1)]
    # Only the published issues are counted. A 404 is not a negative match.
    missing = [d for d in dates if d.isoformat() not in issues and d.weekday() != 6]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        for day, issue in zip(missing, pool.map(lambda d: query(d, opts.cache), missing)):
            if issue:
                issues[day.isoformat()] = issue
    if not issues or (opts.until - dt.date.fromisoformat(max(issues))).days > 3:
        raise ValueError('Stale BOE coverage')
    stage = OUT.with_suffix('.tmp')
    stage.write_text(json.dumps(state, sort_keys=True, ensure_ascii=False, indent=2) + '\n')
    stage.replace(OUT)
    print(len(issues), 'issues,', sum(len(x['hits']) for x in issues.values()), 'matches')


if __name__ == '__main__':
    main()

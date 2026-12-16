"""Detect REE source-document changes without treating a new file as an access grant."""
import concurrent.futures
import datetime as dt
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
from urllib.parse import urljoin, urlsplit

OUT = Path(__file__).resolve().parents[1] / 'dist/observatorio/ree.json'
BASE = 'https://www.ree.es/es/clientes/'
PAGES = {
    'demand': BASE + 'consumidor/acceso-conexion/conoce-la-capacidad-de-acceso',
    'generation': BASE + 'generador/acceso-conexion/conoce-la-capacidad-de-acceso',
    'requests': BASE + 'consumidor/acceso-conexion/conoce-el-estado-de-las-solicitudes',
}


class Documents(HTMLParser):
    def __init__(self, base):
        super().__init__()
        self.base = base
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag != 'a':
            return
        target = urljoin(self.base, dict(attrs).get('href') or '')
        parsed = urlsplit(target)
        if parsed.scheme != 'https' or parsed.netloc != 'www.ree.es':
            return
        if parsed.path.lower().endswith(('.xlsx', '.xls', '.pdf', '.csv', '.zip', '.ods')):
            self.links.add(target.split('#')[0])


def scan(key):
    url = PAGES[key]
    raw = subprocess.check_output(['curl', '-fsSL', '--max-time', '60', '--retry', '2', url])
    parser = Documents(url)
    parser.feed(raw.decode('utf-8'))
    if not parser.links:
        raise ValueError(f'No documents found. Review {url}')
    return dict(url=url, links=sorted(parser.links), sha256=hashlib.sha256(raw).hexdigest())


def main():
    history = json.loads(OUT.read_text()) if OUT.exists() else []
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        pages = dict(zip(PAGES, pool.map(scan, PAGES)))
    last = history[-1]['pages'] if history else {}
    if any(pages[key]['links'] != last.get(key, {}).get('links') for key in pages):
        history.append(dict(date=dt.datetime.now(dt.timezone.utc).date().isoformat(), pages=pages))
        stage = OUT.with_suffix('.tmp')
        stage.write_text(json.dumps(history, ensure_ascii=False, indent=2) + '\n')
        stage.replace(OUT)
    print(history[-1]['date'], {k: len(v['links']) for k, v in pages.items()})


if __name__ == '__main__':
    main()

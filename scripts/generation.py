"""Generate MITECO technology breakdown. Usage:
python scripts/generation.py /tmp/grid6-cache dist/geo/generation.json

Distinct from REE output in balance.json. Do not mix series or add totals.
The MITECO worksheets include hidden decimal precision in GWh.
"""
import json
from pathlib import Path
import subprocess
import sys
import unicodedata as ud
from xml.etree import ElementTree as ET
from zipfile import ZipFile

cache, output = map(Path, sys.argv[1:3])
cache.mkdir(exist_ok=True, parents=True)
DOCS = "https://www.miteco.gob.es/content/dam/miteco/es/energia/files-1/balances/Publicaciones/Documents/"
URL = {
    2022:'estad%C3%ADsticas-el%C3%A9ctricas-anuales-2022/Generaci%C3%B3n%20El%C3%A9ctrica%202022.ods',
    2023:'ele_2023/Generaci%C3%B3n%20el%C3%A9ctrica%202023_V0.ods',
    2024:'ele_2024/Generaci%C3%B3n%20el%C3%A9ctrica%202024_V0.ods',
    2025:'ele-2025/Generaci%C3%B3n%20el%C3%A9ctrica%202025_V0.ods',
}
def fetch(url, name):
    path = cache / name
    if not path.exists():
        temp = path.with_suffix('.part')
        subprocess.run(['curl','-fsSL','--max-time','90','--retry','2',url,'-o',str(temp)],check=True)
        temp.rename(path)
    return ET.fromstring(ZipFile(path).read('content.xml')).findall('.//{*}table')
def normalize(label):
    return ud.normalize('NFKD',label.upper()).encode('ascii','ignore').decode().strip()
def numeric(c):
    return float(c.attrib['{urn:oasis:names:tc:opendocument:xmlns:office:1.0}value'])
tech = {'TOTAL':'total','EOLICA':'wind','SOLAR FOTOVOLTAICA':'solar','COGENERACION':'chp','HIDRAULICA':'hydro','COMBUSTIBLES':'fuel'}
stats=[]
for year, path in URL.items():
    sheets=fetch(DOCS+path,'gen'+str(year)+'.ods')
    target=next(t for t in sheets if normalize(t.attrib['{urn:oasis:names:tc:opendocument:xmlns:table:1.0}name'])=='ARABA-ALAVA')
    summary={'year':year,'url':DOCS+path,'gross':{},'net':{}}
    for r in target.findall('.//{*}table-row'):
        if len(r)<3:continue
        label=normalize(''.join(r[0].itertext()))
        if label not in tech:continue
        for i,col in enumerate(('gross','net'),1):
            summary[col][tech[label]]=round(numeric(r[i]),5)
    for col in ('gross','net'):
        v=summary[col]
        assert len(v)==6 and abs(sum(v.values())-2*v['total']) < .0001
    stats.append(summary)
cost='ele-2025/Precios%20electricidad%202025_.ods'
rates=fetch(DOCS+cost,'cost2025.ods')[2]
assert 'NO DOMESTICOS 2025' in normalize(''.join(rates.itertext()))
rows=rates.findall('.//{*}table-row')
prices=[]
for i, mwh in enumerate((0,20,500,2000,20000,70000,150000)):
    row=rows[i+4]
    band=''.join(row[0].itertext())
    assert band=='I'+chr(65+i)
    prices.append(dict(band=band,minMWh=mwh,eurPerMWh=round(float(''.join(row[3].itertext()).replace(',','.'))*1000,2)))
result=dict(asOf='2026-12-14',source='MITECO · Estadísticas eléctricas anuales',territory='Araba/Álava',unit='GWh',years=stats,
 prices=dict(year=2025,scope='España · Consumidores no domésticos · Precio excluidos todos los impuestos · Referencia estadística',url=DOCS+cost,bands=prices))
output.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')

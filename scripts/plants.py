"""Generate selected electricity production records for ArabaLur from public datasets.

python scripts/plants.py /tmp/generation-cache dist/geo/plants.json
Requires Python >=3.10, openpyxl, curl and pdftotext (poppler-utils).
Review the rollup when replacing the 2026-01-27 ELECTRA export. The cache is external.
Only selected in-service or documented registered generating phases are included.
This selection is not a census or evidence of current production or access.
"""
from pathlib import Path
import json
import subprocess
import sys
import datetime
import hashlib
from openpyxl import load_workbook

src = 'https://datos.gob.es/es/catalogo/e05068001-registro-de-productores-de-energia-electrica'
url = 'https://energia.serviciosmin.gob.es/Electra/descargarExcelProduccion.aspx'
pts = 'https://www.euskadi.eus/contenidos/informacion/proceso_elaboracion_ptsere/es_def/adjuntos/DEFINITIVA-DOC-I-MEMORIA.pdf'
ekiola = 'https://www.eve.eus/proyectos-energeticos/renovables-redes/comunidades-energeticas/'
eba = 'https://www.euskadi.eus/contenidos/documentacion/parque_eolico_badaia/es_doc/adjuntos/EIA264-2025-03-28-Badaia-PVA-2024.pdf#page=6'
eel = 'https://www.euskadi.eus/contenidos/documentacion/seguimiento_elgea_urkilla/es_doc/adjuntos/EIA220-2024-10-07-PVA-anual-2023-PEolico-Elgea-Urkila.pdf#page=5'
ebro = 'https://www.ingurumena.ejgv.euskadi.eus/ac84aBuscadorWar/fichero/descargarFichero?ficheroid015=1106690#page=13'
suso = 'https://www.idae.es/sites/default/files/documentos/publicaciones_idae/IDAE_Memoria%20Anual%202019.pdf#page=71'
battery = dict(mw=5, mwh=5, url='https://www.iberdrolaespana.com/sostenibilidad/almacenamiento-energia/baterias-almacenamiento',
               planUrl='https://www.iberdrolaespana.com/sala-comunicacion/noticias/detalle/210527_np_01_parque_elgea_urkilla')

def prepare(cache, name, url):
    dest = cache / name
    if not dest.exists():
        subprocess.run(['curl', '-fsSL', '--retry', '2', url, '-o', str(dest)+'.tmp'], check=True)
        Path(str(dest)+'.tmp').replace(dest)
    return dest

def wind_data(p):
    # Table 24, page 130. Preserve years in ascending order, omit dashes (missing).
    txt = subprocess.check_output(['pdftotext','-layout','-f','130','-l','130',str(p),'-'],text=True)
    data = {n: [] for n in ('Elgea','Urkilla','Badaia')}
    assert 'Tabla 24.' in txt
    for line in txt.splitlines():
        bits = line.split()
        if len(bits)!=5 or not bits[0].isdigit() or not 2000<=int(bits[0])<=2021:
            continue
        for col, n in [(1,'Elgea'),(2,'Urkilla'),(4,'Badaia')]:
            if bits[col]!='-':
                data[n].append(dict(year=int(bits[0]),mwh=int(bits[col].replace('.','')),url=pts+'#page=130'))
    for n,start in [('Elgea',2000),('Urkilla',2003),('Badaia',2005)]:
        assert [x['year'] for x in data[n]] == list(range(start,2022))
    # Elgea's published aggregate differs by 1 MWh from its rounded yearly rows.
    # Preserve the table's individual rows and do not back-adjust to a sum.
    for n, total in [('Elgea',1727116),('Urkilla',1634924),('Badaia',1466308)]:
        assert abs(sum(v['mwh'] for v in data[n])-total)<=1
    return data

def date(x):
    return datetime.datetime.strptime(x[:10],'%d/%m/%Y').date().isoformat() if x else None

def main(cache,out):
    cache.mkdir(parents=True,exist_ok=True)
    xlsx = prepare(cache,'raw.xlsx',url)
    pdf = prepare(cache,'pts.pdf',pts)
    wind = wind_data(pdf)
    wb=load_workbook(xlsx,read_only=True)
    it=wb['Fases'].values
    assert next(it)[:6] == ('INSTALACION','POTENCIANETA','POTENCIABRUTA','FECHAPUESTASERVICIO','FECHAALTAINSTALACION','FECHABAJA')
    rows=[r for r in it if r[-1]=='País Vasco' and r[4] and not r[5]]
    wb.close()
    plants=[]
    def add(tech,name,town,keys,annual=None,shared=False,ref=None,first=None,**extra):
        # Ordinaries with absent registry numbers are matched by exact unit name.
        matches = [r for r in rows if (r[9] or r[0]) in keys]
        assert len(matches)==len(keys) and sorted(r[9] or r[0] for r in matches)==sorted(keys),name
        assert all(r[1] and float(r[1].replace(',','.'))>0 for r in matches)
        # Net capacity in kW, switched to MW. No addition of storage or gross power.
        mw=round(sum(float(r[1].replace(',','.')) for r in matches)/1000,7)
        phase=[dict(name=r[0],registered=date(r[4]),service=date(r[3]),mw=round(float(r[1].replace(',','.'))/1000,7)) for r in matches]
        year=first or min(int(z['service'][:4]) for z in phase if z['service'])
        plants.append(dict(name=name,town=town,tech=tech,mw=mw,year=year,
                           ids=sorted(set(keys)),annual=annual or [],shared=shared,
                           phases=phase,ref=ref or src,**extra))
    add('wind','Badaia','Kuartango · Iruña Oka / Iruña de Oca',['R.E. 01/32'],wind['Badaia'],ref=eba)
    add('wind','Elgea','Barrundia · Gipuzkoa',['RE-01/18-RE-20/69'],wind['Elgea'],True,eel,2000)
    # Only phase 1 is wind. The subsequent storage is referenced separately from the developer.
    add('wind','Urkilla','Barrundia · Donemiliaga / San Millán · Gipuzkoa',['RE-01/36 Y RE 20/85'],wind['Urkilla'],True,eel,2003,battery=battery)
    ekian=[dict(year=2021,mwh=35800,url='https://www.eve.eus/assets/media/Informe-anual-2021.pdf#page=25'),
           dict(year=2022,mwh=34300,url='https://www.eve.eus/assets/media/EVE-Informe-anual-2022.pdf#page=21'),
           dict(year=2023,mwh=29600,url='https://www.eve.eus/assets/media/EVE-Informe-anual-2023.pdf#page=26'),
           dict(year=2024,mwh=35000,url='https://www.eve.eus/assets/media/EVE-Informe-anual-2024.pdf#page=22')]
    add('solar','Ekian · Arasur 1 + 2','Ribera Baja / Erribera Beitia',['01/94','01/95'],ekian,ref=ekian[-1]['url'])
    add('solar','Ekiola · Mendialdea','Arraia-Maeztu',['01/101','01/101'],ref=ekiola)
    add('solar','Ekiola · Lautada','Agurain / Salvatierra',['01/105'],ref=ekiola)
    add('solar','Ekiola · Gorbeialdea','Zigoitia',['01/106'],ref=ekiola)
    add('solar','FV Agurain-Salvatierra','Agurain / Salvatierra',['01/96'])
    add('solar','FV Llodio','Laudio / Llodio',['RE-PE.01/15'])
    add('solar','FV Vitoria','Vitoria-Gasteiz',['RE-PE.01/20'])
    add('hydro','Sobrón','Lantarón',['SOBRON 1','SOBRON 2'],ref=ebro)
    add('hydro','Salto de Labastida','Labastida / Bastida',['RE-01/16'],ref=ebro)
    add('hydro','Elciego','Elciego',['RE-01/18'],ref=ebro)
    add('hydro','Antoñana','Campezo / Kanpezu',['ANTOÑANA 1','ANTOÑANA 2'],ref='https://www.chebro.es/documents/20121/1383867/ALT_RH_DHE_2022_Ap09-EGA%26Anx01_Ed02_.pdf/5d943e0e-38ae-39ab-5a5a-728fa8a8b0e6?t=1700737576606#page=14')
    add('hydro','Berganzo','Zambrana',['R.E. 01/70'],ref='https://www.chebro.es/documents/20121/3890110/16%2BRi%CC%81o%2BInglares.pdf/473f524b-4da5-d786-6d56-c8f28008ce91?t=1783415936781#page=4')
    add('hydro','Molino de Suso','Labastida / Bastida',['REPE 01/23'],ref=suso,first=2002)
    # Registry date is used for an undated commissioning, not as evidence of output.
    boe='https://www.boe.es/eli/es/res/2004/09/07/%281%29/dof/spa/pdf#page=5'
    add('chp','Energyworks · Michelin','Vitoria-Gasteiz',['RE-PE-01/25'],first=2002,
        ref='https://prtr-es.miteco.gob.es/informes/fichacomplejo.aspx?Id_Complejo=5465')
    add('chp','Gequisa','Lantarón',['RE-PE.01/04'],ref=boe)
    add('chp','Coalsema','Berantevilla',['RE-PE.01/12'],ref=boe)
    add('chp','Salinera Añana','Añana',['RE 01/21'],ref='https://www.irekia.euskadi.eus/api/politicians/854/cv?locale=es')
    add('chp','Biogardelegui','Vitoria-Gasteiz',['REPE 01/22'],first=2002,
        ref='https://www.vitoria-gasteiz.org/http/wb021/contenidosEstaticos/adjuntos/es/59/29/55929.pdf#page=8')
    add('chp','Cogener Álava · BAKH','Vitoria-Gasteiz',['RE 01/84'])
    add('solar','FV Billares SAM','Álava',['01/97'])
    cut=max(date(r[7]) for r in rows)
    result=dict(source='MITECO · ELECTRA',url=src,download=url,date=cut,
                sha256=hashlib.sha256(xlsx.read_bytes()).hexdigest(),plants=plants)
    out.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    print(cut,len(plants),sum(len(s['annual']) for s in plants),[(r['name'],r['mw']) for r in plants])
if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))

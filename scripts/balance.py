"""Build the electricity context of ArabaLur from audited, published tables.
Usage: python scripts/balance.py /tmp/grid6-cache dist/geo/balance.json
Use an empty cache to refresh after checking new metadata and updating date.
Annual REE data transcribed from 'País Vasco', pages 2 and 4 (2023-2025).
Never convert a regional share of *final* demand using a generation-bus total.
"""
import json
from html import unescape
import re
import subprocess
from pathlib import Path
import sys


cache, output = map(Path, sys.argv[1:3])
cache.mkdir(exist_ok=True, parents=True)
years = list(range(2008, 2025))
sources = {
    'total':'https://www.euskadi.eus/web01-a2berrik/es/contenidos/estadistica/udalmap_indicador_159/es_def/adjuntos/indicator.shtml',
    'industry':'https://opendata.euskadi.eus/webopd00-dataset/es/contenidos/estadistica/udalmap_indicador_161/es_def/adjuntos/indicator.shtml',
    'other':'https://www.euskadi.eus/web01-a2publi/es/contenidos/estadistica/udalmap_indicador_160/es_def/adjuntos/indicator.shtml',
    'population':'https://www.euskadi.eus/web01-a2ogazer/es/contenidos/estadistica/udalmap_indicador_162/es_def/adjuntos/indicator.shtml',
    'method':'https://www.euskadi.eus/web01-apudalma/es/t64amVisorWar/t64aservlet/t64aReportServlet?code=159&language=0&municode=&pdf=2&reporttype=0',
    'methodOther':'https://www.euskadi.eus/web01-apudalma/es/t64amVisorWar/t64aservlet/t64aReportServlet?code=160&language=0&municode=&pdf=2&reporttype=0',
    'ree':'https://www.ree.es/es/datos/publicaciones/folletos-sistema-electrico-ccaa',
}
generation = []
for year, total, wind, solar, share, src in [
    (2023,585,204,47,16.6,'2024/07/downloadable/Pais_Vasco.pdf'),
    (2024,638,184,54,16.5,'2025/07/downloadable/Pa%C3%ADs%20Vasco.pdf'),
    (2025,604,202,51,16.7,'2026/07/downloadable/folleto-pais-vasco-digital.pdf'),
]:
    generation.append(dict(year=year,total=total,wind=wind,solar=solar,other=total-wind-solar,share=share,
                           url='https://www.ree.es/sites/default/files/publication/'+src))
def table(key):
    path = cache / (key+'.html')
    if not path.exists():
        temp = path.with_suffix('.part')
        subprocess.run(['curl','-fsSL','--max-time','90','--retry','2',sources[key],'-o',str(temp)],check=True)
        temp.rename(path)
    try:
        text=path.read_text('utf8')
    except UnicodeDecodeError:
        text=path.read_text('latin1')
    header = list(map(int,re.findall(r'<th\s+id="entidad_cod">(\d{4})',text)))
    assert header[:2] in ([2024,2023],[2025,2024]),header
    area={}
    for row in re.findall('<tr>(.*?)</tr>',text,re.S):
        cells = [unescape(s.strip()) for s in re.findall(r'<td[^>]*>([^<]+)</td>',row)]
        if not cells: continue
        if cells[0]=='Araba/Álava':
            code,name='01',cells.pop(0)
            period=header
        elif re.fullmatch('01[0-9]{3}',cells[0]):
            code,name=cells[:2]
            cells=cells[2:]
            period=list(map(int,re.findall('header="year_([0-9]{4})"',row)))
        else:continue
        assert len(cells)==len(period)
        annual={year:float(v.replace('.','').replace(',','.')) for year,v in zip(period,cells)}
        area[code]=(name,[annual[y] for y in years])
    assert len(area)==58,len(area)
    return area
t,o,p,ind=(table(k) for k in ('total','other','population','industry'))
areas=[]
regions=[]
for code,(name,total) in t.items():
    assert name==p[code][0]==o[code][0],(code,name,p[code][0],o[code][0])
    other=o[code][1]
    population=list(map(int,p[code][1]))
    assert name==ind[code][0]
    industry=ind[code][1]
    assert min(industry)>=0
    assert min(total)>0 and min(population)>0 and min(other)>0
    def gwh(values):
        return [round(v*n/1e6,5) if v is not None else None for v,n in zip(values,population)]
    dest=regions if code.endswith('00') else areas
    dest.append(dict(code=code,name=name,total=total,other=other,industry=industry,population=population,
                     gwh=gwh(total),industryGWh=gwh(industry)))
assert len(areas)==52 and len(regions)==6 and areas[0]['code']=='01'
for j,y in enumerate(years):
    assert sum(a['population'][j] for a in areas[1:])==areas[0]['population'][j]
    assert abs(sum(a['gwh'][j] for a in areas[1:]) / areas[0]['gwh'][j] - 1) < 0.002
result=dict(asOf='2026-12-20',sources=sources,years=years,generation=generation,areas=areas,regions=regions,
   metadata={
        'areas':'Gobierno Vasco, Udalmap 159, 160 y 161. Electricidad facturada por Iberdrola en kWh por habitante y año. Other es no industrial. Industry procede de la serie sectorial 161. Los tres indicadores pueden no ser aditivos.',
        'gwh':'Estimación GWh/año a partir de las tasas y la población de Udalmap 162. No representa consumos medidos de subestaciones, polígonos o empresas.',
        'generation':'Red Eléctrica, El sistema eléctrico en País Vasco, páginas 2 y 4. Generación anual de Álava en GWh. Share indica porcentaje de la demanda final de Euskadi atribuida a Álava.'})
output.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')

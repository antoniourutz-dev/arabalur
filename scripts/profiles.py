"""Generate C.A. de Euskadi, REData monthly shapes. Usage:
python scripts/profiles.py /tmp/grid6-cache dist/geo/profiles.json

Use 2023/24 demand as an estimated monthly proxy for the annual invoiced
electricity in Udalmap. 2025 demand rejected due to abnormal October coverage.
Only as scale factors. These are NOT hourly or provincial observations.
"""
import json
from pathlib import Path
import subprocess
import sys
cache,output=map(Path,sys.argv[1:3])
cache.mkdir(exist_ok=True,parents=True)
def shape(year,key,variables):
    url=(f'https://apidatos.ree.es/es/datos/{key}?start_date={year}-01-01T00:00&end_date={year}-12-31T23:59'
         '&time_trunc=month&geo_trunc=electric_system&geo_limit=ccaa&geo_ids=10')
    path=cache/(key.split('/')[-1]+f'-{year}.json')
    if not path.exists():
        subprocess.run(['curl','-fsSL','--max-time','90','--retry','2',url,'-o',str(path)],check=True)
    data=json.loads(path.read_text())
    out=dict(year=year,url=url)
    for title,label in variables.items():
        vals=next(r['attributes']['values'] for r in data['included'] if r['type']==title)
        assert [v['datetime'][:7] for v in vals]==[f'{year}-{m:02}' for m in range(1,13)]
        amounts=[v['value'] for v in vals]
        assert min(amounts)>0
        out[label]=[round(v/sum(amounts),9) for v in amounts]
    return out
demand={y:shape(y,'demanda/evolucion',{'Demanda':'total'}) for y in (2023,2024)}
gen={y:shape(y,'generacion/estructura-generacion',{'Hidráulica':'hydro','Cogeneración':'chp','Eólica':'wind','Solar fotovoltaica':'solar','Generación total':'total'}) for y in (2023,2024,2025)}
for row in demand.values():
    assert all(.06<w<.10 for w in row['total'])
for row in [*demand.values(),*gen.values()]:
    for key, series in row.items():
        if isinstance(series,list):
            assert len(series)==12 and abs(sum(series)-1)<1e-7
output.write_text(json.dumps(dict(asOf='2026-12-14',source='Red Eléctrica, REData · Euskadi',unit='Fracción mensual del total anual en la comunidad autónoma',demand=demand,generation=gen),ensure_ascii=False,separators=(',',':'))+'\n')

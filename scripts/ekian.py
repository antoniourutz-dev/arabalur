"""Model the hourly shape of Ekian's published annual output in 2021–23.

python scripts/ekian.py /tmp/generation-cache dist/geo
Python 3.10+ and curl. Needs plants.json in output directory.

Hypothetical fixed south-facing array, 30° slope, 14% system losses, PVGIS
SARAH-3 c-Si. Installed capacity 24 MW. Coordinates from the approximate park
centre (© OpenStreetMap contributors). The shape is rescaled within each year
to fit EVE's published total, applying a 24 MW cap. No actual hourly readings,
curtailments or outage data. Finite resolution, weather estimates and a fixed
design assumption limit accuracy. Never interpret this as available capacity.

The value from SARAH at hh:10 UTC is treated as representative of that clock
hour. hourlyKW is the mean kW estimate for each UTC hour of the year.
monthHourMW and hourMW average the values seen in the corresponding civil
clock hour (Europe/Madrid). DST skips/duplicates are handled as observed hours.
The last UTC hour maps to Jan 1 of the following year, and contributes zero PV.
"""
import json
import subprocess
import datetime as dt
from pathlib import Path
from zoneinfo import ZoneInfo
import sys
import math

PV_URL='https://re.jrc.ec.europa.eu/api/v5_3/seriescalc?lat=42.7046&lon=-2.8929&startyear=2021&endyear=2023&pvcalculation=1&peakpower=1&loss=14&angle=30&aspect=0&raddatabase=PVGIS-SARAH3&outputformat=json'
TZ=ZoneInfo('Europe/Madrid')
HOUR=dt.timedelta(hours=1)
YEARS=[2021,2022,2023]

def shaped_kw(raw, target_kwh, bound):
    assert len(raw)==8760 and all(math.isfinite(x) and x>=0 for x in raw)
    assert 0<target_kwh<bound*sum(x>0 for x in raw)
    low=0.
    high=bound/min(x for x in raw if x)
    for _ in range(64):
        scale=(high+low)/2
        if sum(min(scale*x,bound) for x in raw)<target_kwh:
            low=scale
        else:
            high=scale
    scaled=[min(low*x,bound) for x in raw]
    result=list(map(math.floor,scaled))
    # Largest remainders retain the precise annual integer kWh target.
    remain=target_kwh-sum(result)
    order=sorted(range(len(raw)),key=lambda i: scaled[i]-result[i],reverse=True)
    for i in order[:remain]:
        result[i]+=1
    assert sum(result)==target_kwh and max(result)<=bound
    assert all(v>=0 and (x>0 or v==0) for x,v in zip(raw,result))
    return result

def profile(rows,annual,bound):
    y=annual['year']
    first=dt.datetime(y,1,1,0,10,tzinfo=dt.timezone.utc)
    assert len(rows)==8760
    times=[first+i*HOUR for i in range(len(rows))]
    assert all(t.strftime('%Y%m%d:%H%M')==r['time'] for t,r in zip(times,rows))
    kw=shaped_kw([r['P'] for r in rows],annual['mwh']*1000,bound)
    bins=[[[] for h in range(24)] for m in range(12)]
    for t,p in zip(times,kw):
        local=t.astimezone(TZ)
        bins[local.month-1][local.hour].append(p)
    def mw(bucket):
        return round(sum(bucket)/(1000*len(bucket)),6)
    matrix=[[mw(b) for b in month] for month in bins]
    hourly=[mw([v for m in bins for v in m[h]]) for h in range(24)]
    monthly=[sum(sum(b) for b in month)/1000 for month in bins]
    assert abs(sum(monthly)-annual['mwh'])<.000001
    assert abs(sum(hourly)*365-annual['mwh'])<.01
    print(y,annual['mwh'], 'MWh, peak',max(kw),'kW, noon',hourly[12],'MW')
    return dict(year=y,totalMWh=annual['mwh'],url=annual['url'],hourlyKW=kw,
                monthHourMW=matrix,monthMWh=monthly,hourMW=hourly)

def main(cache,out):
    cache.mkdir(exist_ok=True,parents=True)
    data=cache/'pvdata.json'
    if not data.exists():
        subprocess.run(['curl','-fsSL','--retry','2',PV_URL,'-o',str(data)+'.tmp'],check=True)
        Path(str(data)+'.tmp').replace(data)
    pv=json.loads(data.read_text())
    rows=pv['outputs']['hourly']
    assert len(rows)==len(YEARS)*8760
    plant=next(p for p in json.loads((out/'plants.json').read_text(encoding='utf-8'))['plants'] if p['name'].startswith('Ekian'))
    annual={a['year']:a for a in plant['annual']}
    cap=round(plant['mw']*1000)
    assert cap==24000
    years={y:profile(rows[i*8760:(i+1)*8760],annual[y],cap) for i,y in enumerate(YEARS)}
    result=dict(name=plant['name'],url=PV_URL,source='JRC PVGIS 5.3 · SARAH-3 + EVE',
                osm='https://www.openstreetmap.org/relation/18462562',zone='Europe/Madrid',
                inputs=pv['inputs'],years=years)
    (out/'ekian.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))

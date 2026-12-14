"""Spain load and generation profiles for temporal apportionment, not local measurements.
python scripts/hourly.py /tmp/ree6 dist/geo
Data: Energy-Charts.info / Fraunhofer ISE, CC BY 4.0. Converted to hourly weights,
one block per calendar year. Use loads only where we have a local annual billing basis.
"""
import json,sys,calendar,datetime as dt,struct,subprocess
from zoneinfo import ZoneInfo
from pathlib import Path
src,out=map(Path,sys.argv[1:]);src.mkdir(exist_ok=True,parents=True)
index={}
zone=ZoneInfo('Europe/Madrid')
for year in [2023,2024,2025]:
    path=src/f'es{year}.json'
    url=f'https://api.energy-charts.info/public_power?country=es&start={year}-01-01&end={year}-12-31'
    if not path.exists():
        subprocess.run(['curl','-fsSL','--max-time','120',url,'-o',str(path)],check=True)
    data=json.loads(path.read_text())
    stamps=data['unix_seconds']
    n=(365+calendar.isleap(year))*24
    assert len(stamps)==n*4 and all(b-a==900 for a,b in zip(stamps,stamps[1:]))
    assert stamps[0]==dt.datetime(year,1,1,tzinfo=zone).timestamp()
    index[year]=dict(start=stamps[0],url=url,missing={},n=n)
    with open(out/f'weight-{year}.bin','wb') as f:
        for name in ['Wind onshore','Solar','Hydro Run-of-River']+(['Load'] if year<2025 else []):
            points=next(x['data'] for x in data['production_types'] if x['name']==name)
            missing=[i for i,x in enumerate(points) if x is None]
            index[year]['missing'][name]=len(missing)
            assert len(missing)<=5 and min(x for x in points if x!=None)>=0
            for i in missing:
                alt=i-672 if i>=672 else i+672
                points[i]=points[alt]
            hourly=[sum(points[i:i+4])/4 for i in range(0,n*4,4)]
            s=sum(hourly)
            assert s>0
            f.write(struct.pack('<%df'%n,*[x/s for x in hourly]))
(out/'weights.json').write_text(json.dumps(index)+'\n')

"""Cross-check JS results with GEOS + PROJ in ETRS89 / UTM 30N.
Run node scripts/test-visit.cjs /tmp/placements.json then
python scripts/check-fit.py /tmp/placements.json
"""
from shapely import Polygon
from shapely.geometry import shape
from shapely.ops import transform
from math import degrees, atan2, cos, sin, radians
from pyproj import Transformer, Geod
import sys, json
from pathlib import Path
src=Path(__file__).resolve().parents[1]/'dist/geo/listings.json'
rows={f['properties']['CODIGO_INTERNO']:shape(f['geometry']) for f in json.loads(src.read_text())['mapped']}
project=Transformer.from_crs(4326,25830,always_xy=True).transform
world=Geod(ellps='WGS84')
scenarios=json.load(open(sys.argv[1]))
bad=[]
for r in scenarios:
 g=rows[r['k']]
 west,south,east,north=g.bounds
 theta=radians(r['angle'])
 ring=[]
 for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)]:
  a=i*(r['w']/2+r['m'])
  b=j*(r['l']/2+r['m'])
  x=r['x']+a*cos(theta)-b*sin(theta)
  y=r['y']+a*sin(theta)+b*cos(theta)
  lon,lat,_=world.fwd((west+east)/2,(south+north)/2,degrees(atan2(x,-y)),(x*x+y*y)**.5)
  ring.append(project(lon,lat))
 geom=transform(project,g)
 if not geom.buffer(.01).covers(Polygon(ring)):bad.append(r['k'])
print(len(scenarios),'independent containment checks, failures:',bad)
assert not bad and len(scenarios)>0

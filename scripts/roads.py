"""Generate shield positions from actual transportation_name linework."""
from pathlib import Path
import math,json,mapbox_vector_tile as m
from shapely.geometry import shape
out=Path(__file__).resolve().parents[1]/'dist/base'
allref={}
for x in range(501,508):
 for y in range(374,380):
  tile=m.decode(Path(f'{x}_{y}.pbf').read_bytes(),default_options={"y_coord_down":True})
  for f in tile.get('transportation_name',{}).get('features',[]):
   r=f['properties'].get('ref')
   if not r or 'LineString' not in f['geometry']['type'] or r not in ['N-622','A-1','AP-1','AP-68','N-232','AP-8','N-240','A-12','A-10','A-8','A-68']:continue
   g=shape(f['geometry'])
   k=(r,x,y)
   if g.length>1850 and (k not in allref or allref[k].length<g.length):allref[k]=g
roads=[]
for (r,x,y),g in allref.items():
 p=g.interpolate(.5,normalized=True)
 lon=(x+p.x/4096)/1024*360-180
 lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+p.y/4096)/1024))))
 roads.append([round(lat,5),round(lon,5),r])
print(roads[:10])
(out/'roads.json').write_text(json.dumps(roads))

import os,math,json,requests,concurrent.futures as cf,time
from PIL import Image
from shapely.geometry import shape
from shapely.ops import transform
from pyproj import Transformer
from io import BytesIO
from pathlib import Path
out=str(Path(__file__).resolve().parents[1]/'dist')+'/'
def load(task):
 f,u=task
 if os.path.exists(f):return
 for _ in range(3):
  try:
   r=requests.get(u,timeout=30)
   if r.ok:
    if 'thumb' in f:
     im=Image.open(BytesIO(r.content))
     im.save(f,quality=84)
    else:open(f,'wb').write(r.content)
    return
  except Exception as e: print(e)
  time.sleep(1)
 print('error',f,u)
def pool(t,n=5):
 with cf.ThreadPoolExecutor(n) as p:list(p.map(load,t))
def base():
 url=json.load(open('ofm'))['tiles'][0]
 pool([(f'{x}_{y}.'+s,(url if s=='pbf' else 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png').format(x=x,y=y,z=10)) for x in range(500,509) for y in range(373,381) for s in ['pbf','png']])
def thumb():
 proj=Transformer.from_crs(4326,3857,always_xy=True).transform
 l=[];idx={}
 for ft in json.load(open('dataset'))['features']:
  geom=transform(proj,shape(ft['geometry']))
  a,b,c,d=geom.bounds
  size=max(162,max(c-a,d-b)*1.6)
  x=(a+c)/2;y=(b+d)/2
  bbox=','.join(str(round(v,2)) for v in [x-size/2,y-size/2,x+size/2,y+size/2])
  u='https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&SRS=EPSG:3857&BBOX='+bbox+'&WIDTH=384&HEIGHT=384&FORMAT=image/jpeg'
  l.append((out+'thumb/'+str(ft['id'])+'.webp',u))
  idx[ft['properties']['CODIGO_INTERNO']]=[ft['id'],*[round(q,3) for q in [x,y,size]]]
 json.dump(idx,open(out+'geo/thumb.json','w'))
 pool(l,4)
if __name__=='__main__':
 with cf.ThreadPoolExecutor(2) as p:list(p.map(lambda k:k(),[thumb,base]))

"""geoEuskadi WCS MDT 1m. python scripts/terrain.py /tmp/elevations """
import json,sys,math,io
import concurrent.futures as cf
from pathlib import Path
import numpy as np
import rasterio, rasterio.features
from shapely import transform
from shapely.geometry import shape
from pyproj import Transformer
import requests
out=Path(__file__).resolve().parents[1]/'dist'/'geo'
cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
geodir=out/'elev'
geodir.mkdir(exist_ok=True)
project=Transformer.from_crs(4326,25830,always_xy=True).transform
groups={}
for f in json.load(open(out/'listings.json'))['mapped']:
 p=f['properties']
 if p['Tipo_de_Inmueble']!='Parcela': continue
 groups.setdefault(p['Poligono_Industrial'],{})[p['CODIGO_INTERNO']]=transform(shape(f['geometry']),project,interleaved=False)
url='https://www.geo.euskadi.eus/WCS_KARTOGRAFIA'
typ='MDT_LIDAR_1M_EGUNERATUENA_MAS_ACTUALIZADA'
idx=json.load(open(out/'thumb.json'))
def run(k):
 areas=groups[k]
 b=[op(a) for op,a in zip([min,min,max,max],zip(*(g.bounds for g in areas.values())))]
 x,y,r,s=[math.floor(i)-4 for i in b[:2]]+[math.ceil(i)+4 for i in b[2:]]
 path=cache/f'{x}-{y}-{r}-{s}.tif'
 if not path.is_file():
  res=requests.get(url,params=dict(SERVICE='WCS',VERSION='1.0.0',REQUEST='GetCoverage',COVERAGE=typ,CRS='EPSG:25830',BBOX=f'{x},{y},{r},{s}',WIDTH=r-x,HEIGHT=s-y,FORMAT='GeoTIFF'),timeout=85)
  res.raise_for_status()
  if res.content[:2] not in [b'II',b'MM']:raise ValueError((k,res.content[:200]))
  path.write_bytes(res.content)
 data={}
 with rasterio.open(path) as src:
  assert src.crs.to_epsg()==25830 and src.width==r-x and src.height==s-y and np.allclose(src.bounds,[x,y,r,s],rtol=0,atol=.01)
  tile=src.read(1)
  for code,g in areas.items():
   left,bottom,right,top=g.bounds
   i=math.floor(left-x); j=math.floor(s-top); u=math.ceil(right-x); v=math.ceil(s-bottom)
   grid=tile[j:v,i:u].astype(float)
   mask=rasterio.features.geometry_mask([g],grid.shape,src.transform*rasterio.Affine.translation(i,j),invert=True)
   z=grid[mask]; yy,xx=np.where(mask)
   if not (len(z)>30 and np.min(z)>50 and np.max(z)<1600 and abs(len(z)/g.area-1)<.05):
    print('Check',code,len(z),z.min(),z.max(),g.area);continue
   plane=np.linalg.lstsq(np.c_[xx-xx.mean(),yy-yy.mean(),np.ones(len(z))],z,rcond=None)[0]
   slope=np.linalg.norm(plane[:2])*100
   mean=round(float(z.mean()),2)
   rel=np.rint((z-mean)*100).astype(int)
   assert abs(rel).max()<32760
   compact=np.full(grid.shape,-32768,dtype='<i2')
   compact[mask]=rel
   name=str(idx[code][0])
   compact.tofile(geodir/(name+'.bin'))
   # Retain exact centimetre frequencies for volume estimates without fetching imagery.
   h,c=np.unique(rel,return_counts=True)
   data[code]=dict(id=name,w=u-i,h=v-j,n=len(z),avg=mean,lo=round(float(z.min()),2),hi=round(float(z.max()),2),grade=round(float(slope),2),hist=[int(i) for t in zip(h,c) for i in t])
 print(k,len(data),flush=True)
 return data
def task(k):
 try:return run(k)
 except Exception as e: print('ERROR',k,e,flush=True);return {}
records={}
with cf.ThreadPoolExecutor(4) as ex:
 for data in ex.map(task,sorted(groups)):records.update(data)
print('DEM coverage',len(records))
if len(records)==99 or not (out/'terrain.json').exists():
 (out/'terrain.json').write_text(json.dumps(records,separators=(',',':'),ensure_ascii=False))


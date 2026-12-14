"""Build the regional basemap from OpenFreeMap/OpenStreetMap and AWS Terrain Tiles.
Run from the downloaded cache folder with paired {x}_{y}.pbf / {x}_{y}.png at z10.
"""
from pathlib import Path
import math, json, mapbox_vector_tile as mvt, numpy as np
from PIL import Image,ImageDraw,ImageFilter
from collections import defaultdict
out=Path(__file__).resolve().parents[1]/'dist/base'
N=768
def draw(key):
 d=mvt.decode(Path(key+'.pbf').read_bytes(),default_options={"y_coord_down":True})
 def group(k):return d.get(k,{}).get('features',[])
 def points(poly):
  return [(round(x*N/4096),round(y*N/4096)) for x,y in poly]
 def pieces(ft):
  g=ft["geometry"];coords=g["coordinates"]
  return coords if g['type'].startswith('Multi') else [coords]
 def area(ft,color):
  for poly in pieces(ft):
   if len(poly)>1:
    mask=Image.new("L",im.size)
    pen=ImageDraw.Draw(mask)
    for i,ring in enumerate(poly):pen.polygon(points(ring),255 if not i else 0)
    im.paste(color,(0,0,N,N),mask)
   else:brush.polygon(points(poly[0]),color)
 def line(ft,color,width):
  for part in pieces(ft):
   brush.line(points(part),color,width=width,joint='curve')
 im=Image.new('RGB',(N,N),'#f8f6ee')
 brush=ImageDraw.Draw(im)
 colors={'wood':'#cfe6c8','grass':'#e5eeda','farmland':'#f3f2e7','wetland':'#dceada','rock':'#e8e8de','suburb':'#e4e3df','industrial':'#dddce1','residential':'#e5e3df','commercial':'#dfdee2','railway':'#dfdede','cemetery':'#c5debf','quarry':'#e8e5e0'}
 for g in ['landcover','landuse']:
  for ft in group(g):
   c=colors.get(ft['properties'].get('class'))
   if c and 'Polygon' in ft['geometry']['type']:area(ft,c)
 a=np.array(Image.open(key+'.png')).astype(float)
 elevation=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
 y,x=np.gradient(elevation)
 sun=(x*.74+y*.67)/112
 light=(1+0.35*sun)/np.sqrt(1+(x*x+y*y)/(235**2))
 h=Image.fromarray(np.uint8(np.clip(light*175,108,205))).resize((N,N),Image.Resampling.BICUBIC)
 im=Image.fromarray(np.uint8(np.minimum(np.array(im,dtype=float)*np.asarray(h).reshape(N,N,1)/175,255)))
 brush=ImageDraw.Draw(im)
 for ft in group('waterway'):
  if 'LineString' in ft['geometry']['type']:line(ft,'#a4d5eb',4)
 for ft in group('water'):
  if 'Polygon' in ft['geometry']['type']:area(ft,'#a6d8ed')
 ways=defaultdict(list)
 for ft in group('transportation'):
  if 'LineString' in ft['geometry']['type']:ways[ft['properties']['class']].append(ft)
 for typ,w,col,stroke in [('rail',2,'#bfc4be',None),('tertiary',3,'white','#dddcd6'),('secondary',4,'white','#d7d6ce'),('primary',5,'#fffdf9','#cccac1'),('trunk',6,'#ffe7a7','#eac687'),('motorway',7,'#ffdb93','#ecb971')]:
  if stroke:
   for ft in ways[typ]:line(ft,stroke,w+3)
  for ft in ways[typ]:line(ft,col,w)
 im.resize((512,512),Image.Resampling.LANCZOS).save(out/(key+'.webp'),quality=87)
 x,y=map(int,key.split('_'))
 names=[]
 for ft in group("place"):
  p=ft['properties']; c=p.get('class')
  if c not in ['city','town','village']:continue
  a,b=ft['geometry']['coordinates']
  if not 0<=a<4096 or not 0<=b<4096:continue
  lon=(x+a/4096)/1024*360-180
  lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+b/4096)/1024))))
  es=p.get("name:es",p["name"]).split(' / ')[0]; eu=p.get('name:eu',es)
  if p['name']=='Vitoria-Gasteiz':es=eu=p['name']
  names.append([round(lat,5),round(lon,5),es,eu,c,p.get('rank',16)])
 return names
if __name__=='__main__':
 from concurrent.futures import ProcessPoolExecutor
 keys=[str(x)+'_'+str(y) for x in range(500,509) for y in range(373,381)]
 with ProcessPoolExecutor(4) as p: names=sum(p.map(draw,keys),[])
 names.sort(key=lambda t:(['city','town','village'].index(t[4]),t[5]))
 (out/'names.json').write_text(json.dumps(names,separators=(',',':'),ensure_ascii=False))

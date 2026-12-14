"""Normalise GIS layers. Run in GIS cache after download.py. Geometry screening is indicative only."""
from pathlib import Path
import json,glob,collections
from shapely import STRtree,make_valid
from shapely.geometry import shape, mapping, box
from shapely.ops import unary_union
out=Path(__file__).resolve().parents[1]/'dist/geo'
def read(p):return json.load(open(p))
def put(n,d):
 (out/(n+'.json')).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False))
def fs(k):return read(k)['features']
def rounded(g,n=6):
 def fix(x):return [fix(v) for v in x] if type(x) in (tuple,list) else round(x,n)
 return {'type':g.geom_type,'coordinates':fix(mapping(g)['coordinates'])}
def compact(f,eps=.000004):
 return {'type':'Feature','geometry':rounded(shape(f['geometry']).simplify(eps)),'properties':{k:v for k,v in f['properties'].items() if not k.startswith('SHAPE')}}
def grid(k,l,eps=.000004):
 put(k,{'type':'FeatureCollection','features':[compact(f,eps) for f in l]})
grid('boundary',fs('data4'),.00013)
grid('parks',fs('data6')+fs('data5'))
grid('public',fs('data8'))
put('poi',[{'name':f['properties']['DESCRIPCION'].strip(),'xy':f['geometry']['coordinates']} for f in fs('data9')])
offers=fs('dataset')
nogeo=fs('data13')
put('listings',{'mapped':offers,'other':[dict(x,geometry=None) for x in nogeo]})
assets=[shape(f['geometry']).buffer(0) for f in offers]
codes=[f['properties']['CODIGO_INTERNO'] for f in offers]
area=unary_union([box(*p.bounds).buffer(.018,quad_segs=2) for p in assets])
info={c:{} for c in codes}
for key,n in [('cad',0),('land',505),('flood',98),('soil',352)]:
 rows=sum((fs(z) for z in sorted(glob.glob('z'+str(n)+'_*' if n else 'cat[0-9]*'))),[])
 assert len(rows)==len(set(f['properties']['OBJECTID'] for f in rows))==(read('zone'+str(n))['count'] if n else read('count7')['count'])
 attr={i['attributes']['OBJECTID']:i['attributes'] for i in fs('att'+str(n))} if n in [98,505] else {}
 shapes=[shape(x['geometry']) for x in rows]
 shapes=[p if p.is_valid else p.buffer(0) for p in shapes]
 tree=STRtree(shapes)
 def title(i):
  f=rows[i]['properties']; a=attr.get(f['OBJECTID'],{})
  if n==0:return f.get('REF_CATASTRAL')
  if n==505:return a['TIPO_DE_SU']
  if n==98:return a['CODIGO']
  return f['OBJECTID']
 for code,g in zip(codes,assets):
  overlaps=collections.defaultdict(float)
  for i in tree.query(g):
   pct=100*shapes[i].intersection(g).area/g.area
   if pct>0.1:overlaps[title(i)]+=pct
  info[code][key]=[[item,round(min(pct,100),1)] for item,pct in sorted(overlaps.items(),key=lambda x:-x[1])]
 vec=[]
 for i,p in enumerate(shapes):
  if n and not p.intersects(area):continue
  if n:p=p.intersection(area)
  if p.is_empty or p.geom_type not in ['Polygon','MultiPolygon']:continue
  vec.append({'type':'Feature','properties':{'ref':title(i)},'geometry':rounded(p.simplify(.000006 if n else .000002))})
 print(key,len(vec),sum(bool(v[key])for v in info.values()),flush=True)
 put(key,{'type':'FeatureCollection','features':vec})
put('checks',info)

"""Generate indicative viewpoints on OSM road centre lines and shared boundaries.
Usage: python scripts/visit.py /tmp/arabalur-data
"""
from pathlib import Path
from math import radians, tan, asinh, pi, atan2, degrees
from itertools import combinations
import json, sys, concurrent.futures
import mapbox_vector_tile, requests
from pyproj import Transformer, Geod
from shapely import STRtree, make_valid
from shapely.geometry import shape
from shapely.ops import transform, nearest_points

cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True, parents=True)
root = Path(__file__).resolve().parents[1] / 'dist' / 'geo'
data = json.loads((root / 'listings.json').read_text())
meta = cache / 'ofm.json'
if not meta.exists():
    res = requests.get('https://tiles.openfreemap.org/planet',timeout=30)
    res.raise_for_status()
    meta.write_bytes(res.content)
template = json.loads(meta.read_text())['tiles'][0]
utm = Transformer.from_crs(4326, 25830, always_xy=True).transform
to_geo = Transformer.from_crs(25830,4326,always_xy=True).transform
merc = Transformer.from_crs(3857, 25830, always_xy=True).transform
geod = Geod(ellps='WGS84')
rows = {}
tiles = set()
z = 14
n = 2 ** z
def tile(x,y):
    return int((x+180)/360*n), int((1-asinh(tan(radians(y)))/pi)/2*n)
for ft in data['mapped']:
    a = ft['properties']
    k = a['CODIGO_INTERNO']
    g = shape(ft['geometry'])
    x,y = g.representative_point().coords[0]
    rows[k] = (make_valid(transform(utm,g)),a)
    for i in [-.0035,.0035]:
        for j in [-.0026,.0026]:
            tiles.add(tile(x+i,y+j))

def fetch(xy):
    x,y = xy
    p = cache / f'{x}_{y}.pbf'
    if not p.exists():
        r = requests.get(template.format(x=x,y=y,z=z),timeout=30)
        r.raise_for_status()
        p.write_bytes(r.content)
    t = mapbox_vector_tile.decode(p.read_bytes(),default_options={'y_coord_down':True})
    roads = []
    for layer in ['transportation','transportation_name']:
        d = t.get(layer, {})
        for f in d.get('features',[]):
            a = f['properties']
            if 'LineString' not in f['geometry']['type'] or a['class'] not in ['minor','tertiary','secondary','primary']:continue
            if a.get('brunnel') or a.get('ramp') or a.get('access') in (0,'no','private') or a.get('surface')=='unpaved':continue
            # OpenMapTiles uses 4096 units per tile at this zoom.
            def project(i,j):
                m=2*pi*6378137
                return merc(m*((x+i/d['extent'])/n-.5), m*(.5-(y+j/d['extent'])/n))
            geom=transform(project,shape(f['geometry']))
            roads.append((geom,a,layer=='transportation_name'))
    return roads
with concurrent.futures.ThreadPoolExecutor(4) as ex:
    features = sum(ex.map(fetch,sorted(tiles)),[])
roads=[f for f in features if not f[2]]
names=[f for f in features if f[2]]
idx = STRtree([f[0] for f in roads])
nidx = STRtree([f[0] for f in names])
views={}
for code,(g,props) in rows.items():
    center = g.centroid if g.contains(g.centroid) else g.representative_point()
    locs=[]
    for i in idx.query(center.buffer(255)):
        edge,a,_=roads[i]
        p=nearest_points(center,edge)[1]
        d=p.distance(g)
        if p.distance(center)>250 or d>125 or d<1:continue
        cost=p.distance(center)+{'minor':0,'tertiary':2,'secondary':15,'primary':35}[a['class']]
        locs.append((cost,p,a))
    if not locs:continue
    cost,p,a=min(locs,key=lambda s:s[0])
    name={}
    for i in sorted(nidx.query(p.buffer(4)),key=lambda i:names[i][0].distance(p)):
        edge,b,_=names[i]
        if a['class']==b['class'] and edge.distance(p)<3:
            name=b
            break
    lon,lat=to_geo(p.x,p.y)
    az=geod.inv(lon,lat,*to_geo(center.x,center.y))[0]
    road=name.get('name',name.get('ref',''))
    views[code]=[round(lat,6),round(lon,6),round(az)%360,name.get('name:es',road),name.get('name:eu',road),round(p.distance(g))]
neighbors={}
for c,d in combinations(rows,2):
    g,a=rows[c]
    h,b=rows[d]
    if a['Tipo_de_Inmueble'] !='Parcela' or b['Tipo_de_Inmueble']!='Parcela' or a['Poligono_Industrial']!=b['Poligono_Industrial']:continue
    if g.distance(h)>.12 or g.intersection(h).area>.5: continue
    common=min(g.boundary.intersection(h.boundary.buffer(.12)).length,h.boundary.intersection(g.boundary.buffer(.12)).length)
    if common<4:continue
    for s,o in [(c,d),(d,c)]:
        neighbors.setdefault(s,{})[o]=round(common,1)
out={'views':views,'neighbors':neighbors}
(root/'visits.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print(template,len(tiles),len(views),'viewpoints;',len(neighbors),'adjacent plots;',sum(map(len,neighbors.values()))//2,'pairs')
print('Without road',set(rows)-set(views))
for c in ['GILJ21M12','JCT352','AADSUB2']:
    print(c, views.get(c),neighbors.get(c))

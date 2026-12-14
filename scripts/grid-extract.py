"""Extract only public power routes and stations from the public Geofabrik OSM extract.
Usage: python scripts/grid-extract.py /tmp/grid
"""
import sys,json,osmium,collections
from pathlib import Path
path=Path(sys.argv[1])
pbf=str(path/'pv.osm.pbf')
stamp=osmium.io.Reader(pbf).header().get("osmosis_replication_timestamp")
features=[]
relations=[]
fp=osmium.FileProcessor(pbf).with_locations().with_filter(osmium.filter.KeyFilter('power','construction:power','proposed:power','route'))
for o in fp:
 t=dict(o.tags)
 if o.is_relation():
  if t.get('route')=='power' or t.get('power') in ('line','circuit','substation','cable','minor_line'):
   relations.append(dict(id=o.id,t=t,m=[[m.type,m.ref,m.role] for m in o.members if m.type in ['w','r']]))
  continue
 if not any(t.get(k) in ('minor_line','line','substation','sub_station','cable','station','plant') for k in ('power','construction:power','proposed:power')):continue
 if t.get('power')=='plant':continue
 if o.is_way():
  g=[[n.lon,n.lat] for n in o.nodes if n.location.valid()]
  if len(g)!=len(o.nodes):raise ValueError(o.id)
 else:g=[[o.location.lon,o.location.lat]]
 features.append(dict(id=('w' if o.is_way() else 'n')+str(o.id),t=t,g=g))
print(stamp,len(features),len(relations))
print(collections.Counter(f['t'].get('power') for f in features))
print(collections.Counter(r['t'].get('power') for r in relations))
(path/'raw.json').write_text(json.dumps({'stamp':stamp,'f':features,'r':relations},ensure_ascii=False))

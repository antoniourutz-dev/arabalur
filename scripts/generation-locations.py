"""Generate approximate coordinates for selected ArabaLur power plants.
Source © OpenStreetMap contributors, ODbL 1.0, via Geofabrik. Separate geographic layer.
Requires Python 3.10+ and osmium. Use with the matching plants.json.
curl -fL https://download.geofabrik.de/europe/spain/pais-vasco-latest.osm.pbf -o /tmp/euskadi.osm.pbf
python scripts/generation-locations.py /tmp/euskadi.osm.pbf dist/geo/generation-locations.json
"""
import sys
import json
from pathlib import Path
from statistics import mean
import osmium as os

relations = {14710476: 'Badaia', 14710495: 'Elgea', 14710615: 'Urkilla', 18462562: 'Ekian · Arasur 1 + 2'}
ways = {185018161: 'Sobrón', 509318392: 'Antoñana', 509452180: 'Berganzo', 509457808: 'Molino de Suso', 1363723479: 'Elciego'}

def extract(pbf):
    rels={}
    raw={}
    relsrc=os.FileProcessor(pbf,os.osm.RELATION)
    stamp=relsrc.header.get('osmosis_replication_timestamp')
    for o in relsrc.with_filter(os.filter.IdFilter(list(relations))):
        assert o.tags.get('power')=='plant'
        rels[o.id]=[(m.type,m.ref) for m in o.members if m.role in ('generator','outer')]
    targets=set(x for v in rels.values() for _,x in v)|set(ways)
    for o in os.FileProcessor(pbf, os.osm.NODE|os.osm.WAY).with_locations().with_filter(os.filter.IdFilter(list(targets))):
        if o.is_way():
            if o.id in ways:
                assert o.tags.get('plant:source')=='hydro'
            raw[('w',o.id)]=[(n.lon,n.lat) for n in o.nodes]
        else:
            raw[('n',o.id)]=[(o.lon,o.lat)]
    def point(type_,id_,coords):
        # Arithmetic mean of turbine points (wind), range centre of outline vertices (others).
        mid=mean if type_=='relation' and id_!=18462562 else lambda a:(min(a)+max(a))/2
        lon,lat=[round(mid(d),4) for d in zip(*coords)]
        assert 42.4<lat<43.1 and -3.2<lon<-2.25
        return dict(lat=lat,lon=lon,osm=f'https://www.openstreetmap.org/{type_}/{id_}')
    coords={n:point('relation',k,[c for m in rels[k] for c in raw[m]]) for k,n in relations.items()}
    coords.update({n:point('way',k,raw['w',k]) for k,n in ways.items()})
    return dict(date=stamp,source='© OpenStreetMap contributors · ODbL 1.0',url='https://www.openstreetmap.org/copyright',points=coords)

if __name__=='__main__':
    Path(sys.argv[2]).write_text(json.dumps(extract(sys.argv[1]),ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')

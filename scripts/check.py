"""Integrity checks for the 13 December 2026 release."""
from pathlib import Path
from math import radians,cos,asin,sqrt,sin
import json
from collections import Counter
root = Path(__file__).resolve().parents[1] / "dist"
def geo(layer):
    return json.loads((root / "geo" / (layer+".json")).read_text())
raw = geo("listings")
idx = geo("thumb")
checks = geo("checks")
assert len(raw["mapped"]) == 147 and len(raw["other"]) == 1
assert all(x["geometry"] is None for x in raw["other"])
by_code = {}
for ft in raw["mapped"]+raw["other"]:
    p = ft["properties"]
    code = p["CODIGO_INTERNO"]
    if code in by_code:
        prev = by_code[code]
        assert prev["geometry"] == ft["geometry"]
        assert {k:v for k,v in p.items() if k != 'OBJECTID'} == {k:v for k,v in prev['properties'].items() if k != 'OBJECTID'}
        assert code == 'GILJ21M18'
    by_code[code] = ft
assert len(by_code) == 147
assert set(idx)==set(checks)=={k for k,v in by_code.items() if v["geometry"]}
assert Counter(x["properties"]["Tipo_de_Inmueble"] for x in by_code.values()) == {"Parcela":99,"Pabellon":12,"Oficina":36}
for k,(i,*_) in idx.items():
    img=root / 'thumb' / f'{i}.webp'
    assert img.read_bytes()[8:12]==b'WEBP'
assert len(geo('cad')['features'])==4109
assert len(geo('public')['features'])==28
parks=geo('parks')['features']
assert len(parks)==101
assert set(x['properties']['Poligono_Industrial'] for x in by_code.values()) <= set(x['properties']['POLIGONOS'] for x in parks)
assert len(list((root/'base').glob("*.webp")))==72
assert not list(root.glob('*qa.html'))
points=geo('poi')
assert len(points)==6 and points[1]['xy']==[-2.74,42.851]
def km(g):
    def flat(coords):
        if isinstance(coords[0],list):
            for part in coords:yield from flat(part)
        else:yield coords
    xy=list(flat(g['coordinates']))
    x,y=[radians((min(z)+max(z))/2) for z in zip(*xy)]
    a,b=map(radians,points[1]['xy'])
    return 12742*asin(sqrt(sin((y-b)/2)**2+cos(y)*cos(b)*sin((x-a)/2)**2))
near=sorted((km(x['geometry']),x['properties']['Referencia']) for x in by_code.values() if x['geometry'] and x['properties']['Tipo_de_Inmueble']=='Parcela' and x['properties']['Superficie']>=5000 and km(x['geometry'])<=5)
assert len(near)==33 and near[0][1]=='CTV1.6' and round(near[0][0]*1000)==428
print("147 unique listings, 146 footprints with orthophotos, 101 business areas, 4109 cadastre features and 28 public plots validated.")
print("Júndiz sample verified",len(near),near[:3])

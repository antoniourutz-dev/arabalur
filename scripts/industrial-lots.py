"""Generate industrial CP/BU scenes from the same feeds as industrial.py, without ownership data.
python scripts/industrial-lots.py INPUTS dist/portal/industrial-lots.json.gz
"""

import json, gzip, sys, re, zipfile, math
from pathlib import Path
from collections import defaultdict
import osmium
from shapely import Point, Polygon, STRtree, from_geojson, LineString
from shapely.ops import transform
from pyproj import Transformer

I = Path(sys.argv[1])
D = Path(__file__).resolve().parents[1] / "dist"
utm = Transformer.from_crs(4326, 25830, always_xy=True).transform
gps = Transformer.from_crs(25830, 4326, always_xy=True).transform
parks = {}
for f in json.loads((D / "geo/parks.json").read_bytes())["features"][:99]:
    k = f["properties"]["OBJECTID"]
    parks[k] = transform(utm, from_geojson(json.dumps(f["geometry"]))).buffer(0)
ids = list(parks)
# Enable neighbouring buildings/roads near park boundaries.
shapes = list(parks.values())
tree = STRtree(shapes)
outer = STRtree([g.buffer(100) for g in shapes])
urls = {}


def val(tag, data, ns="bu-base"):
    m = re.search(rf"<{ns}:{tag}(?: [^>]*)?>([^<]+)<", data)
    return m.group(1).strip() if m else None


def geometry(data):
    for pg in data.split("<gml:PolygonPatch>")[1:]:
        rr = []
        for rrdata in re.findall(
            r"<gml:posList[^>]*>([^<]+)<", pg.split("</gml:PolygonPatch>")[0]
        ):
            xy = list(map(float, rrdata.split()))
            rr.append(list(zip(xy[::2], xy[1::2])))
        if rr and len(rr[0]) >= 3:
            yield Polygon(rr[0], rr[1:]).buffer(0)


def parts(g):
    if g.geom_type == "Polygon":
        if not g.is_empty:
            yield g
    elif hasattr(g, "geoms"):
        for p in g.geoms:
            yield from parts(p)


def records(kind):
    urls[kind] = (
        "https://geo.araba.eus/deskargak/INSPIRE/%s/GML/25830/%s_25830_GML.zip"
        % (kind, kind)
    )
    with zipfile.ZipFile(I / (kind + ".zip")) as z:
        for f in z.namelist():
            if f.endswith(".gml"):
                data = z.read(f).decode("utf-8-sig")
                for x in data.split("<wfs:member>")[1:]:
                    yield x


def coords(x):
    return [[round(a * 100), round(b * 100)] for a, b in x.coords]


def rings(g):
    return [coords(r) for r in [g.exterior, *g.interiors]]


lots = {}
builders = defaultdict(list)
routes = defaultdict(list)
for m in records("CP"):
    ref = val("nationalCadastralReference", m, "cp")
    pt = Point(*map(float, val("pos", m, "gml").split()))
    ix = tree.query(pt, predicate="intersects")
    if len(ix) == 0:
        continue
    pg = [p for g in geometry(m) for p in parts(g)]
    if len(pg) != 1 or pg[0].area < 120 or pg[0].area > 500000:
        continue
    g = pg[0]
    best = max(ix, key=lambda i: g.intersection(shapes[i]).area)
    if g.intersection(shapes[best]).area < 0.5 * g.area:
        continue
    lots[ref] = [
        ids[best],
        round(float(val("areaValue", m, "cp")), 2),
        [round(v, 6) for v in gps(pt.x, pt.y)],
        rings(g),
    ]
print("CP", len(lots), len(set(k[0] for k in lots.values())), flush=True)
for m in records("BU"):
    code = val("reference", m)
    ht = float(val("value", m) or 0)
    for g in geometry(m):
        for pg in parts(g):
            for j in outer.query(pg, predicate="intersects"):
                builders[ids[j]].append([code, ht, rings(pg.simplify(0.1))])
print("BU", sum(map(len, builders.values())), flush=True)


class Roads(osmium.SimpleHandler):
    def way(self, w):
        h = w.tags.get("highway")
        if (
            h
            not in {
                "service",
                "unclassified",
                "primary",
                "secondary",
                "tertiary",
                "residential",
                "living_street",
                "cycleway",
                "footway",
            }
            or w.tags.get("access") in ("no", "private")
            or not w.nodes
        ):
            return
        n = w.nodes[0]
        if not n.location.valid() or not (
            42.30 < n.lat < 43.27 and -3.35 < n.lon < -2.1
        ):
            return
        pts = [utm(n.lon, n.lat) for n in w.nodes if n.location.valid()]
        if len(pts) < 2:
            return
        line = LineString(pts)
        for j in outer.query(line, predicate="intersects"):
            routes[ids[j]].append(
                [
                    4 if h == "service" else 2 if h in ("cycleway", "footway") else 7,
                    coords(line.simplify(0.45)),
                ]
            )


Roads().apply_file(str(I / "basque.osm.pbf"), locations=True, idx="flex_mem")
output = {"lots": lots, "built": builders, "roads": routes}
payload = gzip.compress(
    json.dumps(output, separators=(",", ":"), allow_nan=False).encode(), mtime=0
)
Path(sys.argv[2]).write_bytes(payload)
print("bytes", len(payload), flush=True)

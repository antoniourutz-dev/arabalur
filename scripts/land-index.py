"""Refresh parcel intersections from the CP release; run after industrial.py."""

from pathlib import Path
import json, sys, math, zipfile, re
from collections import defaultdict
from shapely import Polygon, STRtree, from_geojson
from shapely.ops import transform
from pyproj import Transformer

I, O = map(Path, sys.argv[1:])
D = Path(__file__).resolve().parents[1] / "dist"
utm = Transformer.from_crs(4326, 25830, always_xy=True).transform
wm = Transformer.from_crs(25830, 3857, always_xy=True).transform
geo = Transformer.from_crs(3857, 4326, always_xy=True).transform


def get(k):
    return json.loads((D / "geo" / (k + ".json")).read_bytes())


thumb = get("thumb")
shapes = {
    f["properties"]["CODIGO_INTERNO"]: transform(
        utm, from_geojson(json.dumps(f["geometry"]))
    ).buffer(0)
    for f in get("listings")["mapped"]
}
codes = list(shapes)
tree = STRtree(list(shapes.values()))
lots = defaultdict(list)
coverage = defaultdict(lambda: defaultdict(float))
with zipfile.ZipFile(I / "CP.zip") as z:
    for name in z.namelist():
        if not name.endswith(".gml"):
            continue
        for feat in z.read(name).decode().split("<wfs:member>")[1:]:
            r = feat.split("<cp:nationalCadastralReference>")[1].split("<")[0]
            for piece in feat.split("<gml:PolygonPatch>")[1:]:
                rings = []
                for rr in re.findall(
                    r"<gml:posList[^>]*>([^<]+)<", piece.split("</gml:PolygonPatch>")[0]
                ):
                    points = list(map(float, rr.split()))
                    rings.append(list(zip(points[::2], points[1::2])))
                if not rings or len(rings[0]) < 3:
                    continue
                g = Polygon(rings[0], rings[1:])
                for ix in tree.query(g):
                    k = codes[ix]
                    target = shapes[k]
                    fixed = g if g.is_valid else g.buffer(0)
                    pct = 100 * target.intersection(fixed).area / target.area
                    if pct < 0.05:
                        continue
                    coverage[k][r] += pct
                    _, cx, cy, span = thumb[k]
                    scale = math.cos(math.radians(geo(cx, cy)[1]))

                    def local(pt):
                        x, y = wm(*pt)
                        return [round((x - cx) * scale, 2), round((cy - y) * scale, 2)]

                    lots[k].append([r, [[local(pt) for pt in path] for path in rings]])
output = {
    k: {
        "utm": list(map(round, shapes[k].representative_point().coords[0])),
        "cad": sorted(
            [[r, round(p, 2)] for r, p in coverage[k].items()], key=lambda row: -row[1]
        ),
        "lots": lots[k],
    }
    for k in codes
}
print(
    len(codes),
    [k for k in codes if not coverage[k]],
    sum(len(x["cad"]) for x in output.values()),
)
print(
    "Changes to primary matches",
    [
        (k, v["cad"][:2])
        for k, v in output.items()
        if not get("checks")[k]["cad"]
        or v["cad"]
        and get("checks")[k]["cad"][0][0][1:3] + get("checks")[k]["cad"][0][0][5:]
        != v["cad"][0][0]
    ],
)
(O / "land.json").write_text(json.dumps(output, separators=(",", ":")))

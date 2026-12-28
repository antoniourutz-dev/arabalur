"""Create the 28 Dec 2026 ArabaLur snapshot. Python 3, shapely>=2, pyproj, osmium.
Usage after build-static: python scripts/industrial.py INPUTS OUTPUT
Sources listed in manifest, zip names as indicated. Never process title holders.
"""

import csv, io, json, math, re, sys, zipfile
from collections import defaultdict, Counter
from pathlib import Path
import osmium
from shapely import Point, Polygon, LineString, STRtree, from_geojson
from shapely.ops import transform, nearest_points
from pyproj import Transformer

I, O = map(Path, sys.argv[1:])
D = Path(__file__).resolve().parents[1] / "dist"


def write(name, obj):
    file = O / (name + ".json")
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(
        json.dumps(obj, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    )


def get(name):
    return json.loads((D / (name + ".json")).read_bytes())


def proj(a, b):
    return Transformer.from_crs(a, b, always_xy=True).transform


utm, gps, merc, geo = (
    proj(4326, 25830),
    proj(25830, 4326),
    proj(25830, 3857),
    proj(3857, 4326),
)


def center(pt):
    return [round(n, 6) for n in gps(pt.x, pt.y)]


def shape(f):
    return transform(utm, from_geojson(json.dumps(f["geometry"])))


parks = {p["id"]: p for p in get("atlas/data")["parks"]}
parkNames = {p["name"]: n for n, p in parks.items()}
sites = {}
for f in get("geo/parks")["features"]:
    pid = f["properties"]["OBJECTID"]
    if pid in parks:
        sites["p" + str(pid)] = (pid, shape(f))
for f in get("geo/listings")["mapped"]:
    p = f["properties"]
    sites[p["CODIGO_INTERNO"]] = (parkNames.get(p["Poligono_Industrial"]), shape(f))
thumb = get("geo/thumb")
terrain = get("geo/terrain")
check = get("geo/checks")
print("locations", len(sites), [k for k, (i, s) in sites.items() if not i], flush=True)
plots = list(terrain)
buffers = [sites[k][1].buffer(95) for k in plots]
btree = STRtree(buffers)


def local(k, xy):
    _, cx, cy, w = thumb[k]
    ratio = math.cos(math.radians(geo(cx, cy)[1]))
    x, y = merc(*xy)
    return [round((x - cx) * ratio, 2), round((cy - y) * ratio, 2)]


def rings(k, g):
    return [[local(k, xy) for xy in r.coords] for r in [g.exterior, *g.interiors]]


def cpkey(ref):
    return ref[1:3] + ref[5:]


catalog = defaultdict(dict)
buildings = defaultdict(list)
context = defaultdict(list)
wanted = {cpkey(ref) for k in check for ref, _ in check[k]["cad"]}
parcelshapes = {}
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


for m in records("CP"):
    r = val("nationalCadastralReference", m, "cp")
    x, y = map(float, val("pos", m, "gml").split())
    catalog[r[:2]][r] = [float(val("areaValue", m, "cp")), round(x), round(y)]
    if r in wanted:
        parcelshapes[r] = [p for g in geometry(m) for p in parts(g)]
print(
    "CP",
    len(catalog),
    sum(map(len, catalog.values())),
    wanted - set(parcelshapes),
    flush=True,
)
uses = Counter()
for m in records("BU"):
    r = val("reference", m)
    if not r:
        continue
    u = re.search(r'CurrentUseValue/([^"]+)', m)
    use = u.group(1) if u else ""
    uses[use] += 1
    yr = (val("anyPoint", m) or "")[:4]
    ht = float(val("value", m) or 0)
    rec = [
        r[8:],
        yr,
        ht,
        int(val("numberOfFloorsAboveGround", m) or 0),
        use,
        int(val("numberOfBuildingUnits", m) or 0),
        int(val("numberOfDwellings", m) or 0),
    ]
    buildings[r[:8]].append(rec)
    for g in geometry(m):
        for pg in parts(g):
            for ix in btree.query(pg, predicate="intersects"):
                k = plots[ix]
                context[k].append([r, ht, rings(k, pg.simplify(0.12))])
print("BU", sum(map(len, buildings.values())), uses, len(context), flush=True)
for mun, refs in catalog.items():
    for ref, record in refs.items():
        if ref in buildings:
            record.append(buildings[ref])
    write("cad/" + mun, refs)
for k in plots:
    f = terrain[k]
    id, x, y, w = thumb[k]
    write(
        "plant/" + k,
        dict(
            poly=rings(k, sites[k][1]),
            photo=id,
            span=round(w * math.cos(math.radians(geo(x, y)[1])), 2),
            slope=[f[x] for x in ("lo", "hi", "grade")],
            existing=context[k],
            lots=[
                [cpkey(r), rings(k, pg)]
                for r, _ in check[k]["cad"]
                for pg in parcelshapes.get(cpkey(r), [])
            ],
        ),
    )


feeds = json.loads((I / "gtfs.json").read_bytes())["data"]
stops = []
for file, agency in zip(
    "tuvisa alavabus tren union bizkai renfe media".split(),
    [
        "Tuvisa",
        "AlavaBus",
        "Euskotren",
        "La Unión",
        "BizkaiBus",
        "RENFE Cercanias",
        "RENFE Media",
    ],
):
    print(agency, flush=True)
    urls[file] = feeds[agency][0]["url"]
    with zipfile.ZipFile(I / (file + ".zip")) as z:

        def table(name):
            return csv.DictReader(
                io.TextIOWrapper(z.open(name + ".txt"), encoding="utf-8-sig")
            )

        coords = {
            s["stop_id"].strip(): (
                s["stop_name"].strip(),
                float(s["stop_lon"]),
                float(s["stop_lat"]),
            )
            for s in table("stops")
            if s["stop_lat"]
            and s["stop_lon"]
            and 42.24 < float(s["stop_lat"]) < 43.35
            and -3.48 < float(s["stop_lon"]) < -2.03
        }
        routes = {
            s["route_id"].strip(): (
                " ".join((s["route_short_name"] + " " + s["route_long_name"]).split()),
                s["route_type"].strip(),
            )
            for s in table("routes")
        }
        trips = {s["trip_id"].strip(): s["route_id"].strip() for s in table("trips")}
        served = defaultdict(set)
        for t in table("stop_times"):
            sid = t["stop_id"].strip()
            if sid not in coords:
                continue
            r = routes.get(trips.get(t["trip_id"].strip()))
            if r:
                served[sid, r[1]].add(r[0])
        for (sid, mode), lines in served.items():
            n, x, y = coords[sid]
            stops.append(
                [
                    Point(utm(x, y)),
                    [n, agency, mode, sorted(lines), round(x, 6), round(y, 6)],
                ]
            )
bikes = []
urls["bike2"] = (
    "https://www.vitoria-gasteiz.org/arcgis/rest/services/internet/10_u15grupo06/MapServer/11/query?where=1%3D1&outFields=*&outSR=4326&f=json"
)
for f in json.loads((I / "bike2.json").read_bytes())["features"]:
    a = f["attributes"]
    if a["APTITUD"] != "APTO" or (a["FEC_BAJA"] or 0) > 0:
        continue
    for line in f["geometry"]["paths"]:
        if len(line) > 1:
            bikes.append(
                (LineString([utm(*p[:2]) for p in line]), a["SITUACION"].strip(), "VG")
            )
roads = defaultdict(list)
urls["basque"] = "https://download.geofabrik.de/europe/spain/pais-vasco-latest.osm.pbf"


class OSM(osmium.SimpleHandler):
    def way(self, w):
        t = w.tags
        h = t.get("highway")
        if not h or t.get("access") in ("private", "no") or not w.nodes:
            return
        cycle = (
            h == "cycleway"
            or (h in ("path", "footway") and t.get("bicycle") == "designated")
            or any(
                t.get(key) in ("lane", "track", "opposite_lane", "opposite_track")
                for key in (
                    "cycleway",
                    "cycleway:both",
                    "cycleway:left",
                    "cycleway:right",
                )
            )
        )
        if not cycle and h not in (
            "unclassified",
            "secondary",
            "tertiary",
            "residential",
            "service",
            "primary",
            "living_street",
        ):
            return
        n = w.nodes[0]
        if not n.location.valid() or not (
            42.30 < n.lat < 43.27 and -3.35 < n.lon < -2.1
        ):
            return
        points = [utm(n.lon, n.lat) for n in w.nodes if n.location.valid()]
        if len(points) < 2:
            return
        line = LineString(points)
        if cycle:
            bikes.append((line, t.get("name", ""), str(w.id)))
        for ix in btree.query(line, predicate="intersects"):
            k = plots[ix]
            cut = line.intersection(buffers[ix])
            for seg in getattr(cut, "geoms", [cut]):
                if seg.length > 2:
                    roads[k].append(
                        [
                            (
                                4
                                if h == "service"
                                else 2 if h in ("cycleway", "path", "footway") else 7
                            ),
                            [local(k, p) for p in seg.simplify(0.45).coords],
                        ]
                    )


OSM().apply_file(str(I / "basque.osm.pbf"), locations=True, idx="flex_mem")
for k in plots:
    fn = O / ("plant/" + k + ".json")
    data = json.loads(fn.read_bytes())
    data["roads"] = roads[k]
    write("plant/" + k, data)
print("Bike & stops", len(bikes), len(stops), flush=True)
bikeIndex = STRtree([g for g, _, _ in bikes])
byMode = {}
for mode in ("3", "0", "2"):
    group = [(g, o) for g, o in stops if o[2] == mode]
    byMode[mode] = (STRtree([g for g, _ in group]), group)
used = {}
track = {}
summary = {}
for k, (pid, g) in sites.items():
    pt = g.centroid if g.contains(g.centroid) else g.representative_point()
    close = []
    for mode, (tree, group) in byMode.items():
        ids = tree.query(
            pt, predicate="dwithin", distance=20000 if mode == "3" else 9000
        )
        nearest = sorted((round(pt.distance(group[i][0])), int(i)) for i in ids)[
            : (8 if mode == "3" else 3)
        ]
        for d, i in nearest:
            obj = group[i][1]
            uid = mode + "-" + str(i)
            used[uid] = obj
            close.append([uid, d])
    ix = int(bikeIndex.nearest(pt))
    line, name, src = bikes[ix]
    near = nearest_points(pt, line)[1]
    ids = [int(i) for i in bikeIndex.query(pt, predicate="dwithin", distance=1600)]
    for i in ids:
        if i not in track:
            track[i] = [
                bikes[i][2],
                [center(Point(c)) for c in bikes[i][0].simplify(1.5).coords],
            ]
    summary[k] = dict(
        park=pid,
        xy=center(pt),
        bus=close,
        bike=[round(pt.distance(near)), name, src, *center(near)],
        lines=ids,
    )
write(
    "access",
    dict(
        sites=summary,
        stops=used,
        paths=track,
        urls=urls,
        parcels=sum(map(len, catalog.values())),
        buildings=sum(
            len(record[3])
            for refs in catalog.values()
            for record in refs.values()
            if len(record) > 3
        ),
    ),
)
print("Districts", len(summary), len(track), len(used))

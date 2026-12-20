"""Generate the separate ODbL directory of named workplaces inside GeoAraba parks.
Run after build-static.sh with Python 3, osmium and Shapely 2.
"""

import json
from pathlib import Path
import re
import sys
import unicodedata

import osmium as osm
from shapely import Point, Polygon, STRtree, from_geojson, make_valid

dist = Path(__file__).resolve().parents[1] / "dist"
parks = json.loads((dist / "geo/parks.json").read_text())["features"][:99]
shapes = [make_valid(from_geojson(json.dumps(p["geometry"]))) for p in parks]
tree = STRtree(shapes)
data = {}


def fold(name):
    return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", name.lower()))


class Workplaces(osm.SimpleHandler):
    def record(self, obj, point):
        ids = tree.query(point, predicate="within")
        if len(ids) != 1:
            return
        i = int(ids[0])
        t = obj.tags
        name = t["name"].strip()
        key = fold(name)
        # Polygon labels, units and landmarks reviewed in the December 2026 extract.
        if key in {
            "amenabar",
            "armentia",
            "arabakoteknologiaparkea",
            "e8",
            "goiaingoindustrialdea",
            "subillabide",
            "arzaindustrialdea",
            "losllanos",
            "oion",
            "navenorte",
            "navesur",
            "ctv",
            "ansoleta",
            "lacobaindustrialdea",
            "arasur",
            "terminaldeperecederos",
            "terminaldecontenedores",
            "almacenelectrico",
            "centrocomercialgorbeia",
        }:
            return
        if (
            not key
            or key
            in (
                "nave",
                "oficina",
                "almacen",
                "pabellon",
                "parking",
                "fabrica",
                "edificio",
                "gasolinera",
                "taller",
                "bar",
                "comedor",
            )
            or key.isnumeric()
        ):
            return
        if key.startswith(
            (
                "poligono",
                "industrialdea",
                "centrodeempresas",
                "edificio",
                "pabellon",
                "naveindustrial",
            )
        ):
            return
        tag = next(
            (
                k
                for k in [
                    "industrial",
                    "craft",
                    "office",
                    "shop",
                    "man_made",
                    "landuse",
                    "building",
                ]
                if t.get(k)
            ),
            None,
        )
        if not tag:
            return
        if tag in ("man_made", "landuse", "building") and t[tag] not in (
            "industrial",
            "commercial",
            "warehouse",
            "retail",
            "works",
            "factory",
            "office",
        ):
            return
        if (
            t.get("disused") == "yes"
            or t.get("abandoned") == "yes"
            or t.get("construction")
            or t.get("power")
            or t.get("highway")
        ):
            return
        id = i + 1, key
        if id in data:
            return
        data[id] = dict(
            park=i + 1,
            name=name,
            tag=tag + "=" + t[tag],
            x=round(point.x, 6),
            y=round(point.y, 6),
            osm=("node" if obj.is_node() else "way") + "/" + str(obj.id),
        )

    def node(self, n):
        if (
            "name" in n.tags
            and -3.4 < n.location.lon < -2.1
            and 42.4 < n.location.lat < 43.25
        ):
            self.record(n, Point(n.location.lon, n.location.lat))

    def way(self, w):
        if (
            "name" not in w.tags
            or not w.is_closed()
            or len(w.nodes) < 4
            or "highway" in w.tags
        ):
            return
        coords = [(v.lon, v.lat) for v in w.nodes if v.location.valid()]
        if (
            len(coords) == len(w.nodes)
            and -3.4 < coords[0][0] < -2.1
            and 42.4 < coords[0][1] < 43.25
        ):
            self.record(w, Polygon(coords).representative_point())


if __name__ == "__main__":
    source = sys.argv[1]
    f = osm.io.Reader(source)
    stamp = f.header().get("osmosis_replication_timestamp")
    f.close()
    Workplaces().apply_file(source, locations=True, idx="flex_mem")
    print(stamp, len(data), len(set(k[0] for k in data)))
    out = dict(
        source="© OpenStreetMap contributors",
        license="ODbL 1.0",
        url="https://download.geofabrik.de/europe/spain/pais-vasco.html",
        date=stamp,
        sites=[data[k] for k in sorted(data)],
    )
    Path(sys.argv[2]).write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n"
    )

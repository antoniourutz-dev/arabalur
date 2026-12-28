"""GTFS reference day at each displayed stop. Run after industrial.py, same arguments."""

import csv, io, json, zipfile, sys, re
from collections import defaultdict
from pathlib import Path

src, out = map(Path, sys.argv[1:])
access = json.loads((out / "access.json").read_bytes())
index = {
    (name, ag, typ, x, y): k
    for k, (name, ag, typ, lines, x, y) in access["stops"].items()
}
day = "20261228"
times = defaultdict(lambda: defaultdict(set))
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
    with zipfile.ZipFile(src / (file + ".zip")) as z:

        def table(name):
            if name + ".txt" not in z.namelist():
                return
            for row in csv.DictReader(
                io.TextIOWrapper(z.open(name + ".txt"), encoding="utf-8-sig")
            ):
                yield {k.strip(): v.strip() for k, v in row.items() if k and v}

        active = {
            r["service_id"]
            for r in table("calendar")
            if r["start_date"] <= day <= r["end_date"] and r["monday"] == "1"
        }
        for row in table("calendar_dates"):
            if row["date"] == day:
                (active.add if row["exception_type"] == "1" else active.discard)(
                    row["service_id"]
                )
        trip = {
            r["trip_id"]: r["route_id"]
            for r in table("trips")
            if r["service_id"] in active
        }
        routes = {
            s["route_id"]: (
                " ".join(
                    (
                        s.get("route_short_name", "")
                        + " "
                        + s.get("route_long_name", "")
                    ).split()
                ),
                s["route_type"],
            )
            for s in table("routes")
        }
        stops = {
            s["stop_id"]: (
                s["stop_name"],
                round(float(s["stop_lon"]), 6),
                round(float(s["stop_lat"]), 6),
            )
            for s in table("stops")
            if s.get("stop_lat") and s.get("stop_lon") and s.get("stop_name")
        }
        for r in table("stop_times"):
            if r["trip_id"] not in trip or r["stop_id"] not in stops:
                continue
            if r.get("pickup_type") == "1" and r.get("drop_off_type") == "1":
                continue
            line, typ = routes[trip[r["trip_id"]]]
            name, x, y = stops[r["stop_id"]]
            key = index.get((name, agency, typ, x, y))
            stamp = r.get("departure_time") or r.get("arrival_time")
            if not key or not stamp:
                continue
            hr, mn = map(int, stamp.split(":")[:2])
            times[key][line].add(hr * 60 + mn)
res = {k: {line: sorted(t) for line, t in v.items()} for k, v in times.items()}
print(len(res))
(out / "shifts.json").write_text(
    json.dumps(res, ensure_ascii=False, separators=(",", ":"))
)

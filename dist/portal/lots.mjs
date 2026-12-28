const municipality = (r) =>
  ({ 26: '01901', 35: '01902' })[r.slice(0, 2)] || '010' + r.slice(0, 2);
function bounds(r) {
  const x = r.map((pt) => pt[0]),
    y = r.map((pt) => pt[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
}
function surveyScene(db, ref) {
  const [zone, area, xy, rings] = db.lots[ref];
  const [west, south, east, north] = bounds(rings[0]),
    cx = (west + east) / 2,
    cy = (south + north) / 2;
  const span = Math.max(65, (Math.max(east - west, north - south) / 100) * 1.42);
  const near = (r) => {
    const [x, y, a, b] = bounds(r);
    return (
      x <= cx + span * 50 && a >= cx - span * 50 && y <= cy + span * 50 && b >= cy - span * 50
    );
  };
  const path = (ps) => ps.map(([x, y]) => [(x - cx) / 100, (cy - y) / 100]);
  const built = (db.built[zone] || [])
    .filter(([, h, poly]) => near(poly[0]))
    .map(([k, h, p]) => [k, h, p.map(path)]);
  const roads = (db.roads[zone] || [])
    .filter(([, r]) => near(r))
    .map(([w, r]) => [w, path(r)]);
  const lots = Object.entries(db.lots)
    .filter(([, v]) => v[0] === zone && near(v[3][0]))
    .map(([r, v]) => [r, v[3].map(path)]);
  return { ref, zone, area, xy, span, poly: rings.map(path), lots, existing: built, roads };
}

export { municipality, surveyScene };

const assert = require('node:assert/strict');
const fs = require('node:fs'),
  vm = require('node:vm');
const root = __dirname + '/../dist/';
const json = (n) =>
  JSON.parse(fs.readFileSync(root + 'geo/' + n + '.json', 'utf8'));
const context = {};
vm.createContext(context);
for (const file of ['visit', 'fit'])
  vm.runInContext(fs.readFileSync(root + file + '.js', 'utf8'), context);
const { drive, panorama, containsFoot, geometryFits, metricPlan, candidate } =
  context;
const p = (lat, lng) => ({ lat, lng });
const ref = p(42.841911, -2.754436);
const pano = new URL(panorama(ref, 85)).searchParams;
assert.equal(pano.get('viewpoint'), '42.841911,-2.754436');
assert.equal(pano.get('map_action'), 'pano');
assert.equal(pano.get('heading'), '85');
assert.equal(new URL(panorama(ref)).searchParams.has('heading'), false);
const dir = new URL(drive([ref, ref, p(43, -2), p(42, -3)])).searchParams;
assert.equal(dir.get('waypoints'), '42.841911,-2.754436|43.000000,-2.000000');
assert.equal(dir.get('destination'), '42.000000,-3.000000');
const outer = [
  [0, 0],
  [100, 0],
  [100, 100],
  [0, 100],
  [0, 0],
];
const hole = [
  [62, 50],
  [65, 50],
  [65, 55],
  [62, 55],
  [62, 50],
];
assert(containsFoot([outer], 50, 50, 50, 50));
assert(!containsFoot([outer], 50, 50, 51, 10));
assert(!containsFoot([outer, hole], 50, 50, 22, 12));
assert(!containsFoot([outer, hole], 63, 51, 0.1, 0.1));
assert(
  !containsFoot(
    [
      [
        [0, 0],
        [100, 0],
        [100, 100],
        [65, 100],
        [65, 40],
        [55, 40],
        [55, 100],
        [0, 100],
        [0, 0],
      ],
    ],
    50,
    50,
    30,
    30,
  ),
);
assert(
  !geometryFits(
    { polys: [[outer]] },
    { x: 50, y: 50, l: 80, w: 80, m: 0, angle: 45 },
  ),
);
let shapes = json('listings').mapped;
const rows = new Map(shapes.map((x) => [x.properties.CODIGO_INTERNO, x]));
const { views, neighbors } = json('visits');
assert.equal(Object.keys(views).length, 135);
assert.equal(Object.keys(neighbors).length, 63);
let pairs = 0;
for (const [k, near] of Object.entries(neighbors))
  for (const [b, d] of Object.entries(near)) {
    assert.equal(d, neighbors[b][k]);
    assert.equal(
      rows.get(k).properties.Poligono_Industrial,
      rows.get(b).properties.Poligono_Industrial,
    );
    assert(d >= 4 && k !== b);
    pairs++;
  }
assert.equal(pairs, 112);
let plans = [];
for (const [k, ft] of rows) {
  const coords = (
    ft.geometry.type === 'Polygon'
      ? ft.geometry.coordinates
      : ft.geometry.coordinates.flat()
  ).flat();
  const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
  const center = p(mid(coords.map((c) => c[1])), mid(coords.map((c) => c[0])));
  if (views[k]) {
    const [lat, lng, heading, n1, n2, gap] = views[k];
    assert(gap >= 1 && gap <= 125 && heading >= 0 && heading < 360);
    assert(
      Math.hypot((lat - center.lat) * 111300, (lng - center.lng) * 81200) < 500,
    );
  }
  if (ft.properties.Tipo_de_Inmueble === 'Parcela')
    plans.push({ k, plan: metricPlan({ geom: ft.geometry, center }) });
}
assert.equal(plans.length, 99);
for (const [w, l, m] of [
  [30, 50, 3],
  [40, 80, 5],
  [200, 250, 10],
  [1000, 1000, 0],
]) {
  let found = 0,
    stamp = Date.now();
  for (const { k, plan } of plans) {
    const option = candidate(plan, { w, l, m }, true);
    if (option) {
      assert(geometryFits(plan, option), k);
      found++;
    }
  }
  if (w === 30) assert(found > 0);
  if (w === 1000) assert(!found);
  console.log(w, l, m, found, 'fits in', Date.now() - stamp, 'ms');
}
console.log(
  'URLs, 135 road points, 56 shared boundaries, holes and concavity verified.',
);
if (process.argv[2]) {
  const scenarios = [];
  for (const [w, l, m] of [
    [30, 50, 3],
    [40, 80, 5],
    [15, 18, 0],
    [22.5, 35, 3.8],
    [60, 100, 2],
  ]) {
    for (const { k, plan } of plans) {
      const option = candidate(plan, { w, l, m }, true);
      if (option) scenarios.push({ k, ...option });
    }
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(scenarios));
}

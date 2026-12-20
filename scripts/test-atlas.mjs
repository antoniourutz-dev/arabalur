import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  csv,
  districts,
  series,
  seriesInfo,
  additive,
  change,
} from '../dist/atlas/core.mjs';
const read = (k) =>
  JSON.parse(readFileSync(new URL('../dist/' + k + '.json', import.meta.url)));
const data = read('atlas/data'),
  bal = read('geo/balance'),
  terr = read('observatorio/territory');
const get = (k, c) => series(data, bal, terr, k, c);
const codes = Object.values(data.districts).flat();
assert.equal(codes.length, 51);
assert.deepEqual([...codes].sort(), Object.keys(terr.polygons).sort());
assert.deepEqual(
  Object.keys(data.districts).sort(),
  Object.keys(districts).sort(),
);
for (const k of Object.keys(seriesInfo)) {
  const baseline = get(k, '01');
  for (const code of codes) {
    const values = get(k, code);
    assert.deepEqual(
      values.map((r) => r[0]),
      baseline.map((r) => r[0]),
    );
    assert(values.every(([, x]) => Number.isFinite(x) || x === null));
  }
  if (additive.includes(k)) {
    baseline.forEach(([, n], i) => {
      const total = Object.keys(districts).reduce(
        (s, c) => s + get(k, c)[i][1],
        0,
      );
      assert(Math.abs(total / n - 1) < (k === 'industryGWh' ? 0.0022 : 0.002));
    });
  } else assert.deepEqual(get(k, 'ai'), []);
}
assert.equal(get('162', '01').at(-1)[1], 337680);
assert.equal(get('industryGWh', '01').at(-1)[1], 1364.4531);
assert.equal(get('2', 'vg').at(-1)[1], get('2', '01059').at(-1)[1]);
assert.equal(data.parks.length, 99);
assert.equal(
  data.parks.reduce((n, x) => n + x.offers, 0),
  147,
);
const parks = read('geo/parks').features;
for (const p of data.parks) {
  assert.equal(parks[p.id - 1].properties.POLIGONOS, p.name);
  assert(codes.includes(p.code) && p.ha > 0);
}
const osm = read('atlas/osm');
assert.equal(osm.sites.length, 304);
assert.equal(new Set(osm.sites.map((x) => x.park)).size, 67);
assert.equal(new Set(osm.sites.map((x) => x.osm)).size, osm.sites.length);
assert.equal(data.prtr.length, 97);
assert(data.prtr.every((p) => codes.includes(p.code)));
assert.equal(data.phases.length, 729);
assert.deepEqual(data.market['01'][2025], [187, 434182, 491.47]);
assert.equal(data.projection[2045], 360000);
assert.equal(change(0, 0), null);
assert.equal(change(2, null), null);
assert.equal(csv([['=X', 'a"b', 0.5, null]]), '\ufeff"\'=X";"a""b";"0,5";""');
console.log(
  'PASS Atlas, 51 municipalities, 7 districts, 16 series, parks, power, companies, prices and CSV.',
);

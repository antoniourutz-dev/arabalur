import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { health, testFit, propose, approach, dimensions } from '../dist/portal/planning.mjs';
import { clean } from '../dist/portal/model.mjs';
const get = (k) =>
  JSON.parse(readFileSync(new URL('../dist/' + k + '.json', import.meta.url)));
const folder = 'portal/industrial/',
  data = get(folder + 'access'),
  land = get('portal/land'),
  times = get('portal/shifts'),
  plots = get('geo/terrain');
const cache = {};
assert.equal(Object.keys(data.sites).length, 245);
assert.equal(Object.keys(land).length, 146);
for (const [id, spot] of Object.entries(data.sites)) {
  assert(spot.park);
  for (const [k, m] of spot.bus) {
    assert(data.stops[k] && m >= 0);
  }
  assert(spot.lines.every((i) => data.paths[i]));
  assert(spot.bike[0] >= 0);
  if (land[id]) {
    const { utm, cad, lots } = land[id];
    assert.equal(utm.length, 2);
    assert(lots.length && cad.length);
    for (const [r, pct] of cad) {
      const db = (cache[r.slice(0, 2)] ??= get(folder + 'cad/' + r.slice(0, 2)));
      assert(pct > 0 && pct <= 100 && db[r][0] > 0);
    }
  }
}
assert.deepEqual(land.GILJ21M18.cad, [['59070283', 100]]);
assert.equal(Object.keys(plots).length, 99);
for (const code of Object.keys(plots)) {
  const site = get(folder + 'plant/' + code),
    v = propose(site);
  assert.equal(testFit(site, v), 'ok', code);
  assert.equal(testFit(site, { ...v, x: site.span * 2 }), 'outside');
  assert.equal(
    testFit({ ...site, existing: [['test', 3, [dimensions(v).box]]] }, v),
    'collision',
  );
  assert(approach(site, v) >= 0);
  assert.equal(clean({ modelValues: JSON.stringify(v) }).modelValues, JSON.stringify(v));
}
for (const [k, lines] of Object.entries(times))
  for (const [line, mins] of Object.entries(lines)) {
    assert(data.stops[k][3].includes(line));
    assert(mins.every((t, i) => t >= 0 && (!i || t > mins[i - 1])));
  }
const p = clean({
  ownLoan: 400000,
  existingService: 38000,
  assets: 1400000,
  netAssets: 590000,
  funds: 150000,
  shortAssets: 485000,
  shortLiabilities: 295000,
  debt: 180000,
  ebitda: 200000,
});
const r = health(p);
assert.equal(r.level, 0);
assert(r.stress < r.cover);
assert.equal(health({ ...p, funds: -11000 }).level, 2);
assert.equal(health({ ...p, shortAssets: 1000 }).level, 1);
assert.equal(health({ ...p, debt: '' }).level, undefined);
assert.equal(health({ ...p, netAssets: 1600000 }).level, undefined);
assert.equal(health({ ...p, ownLoan: '' }).level, undefined);
assert.equal(health({ ...p, assets: 0 }).level, undefined);
assert.equal(health({ ...p, land: 550000 }).level, 2);
assert.notEqual(health({ ...p, plan: 'B' }).service, r.service);
console.log(
  'PASS · 245 locations, parcel references, GTFS, 99 models, collisions, debt and stress',
);

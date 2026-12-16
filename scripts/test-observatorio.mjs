import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  group,
  changes,
  maximum,
  status,
  plots,
  nearby,
  normalize,
  csv,
} from '../dist/observatorio/core.mjs';
const read = (path) =>
  JSON.parse(
    readFileSync(new URL('../dist/' + path + '.json', import.meta.url)),
  );
const history = read('observatorio/history');
const first = history[0];
assert.equal(first.period, '2026-11');
assert.equal(first.td.length + first.tg.length, 0);
assert.equal(first.demand.length, 65);
assert.equal(first.generation.length, 63);
assert.equal(first.demand.filter((r) => r.available === 0).length, 65);
const stations = [...group(first).values()];
assert.equal(stations.length, 24);
assert.equal(stations.filter((s) => maximum(s.generation) > 0).length, 5);
assert.deepEqual(
  stations
    .filter((s) => maximum(s.generation.filter((r) => r.reserved === 0)) > 0)
    .map((s) => s.name),
  ['ST ALI', 'STR OLARIZU'],
);
assert.equal(
  maximum(stations.find((s) => s.name === 'ST ALI').generation),
  25.57,
);
assert.equal(maximum([]), null);
assert.equal(maximum([{ available: null }, { available: 0 }]), null);
assert.deepEqual([null, 0, 0.01, 20, 20.01].map(status), [
  'unknown',
  'zero',
  'low',
  'low',
  'high',
]);
assert.equal(normalize('Júndiz'), 'jundiz');
assert.equal(changes([first]).length, 0);
// Synthetic comparison only. Reordering / assigning new OBJECTIDs is not a change.
const next = structuredClone(first);
next.period = '2026-12';
next.demand.reverse().forEach((r, i) => (r.id = i));
assert.deepEqual(changes([first, next]), []);
next.demand[0].available = 0.25;
next.generation.pop();
next.tg.push({ ...next.demand[0], name: 'Test', mpe: 20, mges: null });
const diff = changes([first, next]);
assert.equal(diff.length, 3);
assert.equal(diff.find((d) => d.use === 'demand').margins[0].to, 0.25);
assert.equal(diff.find((d) => d.use === 'tg').action, 'added');
assert.equal(diff.find((d) => d.use === 'tg').margins[1].to, null);
assert.equal(
  changes([next, first]).find((d) => d.use === 'tg').action,
  'removed',
);
const list = plots(read('geo/listings'));
assert.equal(list.length, 147);
assert.equal(list.filter((r) => r.xy).length, 146);
assert.equal(
  nearby(list.find((r) => r.name === 'GILJ21M12').xy, stations)[0].item.name,
  'ST JUNDIZ',
);
assert.equal(nearby(null, stations).length, 0);
const territory = read('observatorio/territory');
assert.equal(Object.keys(territory.polygons).length, 51);
assert.equal(territory.pv['01'][territory.years.indexOf(2024)], 2237.56);
for (const area of read('geo/balance').areas) {
  assert.equal(territory.pv[area.code].length, territory.years.length);
  if (area.code !== '01') assert.ok(territory.polygons[area.code]);
}
const issues = read('observatorio/boe').issues;
assert.ok(issues['2026-08-20'].hits.some((h) => h.id === 'BOE-B-2026-27432'));
const ids = Object.values(issues).flatMap((i) => i.hits.map((h) => h.id));
assert.equal(new Set(ids).size, ids.length);
const projects = read('observatorio/projects');
const plans = read('geo/plans');
for (const [id, p] of Object.entries(projects)) {
  const base = plans.find((x) => x.id === id) || p;
  assert.ok(
    base.url.startsWith('https://') && base.eu && base.summaryEu && base.date,
  );
  for (const [date, es, eu, url] of p.events || [])
    assert.ok(date < base.date && es && eu && url.startsWith('https://'));
}
assert.match(csv([['=X', 'a"b', 0, null, 1.24]]), /"'=X";"a""b";"0";"";"1,24"/);
console.log(
  'PASS CNMC, monthly diffs, geography, Udalmap, BOE, milestones, CSV',
);

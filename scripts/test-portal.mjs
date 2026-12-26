import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loan, clean, budget, timeline, rowsFrom, assess } from '../dist/portal/model.mjs';
function near(n, m) {
  assert.ok(Math.abs(n - m) < 1e-5, n + ' != ' + m);
}
const l = loan(120000, 6, 10, 12, 1, 100, 200);
near(l.opening, 1300);
near(l.during, 600);
near(l.rows[11].balance, 120000);
near(l.rows[11].charges, 200);
near(l.rows.at(-1).balance, 0);
near(l.payment, 600 / (1 - Math.pow(1.005, -108)));
near(l.cost, l.interest + 3300);
near(l.rows.at(-1).service + l.opening, l.cost + l.principal);
assert.equal(loan(1, 1, 1, 12, 0), null);
assert.equal(loan(0, 6, 6, 10, 2, 1000, 123).cost, 0);
for (const rate of [0, 0.0000001, 2.7, 6, 14]) {
  for (const years of [1, 5, 20, 40]) {
    for (const grace of [0, 1, 11, years * 12 - 1]) {
      const b = loan(1e6, rate, years, grace, 1.1, 350, 1200);
      near(
        b.rows.reduce((s, r) => s + r.amort, 0),
        1e6,
      );
      near(b.rows.at(-1).balance, 0);
      assert.ok(b.rows.every((r) => r.paid >= 0 && r.balance >= -1e-6));
    }
  }
}
const p = clean({
  equipment: 120000,
  equity: 20000,
  usage: 10000,
  unitPower: 0.2,
  delay: 1,
  lost: 1000,
  rate: 0,
  fee: 0,
  term: 10,
  allowed: 'yes',
  eligible: 6000,
  aid: 9000,
  chance: 50,
  receive: 2,
  water: 2000,
  unitWater: 1.5,
});
const b = budget(p);
near(b.principal, 101000);
near(b.expected, 3000);
near(b.balance, 0);
near(b.horizon(1).total, 126000);
near(b.horizon(5).total, 143000);
near(b.horizon(10).total, 168000);
near(b.horizon(10).debt, 0);
assert.ok(budget(p, p.location, 1).horizon(10).total > b.horizon(10).total);
near(budget({ ...p, allowed: 'unknown' }).expected, 0);
near(budget({ ...p, category: 'land' }).expected, 0);
near(budget({ ...p, prices: { abc: 1234 } }, 'abc').uses, 122234);
near(budget({ ...p, ownLoan: '0' }).bank.cost, 0);
assert.equal(timeline(p), null);
assert.equal(timeline({ ...p, tech: 1, permit: 4, build: 5, supply: 8, launch: 2 }).total, 13);
const data = Object.fromEntries(
  ['listings', 'checks', 'thumb', 'incidencias', 'poi', 'balance', 'utilities'].map((n) => [
    n,
    JSON.parse(readFileSync(new URL('../dist/geo/' + n + '.json', import.meta.url))),
  ]),
);
const a = rowsFrom(data);
assert.equal(a.length, 147);
assert.deepEqual(
  [0, 1, 2].map((n) => a.filter((x) => x.kind === n).length),
  [99, 12, 36],
);
assert.equal(a.filter((x) => x.issue).length, 4);
assert.ok(a.every((x) => x.town));
assert.equal(a.filter((x) => !x.xy).length, 1);
assert.ok(a.every((x) => x.km.length === 5 && (!x.xy || x.km.every((d) => d < 150))));
assert.equal(a.filter((x) => x.kind === 0 && x.size >= 5000 && x.km[1] <= 5).length, 33);
assert.ok(a.every((x) => assess(x, { ...p, demand: 5000 }).review.includes('power')));
const one = a.find((x) => x.code === 'GILJ21M19');
assert.ok(
  assess(
    one,
    { ...p, demand: 5000 },
    { [one.code]: { power: { qty: 99, date: '2026-12-01', source: 'test' } } },
  ).stop.includes('power'),
);
console.log('PASS · Inventario, vetos, ayudas, plazos y 80 escenarios de préstamo');
import { editionEvents } from '../dist/portal/model.mjs';
const observation = (k) =>
  JSON.parse(readFileSync(new URL('../dist/observatorio/' + k + '.json', import.meta.url)));
const initial = observation('history'),
  refs = observation('ree');
const revision = structuredClone(refs.at(-1));
revision.date = '2027-01-27';
revision.pages.demand.links.push('https://example.invalid/simulation.xlsx');
const first = JSON.stringify(refs);
const changes = editionEvents(initial, [...refs, revision]);
assert.ok(
  changes.some(
    (e) =>
      e.source === 'demand' && e.kind === 'REE' && e.added === 1 && e.date === '2027-01-27',
  ),
);
assert.equal(JSON.stringify(refs), first);
assert.equal(editionEvents([initial[0], initial[0]], [refs[0], refs[0]]).length, 0);
console.log('PASS · Simulación aislada de cambio REE sobre la captura archivada');

const assert = require('node:assert/strict'),
  fs = require('node:fs');
const { context, run, geo, root, src, data } = require('./study-fixture.cjs');
const { jsPDF } = require('../dist/vendor/jspdf.umd.min.js');
context.town = (x) => x;
const nf = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 2,
  useGrouping: 'always',
});
context.fmt = (x) => nf.format(x);
context.area = (x) => nf.format(x) + ' m²';
run(src('energy-model.js'));
run(src('energy-report.js'));
const M = run('energyModel');
const grid = geo('grid'),
  regions = geo('solar'),
  buf = fs.readFileSync(root + 'geo/solar-hourly.bin');
const sun = M.prepareSolar(
  regions,
  buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length),
);
const sites = {
  byId: Object.fromEntries([...grid.h, ...grid.s].map((r) => [r.id, r])),
  around: geo('grid-near'),
};
const near = (x, y) => assert(Math.abs(x - y) < 1e-5, [x, y].join(' != '));
assert.equal(Object.keys(sun).length, 16);
assert.equal(M.clock[0].hour, 1);
assert.equal(M.clock[4800].hour, 2);
for (const s of Object.values(sun)) {
  assert(s.solar.every((x) => Number.isFinite(x) && x >= 0));
  near(
    s.solar.reduce((a, b) => a + b),
    s.annual,
  );
  const monthly = new Float64Array(12);
  s.solar.forEach((v, i) => (monthly[M.clock[i].month] += v));
  monthly.forEach((m, i) => near(m, s.monthly[i]));
}
const A = M.defaults();
function estimate(p, manual = {}, actual) {
  const load = M.loadShape(p, actual);
  const study = run(
    'rankProject({...project,vehicle:"none",power:' + p.mw * 1000 + '})',
  );
  const ranked = M.rank(
    study.map((r) =>
      M.make(r, p, load, sun, sites, manual[r.a.code], data.kan[r.a.code]),
    ),
    p,
  );
  return { ...ranked, load };
}
for (const mw of M.presets) {
  const { load, rows, includePlant, includeReinforce } = estimate({ ...A, mw });
  near(load.total, mw * 8760 * 0.7);
  assert.equal(rows.length, 99);
  const good = rows.filter((x) => !x.excluded && !x.missing);
  assert.equal(good.length, 78);
  assert.equal(good.filter((x) => x.status === 'enough').length, 0);
  assert.equal(includePlant || includeReinforce, false);
  for (const x of good) {
    assert(x.stations.length === 3 && x.station.firm === null && x.status === "unknown");
    assert(x.bal.share >= 0 && x.bal.share <= 100);
    near(x.bal.imports + x.bal.self, load.total);
    near(x.bal.exports + x.bal.self, x.bal.prod);
    near(x.bal.prod, (x.sun.annual * x.kWp) / 1000);
    near(x.kWp, 204.75);
    near(
      x.cost,
      x.line +
        x.pv +
        (x.bal.imports * A.price + x.kWp * A.maintenance) * A.years,
    );
    assert.equal(x.fullCost, null);
  }
  console.log(
    mw + 'MW',
    load.total,
    good.length,
    good.filter((x) => x.station.star).length,
    good[0].a.code,
    good[0].bal.prod,
  );
}
const base = estimate(A),
  first = base.rows[0];
const code = 'GILJ21M12',
  example = base.rows.find((x) => x.a.code === code);
assert.ok(example.station.id);
near(example.length, example.station.distance * A.detour / 1000);
const did = estimate({ ...A, shift: 'day' }),
  night = estimate({ ...A, shift: 'night' });
near(did.load.total, 14560);
near(night.load.total, did.load.total);
assert(did.rows.find((x) => x.a.code === first.a.code).bal.self > 100);
near(night.rows.find((x) => x.a.code === first.a.code).bal.self, 0);
const own = estimate(A, {
  [code]: { node: example.station.id, mw: 10, plant: 90000, reinforce: 300000, length: 2 },
});
const quoted = own.rows.find((x) => x.a.code === code);
near(quoted.line, 500000);
near(quoted.fullCost, quoted.cost + 390000);
assert.equal(own.includeReinforce, false);
const repriced = estimate(
  { ...A, plant: 0, reinforce: 0 },
  {
    [code]: {
      node: example.station.id,
      mw: 10,
      plant: 90000,
      reinforce: 300000,
      length: 2,
    },
  },
);
const quote2 = repriced.rows.find((x) => x.a.code === code);
near(quote2.fullCost, quote2.cost);
const noPV = estimate({ ...A, cover: 0 });
near(noPV.rows[0].bal.imports, base.load.total);
assert.equal(noPV.rows[0].roi, null);
const larger = estimate({ ...A, roof: 'extend' });
assert(larger.rows.some((x) => x.kWp > 400));
for (const x of larger.rows.filter((x) => !x.missing)) {
  assert(x.area >= 1500 && x.area <= Math.max(1500, x.a.area * 0.5) + 0.01);
  const ratio = Math.sqrt(x.area / 1500);
  assert(
    context.geometryFits(x.r.plan, {
      ...x.r.v,
      w: x.r.v.w * ratio,
      l: x.r.v.l * ratio,
    }),
  );
}
const sample = 'UTC;kW\n' + M.clock.map((c) => c.iso + ';1000,25').join('\n');
const csv = M.loadCSV(sample);
near(M.loadShape(A, csv.vals).total, 8762.19);
assert.throws(() => M.loadCSV(sample.replace(';1000,25', ';-1')));
assert.throws(() => M.loadCSV(sample.replace('00:00Z', '20:00Z')));
assert.throws(() => M.loadCSV('12\n14'));
assert.throws(() => M.loadShape({ ...A, mw: 0.5 }, csv.vals));
run(
  'verifications.GILJ21M12={power:{qty:10000,date:"2026-12-10",source:"Test"}}',
);
assert.equal(estimate(A).rows[0].a.code, code);
const short = estimate({ ...A, mw: 25 }).rows.find((x) => x.a.code === code);
assert.equal(short.status, 'short');
assert(short.excluded);
for (const eu of [false, true]) {
  context.eu = eu;
  const doc = context.buildEnergyPDF(jsPDF, {
    rows: [first, example, base.rows[1], short],
    p: A,
    caption: 'Continuo · 24/7 · 70 %',
    load: base.load,
    foot: 'Coste parcial sin IVA. Fuera de la comparación · equipos y posición · refuerzo. La distancia no garantiza acceso.',
    textStatus: () => 'Consultar refuerzo',
    desc: () =>
      'Hay un punto 0* cercano. Pregunta por la potencia que permitiría el refuerzo, su coste y el plazo.',
  });
  assert.equal(doc.getNumberOfPages(), 5);
  if (process.argv[2])
    fs.writeFileSync(
      process.argv[2] + '/energy5-' + (eu ? 'eu' : 'es') + '.pdf',
      new Uint8Array(doc.output('arraybuffer')),
    );
}
console.log(
  'PASS 16 PVGIS parks, 140160 hours, 99 plots, 4 power presets, load shifts, quote scope, hourly CSV, enlarged roofs, 2 reports',
);

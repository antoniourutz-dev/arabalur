const assert = require('node:assert/strict'),
  fs = require('node:fs');
const {
  context,
  run,
  geo,
  root,
  src,
  data,
  assets,
} = require('./study-fixture.cjs');
const near = (x, y, e = 0.0001) => assert(Math.abs(x - y) < e, x + ' != ' + y);
function bytes(name) {
  const b = fs.readFileSync(root + 'geo/' + name);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
const {
  energyModel: M,
  factoryCore: C,
  gridContext,
} = new Function(
  ['energy-model', 'factory-core', 'grid-context']
    .map((f) => src(f + '.js'))
    .join('\n') + '\n return {energyModel,factoryCore,gridContext}',
)();
const p = C.defaults(),
  plans = geo('plans'),
  profiles = geo('profiles');
const sun = M.prepareSolar(geo('solar'), bytes('solar-hourly.bin')),
  solar = Object.values(sun)[0].solar;
const eq = C.variants(p),
  raw = [],
  grid = geo('grid'),
  nearby = geo('grid-near').items;
assert.equal(new Set(eq.map((d) => d.shift)).size, 5);
for (const d of eq) {
  near(d.demand, p.hours * p.mw * 1000 + 8760 * p.base);
  near(
    d.count,
    { day: 2080, night: 2080, double: 4160, triple: 6240, continuous: 8760 }[
      d.shift
    ],
  );
  const flows = C.options(p, d, solar);
  for (const a of flows) {
    const b = a.flow;
    assert(
      b.contract <= d.access && b.peak <= d.peak + 0.0001,
      'contract exceeds reference',
    );
    near(
      b.generated + b.purchases,
      d.demand + b.excess + b.end + b.loss,
      0.005,
    );
    near(b.input - b.output - b.end, b.loss, 0.0005);
    assert(
      b.solarUse <= b.generated + 0.0001 && b.solarUse <= d.demand + 0.0001,
    );
    assert(b.end >= 0 && b.end <= a.cap * 0.9 + 0.0001);
    if (!a.cap) near(b.direct, b.solarUse);
  }
  const proj = {
    ...run('initialBrief()'),
    w: d.w,
    l: d.l,
    vehicle: 'none',
    power: d.access,
    hook: 0,
  };
  const plants = assets
    .map((a) => context.predict(a, proj))
    .filter((r) => r.cost && !r.reasons.length)
    .map((r) => {
      const a = r.a,
        [id, m] = [
          ...(nearby[a.code].i || []),
          ...(nearby[a.code].s || []),
        ].find(([id]) => grid.s.some((s) => s.id === id));
      return {
        code: a.code,
        r,
        park: a.park,
        civil: r.cost.total,
        line: (m * p.wire * p.span) / 1000,
        id,
      };
    });
  const systems = Object.fromEntries(
    [...new Set(plants.map((a) => a.park))].map((k) => [
      k,
      C.options(p, d, sun[k].solar),
    ]),
  );
  raw.push({ d, plants, systems });
}
const out = C.results(p, raw);
assert(out.best.length >= 50 && out.rows.length > 10000);
assert(!out.plant && !out.reinforce);
assert(out.deferred.size > 0);
assert(out.best.every((v) => !v.candidate.r.a.ref.includes('No Urbanizada')));
const urban = C.results({ ...p, urban: 50 }, raw);
assert(urban.best.length > out.best.length);
assert(urban.rows.some((x) => x.siteWork === x.candidate.r.a.area * 50));
const winner = out.best[0];
assert(out.rows.every((x) => x.present >= winner.present));
const cases = C.sensitivity(out.rows, winner, p);
near(cases[1].cost, winner.present);
near(cases[1].difference, 0);
for (const result of cases) {
  const v = result.best;
  const direct = C.dispatch(
    {
      ...p,
      peak: p.peak * result.multiplier,
      valley: p.valley * result.multiplier,
    },
    v.d,
    sun[v.candidate.park].solar,
    v.a.pv,
    v.a.cap,
    v.a.policy,
  );
  near(
    C.lifetime(v.initial, v.d.staff + direct.fee, v.a.rep, p),
    result.minimum,
    0.01,
  );
  assert(result.difference >= 0);
}
const verified = {
  ...winner,
  candidate: { ...winner.candidate, confirmed: true },
  initial: winner.initial + 1000,
};
assert(
  C.sensitivity([winner, verified], verified, p).every(
    (s) => s.best === verified,
  ),
);
const { initial, total, present, d, a, candidate, powerTotal } = winner;
near(total, candidate.civil + p.machine + d.staff * 20 + powerTotal);
near(
  present,
  initial +
    Array.from(
      { length: 20 },
      (_, i) => (d.staff + a.flow.fee) / (1 + p.discount / 100) ** (i + 1),
    ).reduce((a, b) => a + b) +
    a.rep / (1 + p.discount / 100) ** 10,
);
near(total, C.lifetime(initial, d.staff + a.flow.fee, a.rep, { discount: 0 }));
assert.equal(C.results({ ...p, limit: 10 }, raw).rows.length, 0);
assert.equal(C.results({ ...p, cap: 100 }, raw).rows.length, 0);
assert.equal(C.variants({ ...p, hours: 3000, shift: 'day' }).length, 0);
const own = C.variants(p, new Float64Array(8760).fill(100));
assert.equal(own.length, 2);
near(own[0].demand, 876000);
const day = eq[0],
  trace = [],
  B = C.dispatch(p, day, solar, 0, 2 * day.peak, 'shave', trace);
assert(
  B.peak < day.peak * 0.9 && B.solarUse === 0 && B.gridIn > 0 && B.output > 0,
);
for (const [i, l, g, sc, gc, out, soc, buy, spill] of trace) {
  near(g + buy + out, l + spill + gc + sc);
  assert(soc >= 0 && soc <= 0.9 * day.peak * 2 + 0.0001);
  assert(sc + gc <= day.peak + 0.000001 && out <= day.peak + 0.000001);
  assert(!(out > 0 && gc + sc > 0));
}
console.log(
  'Economic optimum (test assumptions)',
  out.best.length,
  out.rows.length,
  candidate.code,
  d.shift,
  d.area,
  a.pv,
  a.cap,
  a.flow.contract,
  initial,
  total,
  present,
  powerTotal,
);
console.log(
  'second choice',
  out.best[1].candidate.code,
  'delta',
  out.best[1].present - present,
  'deferred',
  out.deferred.size,
);
console.log(
  'Peak reduction (kW, two-hour battery, workdays)',
  day.peak,
  B.peak,
);
for (const y of [2023, 2024, 2025]) {
  const gen = geo('generation').years.find((r) => r.year === y).net;
  const wx = geo('weights')[y],
    weights = new Float32Array(bytes('weight-' + y + '.bin'));
  const hours = gridContext(y, wx, profiles, weights, gen);
  assert(hours.length === (y === 2024 ? 8784 : 8760));
  const sum = (k) => hours.reduce((n, x) => n + x[k], 0);
  for (const key of ['wind', 'solar', 'hydro', 'chp', 'fuel'])
    near(sum(key) / 1000, gen[key], 0.0001);
  near(sum('generation') / 1000, gen.total, 0.001);
  if (y !== 2025) near(sum('demand'), 1, 0.00001);
  else assert(hours.every((x) => x.demand === null));
  console.log(y, hours.length, sum('generation') / 1000, gen.total);
}
const ek = geo('ekian');
for (const y of Object.values(ek.years)) {
  assert.equal(y.hourlyKW.length, 8760);
  near(y.hourlyKW.reduce((a, b) => a + b) / 1000, y.totalMWh);
  assert(Math.max(...y.hourlyKW) <= 24000);
}
const plants = geo('plants').plants,
  loc = geo('generation-locations');
assert.equal(plants.length, 23);
assert.equal(plants.filter(p=>p.tech==='chp').length, 6);
assert.equal(Object.keys(loc.points).length, 9);
assert.equal(plants.flatMap((x) => x.annual).length, 62);
for (const k of Object.keys(loc.points))
  assert(plants.some((x) => x.name === k));
assert.equal(plans.length, 24);
assert.equal(new Set(plans.map((o) => o.id)).size, plans.length);
for (const o of plans)
  assert(
    o.title && o.eu && o.summary && o.summaryEu && o.url.startsWith('https://'),
  );
const bal = geo('balance');
assert.equal(bal.areas.length, 52);
assert.equal(bal.regions.length, 6);
assert.equal(bal.areas[0].industry.at(-1),4071.22);
assert.equal(bal.areas[0].industryGWh.at(-1),1364.4531);
assert(bal.areas.every(a => a.industryGWh.every(Number.isFinite)));
console.log(
  'PASS production invariance, access, contracts, hourly storage and generation balance, discounted cost, scope and catalogs.',
);

// Exercise the same language, payment and report functions as the live view.
const jspdf = require('../dist/vendor/jspdf.umd.min.js');
context.pdfLib = Promise.resolve();
context.window = { jspdf };
context.fmt = (v) =>
  new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 }).format(v);
context.km = (v) => context.fmt(v) + ' km';
context.output6 = out;
context.opt6 = p;
context.winner6 = winner;
winner.candidate.station = 'Júndiz';
winner.candidate.m = 878.2;
winner.candidate.length = 1.18557;
const lab = src('factory.js')
  .replace(
    /return\s*\{\s*start,\s*open,\s*shortcuts[^}]+\};/,
    'p=opt6;output=output6;return {printModel,payments};',
  )
  .replace(/pdf\.save\([^;]+;/, 'return pdf;');
run(src('energy-model.js'));
run(src('factory-core.js'));
run(lab);
const payment = run('industrialLab.payments(winner6)');
near(payment.at(-1)[2], total);
near(payment.at(-1)[3], present);
(async () => {
  for (const eu of [false, true]) {
    context.eu = eu;
    const pdf = await run('industrialLab.printModel(winner6)');
    assert.equal(pdf.getNumberOfPages(), 2);
    if (process.argv[2])
      fs.writeFileSync(
        process.argv[2] + '/lab6-' + (eu ? 'eu' : 'es') + '.pdf',
        new Uint8Array(pdf.output('arraybuffer')),
      );
  }
  console.log('PASS 20 years payments, ES and EU PDFs');
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

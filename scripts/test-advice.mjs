import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clean, budget } from '../dist/portal/model.mjs';
import {
  regime,
  fees,
  programs,
  scenario,
  shiftMonth,
  milestones,
} from '../dist/portal/advice.mjs';
import { market } from '../dist/portal/market.mjs';
import { normalize, fromRegistry } from '../api/convocatorias.mjs';

const t = (es) => es;
const workshop = clean({
  activity: 'workshop',
  paint: 'no',
  mechanical: 25,
  floorArea: 301,
  soilType: 'industrial',
  town: '01059',
  premises: 600,
  works: true,
  pem: 200000,
  workKind: 'major',
});
assert.equal(regime(workshop), 'C');
assert.equal(regime({ ...workshop, mechanical: 24.9 }), 'D');
assert.equal(regime({ ...workshop, floorArea: 300 }), 'D');
assert.equal(regime({ ...workshop, mechanical: '', paint: 'yes' }), 'C');
assert.equal(regime({ ...workshop, mechanical: '' }), 'X');
assert.equal(regime({ ...workshop, environment: 'ab' }), 'AB');
assert.equal(regime({ activity: 'log', hazard: 501, soilType: 'res' }), 'C');
assert.equal(regime({ activity: 'retail', hazard: 501, soilType: 'ask' }), 'X');
assert.equal(regime({ activity: 'log', hazard: 1000, soilType: 'industrial' }), 'D');
assert.equal(regime({ activity: 'log', hazard: 1001, soilType: 'industrial' }), 'C');
assert.deepEqual(fees(workshop).values, [10000, 460, null, 3559.74]);
assert.equal(fees({ ...workshop, premises: 20000 }).values[3], 7119.48);
assert.equal(
  fees({ ...workshop, workKind: 'minor', pem: 1500, firstUse: true, finalWorks: 8500 }).total,
  3672.08,
);
assert.equal(fees({ ...workshop, town: '01051' }).known, 0);
assert.equal(budget(workshop).uses, 0);
assert.equal(budget({ ...workshop, includeFees: true }).uses, 14019.74);
const offers = clean({
  land: 150000,
  location: 'M-SU032',
  siteTown: '01059',
  extras: [
    { site: '', source: '', until: '', amount: 120, frequency: 'annual', name: 'A' },
    {
      site: 'M-SU032',
      source: 'X',
      until: '2027-01-02',
      amount: 3600,
      frequency: 'initial',
      name: 'B',
    },
    null,
  ],
});
assert.equal(budget(offers).uses, 293600);
assert.equal(budget(offers).operating, 120);
assert.equal(budget({ ...offers, prices: { 'M-SU032': 280000 } }).uses, 283600);
assert.equal(budget(offers, 'M-SU029').uses, 0);
assert.equal(budget(offers, 'GILJ21G18').uses, 150000);
assert.equal(market.length, 33);
assert.equal(new Set(market.map(([ref]) => ref)).size, market.length);
const parks = JSON.parse(readFileSync('dist/atlas/data.json')).parks;
for (const [ref, town, , , price, zone] of market) {
  if (zone) assert.equal(parks.find((p) => p.id === zone).code, town, ref);
  if (price != null) assert.ok(price > 0);
}
assert.equal(shiftMonth('2028-03-31', -1), '2028-02-29');
assert.equal(shiftMonth('2027-03-31', -1), '2027-02-28');
assert.deepEqual(milestones(workshop, t), []);
const dated = {
  ...workshop,
  tech: 1,
  permit: 4,
  build: 3,
  launch: 1,
  supply: 8,
  target: '2028-01-31',
};
assert.equal(milestones(dated, t)[0][1], '2027-03-31');
const setting = { ...workshop, ruleBase: 1e6, ruleScore: 80 };
assert.equal(scenario(setting, 'innova'), 15000);
assert.equal(scenario({ ...setting, staff: 2 }, 'innova'), 45000);
assert.equal(scenario({ ...setting, ruleScore: 40 }, 'create'), 0);
assert.equal(scenario(setting, 'create'), 80000);
const list = programs(setting, t, '2026-12-28');
assert.equal(list.length, 16);
assert.ok(list.every((g) => g.url.startsWith('https://')));
assert.equal(list.find((x) => x.id === 'create').period, 'soon');
assert.equal(
  programs({ ...setting, ageMonths: 11 }, t, '2027-03-01').find((x) => x.id === 'innova')
    .excluded,
  true,
);
assert.equal(
  programs(setting, t, '2027-03-01').find((x) => x.id === 'create').period,
  'window',
);
assert.equal(
  programs(setting, t, '2027-03-02').find((x) => x.id === 'create').period,
  'closed',
);
assert.equal(
  programs({ ...setting, purpose: 'expand', prior: 'no' }, t, '2027-02-28').find(
    (x) => x.id === 'grow',
  ).excluded,
  true,
);
assert.equal(budget(setting).expected, 0);
const call = {
  documentName: 'test',
  friendlyUrl: 'http://www.euskadi.eus/ayuda/',
  procedureStartDate: '01/03/2027',
  procedureStatus: 'Abierto el plazo de presentación',
};
const norm = normalize([
  call,
  call,
  { ...call, friendlyUrl: 'https://euskadi.eus.example.com/' },
]);
assert.equal(norm.length, 1);
assert.equal(norm[0].start, '2027-03-01');
assert.equal(norm[0].open, true);
assert.equal(clean({ watch: [...norm, { url: 'javascript:foo' }, null] }).watch.length, 1);
console.log(
  'PASS · Proyectos, mercado, ordenanzas, clasificación de actividad, vencimientos y ayudas',
);
import { taxState } from '../dist/portal/tax.mjs';
import { paymentRoom, fundingOptions } from '../dist/portal/finance.mjs';

const entry = {
  nivel1: 'ESTADO',
  nivel2: 'MINISTERIO',
  numeroConvocatoria: '123123',
  fechaRecepcion: '2026-12-28',
  descripcion: 'Innovación en empresas',
};
const selected = fromRegistry({
  content: [
    entry,
    entry,
    { ...entry, numeroConvocatoria: '12/33' },
    { ...entry, nivel1: 'LOCAL', nivel2: 'SEVILLA', numeroConvocatoria: '123456' },
    {
      ...entry,
      descripcion: 'Subvención nominativa para innovación',
      numeroConvocatoria: '5555',
    },
  ],
});
assert.equal(selected.length, 1);
assert.equal(selected[0].start, '');
assert.equal(selected[0].open, false);
assert.equal(clean({ watch: selected }).watch.length, 1);
assert.equal(scenario({ isvBand: 'sme', isvEligible: '100000' }, 359), 40000);
assert.equal(scenario({ isvBand: 'other', isvEligible: '60000' }, 359), 6000);
assert.equal(scenario({ isvBand: 'unknown', isvEligible: '60000' }, 359), null);
const getEve = (p) =>
  programs({ ...setting, ...p }, t, '2026-12-28').find((x) => x.id === 214);
assert.equal(getEve({ profile: 'self' }).excluded, true);
assert.equal(getEve({ profile: 'small', eveSupport: 9001, eveTep: 2 }).excluded, true);
assert.equal(getEve({ profile: 'small', eveSupport: 9000, eveTep: 2 }).amount, 9000);
assert.equal(
  paymentRoom(
    { funds: 20000, existingService: 3000, coverTarget: 1.25 },
    { principal: 120000, bank: { payment: 1000, annual: 1000 } },
  ).max,
  120000,
);
assert.equal(
  paymentRoom({ funds: '', existingService: 0 }, { principal: 100, bank: {} }),
  null,
);
assert.equal(taxState({ ...workshop, ibiBase: 200000 }).high, 882);
assert.equal(taxState({ ...workshop, ibiBase: 200000, ibiOverride: 0.23 }).ibi, 460);
assert.equal(
  taxState({ ...workshop, profile: 'self', taxGroup: 'small', taxable: 10000 }).corp,
  null,
);
assert.equal(fundingOptions(t).length, 12);
console.log('PASS · Fiscalidad, BDNS, EVE, ISV y capacidad de financiación');
import handler from '../api/convocatorias.mjs';

const originalFetch = globalThis.fetch;
try {
  for (const limit of [5000, 500, 0]) {
    const res = {
      status(n) {
        this.code = n;
        return this;
      },
      setHeader(k, v) {
        this.cache = v;
      },
      json(v) {
        this.value = v;
      },
    };
    globalThis.fetch = async (url) => {
      if (!url.includes('infosubvenciones')) return { ok: true, json: async () => [call] };
      if (+new URL(url).searchParams.get('pageSize') > limit) throw Error('temporary outage');
      return { ok: true, json: async () => ({ content: [entry] }) };
    };
    await handler({ method: 'GET' }, res);
    assert.equal(res.code, 200);
    assert.equal(res.value.partial, limit < 5000);
    assert.equal(res.value.sources.bdns, limit);
    assert.equal(res.value.items.length, limit ? 2 : 1);
    assert.equal(res.cache.includes('s-maxage=60,'), limit < 5000);
  }
} finally {
  globalThis.fetch = originalFetch;
}
console.log('PASS · Reintento BDNS, actualización parcial y recuperación de fuentes');

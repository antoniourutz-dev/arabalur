import { taxState } from './tax.mjs';
import { fees } from './advice.mjs';
import { market } from './market.mjs';
const marketPrices = new Map(market.map(([ref, , , area, price]) => ['M-' + ref, price]));
const empty = {
  activity: 'any',
  footprints: {},
  lender: '',
  lenderB: '',
  valuation: '',
  financeUse: 'auto',
  coverTarget: '1.25',
  levyYear: '2026',
  taxGroup: 'unknown',
  ibiBase: '',
  ibiOverride: '',
  icioRate: '',
  iaeVolume: '',
  taxable: '',
  includeIbi: false,
  buildClass: 'general',

  watch: [],
  extras: [],
  profile: 'unknown',
  ageMonths: '',
  staff: '',
  fteTarget: '',
  prior: 'ask',
  environment: 'ask',
  premises: '',
  soilType: 'ask',
  mechanical: '',
  floorArea: '',
  paint: 'ask',
  hazard: '',
  workKind: 'ask',
  pem: '',
  finalWorks: '',
  firstUse: false,
  includeFees: false,
  siteTown: '',
  zoneId: '',
  ruleScore: '',
  isvEligible: '',
  isvBand: 'unknown',
  eveTep: '',
  eveSupport: '',
  ruleBase: '',
  innovation: false,
  hiring: false,
  saving: false,
  onlySales: false,
  purpose: 'new',
  homeRef: '',
  funds: '',
  existingService: '',
  shortAssets: '',
  shortLiabilities: '',
  netAssets: '',
  assets: '',
  debt: '',
  ebitda: '',
  modelCode: '',
  modelValues: '',
  buildPrice: '',
  yardPrice: '',
  kind: 'all',
  min: '',
  jobs: '',
  demand: '',
  usage: '',
  water: '',
  target: '',
  process: '',
  people: '',
  node: 'none',
  maxKm: '',
  town: '',
  cnae: '',
  shifts: '1',
  works: false,
  discharge: false,
  chemicals: false,
  food: false,
  pollution: false,
  land: '',
  construction: '',
  equipment: '',
  other: '',
  buffer: '',
  equity: '',
  revenue: '',
  pay: '',
  unitPower: '',
  unitWater: '',
  rent: '',
  overhead: '',
  tax: '',
  once: '',
  delay: '',
  lost: '',
  aid: '',
  chance: '',
  receive: 2,
  category: 'equipment',
  eligible: '',
  allowed: 'unknown',
  aidName: '',
  ownLoan: '',
  rate: 4,
  term: 10,
  grace: 0,
  fee: 0.5,
  guarantees: '',
  annualFee: '',
  rateB: 3.5,
  termB: 8,
  graceB: 6,
  feeB: 1,
  guaranteesB: '',
  annualFeeB: '',
  plan: 'A',
  tech: '',
  permit: '',
  build: '',
  supply: '',
  launch: '',
  location: '',
  prices: {},
  done: {},
  title: '',
  example: false,
};

function clean(raw = {}) {
  const valid = { ...empty, footprints: {}, prices: {}, done: {}, watch: [], extras: [] };
  if (!raw || typeof raw !== 'object') return valid;
  for (const key of Object.keys(empty)) {
    const value = raw[key];
    if (key === 'footprints') {
      if (value && typeof value === 'object')
        valid.footprints = Object.fromEntries(
          Object.entries(value).filter(
            ([k, v]) => /^M-[\w-]+$/.test(k) && typeof v === 'string' && /^\d{8}$/.test(v),
          ),
        );
    } else if (key === 'extras') {
      if (Array.isArray(value))
        valid.extras = value
          .filter(
            (q) =>
              q &&
              Number.isFinite(q.amount) &&
              q.amount > 0 &&
              q.amount <= 1e9 &&
              ['initial', 'annual'].includes(q.frequency) &&
              [q.name, q.source, q.site, q.until].every(
                (v) => typeof v === 'string' && v.length <= 100,
              ) &&
              /^(?:\d{4}-\d{2}-\d{2})?$/.test(q.until),
          )
          .slice(0, 60);
    } else if (key === 'watch') {
      if (Array.isArray(value))
        valid.watch = value
          .filter(
            (r) =>
              r &&
              typeof r.name === 'string' &&
              typeof r.url === 'string' &&
              (/^https:\/\/([a-z0-9-]+\.)*euskadi\.eus\//i.test(r.url) ||
                /^https:\/\/www\.infosubvenciones\.es\/bdnstrans\/GE\/es\/convocatoria\/\d+$/.test(
                  r.url,
                )) &&
              [r.start, r.end].every(
                (v) => typeof v === 'string' && /^(?:\d{4}-\d{2}-\d{2})?$/.test(v),
              ),
          )
          .slice(0, 20);
    } else if (['prices', 'done'].includes(key)) {
      if (value && typeof value === 'object')
        valid[key] = Object.fromEntries(
          Object.entries(value).filter(
            ([k, v]) =>
              k !== '__proto__' &&
              (key === 'done' ? v === true : Number.isFinite(v) && v >= 0 && v <= 1e12),
          ),
        );
    } else if (typeof empty[key] === 'boolean') valid[key] = value === true;
    else if (typeof value === 'string' || Number.isFinite(value))
      valid[key] =
        typeof value === 'string' ? value.slice(0, key === 'modelValues' ? 320 : 120) : value;
  }
  return valid;
}
function loan(principal, rate, years, grace, fee, guarantees = 0, annualFee = 0) {
  const months = years * 12,
    n = months - grace,
    i = rate / 1200;
  if (
    ![principal, rate, years, grace, fee, guarantees, annualFee].every(
      (x) => Number.isFinite(x) && x >= 0,
    ) ||
    !Number.isInteger(years) ||
    !Number.isInteger(grace) ||
    years > 40 ||
    n <= 0 ||
    rate > 100 ||
    fee > 100
  )
    return null;
  const payment = i === 0 ? principal / n : (principal * i) / -Math.expm1(-n * Math.log1p(i));
  const opening = principal > 0 ? (principal * fee) / 100 + guarantees : 0;
  const rows = [];
  let balance = principal,
    cost = opening,
    interest = 0,
    service = 0;
  for (let m = 1; m <= months; m++) {
    const charge = balance * i;
    const amort =
      m <= grace
        ? 0
        : m === months
          ? balance
          : Math.min(balance, Math.max(0, payment - charge));
    balance -= amort;
    const charges = m % 12 === 0 && principal > 0 ? annualFee : 0;
    cost += charge + charges;
    interest += charge;
    service += charge + charges + amort;
    rows.push({ m, charge, amort, paid: charge + amort, charges, balance, cost, service });
  }
  return {
    principal,
    opening,
    payment,
    during: principal * i,
    interest,
    cost,
    rows,
    annual: principal > 0 ? annualFee : 0,
  };
}

function budget(p, code = p.location, shock = 0, alternative = p.plan) {
  const val = (k) => Math.max(0, Number(p[k]) || 0);
  const property = Object.hasOwn(p.prices, code)
    ? p.prices[code]
    : marketPrices.has(code)
      ? (marketPrices.get(code) ?? 0)
      : String(code).startsWith('M-')
        ? 0
        : val('land');
  const municipal = p.includeFees ? fees(p, code).total : 0;
  const extras = (key) =>
    (p.extras || [])
      .filter((q) => q.frequency === key && (!q.site || q.site === code))
      .reduce((acc, q) => acc + q.amount, 0);
  const extraInitial = extras('initial'),
    extraAnnual = extras('annual');
  const fixed =
    extraInitial +
    property +
    val('construction') +
    val('equipment') +
    val('other') +
    val('once') +
    municipal;
  const delay = val('lost') * val('delay');
  const uses = fixed + delay + val('buffer');
  const people = val('jobs') * val('pay'),
    power = val('usage') * val('unitPower'),
    water = val('water') * val('unitWater');
  const propertyTax = p.includeIbi && code === p.location ? taxState(p).ibi || 0 : 0;
  const annual =
    propertyTax +
    extraAnnual +
    people +
    power +
    water +
    val('rent') * 12 +
    val('overhead') +
    val('tax');
  const operating = annual + shock * (power * 0.2 + water * 0.1);
  const needed = Math.max(uses - val('equity'), 0);
  const principal = p.ownLoan === '' ? needed : val('ownLoan');
  const available = p.category === 'land' ? property : val(p.category);
  const eligible = p.allowed === 'yes' ? Math.min(available, val('eligible')) : 0;
  const expected = (Math.min(eligible, val('aid')) * Math.min(100, val('chance'))) / 100;
  const aid = shock > 0 ? 0 : expected;
  const suffix = alternative === 'B' ? 'B' : '';
  const bank = loan(
    principal,
    Math.max(0, val('rate' + suffix) + shock),
    val('term' + suffix),
    val('grace' + suffix),
    val('fee' + suffix),
    val('guarantees' + suffix),
    val('annualFee' + suffix),
  );
  const balance = bank ? val('equity') + principal - uses - bank.opening : null;
  const cash = val('revenue') - operating;
  const service = bank ? bank.payment * 12 + bank.annual : null;
  const coverage = service > 0 && p.revenue !== '' ? cash / service : null;
  const horizon = (years) => {
    if (!bank) return null;
    const row = bank.rows[Math.min(bank.rows.length, 12 * years) - 1];
    const grant = val('receive') > 0 && val('receive') <= years ? aid : 0;
    // Principal repays the initial investment. Add only finance charges to economic cost.
    return {
      years,
      grant,
      financing: row.cost,
      debt: row.balance,
      operating: years * operating,
      total: fixed + delay + years * operating + row.cost - grant,
      treasury: balance + cash * years - row.service + grant,
    };
  };
  return {
    municipal,
    propertyTax,
    extraInitial,
    extraAnnual,
    fixed,
    property,
    delay,
    uses,
    people,
    power,
    water,
    operating,
    principal,
    needed,
    eligible,
    expected,
    bank,
    balance,
    cash,
    service,
    coverage,
    horizon,
  };
}
function timeline(p) {
  const phases = ['tech', 'permit', 'build', 'supply', 'launch'];
  if (phases.some((k) => p[k] === '' || !Number.isInteger(+p[k]) || +p[k] < 0)) return null;
  const setup = +p.tech;
  const facility = +p.permit + +p.build;
  return {
    total: setup + Math.max(facility, +p.supply) + +p.launch + (+p.delay || 0),
    facility,
    setup,
  };
}
function distance(xy, other) {
  if (!xy || !other) return null;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((xy[1] - other[1]) * rad) / 2) ** 2 +
    Math.cos(xy[1] * rad) *
      Math.cos(other[1] * rad) *
      Math.sin(((xy[0] - other[0]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
function rowsFrom(data) {
  const { listings, checks, thumb, incidencias, poi, balance, utilities } = data;
  const towns = new Map();
  for (const a of balance.areas.slice(1))
    for (const n of a.name.split('/')) towns.set(fold(n), a.code);
  const found = new Map();
  const coordinates = (shape) =>
    typeof shape[0] === 'number' ? [shape] : shape.flatMap(coordinates);
  for (const { properties: q, geometry: g } of [...listings.mapped, ...listings.other]) {
    const code = q.CODIGO_INTERNO;
    if (found.has(code)) continue;
    const city = q.Municipio,
      park = q.Poligono_Industrial,
      geo = g ? coordinates(g.coordinates) : null;
    const xy = geo
      ? [0, 1].map((k) => {
          const nums = geo.map((x) => x[k]);
          return (Math.min(...nums) + Math.max(...nums)) / 2;
        })
      : null;
    const title = park
      .toLowerCase()
      .replace(/(^|[ -])\p{L}/gu, (x) => x.toUpperCase())
      .replace('Jundiz', 'Júndiz')
      .replace('Ctv', 'CTV')
      .replace('Lantaron', 'Lantarón');
    const kind = ['Parcela', 'Pabellon', 'Oficina'].indexOf(q.Tipo_de_Inmueble);
    const ref = q.Referencia;
    const town = towns.get(fold(city));
    found.set(code, {
      code,
      city,
      town,
      ref,
      park,
      title,
      kind,
      xy,
      size: q.Superficie || 0,
      seller: q.Vendedor,
      file: q.Enlace_Ficha_Comercial,
      source: q.Enlace_Visor,
      map: q.Enlace_Google,
      thumb: thumb[code]?.[0],
      issue: incidencias[code],
      checks: checks[code],
      services: utilities[park],
      km: poi.filter((o) => o.xy[1] > 42 && o.xy[1] < 44).map((o) => distance(xy, o.xy)),
      search: fold(
        [
          code,
          ref,
          park,
          city,
          q.Vendedor,
          q.Tipo_de_Inmueble,
          title,
          balance.areas.find((a) => a.code === town)?.name,
          ['lursaila solar', 'pabiloia nave', 'bulegoa'][kind],
        ].join(' '),
      ),
    });
  }
  return [...found.values()];
}
function fold(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}

function assess(a, p, confirmed = {}) {
  const stop = [],
    review = [];
  if (a.issue) stop.push('award');
  if (
    a.limit === 'services' &&
    ['industry', 'food', 'wine', 'workshop', 'log'].includes(p.activity)
  )
    stop.push('use');
  if (p.kind !== 'all' && Number(p.kind) !== a.kind) stop.push('kind');
  if (+p.min > 0 && a.size && a.size < +p.min) stop.push('size');
  if (!a.size) review.push('size');
  if (p.town && p.town !== a.town) stop.push('town');
  if (p.node !== 'none' && p.maxKm > 0) {
    if (a.km[p.node] == null) review.push('radius');
    else if (a.km[p.node] > p.maxKm) stop.push('radius');
  }
  const supplied = confirmed?.[a.code]?.power;
  const evidence =
    supplied?.source && supplied?.date && Number.isFinite(supplied.qty) && supplied.qty >= 0;
  if (+p.demand > 0 && evidence && supplied.qty < p.demand) stop.push('power');
  if (!evidence || !+p.demand) review.push('power');
  if (a.checks?.flood?.length) review.push('flood');
  if (a.checks?.soil?.length) review.push('soil');
  if (!a.xy) review.push('geo');
  return { stop, review, supplied: evidence ? supplied : null };
}

export { empty, clean, loan, budget, timeline, distance, rowsFrom, fold, assess };

// Diff consecutive published snapshots only. Missing observations are never zero.
function editionEvents(observations, revisions) {
  const events = [];
  for (let i = 1; i < revisions.length; i++) {
    const current = revisions[i],
      prior = revisions[i - 1];
    for (const [k, v] of Object.entries(current.pages)) {
      const old = prior.pages[k];
      const added = v.links.filter((h) => !old?.links.includes(h)),
        removed = (old?.links || []).filter((h) => !v.links.includes(h));
      if (added.length || removed.length || v.sha256 !== old?.sha256)
        events.push({
          date: current.date,
          kind: 'REE',
          source: k,
          added: added.length,
          removed: removed.length,
          url: v.url,
        });
    }
  }
  for (let i = 1; i < observations.length; i++) {
    const current = observations[i],
      prior = observations[i - 1];
    for (const k of ['demand', 'generation', 'td', 'tg']) {
      if (current.sources[k]?.sha256 === prior.sources[k]?.sha256) continue;
      events.push({
        date: current.retrieved,
        kind: 'CNMC',
        source: k,
        period: current.period,
        from: prior[k]?.length,
        to: current[k]?.length,
        url: current.sources[k]?.url,
      });
    }
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}

export { editionEvents };

'use strict';
let deskData = {},
  studyRows = [],
  studyOne = null,
  deskTab = 'brief',
  sessionGeo = new Map(),
  routeEdits = {},
  levelEdits = {},
  footEdits = {},
  deskScope = 'good';
const initialBrief = () => ({
  w: 30,
  l: 50,
  h: 9,
  m: 3,
  city: '',
  min: 0,
  node: 1,
  dist: 0,
  grade: 0,
  power: 250,
  water: 1,
  gas: 0,
  fiber: 300,
  vehicle: 'rigid',
  gate: 8,
  radius: 12,
  budget: 0,
  land: 100,
  build: 650,
  pave: 35,
  cut: 12,
  fill: 16,
  hook: 45000,
  fees: 8,
  reserve: 12,
  avoid: false,
  mustTurn: false,
  confirmed: false,
  documented: false,
  sort: 'balance',
  edited: false,
});
let project = { ...initialBrief(), ...read('brief-v3', {}) },
  verifications = read('confirm-v3', {});
const cash = (v) => (Number.isFinite(v) ? fmt(Math.round(v)) + ' €' : '—');
const pct = (v) => fmt(v) + ' %';
const keysNet = ['power', 'water', 'gas', 'fiber'];
const serviceName = () => ({
  power: t('Potencia eléctrica', 'Potentzia elektrikoa'),
  water: t('Agua', 'Ura'),
  gas: t('Gas canalizado', 'Gas kanalizatua'),
  fiber: t('Fibra óptica', 'Zuntz optikoa'),
});
const serviceUnit = { power: 'kW', water: 'm³/h', gas: 'Nm³/h', fiber: 'Mb/s' };
const serviceIcon = {
  power: 'zap',
  water: 'droplets',
  gas: 'flame',
  fiber: 'cable',
};
const evidenceTxt = (obj) => obj?.[eu ? 'eu' : 'es'] || obj?.es || '';
const saleFlag = (a) => deskData.incidencias?.[a.code];
const topo = (a) => (a.thumb ? deskData.terrain?.[a.code] : null);
const geoSource =
  'https://www.euskadi.eus/web01-a2ogaeko/es/contenidos/ds_geograficos/md_ideeu_wcs_cartografia/es_def/index.shtml';
const fiberSource =
  'https://digital.gob.es/telecomunicaciones-infraestructuras-digitales/areas-interes/banda-ancha/informacion-cobertura/mapas-servicios-banda-ancha';
function network(a, p, k) {
  const fact = deskData.utilities?.[a.park]?.[k],
    v = verifications[a.code]?.[k];
  const valid = v && Number.isFinite(v.qty) && v.qty >= 0 && v.source && v.date;
  const state = valid
    ? v.qty >= p[k]
      ? 'user'
      : 'short'
    : fact?.status === 'absent'
      ? 'absent'
      : fact?.status === 'context'
        ? 'context'
        : fact?.status === 'planned'
          ? 'planned'
          : fact
            ? 'park'
            : 'unknown';
  const known = ['user', 'park'].includes(state);
  return {
    k,
    required: p[k] > 0,
    qty: p[k],
    fact,
    user: valid ? v : null,
    state,
    known,
    blocked: !!(p[k] > 0 && ['short', 'absent'].includes(state)),
  };
}
function workLevels(d, offset = 0) {
  if (!d) return null;
  let cut = 0,
    fill = 0;
  for (let i = 0; i < d.hist.length; i += 2) {
    const v = (d.hist[i] / 100 - offset) * d.hist[i + 1];
    if (v > 0) cut += v;
    else fill -= v;
  }
  return {
    cut: Math.round(cut),
    fill: Math.round(fill),
    z: Math.round((d.avg + offset) * 100) / 100,
    offset,
  };
}
function estimate(a, p, earth, preview = false) {
  if (!a.area || !earth) return null;
  const landRate = preview
    ? p.land
    : (verifications[a.code]?.plotRate ?? p.land);
  const land = a.area * landRate,
    build = p.w * p.l * p.build,
    yard = Math.max(0, a.area - p.w * p.l) * p.pave,
    earthCost = earth.cut * p.cut + earth.fill * p.fill;
  const works = build + yard + earthCost + p.hook,
    fees = (works * p.fees) / 100,
    reserve = ((works + fees) * p.reserve) / 100;
  return {
    landRate,
    land,
    build,
    yard,
    earthCost,
    hook: p.hook,
    fees,
    reserve,
    total: land + works + fees + reserve,
    base: land + works + fees,
  };
}
function footprint(a, p) {
  let hit = sessionGeo.get(a);
  if (!hit) {
    hit = { plan: metricPlan(a) };
    sessionGeo.set(a, hit);
  }
  const tag = [p.w, p.l, p.m].join(',');
  if (hit.tag !== tag) {
    hit.tag = tag;
    hit.v = candidate(hit.plan, p, true) || candidate(hit.plan, p);
  }
  const pose = footEdits[a.code];
  const raw = pose && pose.tag === tag ? pose.v : hit.v;
  const v = raw
    ? { w: p.w, l: p.l, h: p.h, m: p.m, angle: raw.angle, x: raw.x, y: raw.y }
    : null;
  return { plan: hit.plan, v, hit };
}
function predict(a, p) {
  const d = topo(a),
    earth = workLevels(d, levelEdits[a.code] || 0),
    cost = estimate(a, p, earth);
  const nets = keysNet.map((k) => network(a, p, k)),
    needs = nets.filter((n) => n.required),
    pending = needs.filter((n) => n.state !== 'user'),
    evidence = needs.filter((n) => n.known);
  const reasons = [],
    warning = saleFlag(a),
    distKm = a.dists[p.node];
  const { plan, v, hit } = a.geom ? footprint(a, p) : {};
  if (deskData.kan?.[a.code] && p.w * p.l > deskData.kan[a.code].footprint)
    reasons.push(
      t('Supera ocupación en ficha', 'Fitxako okupazioa gainditzen du'),
    );
  if (warning)
    reasons.push(t('Adjudicación anunciada', 'Esleipena iragarrita'));
  if (p.city && a.city !== p.city)
    reasons.push(t('Otro municipio', 'Beste udalerri bat'));
  if (!v)
    reasons.push(t('Sin encaje automático', 'Doikuntza automatikorik gabe'));
  if (a.area < p.min)
    reasons.push(t('Superficie insuficiente', 'Azalera txikiegia'));
  if (p.dist && distKm > p.dist)
    reasons.push(t('Fuera del radio', 'Erradiotik kanpo'));
  if (p.grade && (!d || d.grade > p.grade))
    reasons.push(
      t('Pendiente superior o desconocida', 'Malda handiagoa edo ezezaguna'),
    );
  if (p.avoid && (!a.check || a.check.flood.length || a.check.soil.length))
    reasons.push(
      t(
        'Cruce ambiental o sin evaluar',
        'Ingurumen-gainjartzea edo ebaluatu gabe',
      ),
    );
  for (const n of needs)
    if (n.blocked)
      reasons.push(
        serviceName()[n.k] +
          t(' insuficiente o ausente', ' eskasa edo falta da'),
      );
  if (p.documented && needs.some((n) => !n.known && !n.blocked))
    reasons.push(t('Red sin documentar', 'Dokumentatu gabeko sarea'));
  if (p.budget && (!cost || cost.total > p.budget))
    reasons.push(
      t(
        'Fuera de presupuesto o sin estimar',
        'Aurrekontutik kanpo edo kalkulatu gabe',
      ),
    );
  let turn = null;
  if (p.vehicle !== 'none' && v) {
    const tt = JSON.stringify([
      v,
      p.vehicle,
      p.gate,
      p.radius,
      routeEdits[a.code],
    ]);
    if (hit.tt !== tt) {
      hit.turn = autoTurn(a, plan, v, p, routeEdits[a.code]);
      hit.tt = tt;
    }
    turn = hit.turn;
  }
  if (p.mustTurn && p.vehicle !== 'none' && !turn?.ok)
    reasons.push(
      t('Sin giro validado en la simulación', 'Simulazioan bira egokirik ez'),
    );
  if (p.confirmed && pending.length)
    reasons.push(
      t('Falta capacidad confirmada', 'Egiaztatutako ahalmena falta da'),
    );
  const conflicts =
    Number(!!a.check?.flood.length) + Number(!!a.check?.soil.length);
  return {
    a,
    d,
    earth,
    cost,
    nets,
    needs,
    pending,
    evidence,
    reasons,
    warning,
    distKm,
    plan,
    v,
    turn,
    conflicts,
  };
}
const weights = {
  balance: [30, 20, 20, 15, 15],
  cost: [60, 10, 10, 10, 10],
  access: [10, 45, 10, 10, 25],
  services: [15, 10, 50, 10, 15],
  terrain: [15, 10, 10, 50, 15],
};
const weightNames = () => [
  t('Coste', 'Kostua'),
  t('Cercanía', 'Hurbiltasuna'),
  t('Redes', 'Sareak'),
  t('Terreno', 'Lurra'),
  t('Giro', 'Biraketa'),
];
function rankProject(p) {
  const rows = assets.filter((a) => a.type === 0).map((a) => predict(a, p));
  const valid = rows.filter((r) => !r.reasons.length);
  const costs = valid.filter((r) => r.cost).map((r) => r.cost.total),
    low = Math.min(...costs);
  const w = weights[p.sort] || weights.balance;
  for (const r of rows) {
    const ratios = [
      r.cost ? (r.cost.total === low ? 1 : low / Math.max(1, r.cost.total)) : 0,
      Math.max(0, 1 - r.distKm / (p.dist || 50)),
      r.needs.length
        ? r.needs.reduce(
            (sum, n) =>
              sum + (n.state === 'user' ? 1 : n.state === 'park' ? 0.5 : 0),
            0,
          ) / r.needs.length
        : 1,
      r.d ? Math.max(0, 1 - r.d.grade / 10) : 0,
      p.vehicle === 'none' || r.turn?.ok ? 1 : 0,
    ];
    r.points = w.map(
      (n, i) => Math.round(n * Math.max(0, Math.min(1, ratios[i])) * 10) / 10,
    );
    r.score = r.reasons.length
      ? null
      : Math.round(r.points.reduce((a, b) => a + b, 0));
  }
  return rows.sort(
    (a, b) =>
      (b.score ?? -1) - (a.score ?? -1) ||
      a.reasons.length - b.reasons.length ||
      a.conflicts - b.conflicts ||
      (a.cost?.total ?? Infinity) - (b.cost?.total ?? Infinity) ||
      a.distKm - b.distKm ||
      a.a.code.localeCompare(b.a.code),
  );
}
const goodRows = () => studyRows.filter((r) => !r.reasons.length);
const reasonFor = (r) =>
  r.reasons.length
    ? r.reasons.join(' · ')
    : [
        r.needs.length
          ? r.evidence.length +
            '/' +
            r.needs.length +
            ' ' +
            t('redes con datos', 'sare datuekin')
          : t('Sin demanda de redes', 'Sare-eskakizunik gabe'),
        r.turn
          ? r.turn.ok
            ? t('Giro con encaje', 'Biraketa egokia')
            : t('Revisar giro', 'Berrikusi bira')
          : null,
        r.conflicts ? t('Cruce ambiental', 'Ingurumen-gainjartzea') : null,
      ]
        .filter(Boolean)
        .join(' · ');
const statusNet = (s) =>
  ({
    context: t('Antecedente', 'Aurrekaria'),
    absent: t('Sin red', 'Sarerik gabe'),
    short: t('Insuficiente', 'Gutxiegi'),
    user: t('Dato propio', 'Zure datua'),
    park: t('En el polígono', 'Industrialdean'),
    planned: t('Prevista', 'Aurreikusita'),
    unknown: t('Sin dato', 'Daturik gabe'),
  })[s];
const costLines = (r, p) =>
  r.cost
    ? [
        [
          t('Suelo', 'Lurra'),
          r.cost.land,
          fmt(r.a.area) + ' m² × ' + fmt(r.cost.landRate) + ' €/m²',
        ],
        [
          t('Nave', 'Nabea'),
          r.cost.build,
          area(p.w * p.l) + ' × ' + fmt(p.build) + ' €/m²',
        ],
        [
          t('Exterior', 'Kanpoaldea'),
          r.cost.yard,
          area(Math.max(0, r.a.area - p.w * p.l)) +
            ' × ' +
            fmt(p.pave) +
            ' €/m²',
        ],
        [
          t('Tierras', 'Lur-mugimendua'),
          r.cost.earthCost,
          fmt(r.earth.cut) +
            ' m³ × ' +
            fmt(p.cut) +
            ' € + ' +
            fmt(r.earth.fill) +
            ' m³ × ' +
            fmt(p.fill) +
            ' €',
        ],
        [
          t('Acometidas', 'Harguneak'),
          r.cost.hook,
          t('Importe fijo', 'Kopuru finkoa'),
        ],
        [
          t('Honorarios', 'Ordainsariak'),
          r.cost.fees,
          pct(p.fees) +
            ' ' +
            t('de obra y acometidas', 'obren eta harguneen gainean'),
        ],
        [
          t('Imprevistos', 'Ezustekoak'),
          r.cost.reserve,
          pct(p.reserve) + ' ' + t('sin suelo', 'lurra kenduta'),
        ],
      ]
    : [];
function checkList(r) {
  return [
    t(
      'Confirmar titularidad, disponibilidad y oferta por escrito.',
      'Egiaztatu jabetza, eskuragarritasuna eta eskaintza idatziz.',
    ),
    t(
      'Validar uso, ocupación, altura y retranqueos con el ayuntamiento.',
      'Egiaztatu erabilera, okupazioa, altuera eta atzeraemanguneak udalean.',
    ),
    ...(r.pending.length
      ? [
          t(
            'Pedir condiciones de conexión para ',
            'Eskatu konexio-baldintzak ',
          ) +
            r.pending
              .map(
                (n) =>
                  serviceName()[n.k] +
                  ' ' +
                  fmt(n.qty) +
                  ' ' +
                  serviceUnit[n.k],
              )
              .join(', ') +
            '.',
        ]
      : []),
    t(
      'Encargar topografía, geotecnia y revisión ambiental.',
      'Eskatu topografia, geoteknia eta ingurumen-azterketa.',
    ),
    ...(r.turn
      ? [
          t(
            'Verificar vado, giro y obstáculos con el vehículo real.',
            'Egiaztatu ibilgailuen pasabidea, bira eta oztopoak benetako ibilgailuarekin.',
          ),
        ]
      : []),
    t(
      'Sustituir hipótesis de coste por presupuestos.',
      'Ordeztu kostu-hipotesiak aurrekontuekin.',
    ),
  ];
}

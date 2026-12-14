'use strict';
// Power in MW, point and customer records in kW or MW as labelled, annual energy in MWh.
const energyModel = (() => {
  const defaults = () => ({
    mw: 10,
    shift: 'continuous',
    use: 70,
    price: 95,
    roof: 'design',
    cover: 65,
    density: 210,
    pvRate: 750,
    maintenance: 6,
    detour: 1.35,
    lineRate: 250000,
    plant: '',
    reinforce: '',
    years: 10,
  });
  const presets = [5, 10, 25, 50];
  const clock = Array.from({ length: 8760 }, (_, i) => {
    const time = Date.UTC(2023, 0, 1, i);
    // Europe/Madrid DST, 2023. Hourly PV data are stored by UTC interval.
    const offset =
      time >= Date.UTC(2023, 2, 26, 1) && time < Date.UTC(2023, 9, 29, 1)
        ? 2
        : 1;
    const local = new Date(time + offset * 3600000);
    return {
      month: local.getUTCMonth(),
      hour: local.getUTCHours(),
      day: local.getUTCDay(),
      iso: new Date(time).toISOString().slice(0, 13) + ':00Z',
    };
  });
  function loadShape(p, actual) {
    let sum = 0,
      peak = 0;
    const hourly = new Float64Array(8760);
    for (let i = 0; i < hourly.length; i++) {
      const { hour: h, day: d } = clock[i],
        week = d > 0 && d <= 5;
      const running =
        p.shift === 'continuous' ||
        (p.shift === 'double' && week && h >= 6 && h < 22) ||
        (p.shift === 'day' && week && h >= 8 && h < 16) ||
        (p.shift === 'night' &&
          ((week && h >= 22) || (d >= 2 && d <= 6 && h < 6)));
      const kW = actual ? actual[i] : running ? (p.mw * 1000 * p.use) / 100 : 0;
      if (!Number.isFinite(kW) || kW < 0) throw Error('kW');
      hourly[i] = kW;
      sum += kW;
      peak = Math.max(peak, kW);
    }
    if (sum <= 0 || peak > p.mw * 1000 + 0.000001) throw Error('MW');
    return { hourly, peak, total: sum / 1000 };
  }
  function loadCSV(text) {
    const lines = text
      .replace(/^\uFEFF/, '')
      .trim()
      .split(/\r?\n/);
    if (lines.length === 8761 && /^(?:utc[;,])?kw$/i.test(lines[0].trim()))
      lines.shift();
    if (lines.length !== 8760) throw Error('8760');
    let peak = 0;
    const vals = lines.map((l, i) => {
      const start = clock[i].iso;
      let raw = l.trim();
      if (raw.startsWith(start + ';') || raw.startsWith(start + ','))
        raw = raw.slice(start.length + 1);
      if (!/^\d+([.,]\d+)?$/.test(raw)) throw Error(String(i + 1));
      const val = Number(raw.replace(',', '.'));
      if (val > 1000000 || !Number.isFinite(val)) throw Error(String(i + 1));
      peak = Math.max(peak, val);
      return val;
    });
    if (!peak) throw Error('0');
    return { vals, peak };
  }
  function prepareSolar(meta, buffer) {
    const parks = Object.entries(meta.parks);
    if (buffer.byteLength !== parks.length * 8760 * 2) throw Error('PVGIS');
    const view = new DataView(buffer);
    return Object.fromEntries(
      parks.map(([key, p], j) => {
        const totals = Array(12).fill(0),
          solar = new Float64Array(8760);
        for (let i = 0; i < 8760; i++) {
          const val = view.getUint16((j * 8760 + i) * 2, true);
          totals[clock[i].month] += val;
          solar[i] = val;
        }
        if (
          totals.some((x) => x <= 0) ||
          p.monthly.length !== 12 ||
          p.monthly.some((x) => !Number.isFinite(x) || x <= 0)
        )
          throw Error(key);
        for (let i = 0; i < 8760; i++) {
          const m = clock[i].month;
          solar[i] *= p.monthly[m] / totals[m];
        }
        return [key, { ...p, solar }];
      }),
    );
  }
  function energyBalance(load, solar, kWp, detail = false) {
    let self = 0,
      prod = 0;
    const monthly = detail
      ? Array.from({ length: 12 }, () => ({ use: 0, prod: 0, self: 0 }))
      : null;
    for (let i = 0; i < 8760; i++) {
      const pv = solar[i] * kWp,
        cons = load.hourly[i],
        coincident = Math.min(cons, pv);
      prod += pv;
      self += coincident;
      if (monthly) {
        const m = monthly[clock[i].month];
        m.use += cons / 1000;
        m.prod += pv / 1000;
        m.self += coincident / 1000;
      }
    }
    self /= 1000;
    prod /= 1000;
    return {
      prod,
      self,
      imports: Math.max(0, load.total - self),
      exports: Math.max(0, prod - self),
      share: (100 * self) / load.total,
      used: prod ? (100 * self) / prod : 0,
      monthly,
    };
  }
  // This sensitivity keeps the footprint centre and bearing. It cannot certify planning permission.
  function roofArea(r, scenario, kan) {
    if (!r.v || !r.plan) return null;
    const v = r.v,
      base = v.w * v.l,
      limit = kan?.footprint ?? Infinity;
    if (base > limit || !geometryFits(r.plan, v)) return null;
    if (scenario.roof === 'design') return base;
    let lo = 1,
      hi = Math.sqrt(Math.max(1, Math.min(0.5 * r.a.area, limit) / base));
    for (let it = 0; it < 12; it++) {
      const k = (lo + hi) / 2;
      if (geometryFits(r.plan, { ...v, w: v.w * k, l: v.l * k })) lo = k;
      else hi = k;
    }
    return base * lo * lo;
  }
  function make(r, p, load, solar, grid, manual = {}, kan) {
    const a = r.a,
      n = r.nets.find((n) => n.k === 'power'),
      record = n?.user;
    const nearby = a.thumb ? grid?.around?.items[a.code] : null;
    const stations = (nearby?.i || [])
      .map(([id, distance]) => {
        const entry = grid.byId[id];
        if (!entry) return null;
        return {
          id,
          distance,
          name: entry.name || entry.id,
          points: [],
          kv: entry.kv,
          star: false,
          firm: null,
        };
      })
      .filter(Boolean);
    const station =
      stations.find((s) => s.id === manual.station) || stations[0];
    const link = nearby?.h?.[0],
      wire = link ? { line: grid.byId[link[0]], distance: link[1] } : null;
    const status = record
      ? record.qty >= p.mw * 1000
        ? 'enough'
        : 'short'
      : n?.state === 'absent'
        ? 'absent'
        : !station
          ? 'unknown'
          : station.firm != null && station.firm >= p.mw
            ? 'published'
            : 'unknown';
    const area = roofArea(r, p, kan);
    const sun = area != null && a.thumb ? solar?.[a.park] : null;
    const kWp = sun ? (((area * p.cover) / 100) * p.density) / 1000 : null;
    const bal = sun ? energyBalance(load, sun.solar, kWp) : null;
    const saving = bal ? bal.self * p.price - kWp * p.maintenance : null;
    const pv = bal ? kWp * p.pvRate : null;
    const length = station
      ? (manual.length ?? (station.distance * p.detour) / 1000)
      : null;
    const line = length == null ? null : length * p.lineRate;
    const purchased = bal ? bal.imports * p.price : null;
    const current = manual.mw === p.mw && manual.node === station?.id;
    const reinforce =
      (current ? manual.reinforce : null) ??
      (p.reinforce === '' ? null : p.reinforce);
    const plant =
      (current ? manual.plant : null) ?? (p.plant === '' ? null : p.plant);
    const estimate = line != null && pv != null ? pv + line : null;
    const annual = bal ? purchased + kWp * p.maintenance : null;
    return {
      r,
      a,
      record,
      n,
      status,
      stations,
      station,
      wire,
      area,
      sun,
      kWp,
      bal,
      saving,
      pv,
      length,
      line,
      purchased,
      plant,
      reinforce,
      estimate,
      annual,
      current,
      excluded: !!r.reasons.length,
      missing: estimate == null,
      roi: saving > 0 && pv ? pv / saving : null,
    };
  }
  function rank(rows, p) {
    const valid = rows.filter((x) => !x.excluded && !x.missing);
    const includePlant =
      valid.length > 0 && valid.every((x) => x.plant != null);
    const includeReinforce =
      valid.length > 0 && valid.every((x) => x.reinforce != null);
    for (const x of rows) {
      x.complete = x.plant != null && x.reinforce != null && x.estimate != null;
      x.capex =
        x.estimate == null
          ? null
          : x.estimate +
            (includePlant ? (x.plant ?? 0) : 0) +
            (includeReinforce ? (x.reinforce ?? 0) : 0);
      x.cost = x.capex == null ? null : x.capex + p.years * x.annual;
      x.fullCost = x.complete
        ? x.estimate + x.plant + x.reinforce + p.years * x.annual
        : null;
    }
    const can = (x) => (x.status === 'enough' ? 0 : 1);
    const index = (x) => (x.excluded ? 2 : x.missing ? 1 : 0);
    rows.sort(
      (a, b) =>
        index(a) - index(b) ||
        can(a) - can(b) ||
        (a.cost ?? Infinity) - (b.cost ?? Infinity) ||
        a.a.code.localeCompare(b.a.code),
    );
    return { includePlant, includeReinforce, rows };
  }
  return {
    defaults,
    presets,
    clock,
    loadShape,
    loadCSV,
    prepareSolar,
    energyBalance,
    roofArea,
    make,
    rank,
  };
})();

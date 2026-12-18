'use strict';
// Power in kW, battery in kWh. Same total process energy in every working pattern.
// The economics operate in constant euros. Access capacity is checked separately.
const factoryCore = (() => {
  // Use a cyclic local year for synthetic shifts. PVGIS ends with the first
  // civil hour of next January, mapped to Sunday 1 January for this calendar.
  const clock = energyModel.clock.map((c, i) =>
    i === 8759 ? { ...c, day: 0 } : c,
  );
  const defaults = () => ({
    process: 'batch',
    mw: 1,
    hours: 2080,
    base: 40,
    w: 30,
    l: 50,
    fixed: 65,
    shift: 'auto',
    extra: 42,
    late: 16,
    margin: 5,
    peak: 142,
    valley: 76,
    kwYear: 28,
    sun: 'auto',
    roof: 65,
    density: 210,
    pvPrice: 750,
    pvOM: 6,
    bat: 'auto',
    battery: 220,
    eff: 90,
    replace: 65,
    discount: 4,
    land: 100,
    build: 650,
    machine: 0,
    urban: '',
    cap: 0,
    limit: 0,
    span: 1.35,
    wire: 250000,
    plant: '',
    reinforce: '',
  });
  function schedule(p, shift, actual) {
    const load = new Float64Array(8760),
      high = new Uint8Array(8760);
    let count = 0,
      late = 0;
    for (let i = 0; i < load.length; i++) {
      const { hour: h, day: d } = clock[i],
        wd = d >= 1 && d <= 5;
      high[i] = +(wd && h >= 8 && h < 20);
      const on =
        shift === 'csv'
          ? actual[i] > 0
          : shift === 'continuous' ||
            (shift === 'day' && wd && h >= 8 && h < 16) ||
            (shift === 'double' && wd && h >= 6 && h < 22) ||
            (shift === 'triple' && wd) ||
            (shift === 'night' &&
              ((wd && h >= 22) || (d >= 2 && d <= 6 && h < 6)));
      if (on) {
        count++;
        if (!wd || h < 6 || h >= 22) late++;
        load[i] = 1;
      }
    }
    if (!count || (!actual && p.hours > count)) return;
    const speed = actual ? 1 : p.hours / count;
    let peak = 0,
      demand = 0;
    for (let i = 0; i < load.length; i++) {
      load[i] = actual ? actual[i] : p.base + load[i] * p.mw * 1000 * speed;
      peak = Math.max(peak, load[i]);
      demand += load[i];
    }
    const staff = actual
      ? 0
      : Math.max(0, count - p.hours) * p.extra + late * p.late;
    const length = Math.ceil(
      (p.l * (p.fixed + (100 - p.fixed) * speed)) / 100 - 1e-8,
    );
    return {
      shift,
      load,
      high,
      count,
      late,
      speed,
      demand,
      peak,
      staff,
      length,
      access: Math.ceil(peak * (1 + p.margin / 100) - 1e-7),
    };
  }
  function variants(p, actual) {
    const shifts = actual
      ? ['csv']
      : p.shift === 'auto'
        ? ['day', 'double', 'night', 'triple', 'continuous']
        : [p.shift];
    return shifts
      .map((k) => schedule(p, k, actual))
      .filter(Boolean)
      .flatMap((d) =>
        [...new Set([d.length, Math.ceil(p.l), Math.ceil(d.length * 1.25)])]
          .filter((l) => l <= 1000)
          .map((l) => ({ ...d, l, w: p.w, area: p.w * l })),
      );
  }
  function dispatch(p, d, solar, pv, capacity, policy, log = null) {
    const rate = capacity / 2,
      eff = Math.sqrt(p.eff / 100),
      limit = capacity * 0.9;
    const ceiling =
      policy === 'shave'
        ? Math.max(0, d.peak - (limit * eff) / 8)
        : d.peak * 0.88;
    let green = 0,
      grey = 0,
      input = 0,
      gridIn = 0,
      output = 0,
      solarUse = 0,
      generated = 0,
      excess = 0,
      purchases = 0,
      energy = 0,
      peak = 0,
      direct = 0,
      through = 0;
    for (let i = 0; i < 8760; i++) {
      const gen = solar[i] * pv,
        load = d.load[i],
        self = Math.min(gen, load),
        high = d.high[i];
      let buy = load - self,
        spill = gen - self;
      const charge = Math.min(
        spill,
        rate,
        Math.max(0, limit - green - grey) / eff,
      );
      green += charge * eff;
      spill -= charge;
      let fromGrid = 0,
        discharge = 0;
      if (
        ((policy === 'valley' && p.valley < (p.peak * p.eff) / 100) ||
          (policy === 'shave' && buy < ceiling)) &&
        !high
      ) {
        fromGrid = Math.max(
          0,
          Math.min(rate - charge, (limit - green - grey) / eff, ceiling - buy),
        );
        grey += fromGrid * eff;
        buy += fromGrid;
      } else if (buy > 0) {
        const need = policy === 'shave' ? Math.max(0, buy - ceiling) : buy;
        discharge = Math.min(need, rate, (green + grey) * eff);
        const usedGreen = Math.min(discharge / eff, green);
        solarUse += usedGreen * eff;
        green = Math.max(0, green - usedGreen);
        grey = Math.max(0, grey - (discharge / eff - usedGreen));
        buy -= discharge;
      }
      generated += gen;
      direct += self;
      solarUse += self;
      excess += spill;
      input += charge + fromGrid;
      gridIn += fromGrid;
      output += discharge;
      purchases += buy;
      peak = Math.max(peak, buy);
      energy += (buy * (high ? p.peak : p.valley)) / 1000;
      through += discharge / eff;
      if (log)
        log.push([
          i,
          load,
          gen,
          charge,
          fromGrid,
          discharge,
          green + grey,
          buy,
          spill,
          high ? p.peak : p.valley,
        ]);
    }
    const contract = Math.ceil(peak * (1 + p.margin / 100) - 1e-7);
    const fixed = contract * p.kwYear,
      om = pv * p.pvOM + capacity * p.battery * 0.01;
    return {
      peak,
      contract,
      energy,
      fixed,
      om,
      fee: energy + fixed + om,
      generated,
      direct,
      solarUse,
      purchases,
      excess,
      gridIn,
      input,
      output,
      end: green + grey,
      loss: Math.max(0, input - output - green - grey),
      cycles: limit ? through / limit : 0,
    };
  }
  function options(p, d, solar) {
    const powers = p.sun === 'auto' ? [0, 0.5, 1] : [+p.sun],
      batteries = p.bat === 'auto' ? [0, 0.5, 1, 2] : [+p.bat];
    const result = [];
    for (const pv of new Set(
      powers.map((f) => ((((d.area * p.roof) / 100) * p.density) / 1000) * f),
    )) {
      for (const cap of new Set(batteries.map((f) => Math.round(f * d.peak)))) {
        for (const policy of !cap ? ['off'] : ['solar', 'valley', 'shave']) {
          if (!pv && policy === 'solar' && p.bat === 'auto') continue;
          const flow = dispatch(p, d, solar, pv, cap, policy);
          const batCost = cap * p.battery,
            pvCost = pv * p.pvPrice;
          result.push({
            pv,
            cap,
            policy,
            flow,
            pvCost,
            batCost,
            rep: (batCost * p.replace) / 100,
          });
        }
      }
    }
    return result;
  }
  function lifetime(capex, annual, replacement, p) {
    const r = 1 + p.discount / 100;
    return (
      capex +
      annual * (r === 1 ? 20 : (1 - r ** -20) / (r - 1)) +
      replacement / r ** 10
    );
  }
  // The peak/valley price ratio is unchanged. For positive multipliers,
  // dispatch, power fees, staffing and replacement do not change.
  function reprice(row, multiplier, p) {
    return lifetime(
      row.initial,
      row.running + row.a.flow.energy * (multiplier - 1),
      row.a.rep,
      p,
    );
  }
  function sensitivity(rows, selected, p) {
    const pool = rows.filter(
      (r) => r.candidate.confirmed === selected.candidate.confirmed,
    );
    return [0.75, 1, 1.25, 1.5].map((multiplier) => {
      let best = selected,
        cost = reprice(selected, multiplier, p),
        minimum = cost;
      for (const row of pool) {
        const amount = reprice(row, multiplier, p);
        if (
          amount < minimum ||
          (amount === minimum && row.initial < best.initial)
        ) {
          minimum = amount;
          best = row;
        }
      }
      return { multiplier, best, cost, minimum, difference: cost - minimum };
    });
  }
  function urbanCost(p, a) {
    if (!/no\s+urbaniza/i.test(a.ref)) return 0;
    return p.urban === '' || p.urban == null ? null : a.area * p.urban;
  }
  function results(p, raw) {
    // Include a cost category in the common comparison only if every feasible option has a figure.
    let rows = [],
      tested = 0;
    const deferred = new Set();
    for (const { d, plants, systems } of raw) {
      for (const candidate of plants) {
        const costs = systems[candidate.park];
        const siteWork = urbanCost(p, candidate.r.a);
        if (siteWork === null) {
          deferred.add(candidate.code);
          continue;
        }
        if (!costs) continue;
        tested += costs.length;
        for (const a of costs) {
          const { flow } = a;
          if (p.limit > 0 && flow.contract > p.limit) continue;
          const upfront =
            candidate.civil +
            siteWork +
            candidate.line +
            p.machine +
            a.pvCost +
            a.batCost;
          const known =
            upfront + (candidate.plant ?? 0) + (candidate.reinforce ?? 0);
          if (p.cap && known > p.cap) continue;
          rows.push({ candidate, d, a, siteWork, known, upfront });
        }
      }
    }
    const plant =
        rows.length > 0 && rows.every((x) => x.candidate.plant != null),
      reinforce =
        rows.length > 0 && rows.every((x) => x.candidate.reinforce != null);
    for (const x of rows) {
      const { candidate: c, d, a } = x;
      x.initial =
        x.upfront + (plant ? c.plant : 0) + (reinforce ? c.reinforce : 0);
      x.running = d.staff + a.flow.fee;
      x.bill = a.flow.fee * 20 + a.rep;
      x.powerTotal =
        x.bill +
        a.pvCost +
        a.batCost +
        c.line +
        (plant ? c.plant : 0) +
        (reinforce ? c.reinforce : 0);
      x.total = x.initial + 20 * x.running + a.rep;
      x.present = lifetime(x.initial, x.running, a.rep, p);
    }
    rows.sort(
      (a, b) =>
        Number(b.candidate.confirmed) - Number(a.candidate.confirmed) ||
        a.present - b.present ||
        a.initial - b.initial ||
        a.candidate.code.localeCompare(b.candidate.code),
    );
    const best = [],
      seen = new Set();
    for (const x of rows)
      if (!seen.has(x.candidate.code)) {
        best.push(x);
        seen.add(x.candidate.code);
      }
    return { plant, reinforce, tested, rows, best, deferred };
  }
  return {
    clock,
    urbanCost,
    defaults,
    schedule,
    variants,
    dispatch,
    options,
    lifetime,
    reprice,
    sensitivity,
    results,
  };
})();

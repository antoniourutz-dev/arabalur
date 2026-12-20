'use strict';
const industrialLab = (() => {
  const core = factoryCore;
  let p,
    sun,
    grid,
    rawCurve,
    curve,
    runId = 0,
    worker,
    output,
    chosenIndex = 0,
    mode = 'optimizar',
    focus = '',
    sort = 'present',
    items = [],
    book,
    tech,
    plans,
    plants,
    weights,
    month = 5,
    day = 'work',
    geoScope = '01',
    period = 2024,
    localIndex = 16,
    pattern = '',
    tag = '',
    search = '',
    kind = '',
    state = '',
    page = 0;
  const title = () => t('Industria y energía', 'Industria eta energia');
  const nav = () => ({
    optimizar: t('Optimizar fábrica', 'Fabrika optimizatu'),
    balance: t('Consumo y generación', 'Kontsumoa eta sorkuntza'),
    centrales: t('Centrales', 'Zentralak'),
    planes: t('Ampliaciones', 'Zabalkuntzak'),
  });
  const shifts = () => ({
    auto: t('Comparar turnos', 'Txandak alderatu'),
    day: t('Diurno · L–V 08–16', 'Egunez · Al–Or 08–16'),
    double: t('Doble · L–V 06–22', 'Bikoitza · Al–Or 06–22'),
    night: t('Nocturno · L–V 22–06', 'Gauez · Al–Or 22–06'),
    triple: t('Tres turnos · L–V', 'Hiru txanda · Al–Or'),
    continuous: t('Continuo · 24/7', 'Etengabe · 24/7'),
    csv: t('Curva propia', 'Zure kurba'),
  });
  const presets = () => ({
    batch: t('Fabricación por lotes', 'Sortakako fabrikazioa'),
    cold: t('Frío industrial', 'Hotz industriala'),
    press: t('Prensas y mecanizado', 'Prentsak eta mekanizazioa'),
    continuous: t('Proceso continuo', 'Prozesu jarraitua'),
    custom: t('A medida', 'Neurrira'),
  });
  const scenarios = {
    batch: [1, 2080, 40, 30, 50, 65, 42, 16],
    cold: [0.35, 4160, 350, 40, 65, 90, 8, 2],
    press: [5, 2080, 85, 50, 90, 55, 125, 32],
    continuous: [10, 8760, 150, 60, 100, 100, 0, 0],
  };
  const profiles = ['mw', 'hours', 'base', 'w', 'l', 'fixed', 'extra', 'late'];
  const unit = (x, u = '') =>
    x == null || !Number.isFinite(x)
      ? '—'
      : fmt(+x.toFixed(2)) + (u ? ' ' + u : '');
  const eur = (x) =>
    x == null ? '—' : Math.abs(x) >= 1e6 ? unit(x / 1e6, 'M€') : cash(x);
  const mega = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
  const power = (x) =>
    x >= 1000 ? mega.format(x / 1000) + ' MW' : unit(x, 'kW');
  const en = (x) => (x >= 1e6 ? unit(x / 1e6, 'GWh') : unit(x / 1000, 'MWh'));
  const label = (s, v, small = '') =>
    `<div><span>${s}</span><b>${v}</b>${small ? `<small>${small}</small>` : ''}</div>`;
  const list = (rows) =>
    `<dl class="lDL">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const btn6 = (action, label, ic = '', cl = '') =>
    `<button type="button" class="${cl}" data-lab="${esc(action)}">${ic ? icon(ic, 17) : ''}${label}</button>`;
  const link = (action, label, ic = '', cl = '') =>
    `<button type="button" class="${cl}" data-act="${esc(action)}">${ic ? icon(ic, 17) : ''}${label}</button>`;
  const sel = (k, o, v, name) =>
    `<select aria-label="${name}" name="${k}">${Object.entries(o)
      .map(
        ([id, txt]) =>
          `<option value="${esc(id)}" ${String(v) === id ? 'selected' : ''}>${esc(txt)}</option>`,
      )
      .join('')}</select>`;
  const choose = (k, o, name) =>
    `<label class="lField">${name}${sel(k, o, p[k], name)}</label>`;
  const field = (k, name, u, min = 0, max = 1e8, required = true) =>
    `<label class="lField">${name}<span><input type="number" step="${['hours', 'l'].includes(k) ? '1' : 'any'}" inputmode="decimal" name="${k}" aria-label="${name}" min="${min}" max="${max}" ${required ? 'required' : ''} placeholder="—" value="${esc(p[k])}"><i>${u}</i></span></label>`;
  const group = (label, content, plain = '') =>
    `<details><summary>${label}</summary>${plain}<div class="lPair">${content}</div></details>`;
  const note = (txt) => `<p class="lNote">${txt}</p>`;
  const msgs = () => ({
    wait: t('Calculando alternativas…', 'Aukerak kalkulatzen…'),
    error: t(
      'No se pudieron cargar los datos. Vuelve a intentarlo.',
      'Ezin izan dira datuak kargatu. Saiatu berriro.',
    ),
    retry: t('Reintentar', 'Saiatu berriro'),
  });
  const months = () =>
    t(
      'Ene Feb Mar Abr May Jun Jul Ago Sep Oct Nov Dic',
      'Urt Ots Mar Api Mai Eka Uzt Abu Ira Urr Aza Abe',
    ).split(' ');
  const activeLab = () => $('#modal[open].lab6');
  const next = () => new Promise((r) => setTimeout(r, 0));
  function setup() {
    const q = energyModel.defaults();
    return {
      ...core.defaults(),
      ...Object.fromEntries(
        ['land', 'build', 'w', 'l'].map((k) => [k, project[k]]),
      ),
      cap: project.budget,
      wire: q.lineRate,
      span: q.detour,
      plant: q.plant,
      reinforce: q.reinforce,
      roof: q.cover,
      pvPrice: q.pvRate,
      density: q.density,
      pvOM: q.maintenance,
      mw: project.power >= 1000 ? project.power / 1000 : 1,
      ...read('lab6', {}),
    };
  }
  function menu() {
    return `<div class="lNav">${Object.entries(nav())
      .map(
        ([k, l]) =>
          `<button data-lab="go:${k}" aria-pressed="${mode === k}">${l}</button>`,
      )
      .join('')}</div><div class="lContent" id="lMain"></div>`;
  }
  function busy(txt) {
    return `<div role="status" class="lWait"><span></span><b>${txt}</b><progress id="lProgress" max="100" value="1"></progress><small id="lState"></small></div>`;
  }
  function fail(err) {
    console.error(err);
    if (activeLab())
      $('#lMain').innerHTML =
        `<div class="lWait">${msgs().error}${btn6('go:' + mode, msgs().retry, 'refresh-ccw', 'primary')}</div>`;
  }
  async function open(which = 'optimizar', url) {
    if (worker) {
      worker.terminate();
      worker = null;
    }
    const job = ++runId;
    mode = Object.hasOwn(nav(), which) ? which : 'optimizar';
    if (!p) p = setup();
    if (url?.get('caso') === 'lotes') p = core.defaults();
    if (url?.has('mw') && +url.get('mw') >= 0.001 && +url.get('mw') <= 1000)
      p.mw = +url.get('mw');
    if (url?.get('ref'))
      focus = get(url.get('ref'))?.type === 0 ? url.get('ref') : '';
    if (url?.has('q')) search = url.get('q').slice(0, 100);
    modal(title(), menu(), 'lab6');
    $('#modalTitle').insertAdjacentHTML('afterbegin', icon('factory', 22));
    $('#modalTitle').insertAdjacentHTML(
      'afterend',
      `<div class="lTop">${link('energy', t('Evaluar MW', 'MW aztertu'), 'zap')}${btn6('network', t('Ver red', 'Sarea ikusi'), 'utility-pole')}</div>`,
    );
    const inside = $('.lab6 .inside');
    inside.onclick = (e) => {
      const b = e.target.closest('[data-lab]');
      if (!b) return;
      const [k, v] = b.dataset.lab.split(':');
      handle(k, v, b).catch(fail);
    };
    $('#modal .lTop').onclick = (e) => {
      if (e.target.closest('[data-lab]')) handle('network').catch(fail);
    };
    $('#lMain').innerHTML = busy(t('Cargando datos…', 'Datuak kargatzen…'));
    try {
      const getJSON = (k) => loadJSON(geo(k));
      if (!book)
        [book, tech, plans, plants, weights] = await Promise.all(
          ['balance', 'generation', 'plans', 'plants', 'weights'].map(getJSON),
        );
      if (mode === 'centrales') {
        await loadPlants();
        ekian ??= await getJSON('ekian');
      }
      if (job !== runId || !activeLab()) return;
      if (mode === 'optimizar') {
        if (!sun) {
          const [meta, bin] = await Promise.all([
            getJSON('solar'),
            fetch('geo/solar-hourly.bin').then((r) => r.arrayBuffer()),
          ]);
          sun = energyModel.prepareSolar(meta, bin);
        }
        grid = await redIndustrial.forEnergy();
        if (
          !grid.around ||
          !deskData.terrain ||
          !deskData.utilities ||
          !deskData.kan ||
          !deskData.incidencias
        )
          throw Error('Missing context');
        if (job !== runId || !activeLab()) return;
        $('#lMain').innerHTML =
          `<div class="lDesk"><aside id="lSide"></aside><div id="lResult"></div></div>`;
        form();
        await compute();
      } else if (mode === 'balance') await balance();
      else catalog();
    } catch (e) {
      if (job === runId) fail(e);
    }
  }
  function form() {
    const auto = t('Optimizar', 'Optimizatu'),
      never = t('Sin batería', 'Bateriarik gabe');
    const shiftOptions = shifts();
    if (!rawCurve) delete shiftOptions.csv;
    $('#lSide').innerHTML = `<form id="lForm"><div class="lScroll">
 <div class="lRow"><h3>${t('Tu fábrica', 'Zure fabrika')}</h3>${btn6('reset', t('Restablecer', 'Berrezarri'), 'rotate-ccw', 'lText')}</div>
 ${choose('process', presets(), t('Proceso productivo', 'Produkzio-prozesua'))}
 <div class="lPair">
 ${field('mw', t('Línea a plena carga', 'Linea karga osoan'), 'MW', 0.001, 1000)}
 ${field('hours', t('Horas equivalentes', 'Ordu baliokideak'), 'h', 1, 8760)}
 ${field('base', t('Consumo base', 'Oinarrizko karga'), 'kW', 0, 1e6)}
 ${field('fixed', t('Superficie fija', 'Azalera finkoa'), '%', 0, 100)}
 ${field('w', t('Ancho de nave', 'Nabe-zabalera'), 'm', 1, 1000)}
 ${field('l', t('Largo de referencia', 'Erreferentzia-luzera'), 'm', 1, 1000)}
 </div>${choose('shift', shiftOptions, t('Calendario de trabajo', 'Lan-egutegia'))}
 <p id="lDemand"></p><small>${t('La base funciona 24 h. La potencia de línea se suma cuando hay producción.', 'Oinarria 24 orduz dago aktibo. Lineako potentzia ekoiztean gehitzen da.')}</small>
 <label class="lUpload">${icon('file-spreadsheet', 16)}${rawCurve ? t('Cambiar CSV', 'CSV aldatu') : t('Usar consumo propio · CSV', 'Zure kontsumoa · CSV')}<input type="file" id="lFile" accept=".csv,text/csv,text/plain"></label>
 ${rawCurve ? btn6('remove', t('Quitar curva', 'Kendu kurba'), 'x', 'lText') : btn6('sample', t('Plantilla de 8.760 h', '8.760 orduko txantiloia'), 'download', 'lText')}
 <p id="lError" role="alert"></p>
 ${group(t('Turnos y contrato', 'Txandak eta kontratua'), field('extra', t('Hora adicional', 'Ordu gehigarria'), '€/h') + field('late', t('Plus noche o fin de semana', 'Gau edo asteburuko plusa'), '€/h') + field('peak', t('Laborable 08–20', 'Laneguna 08–20'), '€/MWh') + field('valley', t('Resto de horas', 'Gainerako orduak'), '€/MWh') + field('kwYear', t('Potencia anual', 'Urteko potentzia'), '€/kW') + field('margin', t('Holgura del pico', 'Puntako marjina'), '%', 0, 100) + field('limit', t('Tope de contrato', 'Kontratu-muga'), 'kW'), note(t('0 kW deja el contrato sin límite. Los precios son supuestos editables.', '0 kW balioak ez du mugarik ezartzen. Prezioak adibideak dira.')))}
 ${group(t('Solar y batería', 'Eguzkia eta bateria'), choose('sun', { auto, 0: t('Sin FV', 'FV gabe'), 0.5: '50 %', 1: '100 %' }, t('Campo FV', 'FV eremua')) + choose('bat', { auto, 0: never, 0.5: '0,5 h', 1: '1 h', 2: '2 h' }, t('Batería', 'Bateria')) + field('roof', t('Cubierta útil', 'Teilatu erabilgarria'), '%', 0, 100) + field('density', t('Paneles', 'Panelak'), 'Wp/m²', 1, 450) + field('pvPrice', t('Coste FV', 'FV kostua'), '€/kWp') + field('pvOM', t('Mant. FV anual', 'FV mant. urtean'), '€/kWp') + field('battery', t('Batería instalada', 'Bateria instalatua'), '€/kWh') + field('eff', t('Rendimiento', 'Errendimendua'), '%', 1, 100) + field('replace', t('Reposición año 11', '11. urteko ordezpena'), '%', 0, 200))}
 ${group(t('Inversión y límites', 'Inbertsioa eta mugak'), field('land', t('Suelo', 'Lurzorua'), '€/m²') + field('build', t('Construcción', 'Eraikuntza'), '€/m²') + field('machine', t('Maquinaria', 'Makineria'), '€', 0, 1e12) + field('urban', t('Urbanizar suelo', 'Lurra urbanizatu'), '€/m²', 0, 1e6, false) + field('cap', t('Máximo inicial', 'Hasierako muga'), '€', 0, 1e12) + field('wire', t('Línea eléctrica', 'Linea elektrikoa'), '€/km') + field('span', t('Factor de trazado', 'Ibilbide-faktorea'), '×', 1, 50) + field('plant', t('Equipos y posición', 'Ekipoak eta posizioa'), '€', 0, 1e11, false) + field('reinforce', t('Refuerzo', 'Indartzea'), '€', 0, 1e11, false) + field('discount', t('Descuento real', 'Deskontu erreala'), '%', 0, 60), note(t('Máximo de 0 € sin límite. Para incluir suelo marcado como no urbanizado introduce su coste por m². Deja en blanco el resto de importes desconocidos.', '0 € mugarik gabe. Urbanizatu gabeko lurzorua sartzeko adierazi m²-ko kostua. Utzi hutsik ezezagunak.')))}
 ${link('project', t('Requisitos de Mi proyecto', 'Nire proiektuaren baldintzak'), 'settings-2', 'lText')}
 ${note(t('Se respetan los filtros de parcela, maniobras y suministros. Ajusta aquí dimensiones, potencia y presupuesto.', 'Lursail, maniobra eta horniduren iragazkiak mantentzen dira. Doitu neurriak, potentzia eta aurrekontua hemen.'))}
 </div><button class="primary" type="submit">${icon('chart-no-axes-combined', 18)}${t('Optimizar a 20 años', '20 urterako optimizatu')}</button></form>`;
    const f = $('#lForm');
    const summary = () => {
      const custom = f.elements.shift.value === 'csv',
        e = f.elements;
      for (const k of ['mw', 'hours', 'base', 'fixed', 'late', 'extra'])
        e[k].disabled = custom;
      $('#lDemand').textContent = custom
        ? t(
            'Curva fija · sin cambio de turno',
            'Kurba finkoa · txanda aldatu gabe',
          )
        : t('Objetivo anual', 'Urteko helburua') +
          ' · ' +
          en(+e.mw.value * 1000 * e.hours.value + 8760 * e.base.value);
    };
    summary();
    f.oninput = (e) => {
      if (e.target.type === 'file') return;
      summary();
      if (profiles.includes(e.target.name)) f.elements.process.value = 'custom';
      $('#lForm').classList.add('lDirty');
      $('#lResult')?.classList.add('previous6');
    };
    f.onchange = async (e) => {
      if (e.target.name === 'process' && scenarios[e.target.value]) {
        scenarios[e.target.value].forEach(
          (v, i) => (f.elements[profiles[i]].value = v),
        );
        f.elements.shift.value = 'auto';
        summary();
      }
      if (e.target.id === 'lFile') {
        try {
          const file = e.target.files[0];
          if (!file) return;
          if (file.size > 2e6) throw Error('size');
          if (!f.reportValidity()) return;
          const values = energyModel.loadCSV(await file.text()).vals;
          if (!f.isConnected) return;
          rawCurve = values;
          capture();
          p.shift = 'csv';
          form();
          await compute();
        } catch {
          $('#lError').textContent = t(
            'Revisa el CSV. Utiliza la plantilla con 8.760 valores en kW.',
            'Egiaztatu CSV fitxategia. Erabili 8.760 kW balioko txantiloia.',
          );
        }
      }
    };
    f.onsubmit = (e) => {
      e.preventDefault();
      capture();
      $('#lSide').classList.remove('show');
      compute().catch(fail);
    };
  }
  function capture() {
    const f = $('#lForm');
    for (const e of f.elements)
      if (!e.disabled && e.name && Object.hasOwn(p, e.name))
        p[e.name] = e.type === 'number' && e.value !== '' ? +e.value : e.value;
    write('lab6', { ...p, shift: p.shift === 'csv' ? 'auto' : p.shift });
  }
  function baseSite(r, d, offers) {
    const a = r.a,
      manual = offers[a.code] || {},
      points = (
        a.thumb
          ? [
              ...(grid.around.items[a.code]?.i || []),
              ...(grid.around.items[a.code]?.s || []),
            ]
          : []
      ).filter(([id]) => grid.byId[id]);
    const station = points.find((v) => v[0] === manual.station) || points[0];
    if (!station || !r.cost || !sun[a.park]) return;
    const [id, m] = station,
      s = grid.byId[id],
      quote = manual.quotes?.[id]?.[d.access / 1000],
      length = manual.lengths?.[id] ?? (m * p.span) / 1000;
    const record = r.nets.find((n) => n.k === 'power').user;
    return {
      code: a.code,
      r,
      park: a.park,
      civil: r.cost.total,
      line: length * p.wire,
      length,
      id,
      m,
      station: s.name || id,
      star: false,
      confirmed: !!record && record.qty >= d.access,
      plant: quote?.plant ?? (p.plant === '' ? null : p.plant),
      reinforce: quote?.reinforce ?? (p.reinforce === '' ? null : p.reinforce),
    };
  }
  async function compute() {
    const job = ++runId;
    if (worker) worker.terminate();
    worker = null;
    const valid = () => job === runId && activeLab();
    $('#lForm').classList.remove('lDirty');
    $('#lResult').classList.remove('previous6');
    $('#lResult').innerHTML = busy(msgs().wait);
    const bar = $('#lProgress'),
      status = $('#lState');
    const report = (i, title) => {
      bar.value = i;
      status.textContent = title;
    };
    await next();
    curve = p.shift === 'csv' ? rawCurve : null;
    const options = core.variants(p, curve),
      offers = read('energy-plots5', {}),
      raw = [],
      work = [],
      failures = new Map();
    const parkSun = Object.fromEntries(
      Object.entries(sun).map(([key, v]) => [key, v.solar]),
    );
    const stats = new Map();
    for (const d of options) {
      if (!valid()) return;
      const key = d.w + '-' + d.l + '-' + d.access;
      if (!stats.has(key)) {
        const proj = {
          ...project,
          w: d.w,
          l: d.l,
          land: p.land,
          build: p.build,
          budget: 0,
          power: d.access,
          hook: 0,
          vehicle: project.mustTurn ? project.vehicle : 'none',
        };
        const arr = [];
        for (const a of assets.filter((a) => a.type === 0)) {
          const r = predict(a, proj);
          if (!r.reasons.length) {
            const site = baseSite(r, d, offers);
            if (site) arr.push(site);
          } else
            for (const reason of r.reasons) {
              if (!failures.has(reason)) failures.set(reason, new Set());
              failures.get(reason).add(a.code);
            }
          if (project.mustTurn && arr.length % 8 === 0) {
            await next();
            if (!valid()) return;
          }
        }
        stats.set(key, arr);
      }
      const plants = stats.get(key),
        parks = [...new Set(plants.map((a) => a.park))];
      raw.push({ d, plants, systems: {} });
      work.push({ d, parks });
      report(
        (33 * work.length) / options.length,
        t('Encaje en parcela', 'Lursaileko doikuntza') +
          ' · ' +
          work.length +
          ' / ' +
          options.length,
      );
      await next();
    }
    const finish = () => {
      if (!valid()) return;
      output = core.results(p, raw);
      output.failures = failures;
      output.dims = options.length;
      chosenIndex = 0;
      sort = 'present';
      pattern = '';
      page = 0;
      renderResult();
    };
    if (!valid()) return;
    if (!options.length || work.every((v) => !v.parks.length)) return finish();
    function progress(i) {
      report(
        33 + (66 * (i + 1)) / work.length,
        t('Simulación horaria', 'Ordukako simulazioa') +
          ' · ' +
          (i + 1) +
          ' / ' +
          work.length,
      );
    }
    async function fallback() {
      for (const [i, { d, parks }] of work.entries()) {
        for (const k of parks) {
          if (!valid()) return;
          raw[i].systems[k] = core.options(p, d, parkSun[k]);
          await next();
        }
        progress(i);
      }
      finish();
    }
    try {
      const w = (worker = new Worker('factory-worker.js'));
      w.onmessage = ({ data: { i, systems } }) => {
        if (!valid()) {
          w.terminate();
          return;
        }
        raw[i].systems = systems;
        progress(i);
        if (i + 1 === work.length) {
          w.terminate();
          worker = null;
          try {
            finish();
          } catch (e) {
            fail(e);
          }
        }
      };
      w.onerror = (e) => {
        e.preventDefault();
        w.terminate();
        if (valid()) fallback().catch(fail);
      };
      w.postMessage({ work, p, sun: parkSun });
    } catch {
      await fallback();
    }
  }
  const policyName = (k) =>
    ({
      shave: t('Recorte de picos', 'Punten murrizketa'),
      valley: t('Carga en valle y solar', 'Haranean eta eguzkitan kargatu'),
      solar: t('Solo excedentes', 'Soberakinak soilik'),
      off: t('Sin batería', 'Bateriarik gabe'),
    })[k];
  const mountTools = () =>
    `<div class="lRow lActions">${btn6('edit', t('Ajustar proceso', 'Prozesua doitu'), 'sliders-horizontal', 'secondary lMobile')}${btn6('export', t('Comparativa CSV', 'Alderaketa CSV'), 'download', 'lText')}${btn6('report', t('Informe PDF', 'PDF txostena'), 'file-down', 'primary')}</div>`;
  const orders = () => ({
    present: t('Menor coste actualizado', 'Kostu eguneratu txikiena'),
    initial: t('Menor inversión', 'Inbertsio txikiena'),
    powerTotal: t('Menor coste energético', 'Energia-kostu txikiena'),
    grid: t('Menor compra de red', 'Sareko erosketa txikiena'),
  });
  function table(headers, rows) {
    return `<div class="lTable" tabindex="0"><table><thead><tr>${headers.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((tr) => `<tr>${tr.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const outside = () =>
    [
      !output.plant && t('equipos y posición', 'ekipoak eta posizioa'),
      !output.reinforce && t('refuerzo', 'indartzea'),
      !p.machine && t('maquinaria', 'makineria'),
    ]
      .filter(Boolean)
      .join(' · ');
  function choices() {
    const all = output.rows.filter(
      (x) => !pattern || x.candidate.code === pattern,
    );
    if (sort !== 'present') {
      const by = (x) => (sort === 'grid' ? x.a.flow.purchases : x[sort]);
      all.sort(
        (a, b) =>
          Number(b.candidate.confirmed) - Number(a.candidate.confirmed) ||
          by(a) - by(b) ||
          a.present - b.present,
      );
    }
    if (pattern) return all;
    const set = new Set();
    return all.filter((x) => {
      const code = x.candidate.code;
      if (set.has(code)) return false;
      set.add(code);
      return true;
    });
  }
  function renderResult() {
    const view = $('#lResult');
    if (!view) return;
    const { best, rows, tested, failures } = output;
    if (!best.length) {
      items = [];
      view.innerHTML = `<div class="lEmpty">${icon('search', 30)}<h2>${t('Sin combinaciones compatibles', 'Ez dago aukera bateragarririk')}</h2>
   <p>${!output.dims ? t('El turno no alcanza las horas de producción solicitadas. Prueba otro calendario.', 'Txanda ez da eskatutako ekoizpen-orduetara iristen. Saiatu beste egutegi batekin.') : tested ? t('Revisa el límite de inversión inicial o el máximo de potencia contratada.', 'Berrikusi hasierako inbertsioaren muga edo gehieneko potentzia kontratatua.') : t('Revisa el tamaño de la nave y los filtros de Mi proyecto.', 'Begiratu nabe-neurria eta Nire proiektuaren iragazkiak.')}</p>
   ${output.deferred.size ? note(t('Falta el coste de urbanización por m².', 'Urbanizazioaren kostua falta da m²-ko.')) : ''}${list([...failures].map(([k, v]) => [k, v.size]))}${btn6('edit', t('Ajustar proceso', 'Prozesua doitu'), 'settings-2', 'primary lMobile')}${link('project', t('Ver requisitos', 'Ikusi baldintzak'), 'target', 'secondary')}</div>`;
      return;
    }
    items = choices();
    if (focus) {
      const ix = items.findIndex((x) => x.candidate.code === focus);
      if (ix >= 0) {
        chosenIndex = ix;
        page = Math.floor(ix / 4) * 4;
      }
    }
    chosenIndex = Math.min(items.length - 1, chosenIndex);
    const x = items[chosenIndex],
      { d, a, candidate: c } = x,
      { flow: b } = a,
      r = c.r;
    const deferredNotice = output.deferred.size
      ? note(
          t(
            'Sin clasificar hasta valorar la urbanización',
            'Urbanizazioa baloratu arte sailkatu gabe',
          ) +
            ' · ' +
            output.deferred.size +
            ' ' +
            t(
              'parcelas con encaje. Edita «Urbanizar suelo» en Inversión y límites.',
              'lursail egoki. Aldatu «Lurra urbanizatu» inbertsioan.',
            ),
        )
      : '';
    const failuresNotice =
      focus && focus !== c.code
        ? note(
            esc(focus) +
              ' · ' +
              t(
                'Esta parcela queda fuera de los resultados. Se muestra la primera alternativa.',
                'Lursaila emaitzetatik kanpo dago. Lehen aukera erakusten da.',
              ),
          )
        : '';
    focus = '';
    const allInSite = rows.filter((v) => v.candidate.code === c.code);
    const noStorage = allInSite.find((v) => !v.a.cap && v.d === d);
    const cheapestBattery = allInSite.find((v) => v.a.cap && v.d === d);
    const byShift = [...new Set(allInSite.map((v) => v.d.shift))].map((k) =>
      allInSite.find((v) => v.d.shift === k),
    );
    const svg = fitDrawing(r.plan, r.v, '3d', true);
    const plantSelect = Object.fromEntries([
      ['', t('Una opción por parcela', 'Aukera bat lursaileko')],
      ...best.map(
        ({
          candidate: {
            r: { a },
          },
        }) => [a.code, a.title + ' · ' + a.ref],
      ),
    ]);
    view.innerHTML = `<div class="lRow lLead"><div><h2>${fmt(best.length)} ${t('parcelas candidatas', 'lursail hautagai')}</h2><p>${fmt(tested)} ${t('combinaciones evaluadas', 'aukera aztertuta')} · ${en(d.demand)}/${t('año', 'urte')}</p></div>${mountTools()}</div>
 ${failuresNotice}<div class="lHero">
 <div class="lBlock"><p class="lKicker">${x === best[0] ? t('Primera opción para estudiar', 'Aztertzeko lehen aukera') : t('Alternativa seleccionada', 'Hautatutako aukera')}</p><h2>${parcelName(r.a)}</h2>
 <p>${esc(town(r.a.city))} · ${unit(r.a.area, 'm²')} · ${esc(r.a.code)}</p>
 <div class="lMetrics">${label(t('Inversión inicial', 'Hasierako inbertsioa'), eur(x.initial))}${label(t('Energía · 20 años', 'Energia · 20 urte'), eur(x.powerTotal))}${label(t('Total · 20 años', 'Guztira · 20 urte'), eur(x.total))}</div>
 <div class="lHeroLinks">${btn6('site', t('Ver parcela en mapa', 'Ikusi lursaila mapan'), 'map') + btn6('save', saved.has(r.a.code) ? t('Guardada', 'Gordeta') : t('Guardar', 'Gorde'), 'bookmark')}</div></div>
 <div class="lPhoto">${svg}<span>${unit(d.w)} × ${unit(d.l)} m</span></div></div>
 <div class="lFlags">${icon('info', 19)}<div><b>${c.confirmed ? t('Hay una respuesta propia suficiente. Revisa su vigencia.', 'Zure datua nahikoa da. Egiaztatu indarrean dagoela.') : t('Acceso eléctrico pendiente de confirmación.', 'Sareko sarbidea baieztatu gabe.')}</b> ${esc(c.station)}${c.star ? ' · 0*' : ''} · ${km(c.m / 1000)}. ${t('Potencia a consultar', 'Kontsultatu beharreko potentzia')} ${power(d.access)}. ${outside() ? t('Comparación parcial. Se excluyen ', 'Alderaketa partziala. Kanpo geratu dira ') + outside() + '.' : ''}
 ${r.conflicts ? t('Revisar afecciones ambientales. ', 'Begiratu ingurumen-eraginak. ') : ''}${t('El total incluye la inversión inicial y la energía, sin duplicar la instalación eléctrica.', 'Guztizkoak hasierako inbertsioa eta energia biltzen ditu, instalazio elektrikoa bikoiztu gabe.')}</div></div>
 ${demandContext.panel(r.a)}
 <div class="lSet">${label(t('Turno', 'Txanda'), shifts()[d.shift], unit(d.count, 'h')) + label(t('Nave', 'Nabea'), unit(d.area, 'm²'), curve ? t('Curva fija', 'Kurba finkoa') : unit(d.speed * 100, '%') + ' ' + t('de línea', 'lineakoa')) + label(t('Fotovoltaica', 'Fotovoltaikoa'), unit(a.pv, 'kWp'), unit((b.solarUse / d.demand) * 100, '%') + ' ' + t('cubierto', 'estalia')) + label(t('Batería', 'Bateria'), unit(a.cap, 'kWh'), power(a.cap / 2)) + label(t('Contrato estimado', 'Kontratu zenbatetsia'), power(b.contract), t('Pico', 'Punta') + ' ' + power(b.peak))}</div>
 <div class="lRow lSub"><h3>${t('Comparar alternativas', 'Alderatu aukerak')}</h3>${btn6('variants', pattern ? t('Todas las parcelas', 'Lursail guztiak') : t('Variantes de esta parcela', 'Lursail honen aukerak'), 'layers', 'lText')}</div>
 <div class="lSelects">${sel('lOrder', orders(), sort, t('Orden', 'Hurrenkera'))}${sel('lScope', plantSelect, pattern, t('Ver alternativas', 'Ikusi aukerak'))}</div>
 <div id="lChoices"></div>${deferredNotice}
 ${riskDelta(x)}
 ${sensitivityCard(x)}
 <div class="lRow lSub"><h3>${parcelName(r.a)} · ${t('Desglose', 'Xehetasunak')}</h3>${btn6('apply', t('Copiar nave, potencia y precios al proyecto', 'Kopiatu nabea, potentzia eta prezioak proiektura'), 'target', 'secondary')}</div>
 <div class="lCards"><article><h3>${t('Implantación', 'Ezarpena')}</h3>${list(investment(x))}
 ${note(t('Incluye el terreno completo y la obra exterior. Se sustituye la acometida genérica por la línea estimada.', 'Lurzoru osoa eta kanpoko obra barne. Hargune generikoaren ordez zenbatetsitako linea erabili da.'))}
 <div class="lLinks">${btn6('power', t('Consultar conexión', 'Kontsultatu konexioa'), 'zap', 'lText') + btn6('plans', t('Obras de la zona', 'Inguruko obrak'), 'utility-pole', 'lText')}</div>
 </article><article><h3>${t('Costes de operación', 'Ustiapen-kostuak')}</h3>${list(running(x))}
 ${note(t('Escenario en euros constantes. El coste actualizado descuenta flujos futuros al ', 'Euro konstanteak. Etorkizuneko fluxuen deskontua ') + pct(p.discount) + '.')}
 ${benchmark(x)}</article></div>
 <article class="lCard"><div class="lRow"><h3>${t('Energía y almacenamiento', 'Energia eta biltegiratzea')}</h3>${btn6('hourExport', t('Curva CSV', 'Kurba CSV'), 'download', 'lText')}</div>
 <div class="lMetrics light">${label(t('Producción solar', 'Eguzki-ekoizpena'), en(b.generated)) + label(t('Solar aprovechada', 'Erabilitako eguzki-energia'), en(b.solarUse)) + label(t('Compra de red', 'Sareko erosketa'), en(b.purchases))}</div>
 ${noStorage && cheapestBattery ? `<p class="lInsight">${cheapestBattery.present < noStorage.present ? t('Con batería, la mejor opción reduce el coste actualizado en ', 'Bateriarekin kostu eguneratua murrizten da ') : t('Sin batería, la mejor opción ahorra frente a instalarla ', 'Bateriarik gabeko aurrezkia ')}<b>${cash(Math.abs(cheapestBattery.present - noStorage.present))}</b> · ${t('misma nave y turno, ajustando la FV.', 'nabe eta txanda bera, FV doituta.')}</p>` : ''}
 ${noStorage && cheapestBattery ? `<div class="lSmallTools">${btn6('choice:' + rows.indexOf(noStorage), t('Probar sin batería', 'Probatu bateriarik gabe'), '', 'secondary')}${btn6('choice:' + rows.indexOf(cheapestBattery), t('Probar con ', 'Probatu honekin ') + unit(cheapestBattery.a.cap, 'kWh'), '', 'secondary')}</div>` : ''}
 ${list([
   [t('Gestión', 'Kudeaketa'), policyName(a.policy)],
   [t('Inversión fotovoltaica', 'FV inbertsioa'), cash(a.pvCost)],
   [t('Inversión en batería', 'Bateriaren inbertsioa'), cash(a.batCost)],
   [t('Excedente sin remunerar', 'Ordaindu gabeko soberakina'), en(b.excess)],
   [t('Carga desde la red', 'Saretik kargatua'), en(b.gridIn)],
   [t('Descarga útil', 'Deskarga erabilgarria'), en(b.output)],
   [t('Pérdidas de batería', 'Bateriaren galerak'), en(b.loss)],
   [t('Ciclos equivalentes/año', 'Ziklo baliokideak urtean'), unit(b.cycles)],
 ])}
 <div id="lChart"></div></article>
 <article class="lCard"><h3>${t('Mejor opción de cada turno en esta parcela', 'Txanda bakoitzeko aukera onena lursail honetan')}</h3>
 ${table(
   [
     t('Turno', 'Txanda'),
     t('Nave', 'Nabea'),
     'FV',
     t('Batería', 'Bateria'),
     t('Contrato', 'Kontratua'),
     t('Actualizado', 'Eguneratua'),
   ],
   byShift.map((v) => [
     btn6('choice', shifts()[v.d.shift], '', 'lText').replace(
       'data-lab="choice"',
       'data-lab="choice:' + rows.indexOf(v) + '"',
     ),
     unit(v.d.area, 'm²'),
     unit(v.a.pv, 'kWp'),
     unit(v.a.cap, 'kWh'),
     power(v.a.flow.contract),
     eur(v.present),
   ]),
 )}
 ${note(t('Se mantiene la demanda anual de proceso. Los turnos con horas insuficientes quedan fuera.', 'Prozesuko urteko eskariari eutsi zaio. Ordu nahikorik gabeko txandak kanpoan daude.'))}
 <details><summary>${t('Flujos de caja · años 0–20', 'Kutxa-fluxuak · 0–20 urte')}</summary>${table(
   [
     t('Año', 'Urtea'),
     t('Pago', 'Ordainketa'),
     t('Acumulado', 'Metatua'),
     t('Valor actual acumulado', 'Egungo balio metatua'),
   ],
   payments(x).map((row) => [row[0], ...row.slice(1).map(cash)]),
 )}</details>
 <details><summary>${t('Cómo se calcula y qué falta por validar', 'Nola kalkulatzen den eta zer falta den')}</summary>${method(x)}</details></article>`;
    drawChoices();
    plantChart(x);
    view.scrollTop = 0;

    view.querySelector('[name=lOrder]').onchange = (e) => {
      sort = e.target.value;
      chosenIndex = page = 0;
      renderResult();
    };
    view.querySelector('[name=lScope]').onchange = (e) => {
      pattern = e.target.value;
      chosenIndex = page = 0;
      renderResult();
    };
  }
  function sensitivityCard(x) {
    const cases = core.sensitivity(output.rows, x, p);
    const max = Math.max(1, ...cases.map((v) => v.cost));
    return `<article class="lCard stress7"><h3>${t('¿Y si cambia el precio de la energía?', 'Eta energiaren prezioa aldatzen bada?')}</h3>
      <p>${t('Coste total actualizado a 20 años de la opción seleccionada. Debajo de cada barra, la alternativa de menor coste en ese escenario y el ahorro al cambiar.', 'Hautatutako aukeraren 20 urteko kostu eguneratua. Barra bakoitzaren azpian, agertoki horretako aukerarik merkeena eta aldatzeak dakarren aurrezkia.')}</p>
      ${cases
        .map(
          ({ multiplier, best, cost, difference }) => `<div class="stressCase">
        <b>${multiplier === 1 ? t('Base', 'Oinarria') : (multiplier > 1 ? '+' : '') + Math.round(100 * (multiplier - 1)) + ' %'}</b>
        <span class="stressMeter"><i style="width:${(100 * cost) / max}%"></i></span>
        <strong>${cash(cost)}</strong>
        <small>${difference < 0.005 ? t('La selección sigue entre las más económicas', 'Hautaketa merkeenen artean dago') : parcelName(best.candidate.r.a) + ' · ' + shifts()[best.d.shift] + ' · ' + unit(best.d.area, 'm²') + ' · ' + unit(best.a.pv, 'kWp') + ' · ' + unit(best.a.cap, 'kWh') + ' · ' + t('ahorro', 'aurrezkia') + ' ' + cash(difference)}</small>
      </div>`,
        )
        .join('')}
      ${note(t('Se modifican por igual los precios punta y valle. Se comparan todas las configuraciones calculadas con el mismo estado de confirmación de potencia. Se mantienen los demás costes y exclusiones.', 'Puntako eta haraneko prezioak proportzio berean aldatzen dira. Potentziaren baieztapen-egoera bereko konfigurazio guztiak alderatzen dira. Gainerako kostuak eta bazterketak mantentzen dira.'))}</article>`;
  }
  function riskDelta(x) {
    const other = output.best.find(
      (o) =>
        o.candidate.code !== x.candidate.code &&
        o.candidate.confirmed === x.candidate.confirmed,
    );
    if (!other || x.present > other.present || pattern || sort !== 'present')
      return '';
    return `<p class="lInsight"><b>${t('Margen frente a ', 'Aldea ')}${parcelName(other.candidate.r.a)} · ${cash(other.present - x.present)}</b><br>${t('Si los gastos iniciales pendientes de esta opción superan a los de la otra en más de esa cifra, cambia el orden por coste actualizado.', 'Aukera honen falta diren hasierako gastuek beste aukerarenak kopuru horretan baino gehiago gainditzen badituzte, kostu eguneratuaren hurrenkera aldatuko da.')}</p>`;
  }
  function drawChoices() {
    const headings = [
      t('Parcela', 'Lursaila'),
      t('Nave', 'Nabea'),
      t('Contrato', 'Kontratua'),
      t('Inversión', 'Inbertsioa'),
      t('Actualizado', 'Eguneratua'),
    ];
    const rows = items.slice(page, page + 4).map((x, i) => {
      const c = x.candidate,
        a = c.r.a;
      return `<button type="button" class="lChoice" data-lab="pick:${i + page}" aria-pressed="${chosenIndex === page + i}"><div>${thumbnail(a)}<span><b>${parcelName(a)}</b><small>${shifts()[x.d.shift]}</small></span></div><b>${unit(x.d.area, 'm²')}<small>${unit(x.a.pv, 'kWp')}</small></b><b>${power(x.a.flow.contract)}<small>${unit(x.a.cap, 'kWh')}</small></b><b>${eur(x.initial)}</b><b>${eur(x.present)}<small>${c.confirmed ? t('Dato propio', 'Zure datua') : c.star ? t('Estudiar 0*', 'Aztertu 0*') : t('Sin confirmar', 'Baieztatu gabe')}</small></b></button>`;
    });
    $('#lChoices').innerHTML =
      `<div class="lColumn">${headings.map((h) => `<span>${h}</span>`).join('')}</div>${rows.join('')}<div class="lPager">${page > 0 ? btn6('prev', t('Anterior', 'Aurrekoa'), '', 'lText') : ''}<span>${page + 1}–${Math.min(page + 4, items.length)} / ${items.length}</span>${page + 4 < items.length ? btn6('next', t('Siguiente', 'Hurrengoa'), '', 'lText') : ''}</div>`;
  }
  function payments(x) {
    let tot = x.initial,
      pv = tot;
    const arr = [[0, tot, tot, tot]];
    for (let y = 1; y <= 20; y++) {
      const rep = y === 11 ? x.a.rep : 0;
      tot += x.running + rep;
      pv +=
        x.running / (1 + p.discount / 100) ** y +
        rep / (1 + p.discount / 100) ** (y - 1);
      arr.push([y, x.running + rep, tot, pv]);
    }
    return arr;
  }
  function investment(x) {
    const c = x.candidate,
      r = c.r.cost;
    return [
      [t('Suelo', 'Lurzorua'), cash(r.land)],
      ...(x.siteWork
        ? [[t('Urbanización', 'Urbanizazioa'), cash(x.siteWork)]]
        : []),
      [t('Nave', 'Nabea'), cash(r.build)],
      [
        t('Exteriores y tierras', 'Kanpoaldea eta lurrak'),
        cash(r.yard + r.earthCost),
      ],
      [
        t('Honorarios y reserva', 'Ordainsariak eta erreserba'),
        cash(r.fees + r.reserve),
      ],
      [
        t('Línea estimada', 'Zenbatetsitako linea') +
          ' · ' +
          unit(c.length, 'km'),
        cash(c.line),
      ],
      [
        t('Equipos y posición', 'Ekipoak eta posizioa'),
        cash(c.plant) + (c.plant != null && !output.plant ? ' *' : ''),
      ],
      [
        t('Refuerzo', 'Indartzea'),
        cash(c.reinforce) +
          (c.reinforce != null && !output.reinforce ? ' *' : ''),
      ],
      [t('Maquinaria', 'Makineria'), cash(p.machine || null)],
      [
        t('Solar y batería', 'Eguzkia eta bateria'),
        cash(x.a.pvCost + x.a.batCost),
      ],
      [t('Inicial comparable', 'Hasierako alderagarria'), cash(x.initial)],
      [t('Con importes conocidos', 'Zenbateko ezagunekin'), cash(x.known)],
    ];
  }
  function running(x) {
    const b = x.a.flow;
    return [
      [t('Energía comprada / año', 'Erositako energia / urte'), cash(b.energy)],
      [t('Potencia / año', 'Potentzia / urte'), cash(b.fixed)],
      [t('Mantenimiento / año', 'Mantentzea / urte'), cash(b.om)],
      [
        t('Sobrecoste de turnos / año', 'Txanden gainkostua / urte'),
        cash(x.d.staff),
      ],
      [t('Reposición · año 11', 'Ordezpena · 11. urtea'), cash(x.a.rep)],
      [
        t('Operación energética · 20 años', 'Energia-ustiapena · 20 urte'),
        cash(x.bill),
      ],
      [t('Total · 20 años', 'Guztira · 20 urte'), cash(x.total)],
      [t('Coste actualizado', 'Kostu eguneratua'), cash(x.present)],
    ];
  }
  function benchmark(x) {
    const b = tech.prices.bands
      .filter((v) => v.minMWh <= x.a.flow.purchases / 1000)
      .at(-1);
    return note(
      dsrc(tech.prices.url, 'MITECO · ' + b.band + ' · 2025') +
        ' · ' +
        unit(b.eurPerMWh, '€/MWh') +
        ' ' +
        t(
          'en España para consumo no doméstico de esa banda, sin impuestos. Solo referencia.',
          'Espainian, tarte horretako etxez kanpoko kontsumorako, zergarik gabe. Erreferentzia hutsa.',
        ),
    );
  }
  function method(x) {
    return (
      [
        t(
          'Objetivo = MW de línea × horas equivalentes, más la carga base permanente. Se supone rendimiento constante por unidad y una línea redimensionable. Se reparte la producción por las horas del turno y se ajusta la parte variable del largo de nave. Se ensayan el mínimo redondeado, el largo de referencia y un 25 % adicional sobre el mínimo. Una curva CSV fija conserva el consumo y la nave de referencia como mínimo.',
          'Helburua = lineako MW × ordu baliokideak gehi etengabeko oinarrizko karga. Errendimendu konstantea eta lerro moldagarria suposatzen dira. Txandaren orduen arabera doitzen da luzera aldakorra. Gutxienekoa, erreferentzia eta gutxienekoa gehi % 25 aztertzen dira. CSV kurbak kontsumoa eta gutxieneko erreferentzia gordetzen ditu.',
        ),
        t(
          'Cada calendario se simula hora a hora en 2023, sin descontar festivos. El coste adicional de personal cubre las horas por encima del objetivo y el plus de 22 a 06 o fin de semana. Verifica plantilla, maquinaria, licencias, geometría, accesos, cubierta y condiciones urbanísticas.',
          '2023ko orduak erabiltzen dira, jaiegunak kendu gabe. Langileen gainkostuak helburutik gorako orduak eta 22–06 edo asteburuko plusa biltzen ditu. Egiaztatu langileak, makinak, lizentziak, geometria, sarbideak, teilatua eta hirigintza.',
        ),
        t(
          'PVGIS 5.3 por polígono. En modo automático se ensayan 0, 50 y 100 % del área útil y baterías de 0, 0,5, 1 y 2 horas del pico, potencia 0,5 C, 90 % útil, almacenamiento inicial vacío y remanente sin valor. Se prueban excedentes, carga en valle hasta un 88 % del pico y recorte de puntas. El recorte reparte la descarga útil en ocho horas y solo actúa al superar el umbral resultante. Se contabilizan por separado el origen solar y el de red. Mantenimiento anual BESS del 1 % y reposición al inicio del año 11.',
          'PVGIS 5.3 industrialdeko. Modu automatikoan % 0, 50 eta 100, eta puntako 0, 0,5, 1 eta 2 orduko bateriak. 0,5 C, % 90 erabilgarri, hasieran hutsik eta hondarra baliorik gabe. Soberakinak, haraneko karga puntaren % 88raino eta gailur-murrizketa, zortzi ordutan banatuta. Jatorriak bereizita, urteko mantentzea % 1 eta ordezpena 11. urtearen hasieran.',
        ),
        t(
          'Contrato plano = pico horario de compra más margen. Se consulta acceso con el pico de carga bruta más el mismo margen. Verifica máximos de cuarto de hora y condiciones reales por periodo. La cercanía no garantiza capacidad. Se priorizan respuestas propias suficientes y después el menor coste actualizado.',
          'Kontratu laua = sareko orduko gailurra gehi marjina. Sarbiderako karga gordina eta marjina bera erabiltzen dira. Egiaztatu ordu-laurdenak eta kontratua. Hurbiltasunak ez du gaitasuna bermatzen. Nahikoa den erantzuna eta gero kostu eguneratua lehenesten dira.',
        ),
        t(
          'Energía a 20 años incluye línea, equipos comparables, FV, batería, reposición, mantenimiento, potencia y compras. El total suma suelo, obra, maquinaria indicada y plus de turnos. Las partidas con * no se incluyen en el orden si faltan en otras combinaciones. El presupuesto usa todos los importes conocidos. Se repite el año tipo sin inflación, degradación, impuestos, financiación ni valor residual.',
          '20 urteko energian linea, ekipo alderagarriak, FV, bateria, ordezpena, mantentzea, potentzia eta erosketak sartzen dira. Guztizkoak lurra, obra, makinak eta txanden plusa gehitzen ditu. * dutenak ez dira sailkapenean sartzen besteetan falta badira. Aurrekontuak ezagun guztiak ditu. Urte eredua errepikatzen da, inflazio, degradazio, zerga, finantzaketa edo hondar-baliorik gabe.',
        ),
      ]
        .map(note)
        .join('') +
      dsrc(sunManual, 'PVGIS · JRC') +
      ' · ' +
      link(
        'energy',
        t('Método eléctrico y fuentes', 'Metodo elektrikoa eta iturriak'),
        'info',
        'lText',
      )
    );
  }
  const sunManual =
    'https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/pvgis-5-user-manual_en';
  const colors = ['#067654', '#c06b00', '#3168b4', '#8d519f', '#607273'];
  const hoursIn = (v) => (v % 4 === 0 ? String(v).padStart(2, '0') : '');
  function graph(labels, sets, u, id, current = 12) {
    const high = Math.max(1, ...sets.flatMap((s) => s.values)),
      n = labels.length,
      dx = 900 / (n - 1),
      y = (x) => 155 - (144 * x) / high;
    const data = sets
      .map(
        ({ name, values }, i) =>
          `<polyline points="${values.map((v, j) => j * dx + ',' + y(v)).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="2.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" ${i === 2 ? 'stroke-dasharray="6 3"' : ''}/>`,
      )
      .join('');
    return `<div class="lGraph" id="${id}"><div class="lRow"><b>${unit(high, u)}</b><span></span></div><div class="lPlot"><svg aria-hidden="true" viewBox="0 0 900 160" preserveAspectRatio="none"><path d="M0 11H900 M0 83H900 M0 155H900" stroke="#d5e0dc" fill="none" vector-effect="non-scaling-stroke"/>${data}<line id="lMarker" x1="${dx * current}" x2="${dx * current}" y1="0" y2="155" stroke="#203c35" stroke-width="1" vector-effect="non-scaling-stroke"/></svg><input type="range" min="0" max="${n - 1}" value="${current}" aria-label="${t('Examinar la curva', 'Kurba aztertu')}"></div><div class="lAxis">${labels.map((v, i) => `<span style="left:${(100 * i) / (n - 1)}%">${n === 24 ? hoursIn(i) : i % 4 === 0 ? v : ''}</span>`).join('')}</div>
 <div class="lKeys"></div></div>`;
  }
  function wireGraph(id, labels, sets, u) {
    const el = $('#' + id);
    if (!el) return;
    const ctl = el.querySelector('input');
    const move = () => {
      const i = +ctl.value,
        x = (900 * i) / (labels.length - 1);
      const marker = el.querySelector('line');
      marker.setAttribute('x1', x);
      marker.setAttribute('x2', x);
      el.querySelector('.lRow span').textContent = labels[i];
      const summary = sets
        .map(
          ({ name, values }, j) =>
            `<span><i style="background:${colors[j]}"></i>${name} <b>${unit(values[i], u)}</b></span>`,
        )
        .join('');
      el.querySelector('.lKeys').innerHTML = summary;
      ctl.setAttribute(
        'aria-valuetext',
        labels[i] + ' · ' + el.querySelector('.lKeys').innerText,
      );
    };
    ctl.oninput = move;
    move();
  }
  const hourLabels = Array.from(
    { length: 24 },
    (_, i) => String(i).padStart(2, '0') + ':00',
  );
  function avg(hours, names) {
    const totals = names.map(() => new Float64Array(24)),
      ns = new Float64Array(24);
    for (const h of hours) {
      ns[h.h]++;
      names.forEach((v, j) => (totals[j][h.h] += h[v]));
    }
    return totals.map((tt) => Array.from(tt, (v, h) => v / Math.max(1, ns[h])));
  }
  function drawOptions() {
    return `<div class="lSelects">${sel('month', Object.fromEntries(months().map((m, i) => [i, m])), month, t('Mes', 'Hilabetea')) + sel('day', { work: t('Lunes a viernes', 'Astelehenetik ostiralera'), off: t('Fin de semana', 'Asteburua'), all: t('Todos los días', 'Egun guztiak') }, day, t('Tipo de día', 'Egun mota'))}</div>`;
  }
  function wireOptions(fn) {
    for (const k of ['month', 'day'])
      $('.lab6 [name=' + k + ']').onchange = (e) => {
        if (k === 'month') month = +e.target.value;
        else day = e.target.value;
        fn();
      };
  }
  const matchesTime = (h) =>
    h.m === month && (day === 'all' || (day === 'work') === h.wd);
  function trace(x) {
    const rows = [];
    core.dispatch(
      p,
      x.d,
      sun[x.candidate.park].solar,
      x.a.pv,
      x.a.cap,
      x.a.policy,
      rows,
    );
    return rows;
  }
  function plantChart(x) {
    const hours = trace(x)
      .map(([i, load, solar, , , bat, , buy]) => {
        const c = core.clock[i];
        return {
          h: c.hour,
          m: c.month,
          wd: c.day >= 1 && c.day <= 5,
          load,
          solar,
          bat,
          buy,
        };
      })
      .filter(matchesTime);
    const values = avg(hours, ['load', 'solar', 'buy', 'bat']),
      sets = [
        t('Carga', 'Karga'),
        'FV',
        t('Red', 'Sarea'),
        t('Descarga', 'Deskarga'),
      ].map((name, i) => ({ name, values: values[i] }));
    $('#lChart').innerHTML =
      `<h3>${t('Día medio · simulación', 'Batez besteko eguna · simulazioa')}</h3>${drawOptions() + graph(hourLabels, sets, 'kW', 'powerGraph')}`;
    wireGraph('powerGraph', hourLabels, sets, 'kW');
    wireOptions(() => plantChart(x));
  }
  let loaded = {},
    profilesByYear,
    locations,
    ekian,
    ekYear = '2023';
  const accessURL =
    'https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-la-capacidad-de-acceso';
  const alert6 = () =>
    `<div class="lFlags">${icon('info', 18)}<div><b>${t('Transporte · aviso a 14/12/2026', 'Garraioa · oharra 2026/12/14')}</b> ${t('REE recalcula la capacidad del plan 2030. Prevé reanudar los procedimientos afectados el 27/01/2027. Consulta la distribución con el gestor.', 'REE 2030eko planaren ahalmena berriz kalkulatzen ari da. Eragindako prozedurei 2027/01/27an berrekitzea aurreikusten du. Kontsultatu banaketa kudeatzailearekin.')} ${dsrc(accessURL, 'REE')}</div></div>`;
  const techs = () => ({
    wind: t('Eólica', 'Eolikoa'),
    solar: t('Solar FV', 'Eguzki FV'),
    hydro: t('Hidráulica', 'Hidraulikoa'),
    chp: t('Cogeneración', 'Kogenerazioa'),
    fuel: t('Combustibles', 'Erregaiak'),
  });
  const total6 = () => t('Generación neta', 'Sorkuntza garbia');
  const area6 = () =>
    [...book.areas, ...book.regions].find((x) => x.code === geoScope) ||
    book.areas[0];
  function mix(z) {
    return (
      `<div class="lMix">${Object.keys(techs())
        .map(
          (k, i) =>
            `<i style="width:${(100 * z[k]) / z.total}%;background:${colors[i]}"></i>`,
        )
        .join('')}</div>` +
      list(
        Object.entries(techs()).map(([k, v], i) => [
          `<i class="lDot" style="background:${colors[i]}"></i>${v}`,
          unit(z[k], 'GWh') + ' · ' + pct(+((z[k] * 100) / z.total).toFixed(1)),
        ]),
      )
    );
  }
  function contextYears() {
    return Object.fromEntries(book.years.map((a, i) => [i, a]));
  }
  function getWeights(y) {
    if (loaded[y]) return loaded[y];
    return (loaded[y] = Promise.all([
      profilesByYear
        ? Promise.resolve(profilesByYear)
        : loadJSON(geo('profiles')),
      fetch('geo/weight-' + y + '.bin').then((r) => r.arrayBuffer()),
    ])
      .then(([prof, data]) => {
        profilesByYear = prof;
        return gridContext(
          y,
          weights[y],
          prof,
          new Float32Array(data),
          tech.years.find((a) => a.year === y).net,
        );
      })
      .catch((e) => {
        delete loaded[y];
        throw e;
      }));
  }
  async function balance() {
    const g = tech.years.find((v) => v.year === period),
      z = g.net,
      source = weights[period];
    const region = area6(),
      i = localIndex,
      hours = book.years[i] % 4 === 0 ? 8784 : 8760;
    const demand = region.gwh[i],
      industry = region.industryGWh[i];
    const places = [
      ...book.areas.slice(0, 1),
      ...book.regions,
      ...book.areas.slice(1).sort((a, b) => a.name.localeCompare(b.name)),
    ];
    const territory = `<select aria-label="${t('Ámbito de consumo', 'Kontsumo-eremua')}" name="territory">${places.map((a) => `<option value="${a.code}" ${a === region ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`;
    const title = t(
      'Balance eléctrico de Álava',
      'Arabako balantze elektrikoa',
    );
    $('#lMain').innerHTML = `<section class="lPanel">
 <div class="lRow lLead"><div><h2>${title}</h2><p>${t('51 municipios · 6 comarcas · series desde 2008', '51 udalerri · 6 eskualde · 2008tik aurrerako serieak')}</p></div>${btn6('consExport', t('Serie municipal CSV', 'Udal-seriea CSV'), 'download', 'secondary')}</div>
 <div class="lCards"><article><div class="lRow"><h3>${t('Consumo anual', 'Urteko kontsumoa')}</h3>${sel('lDate', contextYears(), i, t('Año de consumo', 'Kontsumo-urtea'))}</div>${territory}
 <div class="lMetrics light">${label(t('Estimación', 'Zenbatespena'), unit(demand, 'GWh')) + label(t('Industria', 'Industria'), unit(industry, 'GWh')) + label(t('Carga media', 'Batez besteko karga'), unit((demand * 1000) / hours, 'MW'))}</div>
 ${list([
   [
     t('Electricidad por habitante', 'Elektrizitatea biztanleko'),
     unit(region.total[i], 'kWh'),
   ],
   [
     t('Fracción industrial', 'Industria-zatia'),
     industry == null ? '—' : unit((industry / demand) * 100, '%'),
   ],
   [t('Población', 'Biztanleria'), fmt(region.population[i])],
 ])}
 ${note(t('Udalmap · facturación de Iberdrola por habitante × población. Industria según la serie 161. Los indicadores pueden no sumar el total.', 'Udalmap · Iberdrolaren biztanleko fakturazioa × biztanleria. Industria, 161 seriearen arabera. Batura eta guztizkoa desberdinak izan daitezke.') + (industry == null ? ' ' + t('Sin dato sectorial.', 'Sektoreko daturik gabe.') : ' '))}
 <div class="lLinks">${['total', 'other', 'population', 'method'].map((k, j) => dsrc(book.sources[k], ['Udalmap 159', '160', '162', t('Método', 'Metodoa')][j])).join('')}</div></article>
 <article><div class="lRow"><h3>${total6()} · Álava</h3>${sel('lYear', { 2023: 2023, 2024: 2024, 2025: 2025 }, period, t('Año de generación', 'Sorkuntza-urtea'))}</div>
 <div class="lMetrics light">${label(total6(), unit(z.total, 'GWh')) + label(t('Bruta', 'Gordina'), unit(g.gross.total, 'GWh')) + label(t('Media neta', 'Batez besteko garbia'), unit((z.total * 1000) / source.n, 'MW'))}</div>${mix(z)}${dsrc(g.url, 'MITECO · ' + period + ' · ODS')}</article></div>
 <article class="lCard"><div class="lRow lLead"><div><h3>${t('Curva horaria estimada', 'Orduko kurba zenbatetsia')} · ${period}</h3><p>${t('Día medio en Álava · hora peninsular', 'Arabako batez besteko eguna · penintsulako ordua')}</p></div>${btn6('gridExport', fmt(source.n) + ' h · CSV', 'download', 'secondary')}</div>
 <div id="lGeoChart">${busy(msgs().wait)}</div>
 ${note(t('Modelo provincial. Se distribuye cada total anual de MITECO según los meses de Euskadi de REE y la forma horaria española de Energy-Charts para eólica, solar e hidráulica fluyente. Cogeneración uniforme por mes y combustibles uniformes por año. La demanda eléctrica usa la facturación anual Udalmap de Álava.', 'Lurralde-eredua. MITECOren urteko guztizkoak REEren Euskadiko hilabeteen eta Energy-Charts Espainiako orduen arabera banatzen dira eolikorako, eguzkirako eta ur-lasterreko hidraulikorako. Kogenerazioa hilean eta erregaiak urtean uniformeki. Eskaria Arabako Udalmap fakturazioarekin.'))}
 <div class="lLinks" id="lSrc"></div></article>
 <div class="lCards"><article><h3>${esc(region.name)} · 2008–2024</h3><div id="lTrend"></div></article>
 <article><h3>${t('Generación provincial', 'Lurraldeko sorkuntza')} · GWh</h3>${table(
   [t('Año', 'Urtea'), total6(), t('Bruta', 'Gordina'), 'FV'],
   tech.years.map((v) => [
     dsrc(v.url, String(v.year)),
     unit(v.net.total),
     unit(v.gross.total),
     unit(v.net.solar),
   ]),
 )}
 ${note(t('Producción neta y bruta de MITECO. Las series de consumo y generación tienen distinta cobertura.', 'MITECOren ekoizpen garbia eta gordina. Kontsumoaren eta sorkuntzaren estaldura desberdina da.'))}</article></div>
 ${alert6()}</section>`;
    const years = book.years.map(String),
      arr = [{ name: t('Consumo', 'Kontsumoa'), values: region.gwh }];
    $('#lTrend').innerHTML = graph(years, arr, 'GWh', 'trendGraph', i);
    wireGraph('trendGraph', years, arr, 'GWh');
    for (const k of ['lDate', 'lYear', 'territory'])
      $('.lab6 [name=' + k + ']').onchange = (e) => {
        if (k === 'lDate') localIndex = +e.target.value;
        if (k === 'lYear') period = +e.target.value;
        if (k === 'territory') geoScope = e.target.value;
        balance().catch(fail);
      };
    const current = period,
      rows = await getWeights(period);
    if (!$('#lGeoChart') || current !== period) return;
    function drawGeo() {
      const q = rows.filter(matchesTime),
        v = avg(q, ['generation', 'wind', 'solar', 'hydro', 'chp']);
      const sets = [total6(), ...Object.values(techs()).slice(0, 4)].map(
        (name, i) => ({ name, values: v[i] }),
      );
      const proxy = book.areas[0].gwh[book.years.indexOf(period)];
      const other = proxy
        ? [
            {
              name: t(
                'Facturación alavesa modelada',
                'Arabako fakturazio modelatua',
              ),
              values: avg(q, ['demand'])[0].map((x) => x * proxy * 1000),
            },
          ]
        : [];
      $('#lGeoChart').innerHTML =
        drawOptions() +
        graph(hourLabels, sets, 'MW', 'geoGraph') +
        (proxy
          ? graph(hourLabels, other, 'MW', 'demandGraph')
          : note(
              t(
                'En 2025 falta la base de facturación. Selecciona 2023 o 2024 para ver también la curva de consumo.',
                '2025eko fakturazioa falta da. Hautatu 2023 edo 2024 kontsumoa ikusteko.',
              ),
            )) +
        `<div class="lFlags">${icon('info', 17)}${t('Perfiles orientativos del territorio. No son telemedidas de líneas, subestaciones ni empresas.', 'Lurraldeko gutxi gorabeherako profilak. Ez dira linea, azpiestazio edo enpresen telemetriak.')}</div>`;
      wireGraph('geoGraph', hourLabels, sets, 'MW');
      if (proxy) wireGraph('demandGraph', hourLabels, other, 'MW');
      wireOptions(drawGeo);
    }
    drawGeo();
    $('#lSrc').innerHTML =
      dsrc(
        profilesByYear.generation[period].url,
        'REData · ' + t('generación', 'sorkuntza'),
      ) +
      (profilesByYear.demand[period]
        ? dsrc(
            profilesByYear.demand[period].url,
            'REData · ' + t('demanda', 'eskaria'),
          )
        : '') +
      dsrc(source.url, 'Energy-Charts.info · Fraunhofer ISE') +
      dsrc('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
  }
  const stages = () => ({
    planning: t('Planificada', 'Planifikatuta'),
    processing: t('En tramitación', 'Izapidetzen'),
    authorized: t('Autorización', 'Baimena'),
    proposal: t('Propuesta', 'Proposamena'),
    works: t('Obras', 'Obrak'),
    service: t('En servicio', 'Martxan'),
  });
  const categories = () => ({
    network: t('Red', 'Sarea'),
    storage: t('Almacenamiento', 'Biltegiratzea'),
    generation: t('Generación', 'Sorkuntza'),
  });
  const officialDate = (x) => x.split('-').reverse().join('/');
  const techIcon = (k) =>
    ({ solar: 'sun', wind: 'waypoints', hydro: 'waves' })[k] || 'zap';
  function catalog() {
    const isPlan = mode === 'planes',
      title = isPlan
        ? t('Proyectos y ampliaciones', 'Proiektuak eta zabalkuntzak')
        : t('Instalaciones de generación', 'Sorkuntza-instalazioak');

    const selectAll = t('Todos los tipos', 'Mota guztiak');
    $('#lMain').innerHTML = `<section class="lPanel">
 <div class="lRow lLead"><div><h2>${title}</h2><p>${isPlan ? t('Horizonte 2030 · hitos documentados a 14/12/2026', '2030erako plana · 2026/12/14ra arteko mugarriak') : t('Selección de ELECTRA · potencia neta registral a 27/01/2026', 'ELECTRA hautaketa · erregistroko potentzia garbia 2026/01/27an')}</p></div>${btn6('catExport', 'CSV', 'download', 'secondary')}</div>
 ${isPlan ? alert6() : `<div class="lFlags">${icon('info', 17)}<div>${t('Se muestran centros aproximados cuando están documentados. Elgea y Urkilla se comparten con Gipuzkoa. Este inventario es parcial.', 'Dokumentatutako gutxi gorabeherako zentroak agertzen dira. Elgea eta Urkilla Gipuzkoarekin partekatzen dira. Inbentario partziala.')} ${dsrc(plants.url, 'MITECO · ELECTRA')} ${dsrc(locations.url, locations.source)}</div></div>`}
 <div class="lFind"><label>${icon('search')}<input type="search" value="${esc(search)}" id="lSearch" aria-label="${t('Buscar', 'Bilatu')}" placeholder="${t('Nombre o municipio', 'Izena edo udalerria')}"></label>${sel('lKind', { '': selectAll, ...(isPlan ? categories() : Object.fromEntries(Object.entries(techs()).filter(([k]) => plants.plants.some(p => p.tech === k)))) }, kind, selectAll)}${isPlan ? sel('lStatus', { '': t('Todas las fases', 'Fase guztiak'), ...Object.fromEntries([...new Set(plans.map((o) => o.status))].map((k) => [k, stages()[k]])) }, state, t('Fase', 'Fasea')) : ''}
 ${btn6('clear', t('Limpiar', 'Garbitu'), 'x', 'lText')}</div>
 <div class="lRow lSub"><h3 id="lMatches"></h3>${isPlan ? sel('lHorizon', { '': t('Todos los hitos', 'Mugarri guztiak'), ...Object.fromEntries([2026, 2027, 2028, 2029, 2030].map((y) => [y, y])) }, tag, t('Primer hito previsto', 'Aurreikusitako lehen mugarria')) : btn6('ekian', t('Curva de Ekian', 'Ekianen kurba'), 'chart-area', 'lText')}</div>
 ${isPlan ? note(t('La fecha indica el documento. El año en verde indica el primer hito previsto. Una autorización o un refuerzo en MVA no concede MW de acceso.', 'Data dokumentuarena da. Urte berdeak aurreikusitako lehen mugarria adierazten du. Baimenak edo MVA indartzeak ez du MW sarbiderik ematen.')) : ''}
 <div id="lCatalog" class="lCards"></div></section>`;
    $('#lSearch').oninput = (e) => {
      search = e.target.value;
      fillCatalog();
    };
    for (const k of ['lKind', 'lStatus', 'lHorizon']) {
      const el = $('.lab6 [name=' + k + ']');
      if (el)
        el.onchange = (e) => {
          if (k === 'lKind') kind = e.target.value;
          else if (k === 'lStatus') state = e.target.value;
          else tag = e.target.value;
          fillCatalog();
        };
    }
    fillCatalog();
  }
  function catRows() {
    const q = norm(search);
    if (mode === 'planes')
      return plans.filter(
        (o) =>
          (!kind || o.kind === kind) &&
          (!state || o.status === state) &&
          (!tag || String(o.year) === tag) &&
          norm(
            [
              o.title,
              o.eu,
              o.place,
              o.summary,
              o.summaryEu,
              ...o.keywords,
            ].join(' '),
          ).includes(q),
      );
    return plants.plants.filter(
      (o) =>
        (!kind || o.tech === kind) &&
        norm([o.name, o.town, ...o.ids].join(' ')).includes(q),
    );
  }
  function fillCatalog() {
    const rows = catRows(),
      isPlan = mode === 'planes';
    $('#lMatches').textContent =
      rows.length +
      ' / ' +
      (isPlan ? plans : plants.plants).length +
      ' ' +
      (isPlan ? t('actuaciones', 'jarduketa') : t('centrales', 'zentral'));
    $('#lCatalog').innerHTML =
      rows.map(isPlan ? planCard : plantCard).join('') ||
      `<div class="lEmpty">${t('No hay coincidencias documentadas.', 'Ez dago dokumentatutako emaitzarik.')}${btn6('clear', t('Ver todas', 'Ikusi guztiak'), 'list', 'secondary')}</div>`;
    if (!isPlan && $('#lEkian')) drawEkian();
  }
  function planCard(o) {
    const pl = eu ? o.eu : o.title;
    return `<article><div class="lRow lMeta"><b>${categories()[o.kind]} · ${stages()[o.status]}</b><span>${officialDate(o.date)}</span></div>
 <h3>${o.year ? `<strong>${o.year}</strong> · ` : ''}${esc(pl)}</h3>
 <small>${esc(o.place)}</small><p>${esc(eu ? o.summaryEu : o.summary)}</p>
 <div class="lLinks">${['', '2', '3']
   .filter((k) => o['url' + k])
   .map((k) => dsrc(o['url' + k], o['source' + k]))
   .join('')}</div>
 </article>`;
  }
  function plantCard(o) {
    const loc = locations.points[o.name],
      last = o.annual.at(-1),
      id = plants.plants.indexOf(o);
    return `<article><div class="lRow lMeta"><b>${icon(techIcon(o.tech), 16)} ${techs()[o.tech]}</b><span>${o.shared ? t('Compartida', 'Partekatua') : esc(o.ids[0])}</span></div><h3>${esc(o.name)}</h3><small>${esc(o.town)}</small>
 <div class="lMetrics light">${label(t('Potencia', 'Potentzia'), power(o.mw * 1000)) + label(t('Año de fase', 'Fasearen urtea'), o.year) + label(last ? t('Producción', 'Ekoizpena') + ' ' + last.year : t('Producción', 'Ekoizpena'), last ? unit(last.mwh / 1000, 'GWh') : '—')}</div>
 ${o.battery ? note(dsrc(o.battery.url, t('Batería instalada', 'Bateria instalatua') + ' · ' + o.battery.mw + ' MW') + ' · ' + dsrc(o.battery.planUrl, t('Proyecto', 'Proiektua') + ' · ' + o.battery.mwh + ' MWh')) : ''}
 ${o.name === ekian.name ? `<div id="lEkian"></div>` : ''}
 <div class="lLinks">${loc ? btn6('loc:' + id, t('Ver en la red', 'Sarean ikusi'), 'map', 'lText') + dsrc(loc.osm, 'OSM') : ''}${dsrc(o.ref, t('Fuente', 'Iturria'))}</div>
 <details><summary>${t('Registro e histórico', 'Erregistroa eta historia')}</summary>
 ${o.phases.map((a) => `<p>${esc(a.name)} · ${power(a.mw * 1000)} · ${esc(a.service || a.registered || '—')}</p>`).join('')}
 ${
   last
     ? list(
         o.annual
           .slice()
           .reverse()
           .map((v) => [dsrc(v.url, String(v.year)), unit(v.mwh, 'MWh')]),
       )
     : note(
         t(
           'Sin serie anual contrastada en este corte.',
           'Ez dago egiaztatutako urteko serierik.',
         ),
       )
 }</details></article>`;
  }
  function drawEkian() {
    const y = ekian.years[ekYear];
    const sets = [
      {
        name: t('Media por hora', 'Orduko batezbestekoa'),
        values: y.monthHourMW[month],
      },
    ];
    $('#lEkian').innerHTML =
      `<h4>${t('Perfil solar estimado', 'Eguzki-profil zenbatetsia')}</h4><div class="lSelects">${sel('lEkYear', { 2021: 2021, 2022: 2022, 2023: 2023 }, ekYear, t('Año del perfil', 'Profilaren urtea')) + sel('lEkMonth', Object.fromEntries(months().map((m, i) => [i, m])), month, t('Mes del perfil', 'Profilaren hilabetea'))}</div>
 ${graph(hourLabels, sets, 'MW', 'lEkiGraph')}
 ${note(t('PVGIS al sur, 30°, pérdidas 14 %, ajustado al año publicado por EVE. Sin telemedida.', 'PVGIS hegoaldera, 30°, galerak % 14, EVEren urteko datura doitua. Telemetriarik gabe.'))}
 <div class="lLinks">${btn6('ekExport', '8.760 h · CSV', 'download', 'lText') + dsrc(y.url, 'EVE · ' + unit(y.totalMWh, 'MWh')) + dsrc(ekian.url, 'PVGIS')}</div>`;
    wireGraph('lEkiGraph', hourLabels, sets, 'MW');
    $('[name=lEkYear]').onchange = (e) => {
      ekYear = e.target.value;
      drawEkian();
    };
    $('[name=lEkMonth]').onchange = (e) => {
      month = +e.target.value;
      drawEkian();
    };
  }
  function saveCSV(name, rows) {
    const cell = (x) =>
      typeof x === 'number'
        ? String(+x.toFixed(7)).replace('.', ',')
        : '"' +
          String(x ?? '')
            .replace(/^[=+@-]/, "'$&")
            .replaceAll('"', '""') +
          '"';
    const body = rows.map((r) => r.map(cell).join(';')).join('\r\n'),
      a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8' }),
    );
    a.download = 'ArabaLur-' + name + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  function download(k, x) {
    if (k === 'consExport')
      return saveCSV('Udalmap', [
        [
          'Codigo',
          'Ambito',
          'Año',
          'Habitantes',
          'kWh_hab',
          'GWh_estimados',
          'GWh_industria_estimados',
          'Fuente',
          'Poblacion',
          'No_industrial',
        ],
        ...[...book.areas, ...book.regions].flatMap((a) =>
          book.years.map((y, i) => [
            a.code,
            a.name,
            y,
            a.population[i],
            a.total[i],
            a.gwh[i],
            a.industryGWh[i],
            book.sources.total,
            book.sources.population,
            book.sources.other,
          ]),
        ),
      ]);
    if (k === 'catExport')
      return saveCSV(
        mode,
        mode === 'planes'
          ? [
              [
                'Proyecto',
                'Municipio',
                'Documento',
                'Etapa',
                'Hito_previsto',
                'Descripción',
                'Fuente',
                'URL',
                'URL2',
                'URL3',
              ],
              ...catRows().map((o) => [
                eu ? o.eu : o.title,
                o.place,
                o.date,
                stages()[o.status],
                o.year,
                eu ? o.summaryEu : o.summary,
                o.source,
                o.url,
                o.url2,
                o.url3,
              ]),
            ]
          : [
              [
                'Central',
                'Municipio',
                'Tipo',
                'MW_netos',
                'Año_fase',
                'Compartida',
                'Id',
                'Año_produccion',
                'MWh_publicados',
                'Fuente',
                'ELECTRA',
              ],
              ...catRows().flatMap((o) =>
                (o.annual.length ? o.annual : [{}]).map((v) => [
                  o.name,
                  o.town,
                  techs()[o.tech],
                  o.mw,
                  o.year,
                  o.shared ? '1' : '0',
                  o.ids.join(' / '),
                  v.year,
                  v.mwh,
                  v.url || o.ref,
                  plants.url,
                ]),
              ),
            ],
      );
    if (k === 'ekExport')
      return saveCSV('Ekian-' + ekYear, [
        ['UTC', 'kW_estimados_PVGIS_EVE'],
        ...ekian.years[ekYear].hourlyKW.map((v, i) => [
          new Date(Date.UTC(+ekYear, 0, 1, i)).toISOString(),
          v,
        ]),
      ]);
    if (k === 'hourExport')
      return saveCSV(x.candidate.code + '-8760', [
        [
          'UTC',
          'Carga_kW',
          'FV_kW',
          'Carga_FV_kW',
          'Carga_red_kW',
          'Descarga_kW',
          'SOC_kWh',
          'Red_kW',
          'Excedente_kW',
          'EUR_MWh',
        ],
        ...trace(x).map(([i, ...r]) => [energyModel.clock[i].iso, ...r]),
      ]);
    if (k === 'export')
      return saveCSV('20y', [
        [
          'Parcela',
          'Municipio',
          'Referencia',
          'Turno',
          'Horas',
          'Nave_m2',
          'Acceso_kW',
          'Contrato_kW',
          'FV_kWp',
          'Bateria_kWh',
          'Politica',
          'Red_MWh',
          'Uso_solar_MWh',
          'Coste_inicial_comparable',
          'Inversion_conocida',
          'Urbanizacion',
          'Energia_20a',
          'Total_20a',
          'Actualizado',
          'Excluido',
          'Dato_usuario_suficiente',
          'Estacion_referencia',
          'Actualizado_precio_menos25',
          'Actualizado_precio_mas25',
          'Actualizado_precio_mas50',
          ...demandContext.headings,
        ],
        ...items.map((v) => [
          v.candidate.code,
          v.candidate.r.a.city,
          v.candidate.r.a.ref,
          shifts()[v.d.shift],
          v.d.count,
          v.d.area,
          v.d.access,
          v.a.flow.contract,
          v.a.pv,
          v.a.cap,
          policyName(v.a.policy),
          v.a.flow.purchases / 1000,
          v.a.flow.solarUse / 1000,
          v.initial,
          v.known,
          v.siteWork,
          v.powerTotal,
          v.total,
          v.present,
          outside(),
          Number(v.candidate.confirmed),
          v.candidate.station,
          ...[0.75, 1.25, 1.5].map((factor) => core.reprice(v, factor, p)),
          ...demandContext.cells(v.candidate.r.a),
        ]),
      ]);
  }
  function templates() {
    const a = document.createElement('a');
    const d = core.variants({ ...p, shift: 'continuous' })[0];
    a.href = URL.createObjectURL(
      new Blob(
        [
          'UTC;kW\r\n' +
            energyModel.clock
              .map(
                (c, i) =>
                  c.iso + ';' + String(+d.load[i].toFixed(4)).replace('.', ','),
              )
              .join('\r\n'),
        ],
        { type: 'text/csv' },
      ),
    );
    a.download = 'ArabaLur-plantilla-8760.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  async function handle(k, v, b) {
    const x = items[chosenIndex],
      a = x?.candidate?.r.a;
    if (k === 'go') {
      kind = tag = state = search = '';
      return open(v);
    }
    if (k === 'network') return redIndustrial.start();
    if (k === 'edit') {
      $('#lSide').classList.add('show');
      return;
    }
    if (k === 'reset') {
      p = { ...core.defaults() };
      rawCurve = null;
      write('lab6', p);
      form();
      return compute();
    }
    if (k === 'sample') return templates();
    if (k === 'remove') {
      if (!$('#lForm').reportValidity()) return;
      rawCurve = null;
      capture();
      p.shift = 'auto';
      form();
      return compute();
    }
    if (k === 'next' || k === 'prev') {
      page += k === 'next' ? 4 : -4;
      drawChoices();
      return;
    }
    if (k === 'pick') {
      chosenIndex = +v;
      renderResult();
      return;
    }
    if (k === 'variants') {
      pattern = pattern ? '' : a.code;
      page = chosenIndex = 0;
      renderResult();
      return;
    }
    if (k === 'choice') {
      const row = output.rows[+v];
      pattern = a.code;
      chosenIndex = choices().indexOf(row);
      page = Math.floor(chosenIndex / 4) * 4;
      renderResult();
      return;
    }
    if (k === 'save') {
      await action('star:' + a.code);
      b.innerHTML =
        icon('bookmark', 16) +
        (saved.has(a.code) ? t('Guardada', 'Gordeta') : t('Guardar', 'Gorde'));
      return;
    }
    if (k === 'apply') {
      Object.assign(project, {
        w: x.d.w,
        l: x.d.l,
        power: x.d.access,
        land: p.land,
        build: p.build,
        budget: p.cap,
        edited: true,
      });
      write('brief-v3', project);
      refresh3(a.code, 'summary');
      return;
    }
    if (k === 'power')
      return energyDesk.open(
        a.code,
        new URLSearchParams({ mw: String(x.d.access / 1000) }),
      );
    if (k === 'site') return openDetail(a.code);
    if (k === 'plans') {
      const name = x.candidate.station;
      search = plans.some((o) => o.keywords.some((v) => norm(v) === norm(name)))
        ? name
        : a.city.split('/')[0].trim();
      kind = tag = state = '';
      return open('planes');
    }
    if (k === 'clear' || k === 'ekian') {
      kind = tag = state = '';
      search = k === 'ekian' ? 'Ekian' : '';
      catalog();
      return;
    }
    if (k === 'loc') {
      const name = plants.plants[+v].name,
        pt = locations.points[name];
      markers = true;
      await redIndustrial.start();
      map.setView([pt.lat, pt.lon], 14, { animate: false });
      mapMode(true);
      redIndustrial.draw();
      return;
    }
    if (k === 'gridExport') {
      const y = period,
        rows = await getWeights(y),
        proxy = book.areas[0].gwh[book.years.indexOf(y)];
      return saveCSV('Alava-' + y + '-estimada', [
        [
          'UTC',
          'Fecha_local',
          'Hora_local',
          'Eolica_MW',
          'FV_MW',
          'Hidraulica_MW',
          'Cogeneracion_MW',
          'Combustibles_MW',
          'Total_neto_MW',
          'Demanda_facturada_estimada_MW',
          'Perfil_ES_Energy-Charts.info_CC_BY_4.0',
          'Perfil_Euskadi_REE',
          'Anual_MITECO',
        ],
        ...rows.map((h, i) => [
          new Date(h.time).toISOString(),
          h.date,
          h.h,
          h.wind,
          h.solar,
          h.hydro,
          h.chp,
          h.fuel,
          h.generation,
          proxy ? h.demand * proxy * 1000 : null,
          i === 0 ? weights[y].url : '',
          i === 0 ? profilesByYear.generation[y].url : '',
          i === 0 ? tech.years.find((z) => z.year === y).url : '',
        ]),
      ]);
    }
    if (k === 'report') {
      b.disabled = true;
      try {
        await printModel(x);
      } catch (e) {
        b.disabled = false;
        console.error(e);
        b.textContent = t('Reintentar PDF', 'Saiatu berriro');
      } finally {
        b.disabled = false;
      }
      return;
    }
    download(k, x);
  }
  let markers = false;
  function overlay(layer, canClick) {
    if (!markers || !locations || !plants) return;
    for (const o of plants.plants) {
      const loc = locations.points[o.name];
      if (!loc) continue;
      const name = o.name + ' · ' + power(o.mw * 1000);
      const pin = L.marker([loc.lat, loc.lon], {
        icon: L.divIcon({
          className: 'lPin ' + o.tech,
          iconSize: [28, 28],
          html: icon(techIcon(o.tech), 18),
        }),
        interactive: canClick,
        keyboard: canClick,
        title: name,
        alt: name,
        zIndexOffset: 450,
      }).addTo(layer);
      if (canClick)
        pin.bindTooltip(esc(name)).on('click', () => {
          search = o.name;
          kind = state = tag = '';
          open('centrales');
        });
    }
  }
  async function loadPlants() {
    if (!locations)
      [locations, plants] = await Promise.all([
        loadJSON(geo('generation-locations')),
        loadJSON(geo('plants')),
      ]);
  }
  async function togglePlants() {
    await loadPlants();
    markers = !markers;
    redIndustrial.draw();
    const b = $('[data-act="lab:markers"]');
    if (b) b.setAttribute('aria-pressed', String(markers));
  }
  function shortcuts() {
    return `<div class="labShort">${link('lab:balance', t('Balance', 'Balantzea'), 'chart-area') + link('lab:planes', t('Obras', 'Obrak'), 'history') + link('lab:centrales', t('Centrales', 'Zentralak'), 'factory')}<button data-act="lab:markers" aria-pressed="${markers}" title="${t('Ver las 9 centrales localizadas', 'Ikusi kokatutako 9 zentralak')}" aria-label="${t('Mostrar centrales en mapa', 'Zentralak mapan erakutsi')}">${icon('map-pin', 16)}</button></div>`;
  }
  function nearby(a, townName) {
    const q = a.name || townName;
    return `<div class="labShort">${link('lab:local:' + townName, t('Consumo municipal', 'Udal kontsumoa'), 'chart-area') + link('lab:works:' + q + ':' + townName, t('Ampliaciones', 'Zabalkuntzak'), 'history')}</div>`;
  }
  async function start(v) {
    const [k, val, city] = v.split(':');
    if (k === 'markers') return togglePlants();
    kind = tag = state = search = '';
    if (k === 'local') {
      const a = await loadJSON(geo('balance'));
      const matches = a.areas.find((x) =>
        x.name
          .split('/')
          .some((s) => val.split('/').some((t) => norm(t) === norm(s))),
      );
      geoScope = matches?.code || '01';
      localIndex = 16;
      return open('balance');
    }
    if (k === 'works') {
      const arr = plans || (await loadJSON(geo('plans')));
      search = arr.some((o) => o.keywords.some((v) => norm(v) === norm(val)))
        ? val
        : (city || val).split('/')[0].trim();
      return open('planes');
    }
    if (k === 'centrales') {
      await loadPlants();
      ekian ??= await loadJSON(geo('ekian'));
    }
    if (k === 'fromStudy') {
      p = p || setup();
      Object.assign(p, {
        w: project.w,
        l: Math.ceil(project.l),
        land: project.land,
        build: project.build,
        cap: project.budget,
        process: 'custom',
      });
      if (project.power > 0) {
        p.base = 0;
        p.mw = project.power / 1000;
      }
      return open('optimizar');
    }
    if (k === 'optimizar' && val) focus = val;
    if (k === 'fromEnergy') {
      const q = energyDesk.toFactory();
      p = p || setup();
      if (q.custom) {
        rawCurve = q.custom;
        p.shift = 'csv';
      } else {
        p.shift = 'auto';
        const on =
          { day: 2080, night: 2080, double: 4160, continuous: 8760 }[q.shift] ||
          8760;
        p.hours = Math.max(1, Math.round((on * q.use) / 100));
        p.base = 0;
      }
      if (q) {
        Object.assign(p, {
          mw: q.mw,
          wire: q.lineRate,
          span: q.detour,
          plant: q.plant,
          reinforce: q.reinforce,
          roof: q.cover,
          pvPrice: q.pvRate,
          density: q.density,
          pvOM: q.maintenance,
          process: 'custom',
        });
      }
      if (val) focus = val;
      return open('optimizar');
    }
    return open(k);
  }
  async function printModel(x) {
    if (!pdfLib)
      pdfLib = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'vendor/jspdf.umd.min.js';
        s.onload = res;
        s.onerror = () => {
          pdfLib = null;
          rej(Error('PDF'));
        };
        document.head.append(s);
      });
    await pdfLib;
    const c = x.candidate,
      d = x.d,
      a = x.a,
      r = c.r;
    const pdf = new window.jspdf.jsPDF({
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    let y = 0;
    const text = (
      s,
      x,
      y,
      size = 10,
      bold = false,
      color = '#193a32',
      align = 'left',
    ) => {
      pdf.setFontSize(size);
      pdf.setFont('helvetica', bold ? 'bold' : 'normal');
      pdf.setTextColor(color);
      pdf.text(String(s).replaceAll('→', '-').replaceAll('≥', '>='), x, y, {
        align,
      });
    };
    function heading(s, i) {
      if (i > 1) pdf.addPage();
      pdf.setFillColor('#0b4e40');
      pdf.rect(0, 0, 210, 30, 'F');
      text('ArabaLur', 16, 19, 18, true, '#ffffff');
      text(
        '20 ' + t('AÑOS', 'URTE') + '   /   ' + i + ' · 2',
        193,
        18,
        11,
        true,
        '#d7f0dc',
        'right',
      );
      text(s, 16, 44, 15, true);
      text(
        'ArabaLur    /    AAD  ·  GeoAraba  ·  PVGIS 5.3   /    ' +
          new Date().toLocaleDateString('es-ES'),
        16,
        287,
        8,
        false,
        '#51675f',
      );
      y = 53;
    }
    function rows(seq, x = 16, width = 177, pad = 7) {
      for (const [k, v] of seq) {
        pdf.setDrawColor('#dce6e2');
        pdf.line(x, y + 2, x + width, y + 2);
        text(k, x, y, 9);
        text(v, x + width, y, 9, true, '#164e40', 'right');
        y += pad;
      }
    }
    function line(s) {
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      for (const l of pdf.splitTextToSize(s, 177)) {
        text(l, 16, y, 10);
        y += 5;
      }
      y += 3;
    }
    heading(r.a.title + ' · ' + r.a.ref, 1);
    line(
      r.a.city +
        '   /   ' +
        r.a.code +
        '   /   ' +
        shifts()[d.shift] +
        '   /   ' +
        en(d.demand) +
        '   /   ' +
        unit(d.w) +
        ' × ' +
        unit(d.l, 'm'),
    );
    line(
      (c.confirmed
        ? t('Respuesta propia suficiente', 'Erantzun nahikoa')
        : t('Acceso pendiente de confirmar', 'Sarbidea baieztatu gabe')) +
        ' · ' +
        power(d.access) +
        ' · ' +
        c.station +
        ' · ' +
        km(c.m / 1000) +
        '. ' +
        t(
          'Comprobar viabilidad, permisos y coste con el gestor.',
          'Bideragarritasuna, baimenak eta kostua kudeatzailearekin egiaztatu.',
        ),
    );
    const top = y + 2;
    y = top;
    rows(investment(x), 16, 86, 7);
    const end = y;
    y = top;
    rows(running(x), 108, 85, 7);
    y = end + 7;
    rows([
      [t('Contrato teórico', 'Kontratu teorikoa'), power(a.flow.contract)],
      [
        'FV · ' +
          unit(a.pv, 'kWp') +
          ' / ' +
          t('Uso solar', 'Eguzki erabilera'),
        en(a.flow.solarUse),
      ],
      [policyName(a.policy), unit(a.cap, 'kWh') + ' / ' + power(a.cap / 2)],
      [
        t('Compras de red anuales', 'Urteko sareko erosketak'),
        en(a.flow.purchases),
      ],
      [
        t(
          'Energía a 20 años, incluida en el total',
          '20 urteko energia, guztizkoan',
        ),
        cash(x.powerTotal),
      ],
    ]);
    y += 5;
    line(
      t(
        'Comparación preliminar. Excluido del coste común (*)',
        'Aldez aurreko alderaketa. Kostu komunetik kanpo (*)',
      ) +
        ' · ' +
        (outside() || '—') +
        '. ' +
        t(
          'Euros constantes sin IVA, financiación ni valor residual.',
          'Euro konstanteak, BEZ, finantzaketa eta hondar-baliorik gabe.',
        ),
    );
    line(
      t('Día / valle', 'Eguna / harana') +
        ' · ' +
        p.peak +
        ' / ' +
        p.valley +
        ' €/MWh · ' +
        p.kwYear +
        ' €/kW · FV ' +
        p.pvPrice +
        ' €/kWp · BESS ' +
        p.battery +
        ' €/kWh · ' +
        pct(p.eff) +
        ' · ' +
        t('Descuento real', 'Deskontu erreala') +
        ' ' +
        pct(p.discount),
    );
    line(
      t(
        'Año tipo repetido. No se incluyen degradación ni penalizaciones por máximos de cuarto de hora. El coste energético incluye conexión, instalaciones, mantenimiento, reposición y suministro.',
        'Urte errepikatua, degradazio eta ordu-laurdeneko zigorrik gabe. Energia-kostuak konexioa, instalazioak, mantentzea, ordezpena eta hornidura ditu.',
      ),
    );
    heading(t('Evolución y alternativas', 'Bilakaera eta aukerak'), 2);
    for (const [year, pay, sum, pv] of [
      [
        t('Año', 'Urtea'),
        t('Pago', 'Ordainketa'),
        t('Acumulado', 'Metatua'),
        t('Coste actualizado', 'Kostu eguneratua'),
      ],
      ...payments(x),
    ]) {
      const head = typeof year === 'string';
      [year, pay, sum, pv].forEach((value, i) =>
        text(
          head || !i ? value : cash(value),
          [16, 80, 134, 193][i],
          y,
          9,
          head || year === 20,
          '#153f35',
          i ? 'right' : 'left',
        ),
      );
      y += 6.2;
    }
    y += 6;
    text(
      t(
        'Otras candidatas por coste actualizado',
        'Beste hautagaiak kostu eguneratuaren arabera',
      ),
      16,
      y,
      12,
      true,
    );
    y += 10;
    rows(
      output.best
        .filter((k) => k.candidate.code !== c.code)
        .slice(0, 4)
        .map((v) => [
          v.candidate.code +
            '   /   ' +
            shifts()[v.d.shift] +
            '   /   ' +
            unit(v.d.area, 'm²') +
            '   /   ' +
            power(v.a.flow.contract),
          cash(v.present),
        ]),
    );
    y += 4;
    line(
      t(
        'Se priorizan respuestas propias suficientes. Confirmar precio del suelo, acometida, estructura y encaje urbanístico.',
        'Norberaren erantzun nahikoak lehenesten dira. Lurzorua, hargunea, egitura eta hirigintza egiaztatu.',
      ),
    );
    pdf.save('ArabaLur-20y-' + c.code + '.pdf');
  }
  return { start, open, shortcuts, overlay, nearby, alert6 };
})();

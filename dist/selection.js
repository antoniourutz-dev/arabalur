'use strict';
// A cartographic reference, a regulator's record and the user's offer are independent.
const demandContext = (() => {
  let index,
    pending,
    cache = new WeakMap();
  function load() {
    return (pending ??= Promise.all([
      import('./observatorio/core.mjs'),
      loadJSON('observatorio/history.json', {
        signal: AbortSignal.timeout(6000),
      }),
    ])
      .then(([core, cuts]) => {
        const cut = cuts
          .slice()
          .sort((a, b) => a.period.localeCompare(b.period))
          .at(-1);
        const stations = [...core.group(cut).values()].filter(
          (s) => !s.transport && s.demand.length && s.xy,
        );
        if (!stations.length) throw Error('CNMC');
        index = { core, cut, stations };
      })
      .catch(() => {
        pending = null;
      }));
  }
  function at(a) {
    if (!index || !a.center) return null;
    if (cache.has(a)) return cache.get(a);
    const { core, cut, stations } = index;
    const { item, km: distance } = core.nearby(
      [a.center.lng, a.center.lat],
      stations,
    )[0];
    const records = item.demand,
      mw = core.maximum(records);
    const flag = (k) =>
      records.some((r) => r[k] === 1)
        ? 1
        : records.every((r) => r[k] === 0)
          ? 0
          : null;
    const info = {
      name: item.name,
      id: item.id,
      period: cut.period,
      date: cut.retrieved,
      distance,
      mw,
      zero: flag('zero'),
      reserved: flag('reserved'),
      count: records.length,
      kv: [...new Set(records.map((r) => r.kv).filter(Number.isFinite))]
        .sort((a, b) => a - b)
        .join(' / '),
    };
    cache.set(a, info);
    return info;
  }
  const none = () => t('Sin dato', 'Daturik gabe');
  const flagText = (v) =>
    v === 1 ? t('Sí', 'Bai') : v === 0 ? t('No', 'Ez') : none();
  const margin = (v) =>
    Number.isFinite(v)
      ? v.toLocaleString('es-ES', { maximumFractionDigits: 6 }) + ' MW'
      : none();
  const line = (a) => {
    const s = at(a);
    return s
      ? s.name +
          ' · ' +
          km(s.distance) +
          ' · ' +
          margin(s.mw) +
          ' · ' +
          s.period
      : none();
  };
  const caution = () =>
    t(
      'CNMC · Máximo de demanda publicado en la estación más cercana al centro del inmueble, en línea recta. Los márgenes no se suman. La estación puede ser distinta de la usada para costes. Solo el gestor confirma la conexión y la potencia.',
      'CNMC · Higiezinaren erdigunetik gertuen dagoen estazioan argitaratutako gehieneko eskari-marjina, lerro zuzenean. Marjinak ez dira batzen. Kostuetarako beste estazio bat erabil daiteke. Kudeatzaileak soilik berrets ditzake konexioa eta potentzia.',
    );
  function panel(a) {
    const s = at(a);
    if (!s) return `<p class="dcEmpty">CNMC · ${none()}</p>`;
    return `<details class="dcBox"><summary><span>CNMC · ${s.period} · ${t('Demanda', 'Eskaria')}</span><strong>${esc(s.name)} · ${km(s.distance)}</strong><b>${margin(s.mw)}</b></summary>
    <p>${esc(s.kv)}${s.kv ? ' kV · ' : ''}${s.count} ${t('registros', 'erregistro')} · ${t('Reserva', 'Erreserba')} ${flagText(s.reserved)} · 0* ${flagText(s.zero)}</p>
    <p>${caution()} ${t('La marca 0* en algún registro indica que conviene consultar posibles refuerzos.', 'Erregistroren batean 0* marka badago, galdetu indartzeko aukerei.')}</p>
    <a target="_blank" rel="noopener" href="?red=1&vista=home&uso=demand&id=${encodeURIComponent(s.id)}&lang=${eu ? 'eu' : 'es'}">${t('Ver registros de la estación', 'Ikusi estazioko erregistroak')} ${icon('external-link', 14)}</a></details>`;
  }
  const headings = [
    'CNMC estación de demanda más próxima (sin asignar)',
    'CNMC distancia recta km',
    'CNMC periodo',
    'CNMC consulta',
    'CNMC tensión kV',
    'CNMC máximo demanda MW',
    'CNMC alguna marca 0*',
    'CNMC alguna reserva',
  ];
  function cells(a) {
    const s = at(a);
    return [
      s?.name ?? none(),
      s?.distance,
      s?.period,
      s?.date,
      s?.kv,
      s?.mw,
      flagText(s?.zero),
      flagText(s?.reserved),
    ];
  }
  return {
    load,
    at,
    none,
    margin,
    line,
    panel,
    flagText,
    headings,
    cells,
    caution,
  };
})();

// Independent dimensional study. Never overwrite the investor's saved brief.
const siteFit = (() => {
  let spec,
    rows = [],
    valid = [],
    showOut = false,
    focused = '',
    formOpen = true,
    pageSize = 14;
  const active = () => tab === 'match' && !selected;
  const defaults = () => ({
    w: project.w,
    l: project.l,
    m: project.m,
    h: project.h,
    grade: 0,
    avoid: false,
    land: project.land,
    build: project.build,
    sort: 'price',
    grow: 0,
    all: false,
  });
  const btn7 = (act, text, ic = '', cls = '') =>
    `<button type="button" class="${cls}" data-act="sites:${esc(act)}">${ic ? icon(ic, 16) : ''}${text}</button>`;
  const metric = (k, label, unit, min, max) =>
    `<label>${label}<span><input type="number" step="any" name="${k}" required inputmode="decimal" min="${min}" max="${max}" value="${spec[k]}"><i>${unit}</i></span></label>`;
  const filtered = () => !!(activeFilters() || f.q);
  function open(url) {
    close();
    resetSpot();
    selected = null;
    oldView = null;
    tab = 'match';
    showOut = false;
    focused = '';
    pageSize = 14;
    spec ??= defaults();
    if (!filtered()) spec.all = false;
    if (url)
      for (const k of ['w', 'l', 'm', 'grow']) {
        const n = +url.get(k);
        if (
          url.has(k) &&
          Number.isFinite(n) &&
          n >= (k === 'm' || k === 'grow' ? 0 : 1) &&
          n <= (k === 'm' || k === 'grow' ? 100 : 1000)
        )
          spec[k] = n;
      }
    formOpen = true;
    document.body.classList.remove('full');
    mapMode(false);
    render(false);
    flyRows(visible);
  }
  function evaluate() {
    // Scale both dimensions by sqrt(area factor), holding the shape constant.
    const factor = Math.sqrt(1 + spec.grow / 100);
    const p = {
      ...initialBrief(),
      ...spec,
      vehicle: 'none',
      power: 0,
      water: 0,
      fiber: 0,
      w: spec.w * factor,
      l: spec.l * factor,
    };
    const scope = { ...f, type: '0' };
    rows = assets
      .filter(
        (a) =>
          a.type === 0 &&
          (spec.all ||
            (matches(a, scope) &&
              (!viewport || (a.center && viewport.contains(a.center))))),
      )
      .map((a) => {
        const r = predict(a, p);
        if (/no\s+urbaniza/i.test(a.ref))
          r.reasons.push(
            t('Urbanización pendiente de valorar', 'Urbanizazioa baloratzeke'),
          );
        if (r.v && !geometryFits(r.plan, r.v))
          r.reasons.push(t('Posición no válida', 'Kokapen baliogabea'));
        if (!a.area)
          r.reasons.push(t('Falta la superficie', 'Azalera falta da'));
        if (!deskData.incidencias || !deskData.kan)
          r.reasons.push(
            t('Faltan datos de control', 'Kontrol-datuak falta dira'),
          );
        return r;
      });
    const byCost = (r) => r.cost?.total ?? Infinity;
    const value = (r) =>
      spec.sort === 'land'
        ? r.a.area
        : spec.sort === 'grade'
          ? (r.d?.grade ?? Infinity)
          : spec.sort === 'earth'
            ? r.earth
              ? r.earth.cut + r.earth.fill
              : Infinity
            : spec.sort === 'route'
              ? r.a.dists[1]
              : byCost(r);
    valid = rows
      .filter((r) => !r.reasons.length)
      .sort(
        (a, b) =>
          value(a) - value(b) ||
          byCost(a) - byCost(b) ||
          a.a.code.localeCompare(b.a.code),
      );
    visible = valid.map((r) => r.a);
    if (!valid.some((r) => r.a.code === focused)) focused = '';
  }
  const filters =
    () => `<div class="qHead"><div class="row">${btn7('back', t('Inventario', 'Inbentarioa'), 'chevron-left')}${btn7('toggle', formOpen ? t('Plegar', 'Tolestu') : t('Editar', 'Editatu'), 'sliders-horizontal')}</div>
  <h1>${t('¿Cabe mi nave?', 'Nire nabea sartuko da?')}</h1>
  ${
    !formOpen
      ? `<p>${fmt(spec.w)} × ${fmt(spec.l)} m · ${spec.m} m ${t('de margen', 'tarte')} · +${spec.grow}%</p>`
      : `<form id="qForm">
  <div class="qInputs">${metric('w', t('Ancho', 'Zabalera'), 'm', 1, 1000)}${metric('l', t('Largo', 'Luzera'), 'm', 1, 1000)}${metric('m', t('Margen/lado', 'Tartea/alde'), 'm', 0, 100)}</div>
  <div class="qGrow"><span>${t('Ampliación', 'Handitzea')}</span>${[0, 20, 50, 100].map((n) => `<label><input type="radio" name="grow" value="${n}" ${spec.grow === n ? 'checked' : ''}><span>${n ? '+' + n + '%' : t('Hoy', 'Gaur')}</span></label>`).join('')}</div>
  <details><summary>${t('Costes, pendiente y entorno', 'Kostuak, malda eta ingurua')}</summary>
  <div class="qInputs">${metric('land', t('Suelo', 'Lurra'), '€/m²', 0, 1e6)}${metric('build', t('Nave', 'Nabea'), '€/m²', 0, 1e6)}${metric('grade', t('Máx. pendiente', 'Geh. malda'), '%', 0, 100)}</div>
  <small>${t('0 % sin límite. El precio propio por parcela prevalece.', '% 0 mugarik gabe. Lursail bakoitzeko prezio propioak du lehentasuna.')}</small>
  <label><input name="avoid" type="checkbox" ${spec.avoid ? 'checked' : ''}> ${t('Excluir cruces ambientales y casos sin evaluar', 'Baztertu gainjartzeak eta ebaluatu gabekoak')}</label></details>
  ${filtered() ? `<label><input name="all" type="checkbox" ${spec.all ? 'checked' : ''}> ${t('Ignorar los filtros de búsqueda', 'Ez erabili bilaketa-iragazkiak')}</label>` : ''}
  <span id="editNotice" role="status">${t('Cambios sin calcular. Se muestran los resultados anteriores.', 'Aldaketak kalkulatu gabe. Aurreko emaitzak erakusten dira.')}</span>
  <button class="qRun">${icon('scan', 18)}${t('Calcular encaje', 'Kalkulatu doikuntza')}</button>
  </form>`
  }</div>`;
  function paint() {
    evaluate();
    $('#searchbar').innerHTML = filters();
    const form = $('#qForm');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const d = new FormData(form);
        for (const k of ['w', 'l', 'm', 'land', 'build', 'grade', 'grow'])
          spec[k] = +d.get(k);
        spec.avoid = d.has('avoid');
        spec.all = d.has('all');
        showOut = false;
        pageSize = 14;
        focused = '';
        formOpen = false;
        paint();
        flyRows(visible);
        drawMap();
        $('#qOrder')?.focus();
      };
      form.oninput = () => form.classList.add('qChanged');
    }
    $('#sortbar').innerHTML =
      `<div class="qSum"><strong aria-live="polite">${valid.length} / ${rows.length} ${t('parcelas', 'lursail')}</strong>
    ${btn7('out', showOut ? t('Volver', 'Itzuli') : t('Descartes', 'Baztertuak') + ' · ' + (rows.length - valid.length), 'list-filter')}</div>`;
    $('#bottom').innerHTML =
      btn7('method', t('Criterios', 'Irizpideak'), 'info') +
      btn7('csv', 'CSV', 'download');
    listRows();
    mobileButton();
  }
  // Check a separate expansion scenario at the exact same centre and rotation.
  function room(plan, v, limit) {
    for (const growth of [100, 50, 20]) {
      const factor = Math.sqrt(1 + growth / 100);
      if (
        v.w * v.l * (1 + growth / 100) <= limit &&
        geometryFits(plan, { ...v, w: v.w * factor, l: v.l * factor })
      )
        return growth;
    }
    return 0;
  }
  function entry(r, i) {
    const { a, cost, d, v, earth } = r,
      id = esc(a.code);
    const limit = deskData.kan?.[a.code]?.footprint ?? Infinity;
    const extra = room(r.plan, v, limit);
    const alerts = [
      !a.check ? t('Entorno sin evaluar', 'Ingurua aztertu gabe') : null,
      a.check?.flood.length ? t('Inundabilidad', 'Uholdeak') : null,
      a.check?.soil.length
        ? t('Suelo inventariado', 'Inbentariatutako lurra')
        : null,
    ].filter(Boolean);
    return `<article class="qCard card ${focused === a.code ? 'qFocus' : ''}" id="r${assets.indexOf(a)}">
    <button class="qOpen" data-act="sites:focus:${id}"><span class="qImg">${fitDrawing(r.plan, v, '3d', true)}<i>${i + 1}</i></span>
    <span><b>${parcelName(a)}</b><small>${esc(town(a.city))} · ${area(a.area)}</small><strong>${cash(cost?.total)}</strong>
    <small>${t('Pendiente', 'Malda')} ${d ? pct(d.grade) : '—'} · ${earth ? fmt(earth.cut + earth.fill) + ' m³' : '—'}</small></span>${icon('map-pin', 17)}</button>
    <span class="qExpand ${extra ? '' : 'limited'}">${extra ? t('Cabe un ', 'Beste % ') + extra + t(' % más sin mover el centro', ' sartzen da erdigunea mugitu gabe') : t('No cabe otro 20 % en la misma posición', 'Ez dago beste % 20rako lekurik kokapen berean')}</span>
    ${alerts.length ? `<div class="qRisk">${icon('circle-alert', 14)} ${alerts.join(' · ')}</div>` : ''}
    <details><summary>${t('Desglose y red', 'Banaketa eta sarea')}</summary>
    ${
      cost
        ? `<dl>${[
            [
              t('Suelo', 'Lurra') + ' · ' + fmt(cost.landRate) + ' €/m²',
              cost.land,
            ],
            [t('Nave', 'Nabea'), cost.build],
            [t('Exteriores', 'Kanpoaldea'), cost.yard],
            [t('Tierras', 'Lurrak'), cost.earthCost],
            [t('Acometidas', 'Harguneak'), cost.hook],
            [
              t('Honorarios y reserva', 'Ordainsariak eta erreserba'),
              cost.fees + cost.reserve,
            ],
          ]
            .map(([k, n]) => `<dt>${k}</dt><dd>${cash(n)}</dd>`)
            .join('')}</dl>`
        : t('Sin estimación', 'Kalkulurik gabe')
    }
    ${demandContext.panel(a)}</details>
    <div class="qBtns">${btn7('fit:' + a.code, t('Simular', 'Simulatu'), 'box')}${btn7('detail:' + a.code, t('Ficha', 'Fitxa'), 'file-text')}${comp(a)}</div></article>`;
  }
  function listRows() {
    const sort = [
      ['price', t('Menor inversión', 'Inbertsio txikiena')],
      ['grade', t('Menor pendiente', 'Malda txikiena')],
      ['earth', t('Menos tierras', 'Lur gutxien')],
      ['land', t('Menor parcela', 'Lursail txikiena')],
      ['route', t('Más cerca de Júndiz', 'Jundiztik hurbilen')],
    ];
    const count = rows.length - valid.length;
    const empty = t(
      'Prueba una nave más pequeña o revisa los filtros.',
      'Probatu nabe txikiagoa edo berrikusi iragazkiak.',
    );
    $('#results').innerHTML = showOut
      ? `<p class="qNote">${count} ${t('descartes. El mapa mantiene las candidatas.', 'bazterketa. Mapak hautagaiak erakusten ditu.')}</p>` +
        rows
          .filter((r) => r.reasons.length)
          .map((r) =>
            btn7(
              'detail:' + r.a.code,
              `<b>${parcelName(r.a)}</b><small>${esc(reasonFor(r))}</small>`,
              '',
              'qReject',
            ),
          )
          .join('')
      : `<div class="qSort"><b>${area(spec.w * spec.l * (1 + spec.grow / 100))}</b><select aria-label="${t('Ordenar', 'Ordenatu')}" id="qOrder">${options(sort, spec.sort)}</select></div>
      <p class="qNote">${t('Encaje geométrico e inversión orientativa. Verifica acceso, suministros y normativa.', 'Doikuntza geometrikoa eta gutxi gorabeherako inbertsioa. Egiaztatu sarbidea, hornidurak eta araudia.')}</p>` +
        (valid.length
          ? valid.slice(0, pageSize).map(entry).join('') +
            (pageSize < valid.length
              ? btn7('more', t('Ver más', 'Gehiago'), 'chevron-down', 'more')
              : '')
          : `<p>${empty}</p>${btn7('edit', t('Ajustar dimensiones', 'Neurriak aldatu'), 'sliders-horizontal', 'secondary')}`);
    const o = $('#qOrder');
    if (o)
      o.onchange = () => {
        spec.sort = o.value;
        evaluate();
        listRows();
        drawMap();
        $('#qOrder').focus();
      };
  }
  function action7(op) {
    const [key, ...rest] = op.split(':'),
      code = rest.join(':'),
      r = valid.find((x) => x.a.code === code);
    if (key === 'open') return open();
    if (key === 'back') {
      tab = 'all';
      mapMode(false);
      render();
      return;
    }
    if (key === 'toggle' && $('#qForm.qChanged')) {
      $('#qForm').requestSubmit();
      return;
    }
    if (key === 'toggle' || key === 'edit') {
      formOpen = key === 'edit' || !formOpen;
      paint();
      $('#qForm input')?.focus();
      return;
    }
    if (key === 'out') {
      showOut = !showOut;
      listRows();
      $('#results').scrollTop = 0;
      $('.qSum button').innerHTML =
        icon('list-filter', 16) +
        (showOut
          ? t('Volver', 'Itzuli')
          : t('Descartes', 'Baztertuak') +
            ' · ' +
            (rows.length - valid.length));
      return;
    }
    if (key === 'detail') return openDetail(code);
    if (key === 'fit' && r) {
      openDetail(code);
      beginFit({ ...r.v });
      return;
    }
    if (key === 'focus' && r) {
      focused = code;
      $$('.qCard').forEach((el) =>
        el.classList.toggle('qFocus', el.id === 'r' + assets.indexOf(r.a)),
      );
      mapMode(true);
      flyRows([r.a], 19);
      drawMap();
      return;
    }
    if (key === 'more') {
      const y = $('#results').scrollTop;
      pageSize += 14;
      listRows();
      $('#results').scrollTop = y;
      return;
    }
    if (key === 'method')
      return modal(
        t('Criterios de encaje', 'Doikuntza-irizpideak'),
        `<p>${t('Se prueban posiciones y giros de una nave rectangular con el margen indicado en cada lado. Una ampliación mantiene la proporción. Cada escenario puede recolocar la nave y no garantiza que pueda ampliarse sin moverla.', 'Nabe laukizuzenaren kokapenak eta birak probatzen dira alde bakoitzeko tartearekin. Handitzean proportzioa mantentzen da. Eszenatoki bakoitzean kokapena alda daiteke eta ezin da bermatu nabea mugitu gabe handitzea.')}</p>
    <p>${t('Se apartan adjudicaciones anunciadas, parcelas identificadas como no urbanizadas y casos sin encaje automático. La reserva indicada en cada tarjeta se prueba por separado manteniendo el centro, el giro y el margen, en pasos del 20, 50 y 100 %. Se comprueba el límite de ocupación cuando consta. Los cruces son cartográficos. El movimiento de tierras suma desmonte y relleno para nivelar la parcela. Las distancias son rectas hasta la terminal de Júndiz.', 'Iragarritako esleipenak, urbanizatu gabe gisa identifikatutako lursailak eta doikuntza automatikorik gabeko kasuak baztertzen dira. Txarteleko tartea bereiz egiaztatzen da, zentroa, bira eta marjina mantenduta, % 20, 50 eta 100eko urratsetan. Okupazio-muga ezaguna bada, egiaztatzen da. Gainjartzeak kartografikoak dira. Lur-mugimendua lur-erauzketaren eta betelanaren batura da. Distantziak lerro zuzenean neurtzen dira Jundizko terminaleraino.')}</p>
    <p>${t('Hipótesis', 'Hipotesiak')} · ${fmt(spec.land)} €/m² ${t('suelo', 'lurzorua')} · ${fmt(spec.build)} €/m² ${t('nave', 'nabea')} · 35 €/m² ${t('exteriores', 'kanpoaldea')} · 12 / 16 €/m³ ${t('desmonte y relleno', 'lur-erauzketa eta betelana')} · 45.000 € ${t('acometidas', 'harguneak')} · 8 % + 12 % ${t('honorarios y reserva', 'ordainsariak eta erreserba')}.</p>
    <p>${scenarioNote()} ${t('No incluye refuerzos eléctricos. Solo se usan los precios propios de suelo, los ajustes de nivel y las posiciones compatibles. El resto de requisitos de Mi proyecto se evalúan allí por separado.', 'Sarea indartzeko kostuak kanpo daude. Lurraren prezio propioak, maila-doikuntzak eta kokapen bateragarriak soilik erabiltzen dira. Nire proiektuko gainerako baldintzak bereiz ebaluatzen dira.')}</p><p>${demandContext.caution()}</p>
    <small>GeoAraba · ${sourceDate} · geoEuskadi · IGN/PNOA · CNMC</small>`,
      );
    if (key === 'csv') {
      const data = [
        [
          'ID',
          'Parcela',
          'Municipio',
          'm² parcela',
          'Ancho inicial m',
          'Largo inicial m',
          'Margen m',
          'Aumento %',
          'Nave final m²',
          'Estado',
          'Pendiente plano %',
          'Desmonte m³',
          'Relleno m³',
          'EUR/m² suelo',
          'EUR/m² nave',
          'Inversión orientativa EUR',
          'Júndiz km',
          'Cruce inundabilidad',
          'Cruce suelos',
          'Inventario',
          ...demandContext.headings,
        ],
        ...[...valid, ...rows.filter((r) => r.reasons.length)].map((r) => [
          r.a.code,
          r.a.title + ' ' + r.a.ref,
          r.a.city,
          r.a.area,
          spec.w,
          spec.l,
          spec.m,
          spec.grow,
          spec.w * spec.l * (1 + spec.grow / 100),
          r.reasons.length
            ? reasonFor(r)
            : t('Encaje geométrico', 'Doikuntza geometrikoa'),
          r.d?.grade,
          r.earth?.cut,
          r.earth?.fill,
          r.cost?.landRate,
          spec.build,
          r.reasons.length ? null : r.cost?.total,
          r.distKm,
          screening(r.a, 'flood'),
          screening(r.a, 'soil'),
          sourceDate,
          ...demandContext.cells(r.a),
        ]),
      ];
      const dataText = data
        .map((row) =>
          row
            .map(
              (v) =>
                '"' +
                (typeof v === 'number'
                  ? Number.isFinite(v)
                    ? String(+v.toFixed(5)).replace('.', ',')
                    : ''
                  : String(v ?? '')
                      .replace(/^(?=\s*[=+@-])/, "'")
                      .replaceAll('"', '""')) +
                '"',
            )
            .join(';'),
        )
        .join('\r\n');
      const el = document.createElement('a');
      el.href = URL.createObjectURL(
        new Blob(['\ufeff' + dataText], { type: 'text/csv;charset=utf-8' }),
      );
      el.download = 'ArabaLur-encaje.csv';
      el.click();
      setTimeout(() => URL.revokeObjectURL(el.href), 5000);
    }
  }
  function draw(a) {
    if (!active() || map.getZoom() < 15) return;
    const r = valid.find((r) => r.a === a);
    if (!r) return;
    const v = r.v,
      { sx, sy, ox, oy } = r.plan.projection;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => {
      const [u, w] = rotatePoint([(x * v.w) / 2, (y * v.l) / 2], v.angle);
      return L.CRS.EPSG3857.unproject(
        L.point(ox + (v.x + u) / sx, oy - (v.y + w) / sy),
      );
    });
    L.polygon(corners, {
      pane: 'parcels',
      interactive: false,
      weight: 2,
      color: '#fff',
      fillColor: '#064f47',
      fillOpacity: 0.77,
    }).addTo(shapeLayer);
  }
  return {
    open,
    paint,
    action: action7,
    active,
    draw,
    focus: () => active() && get(focused),
  };
})();

// A grouped view of the same filtered inventory. Plot areas are never added to floor space.
let byPark = false;
function inventoryTitle() {
  return `<div class="qTitle"><h1>${t('Espacios industriales', 'Industria-espazioak')}</h1>
   <button data-act="group" aria-pressed="${byPark}">${icon(byPark ? 'list' : 'layers', 15)}${byPark ? t('Lista', 'Zerrenda') : t('Polígonos', 'Industrialdeak')}</button></div>`;
}
function parkRows() {
  const groups = new Map();
  for (const a of visible) {
    if (!groups.has(a.park)) groups.set(a.park, []);
    groups.get(a.park).push(a);
  }
  return [...groups.values()].sort(
    (a, b) => b.length - a.length || a[0].title.localeCompare(b[0].title, 'es'),
  );
}
function parkCards() {
  const groups = parkRows(),
    max = groups[0].length;
  return groups
    .map((rows) => {
      const a = rows[0],
        plots = rows.filter((v) => v.type === 0 && v.area > 0);
      return `<button class="park7" data-act="park7:${esc(a.code)}"><span><strong>${esc(a.title)}</strong><b>${rows.length} ${icon('chevron-right', 16)}</b></span>
    <small>${esc([...new Set(rows.map((r) => town(r.city)))].join(' · '))}${plots.length ? ' · ' + t('Parcela mayor', 'Lursail handiena') + ' ' + area(Math.max(...plots.map((p) => p.area))) : ''}</small>
    <span class="parkBar">${types()
      .map(
        (_, i) =>
          `<i class="type${i}" style="width:${(100 * rows.filter((r) => r.type === i).length) / max}%"></i>`,
      )
      .join('')}</span>
    <span class="parkTypes">${types()
      .map((name, i) => {
        const count = rows.filter((r) => r.type === i).length;
        return count
          ? `<small class="type${i}">${name} <b>${count}</b></small>`
          : '';
      })
      .join('')}</span></button>`;
    })
    .join('');
}
function updateLegendCounts() {
  if (tab !== 'all' || selected) return;
  const scope = { ...f, type: '' };
  const subset = assets.filter(
    (a) =>
      matches(a, scope) &&
      (!viewport || (a.center && viewport.contains(a.center))),
  );
  $$('.legend [data-act^="kind:"]').forEach((el, i) => {
    el.querySelector('b')?.remove();
    el.insertAdjacentHTML(
      'beforeend',
      '<b>' + subset.filter((a) => a.type === i).length + '</b>',
    );
    el.setAttribute('aria-pressed', String(f.type === String(i)));
  });
}
function selectionLink() {
  const u = new URL(location.pathname, location.origin);
  for (const a of chosen()) u.searchParams.append('compare', a.code);
  u.searchParams.set('lang', eu ? 'eu' : 'es');
  const box = $('#comparisonLink');
  box.hidden = false;
  box.value = u.href;
  box.focus();
  box.select();
  navigator.clipboard
    ?.writeText(u.href)
    .then(() => {
      const b = $('[data-act="compareLink"]');
      if (b) b.textContent = t('Enlace copiado', 'Esteka kopiatuta');
    })
    .catch(() => {});
}

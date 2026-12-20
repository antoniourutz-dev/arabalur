import {
  group,
  changes,
  maximum,
  status,
  normalize,
  criteria,
  nearby,
  plots,
  unique,
  csv,
} from './core.mjs';
import { drawThematic, thematicLegend } from './map.mjs';

// The host owns the only Leaflet instance. This module owns data queries and the sidebar.
const $ = (q) => document.querySelector(q);
export function createDesk({
  eu,
  data,
  params,
  gridHeader,
  source: lineSource,
  changeSource,
  redraw,
  navigate: go,
  showMap,
}) {
  const t = (es, ba) => (eu ? ba : es),
    locale = t('es-ES', 'eu-ES');
  const e = (s) =>
    String(s ?? '').replace(
      /[<>&"']/g,
      (x) =>
        ({
          '<': '&lt;',
          '>': '&gt;',
          '&': '&amp;',
          '"': '&quot;',
          "'": '&#39;',
        })[x],
    );
  const ico = (name, n = 17) =>
    `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
  const num = (v, d = 2) =>
    Number.isFinite(v)
      ? v.toLocaleString('es-ES', {
          maximumFractionDigits: d,
          useGrouping: true,
        })
      : '—';
  const date = (s) =>
    eu
      ? s.replaceAll('-', '/')
      : new Date(s + 'T12:00Z').toLocaleDateString(locale, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
  const month = (s) =>
    eu
      ? s.replace('-', '/')
      : new Date(s + '-01T12:00Z').toLocaleDateString(locale, {
          month: 'long',
          year: 'numeric',
        });
  const mw = (v) => num(v, 4) + (v == null ? '' : ' MW');
  const link = (url, txt) =>
    `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(txt)} ${ico('external-link', 13)}</a>`;
  const site = (query, txt, icon = 'chevron-right') =>
    `<button type="button" class="site" data-action="site" data-value="${e(JSON.stringify(query))}">${e(txt)} ${ico(icon, 15)}</button>`;
  const btn = (action, txt, icon = '', value = '', attrs = '') =>
    `<button data-action="${action}" data-value="${e(value)}" ${attrs}>${icon ? ico(icon) : ''}${txt}</button>`;
  const pick = (id, label, pairs, value) =>
    `<select id="${id}" aria-label="${e(label)}">${pairs.map(([v, title]) => `<option value="${e(v)}" ${v === value ? 'selected' : ''}>${e(title)}</option>`).join('')}</select>`;
  const openItem = (item, html) =>
    btn('open', html, '', item.id, 'class="open"');
  const reserve = t('Reserva', 'Erreserba');
  const badge = (v) => `<span class="mw ${status(v)}">${mw(v)}</span>`;
  const note = (txt) => `<p class="note">${txt}</p>`;
  const tag = (txt) => `<span class="tag">${txt}</span>`;
  const heading = (txt) => `<h3>${txt}</h3>`;
  const all = t('Todo', 'Guztia'),
    demand = t('Demanda', 'Eskaria'),
    gen = t('Generación', 'Sorkuntza'),
    source = t('Fuentes', 'Iturriak'),
    radar = t('Radar', 'Radarra');
  const useNames = {
    demand,
    generation: gen,
    td: 'RdT · ' + demand,
    tg: 'RdT · ' + gen,
  };
  const available = t('Disponible', 'Erabilgarria'),
    occupied = t('Ocupada', 'Okupatua');
  const names = {
    station: t('Subestaciones', 'Azpiestazioak'),
    transport: t('Transporte', 'Garraioa'),
    town: t('Municipios', 'Udalerriak'),
    plant: t('Centrales', 'Zentralak'),
    plan: t('Actuaciones', 'Jarduketak'),
    plot: t('Inmuebles', 'Higiezinak'),
    site: t('Recintos', 'Esparruak'),
    line: 'BTA5 · AT',
    medium: 'BTA5 · MT',
    dfa: 'GeoAraba · ALT',
    osm: 'OSM · ' + t('Tramos', 'Tarteak'),
    area: t('Balances', 'Balantzeak'),
  };
  const planNames = {
    works: t('En obra', 'Obretan'),
    rejected: t('Desestimación', 'Ezetsita'),
    planning: t('Planificación', 'Plangintza'),
    processing: t('Tramitación', 'Izapidetzea'),
    authorized: t('Autorización', 'Baimena'),
  };
  const tech = {
    solar: t('Fotovoltaica', 'Fotovoltaikoa'),
    wind: t('Eólica', 'Eolikoa'),
    hydro: t('Hidráulica', 'Hidraulikoa'),
    chp: t('Cogeneración', 'Kogenerazioa'),
    fuel: t('Combustibles', 'Erregaiak'),
  };
  const fields = {
    available,
    cad1: 'CEP · CAD1',
    cad2: 'CEP · CAD2',
    noCep: t('Sin CEP', 'CEPrik gabe'),
    storageCep: 'Alm. CEP',
    storageNoCep: 'Alm. no CEP',
    mpe: 'MPE',
    mges: 'MGES',
    storageMpe: 'Alm. MPE',
    storageMges: 'Alm. MGES',
  };
  const colors = {
    zero: '#cf4950',
    low: '#d58a15',
    high: '#008d62',
    unknown: '#7f8e98',
  };
  const caution = t(
    'El máximo publicado puede corresponder a un nudo reservado. Los márgenes pueden compartirse y no se suman. Solo el gestor puede confirmar el acceso.',
    'Argitaratutako gehienekoa erreserbatutako korapilo batena izan daiteke. Marjinak parteka daitezke eta ez dira batzen. Kudeatzaileak soilik berrets dezake sarbidea.',
  );
  const geoNote = t(
    'Distancia en línea recta al centro del rectángulo del inmueble. La proximidad no acredita conexión, trazado ni derecho de acceso.',
    'Distantzia zuzena higiezinaren laukizuzenaren erdiraino. Gertutasunak ez du konexioa, trazadura edo sarbide-eskubidea egiaztatzen.',
  );
  const ree =
    'https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-la-capacidad-de-acceso';
  const cnmc = {
    demand:
      'https://experience.arcgis.com/experience/c7dc433cb2e44d53a908a8a467523f5a',
    generation:
      'https://experience.arcgis.com/experience/0dac803d644f41519fdd11da11ef10ae',
  };
  const views = {
    home: t('Capacidad', 'Ahalmena'),
    index: t('Inventario', 'Inbentarioa'),
    radar,
    sources: source,
  };
  const valid = (value, options, fallback) =>
    Object.hasOwn(options, value) ? value : fallback;
  let page = valid(params.get('vista'), views, 'home'),
    kind = valid(params.get('tipo'), { ...names, saved: true }, ''),
    q = params.get('q') || '';
  let limit = 100,
    filter = valid(
      params.get('evento'),
      { change: 1, cut: 1, ree: 1, plan: 1, boe: 1, saved: 1 },
      '',
    ),
    onlyFree = params.get('libre') === '1',
    use = params.get('uso') === 'demand' ? 'demand' : 'generation',
    band = valid(params.get('margen'), colors, ''),
    kv = params.get('tension') || '',
    metric = valid(
      params.get('municipal'),
      { pv: 1, industryGWh: 1, gwh: 1 },
      '',
    ),
    year = Number(params.get('anio')),
    plotLines = params.get('lineas') !== '0',
    showPlants = params.get('centrales') === '1',
    showStations = params.get('nudos') !== '0';
  let cut,
    stationMap,
    stations,
    transport,
    entries,
    index,
    events,
    mapState,
    downloadRows = [],
    previous = [],
    selected,
    watch = new Set();
  const modal = $('#obsDetail');
  const getWatch = () => {
    try {
      watch = new Set(JSON.parse(localStorage.getItem('arl-watch') || '[]'));
    } catch {
      watch = new Set();
    }
  };
  const toTown = (s) => normalize(s).split(' ').join('');
  const sameTown = (a, b) =>
    a.split('/').some((v) => b.split('/').some((w) => toTown(v) === toTown(w)));
  const shortName = (s) => s.name.replace(/^ST[R]? (CH )?/, '');
  const mentions = (p, n) =>
    p.keywords.some((k) => normalize(k) === normalize(n));
  function buildIndex() {
    stationMap = group(cut);
    stations = [...stationMap.values()].filter((s) => !s.transport);
    transport = [...stationMap.values()].filter((s) => s.transport);
    const typed = (list, kind) => list.map((r) => ({ ...r, kind }));
    const { balance, plants, plans, projects, grid, listings, locations } =
      data;
    entries = [
      ...typed(stations, 'station'),
      ...typed(transport, 'transport'),
      ...typed(
        balance.areas.slice(1).map((a) => ({ ...a, id: a.code })),
        'town',
      ),
      ...typed(
        [balance.areas[0], ...balance.regions].map((a) => ({
          ...a,
          id: a.code,
        })),
        'area',
      ),
      ...typed(
        plants.plants.map((p) => {
          const pos = locations.points[p.name];
          return {
            ...p,
            id: 'plant-' + p.name,
            xy: pos ? [pos.lon, pos.lat] : null,
          };
        }),
        'plant',
      ),
      ...typed(
        [
          ...plans,
          ...Object.entries(projects)
            .filter(([, p]) => p.title)
            .map(([id, p]) => ({ id, ...p })),
        ].map((p) => ({
          ...p,
          ...projects[p.id],
          name: eu ? p.eu : p.title,
          town: p.place,
        })),
        'plan',
      ),
      ...typed(plots(listings), 'plot'),
      ...typed(
        grid.s.map((r) => ({
          ...r,
          name: r.name || r.id,
          town: r.towns.map((i) => grid.towns[i]).join(' · '),
        })),
        'site',
      ),
      ...[
        ['line', grid.h],
        ['medium', data.medium],
        ['dfa', data.dfa],
        ['osm', grid.o],
      ].flatMap(([kind, list]) =>
        typed(
          list.map((l) => ({
            ...l,
            layer: l.kind,
            name: l.name || l.id,
            town: l.towns.map((i) => grid.towns[i]).join(' · '),
          })),
          kind,
        ),
      ),
    ];
    index = new Map(entries.map((r) => [r.id, r]));
    for (const r of entries) {
      const connections = r.generation?.map((x) => x.upstream) || [];
      r.match = normalize(
        [
          r.id,
          r.name,
          r.town,
          r.park,
          r.owner,
          r.ref,
          r.operator,
          r.company,
          r.osm?.operator,
          r.osm?.ref,
          ...(r.kv || []),
          tech[r.tech],
          r.source,
          r.title,
          r.eu,
          r.summary,
          r.summaryEu,
          ...(r.keywords || []),
          ...(r.ids || []),
          ...connections,
        ].join(' '),
      );
    }
    events = makeEvents();
  }
  function makeEvents() {
    const result = [];
    for (const p of entries.filter((r) => r.kind === 'plan')) {
      result.push({
        type: 'plan',
        date: p.date,
        name: p.name,
        body: eu ? p.summaryEu : p.summary,
        item: p,
        source: p.source,
        url: p.url,
      });
      for (const [date, es, ba, url] of p.events || [])
        result.push({
          type: 'plan',
          date,
          name: p.name,
          body: t(es, ba),
          item: p,
          source: new URL(url).hostname,
          url,
        });
    }
    for (const change of changes(data.history)) {
      const { date, period, margins, action, id, station, use } = change;
      const text = {
        added: t('Alta en la publicación', 'Argitalpenean sartuta'),
        removed: t('Ya no figura en el corte', 'Ez da ageri argitalpenean'),
        changed: t(
          'Cambio en las filas publicadas',
          'Argitaratutako errenkadak aldatu dira',
        ),
      }[action];
      const diff = margins
        .filter((m) => m.from !== m.to)
        .map((m) => fields[m.key] + ' ' + mw(m.from) + ' → ' + mw(m.to))
        .join(' · ');
      result.push({
        type: 'change',
        date,
        name: station.name + ' · ' + useNames[use],
        body: [month(period), text, diff].filter(Boolean).join(' · '),
        item: { id },
        change,
        source: 'CNMC',
        url: cnmc[use === 'td' || use === 'demand' ? 'demand' : 'generation'],
      });
    }
    for (const [i, snapshot] of data.ree.entries()) {
      if (!i) continue;
      for (const [key, p] of Object.entries(snapshot.pages)) {
        const prev = data.ree[i - 1].pages[key].links;
        for (const url of p.links.filter((u) => !prev.includes(u))) {
          result.push({
            type: 'ree',
            date: snapshot.date,
            name: 'REE · ' + (useNames[key] || t('Solicitudes', 'Eskaerak')),
            body:
              t(
                'Nuevo enlace documental. Revisar la vigencia. ',
                'Dokumentu-esteka berria. Egiaztatu indarraldia. ',
              ) + url.split('/').at(-1),
            source: 'REE',
            url,
          });
        }
      }
    }
    for (const c of data.history) {
      result.push({
        type: 'cut',
        date: c.retrieved,
        name: 'CNMC · ' + month(c.period),
        body: `${c.demand.length} ${demand.toLowerCase()} · ${c.generation.length} ${gen.toLowerCase()} · ${c.td.length + c.tg.length} ${names.transport.toLowerCase()} · ${t('filas incorporadas', 'gehitutako errenkadak')}`,
        source: t('Corte de datos', 'Datuen bertsioa'),
        cut: c,
      });
    }
    for (const issue of Object.values(data.boe.issues))
      for (const h of issue.hits) {
        const plan = entries.find(
          (x) =>
            x.kind === 'plan' &&
            (x.url.includes(h.id) ||
              x.events?.some((a) => a[3].includes(h.id))),
        );
        result.push({
          type: 'boe',
          date: h.date,
          name: h.id,
          body: h.title,
          item: plan,
          source: 'BOE',
          url: 'https://www.boe.es/diario_boe/txt.php?id=' + h.id,
        });
      }
    return result.sort((a, b) => b.date.localeCompare(a.date));
  }
  function state() {
    const values = new URLSearchParams({
      red: '1',
      vista: page,
      uso: use,
      corte: cut.period,
    });
    for (const [k, v] of Object.entries({
      lang: eu ? 'eu' : '',
      src: lineSource(),
      q,
      tipo: kind,
      id: selected,
      evento: filter,
      tension: kv,
      margen: band,
      libre: onlyFree ? '1' : '',
      municipal: metric,
      anio: metric ? year : '',
      lineas: plotLines ? '' : '0',
      centrales: showPlants ? '1' : '',
      nudos: showStations ? '' : '0',
    }))
      if (v) values.set(k, v);
    return values;
  }
  function sync() {
    if ($('#obsPanel')) window.history.replaceState(null, '', '?' + state());
  }
  function render() {
    const home = page === 'home';
    $('#searchbar').innerHTML =
      gridHeader(page) +
      (page === 'sources'
        ? ''
        : `<label class="search">${ico('search', 19)}<input type="search" id="obsSearch" autocomplete="off" placeholder="${page === 'radar' ? t('Buscar en el radar', 'Bilatu radarrean') : t('Municipio, nudo, planta, promotor…', 'Udalerria, korapiloa, zentrala, sustatzailea…')}" aria-label="${t('Buscar', 'Bilatu')}" value="${e(q)}"></label>`);
    $('#sortbar').innerHTML = '';
    $('#bottom').innerHTML =
      `<button data-act="grid:section:sources">${ico('info', 16)}${source}</button><button data-act="lab:balance">${ico('chart-area', 16)}${t('Balance horario', 'Orduko balantzea')}</button>`;
    $('#results').innerHTML = `<div id="obsPanel">${
      ['index', 'home'].includes(page)
        ? `<div class="sectionBar"><h2>${views[page]}</h2>${pick(
            'cut',
            t('Corte CNMC', 'CNMCren aldia'),
            data.history
              .slice()
              .reverse()
              .map((c) => [c.period, 'CNMC · ' + c.period.replace('-', '/')]),
            cut.period,
          )}</div>`
        : `<h2>${views[page]}</h2>`
    }<div id="obsContent"></div></div>`;
    $('#results').scrollTop = 0;
    if (home) panorama();
    else {
      updateMap();
      if (page === 'index') inventory();
      else if (page === 'radar') showEvents();
      else sources();
    }
    bind();
    sync();
  }
  function kpis() {
    const count = (k, test) =>
      stations.filter((s) => test(maximum(s[k]))).length;
    const g = data.generation.years.at(-1),
      a = data.balance.areas[0],
      y = data.balance.years.at(-1);
    const meter = (icon, title, value, unit, txt, act, val) =>
      btn(
        act,
        `<div class="metricTop">${ico(icon, 18)}${title}</div><strong>${value}</strong> <b>${unit}</b><small>${txt}</small>`,
        '',
        val,
        'class="kpi"',
      );
    return (
      meter(
        'plug-zap',
        t('Sin margen de demanda', 'Eskari-marjinarik gabe'),
        count('demand', (v) => v === 0),
        '/ ' + stations.length,
        t('Subestaciones', 'Azpiestazioak') +
          ' · ' +
          cut.demand.length +
          ' ' +
          t('filas', 'errenkada'),
        'use',
        'demand',
      ) +
      meter(
        'utility-pole',
        t('Generación con margen', 'Sorkuntza-marjina argitaratua'),
        count('generation', (v) => v > 0),
        '/ ' + stations.length,
        t('Subestaciones', 'Azpiestazioak') +
          ' · ' +
          cut.generation.length +
          ' ' +
          t('filas', 'errenkada'),
        'use',
        'generation',
      ) +
      meter(
        'chart-area',
        t('Generación neta', 'Sorkuntza garbia'),
        num(g.net.total, 1),
        'GWh',
        'MITECO · ' + g.year + ' · ' + t('Publicada', 'Argitaratua'),
        'open',
        '01',
      ) +
      meter(
        'factory',
        t('Electricidad facturada', 'Fakturatutako elektrizitatea'),
        num(a.gwh.at(-1), 1),
        'GWh',
        'Udalmap · ' + y + ' · ' + t('Estimada', 'Zenbatetsia'),
        'open',
        '01',
      )
    );
  }
  function updateMap() {
    const rows = stations
      .map((s) => ({
        ...s,
        values: s[use].filter(
          (r) =>
            (!kv || r.kv === Number(kv)) && (!onlyFree || r.reserved === 0),
        ),
      }))
      .map((s) => {
        const mw = maximum(s.values);
        return {
          ...s,
          mw,
          reserved:
            mw != null &&
            s.values.some((v) => v.available === mw && v.reserved === 1),
        };
      })
      .filter(
        (s) =>
          ((!kv && !onlyFree) || s.values.length) &&
          (!band || status(s.mw) === band),
      );
    rows.sort(
      (a, b) => (b.mw ?? -1) - (a.mw ?? -1) || a.name.localeCompare(b.name),
    );
    const pv = metric === 'pv';
    const years = pv ? data.territory.years : data.balance.years;
    if (!years.includes(year)) year = years.at(-1);
    const units = pv ? 'kW / 10.000 hab.' : 'GWh';
    const towns = !metric
      ? []
      : entries
          .filter((a) => a.kind === 'town')
          .map((a) => ({
            ...a,
            value: (pv ? data.territory.pv[a.code] : a[metric])[
              years.indexOf(year)
            ],
          }));
    mapState = {
      rows,
      towns,
      metric,
      units,
      year,
      data,
      colors,
      use,
      showPlants,
      showStations,
      open,
      ico,
      num,
      t,
      e,
    };
    redraw();
    if (page !== 'home') return;
    $('#stationList').innerHTML =
      rows
        .map((s) =>
          openItem(
            s,
            `<span><b>${e(s.name)}</b><small>${e(s.town)} · ${unique(
              s.values.map((r) => r.kv),
            )
              .sort((a, b) => a - b)
              .join(
                '/',
              )} kV</small></span>${s.reserved ? '<small class="reserved">' + reserve + '</small>' : ''}${badge(s.mw)}${ico('chevron-right', 15)}`,
          ),
        )
        .join('') || empty();
    $('#stationCount').textContent = rows.length;
    $('#stationList').scrollTop = 0;
    $('#mapCaption').hidden = !metric;
    $('#mapYear').hidden = !metric;
    $('#mapCaption').textContent =
      (pv
        ? 'Udalmap 96 · ' + t('Publicada', 'Argitaratua')
        : 'Udalmap · Iberdrola · ' + t('Estimación', 'Zenbatespena')) +
      ' · ' +
      year +
      ' · ' +
      units;
    $('#mapYear').innerHTML = pick(
      'year',
      t('Año municipal', 'Udal-urtea'),
      [...years].reverse().map((y) => [y, y]),
      year,
    );
    downloadRows = stationCSV(rows);
  }
  function panorama() {
    const seg = (k) =>
      btn('use', useNames[k], '', k, `aria-pressed="${k === use}"`);
    const layer = (id, on, str) =>
      `<label><input id="${id}" type="checkbox" ${on ? 'checked' : ''}>${str}</label>`;
    $('#obsContent').innerHTML = `<div class="kpis">${kpis()}</div>
 <div class="grTabs">${seg('demand')}${seg('generation')}</div>
 <div class="filters">${pick(
   'band',
   available,
   [
     ['', t('Todo el margen', 'Marjina guztiak')],
     ['high', '> 20 MW'],
     ['low', '> 0 – 20 MW'],
     ['zero', '0 MW'],
     ['unknown', t('Sin dato', 'Daturik gabe')],
   ],
   band,
 )}
 ${pick('kv', 'kV', voltages(), kv)}</div>
 <div class="hint">${layer('free', onlyFree, t('Solo filas sin reserva', 'Erreserbarik gabekoak soilik'))}</div>
 <div class="layers">${layer('stations', showStations, names.station)}${layer('lines', plotLines, t('Líneas', 'Lineak'))}${layer('plants', showPlants, names.plant)}</div>
 <div class="filters">${pick(
   'lineSource',
   t('Fuente de líneas', 'Lineen iturria'),
   [
     ['h', 'BTA5 · AT / MAT'],
     ['m', t('BTA5 · Media', 'BTA5 · Ertaina')],
     ['o', 'OSM'],
     ['f', 'GeoAraba · ALT'],
   ],
   lineSource(),
 )}${pick(
   'metric',
   names.town,
   [
     ['', t('Sin sombreado', 'Kolorerik gabe')],
     ['gwh', t('Consumo', 'Kontsumoa')],
     ['industryGWh', t('Industria', 'Industria')],
     ['pv', tech.solar],
   ],
   metric,
 )}<div id="mapYear"></div></div>
 <small id="mapCaption"></small>
 <div class="sectionBar"><h2>${names.station} <span id="stationCount"></span></h2>${btn('csv', 'CSV', 'download')}</div>
 <small>${t('Máximo por subestación · Los márgenes no se suman.', 'Azpiestazioko gehienekoa · Marjinak ez dira batzen.')}</small>
 <div id="stationList" aria-live="polite"></div>
 <section class="warning">${heading(t('Cómo leer los datos', 'Datuak nola irakurri'))}${note(caution)}${transportNote()}<div class="links">${site({ industria: 'balance' }, t('Balance horario', 'Orduko balantzea'))}${site({ energia: 1 }, t('Simular consumo', 'Kontsumoa simulatu'))}</div></section>`;
    updateMap();
  }
  function voltages() {
    return [
      ['', t('Toda tensión', 'Tentsio guztiak')],
      ...unique(stations.flatMap((s) => s[use].map((r) => r.kv)))
        .sort((a, b) => a - b)
        .map((k) => [String(k), k + ' kV']),
    ];
  }
  function transportNote() {
    return cut.td.length || cut.tg.length
      ? note(
          'CNMC · ' + (cut.td.length + cut.tg.length) + ' ' + names.transport,
        )
      : note(
          t(
            'Sin registros de transporte para Álava en este corte. REE anunció el recálculo para el 27/01/2027.',
            'Aldi honetan ez dago Arabako garraio-erregistrorik. REEk 2027/01/27rako iragarri zuen birkalkulua.',
          ) +
            ' ' +
            link(ree, 'REE'),
        );
  }
  const empty = () =>
    `<p class="empty">${t('Sin resultados con estos filtros.', 'Ez dago emaitzarik iragazki hauekin.')}</p>`;

  function stationCSV(rows) {
    const header = [
      'CNMC',
      'Uso',
      'Gestor',
      'Subestación',
      'Municipio',
      'Capa · OBJECTID',
      'kV',
      'Disponible MW',
      'Ocupada MW',
      'Pendiente MW',
      'Reservado',
      'Nudo 0*',
      'RdT',
      'Scc',
      'X',
      'Y',
      'Longitud',
      'Latitud',
      'Fuente',
      'SHA256',
    ];
    return [
      header,
      ...rows.flatMap((s) =>
        s.values.map((r) => [
          cut.period,
          use,
          r.operator,
          s.name,
          s.town,
          r.id,
          r.kv,
          r.available,
          r.occupied,
          r.pending,
          r.reserved,
          r.zero,
          r.upstream,
          r.scc,
          r.x,
          r.y,
          ...(r.xy || [null, null]),
          cut.sources[use].url,
          cut.sources[use].sha256,
        ]),
      ),
    ];
  }
  const line = (name, body, tail = '') =>
    `<span><b>${e(name)}</b><small>${e(body)}</small></span><strong>${e(tail)}</strong>${ico('chevron-right', 15)}`;
  function stationValue(rows) {
    const max = maximum(rows);
    return (
      mw(max) +
      (max != null && rows.some((r) => r.available === max && r.reserved === 1)
        ? ' (' + reserve + ')'
        : '')
    );
  }
  function geoSource(r) {
    if (r.kind === 'dfa')
      return ['GeoAraba', '2026-12-13', 'https://geo.araba.eus/es/'];
    if (r.kind === 'osm')
      return [
        'OSM',
        data.grid.osmDate.slice(0, 10),
        'https://www.openstreetmap.org/way/' + r.id.slice(1),
      ];
    if (r.kind === 'site')
      return [r.src.join(' · '), '2026-12-13', 'https://geo.araba.eus/es/'];
    return ['BTA5', '2025-12', 'https://www.geo.euskadi.eus/'];
  }
  function summary(r) {
    switch (r.kind) {
      case 'station':
        return [
          r.town + ' · ' + r.operator,
          [
            demand + ' ' + stationValue(r.demand),
            gen + ' ' + stationValue(r.generation),
          ].join(' · '),
          cut.period,
          cnmc.demand,
        ];
      case 'transport':
        return [
          r.town + ' · ' + r.operator,
          unique([...r.td, ...r.tg].map((a) => a.kv)).join('/') + ' kV',
          cut.period,
          cnmc.generation,
        ];
      case 'town':
      case 'area':
        return [
          'Udalmap · ' + t('Estimación', 'Zenbatespena'),
          num(r.gwh.at(-1)) + ' GWh',
          data.balance.years.at(-1),
          data.balance.sources.total,
        ];
      case 'plant':
        return [
          r.town + ' · ' + tech[r.tech],
          mw(r.mw),
          data.plants.date,
          data.plants.url,
        ];
      case 'plot':
        return [
          r.town + ' · ' + r.park,
          r.area > 0 ? num(r.area) + ' m²' : '—',
          '2026-12-13',
          'https://www.aad.eus/buscar-espacios/',
        ];
      case 'line':
      case 'medium':
      case 'dfa':
      case 'osm':
      case 'site': {
        const [name, when, url] = geoSource(r);
        const kv = r.kv.length ? r.kv.join('/') + ' kV' : '—';
        return [
          [name, r.id, r.town].filter(Boolean).join(' · '),
          r.kind === 'site' ? kv : kv + ' · ' + num(r.len / 1000, 3) + ' km',
          when,
          url,
        ];
      }
      default:
        return [
          [r.town, r.owner, r.ref].filter(Boolean).join(' · '),
          planNames[r.status],
          r.date,
          r.url,
        ];
    }
  }
  function inventory() {
    $('#obsContent').innerHTML =
      `<section class="panel"><div class="sectionBar"><h2 id="found" aria-live="polite"></h2><div class="obsTools">${pick('kind', t('Tipo', 'Mota'), [['', all], ...Object.entries(names), ['saved', t('En seguimiento', 'Jarraipenean')]], kind)}${btn('csv', 'CSV', 'download')}</div></div><div id="obsRows"></div></section>`;
    updateInventory();
  }
  function updateInventory(more = false) {
    if (!more) limit = 100;
    if (!more) $('#results').scrollTop = 0;
    const words = normalize(q).split(' ');
    const rows = entries.filter(
      (r) =>
        (!kind || (kind === 'saved' ? watch.has(r.id) : kind === r.kind)) &&
        words.every((word) => r.match.includes(word)),
    );
    $('#found').textContent = rows.length + ' ' + t('resultados', 'emaitza');
    const cols = [
      t('Tipo', 'Mota'),
      t('Nombre', 'Izena'),
      t('Detalle', 'Xehetasuna'),
      t('Valor', 'Balioa'),
      t('Referencia temporal', 'Aldia'),
      t('Fuente', 'Iturria'),
    ];
    downloadRows = [cols];
    $('#obsRows').innerHTML =
      rows
        .map((r, i) => {
          const [body, v, when, url] = summary(r);
          downloadRows.push([names[r.kind], r.name, body, v, when, url]);
          if (i >= limit) return '';
          return openItem(
            r,
            tag(names[r.kind]) + line(r.name, body, v) + `<time>${when}</time>`,
          );
        })
        .join('') || (kind === 'transport' ? transportNote() : empty());
    if (rows.length > limit)
      $('#obsRows').insertAdjacentHTML(
        'beforeend',
        btn(
          'more',
          t('Mostrar más', 'Erakutsi gehiago') +
            ' · ' +
            limit +
            ' / ' +
            rows.length,
          'chevron-down',
          '',
          'class="more"',
        ),
      );
  }
  function showEvents() {
    const opts = [
      ['', all],
      ['change', t('Cambios de capacidad', 'Ahalmen-aldaketak')],
      ['cut', 'CNMC'],
      ['ree', 'REE'],
      ['plan', names.plan],
      ['boe', 'BOE'],
      ['saved', t('En seguimiento', 'Jarraipenean')],
    ];
    $('#obsContent').innerHTML =
      `<section class="panel"><div class="sectionBar"><h2 id="found" aria-live="polite"></h2><div class="obsTools">${pick('filter', t('Eventos', 'Gertaerak'), opts, filter)}${btn('csv', 'CSV', 'download')}</div></div>
 ${note(t('Los avisos del BOE se detectan por título. Solo las fichas vinculadas incluyen revisión documental. Las fechas de los cortes indican cuándo se incorporaron.', 'BOEko oharrak izenburuaren arabera hauteman dira. Lotutako fitxak berrikusi dira. Bertsioen datak noiz gehitu ziren adierazten du.'))}
 <div id="obsRows"></div></section>`;
    updateEvents();
  }
  function updateEvents() {
    $('#results').scrollTop = 0;
    const list = events.filter(
      (r) =>
        (!filter ||
          (filter === 'saved' ? watch.has(r.item?.id) : filter === r.type)) &&
        normalize(q)
          .split(' ')
          .every((term) =>
            normalize(
              [
                r.name,
                r.body,
                r.source,
                r.date,
                index.get(r.item?.id)?.match,
              ].join(' '),
            ).includes(term),
          ),
    );
    $('#found').textContent = list.length + ' ' + t('eventos', 'gertaera');
    downloadRows = [
      ['Fecha', 'Tipo', 'Evento', 'Detalle', 'Fuente', 'URL'],
      ...list.map((r) => [
        r.date,
        r.type,
        r.name,
        r.body,
        r.source,
        r.url || cnmc.demand,
      ]),
    ];
    $('#obsRows').innerHTML =
      eventRows(list) ||
      (filter === 'change' && data.history.length === 1
        ? note(
            t(
              'Hay un único corte. Los cambios se calcularán en cuanto haya una segunda publicación comparable.',
              'Bertsio bakarra dago. Bigarren argitalpen alderagarria heltzean kalkulatuko dira aldaketak.',
            ),
          )
        : empty());
  }
  function eventRows(list) {
    return list
      .map(
        (r) => `<article class="event"><time>${date(r.date)}</time><div>
 ${r.cut ? btn('period', e(r.name), '', r.cut.period) : r.change ? btn('diff', e(r.name), '', events.indexOf(r)) : r.item ? openItem(r.item, e(r.name)) : `<b>${e(r.name)}</b>`}
 <p>${e(r.body)}</p>${r.type === 'boe' ? tag(r.item ? t('Vinculado', 'Lotuta') : t('Por revisar', 'Berrikusteko')) + ' ' : ''}${r.url ? link(r.url, r.source) : tag(r.source)}</div></article>`,
      )
      .join('');
  }
  function sources() {
    const { plants, balance, territory, generation, boe, grid, locations } =
      data;
    const issues = Object.keys(boe.issues).sort();
    const section = (title, desc, links) =>
      `<section class="panel source"><h2>${title}</h2><p>${desc}</p><div class="links">${links}</div></section>`;
    const links = Object.entries(cut.sources)
      .map(
        ([k, s]) =>
          `<div>${link(s.url, (useNames[k] || t('Periodo', 'Aldia')) + ' · ' + s.count)} · ${link('observatorio/archive/' + cut.period + '/' + k + '.json', t('Archivo', 'Artxiboa'))}<code>SHA-256 · ${e(s.sha256)}</code></div>`,
      )
      .join('');
    $('#obsContent').innerHTML =
      `<div class="sources">${section('CNMC · ' + month(cut.period), t('Mapas integrados. Consulta', 'Mapa bateratuak. Kontsulta') + ' ' + date(cut.retrieved) + '. ' + caution + ' ' + t('Los enlaces abren la versión en origen, que puede haber cambiado.', 'Estekek jatorriko bertsioa irekitzen dute. Baliteke aldatu izana.'), link(cnmc.demand, demand) + link(cnmc.generation, gen) + links)}
 <div class="stack">${section('REE · ' + names.transport, transportNote() + note(t('Seguimiento de enlaces desde ', 'Esteken jarraipena hasita ') + date(data.ree[0].date)), link(ree, t('Acceso y conexión', 'Sarbidea eta konexioa')) + link('https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-el-estado-de-las-solicitudes', t('Solicitudes', 'Eskaerak')) + link(data.demand.url, 'i-DE · ' + demand + ' · 03/12/2026') + link(grid.gurl, 'i-DE · ' + gen + ' · 03/12/2026'))}
 ${section('BOE · ' + issues.length + ' ' + t('sumarios', 'aurkibide'), date(issues[0]) + ' – ' + date(issues.at(-1)) + '. ' + t('Coincidencias automáticas por título. Selección manual de hitos del BOPV, BOTHA, BOE y planificación H2030.', 'Izenburuaren araberako bat-etortze automatikoak. EHAA, ALHAO, BOE eta H2030 plangintzako mugarri hautatuak.'), link(boe.base + issues.at(-1).replaceAll('-', ''), t('Último sumario', 'Azken aurkibidea')) + btn('page', radar, 'radar', 'radar'))}</div>
 ${section('Udalmap · ' + names.town, '2008–' + balance.years.at(-1) + ' · ' + t('Electricidad facturada por Iberdrola. GWh estimados al multiplicar los kWh por habitante por la población. Industria según la serie 161.', 'Iberdrolak fakturatutako elektrizitatea. Biztanleko kWh-ak eta biztanleak biderkatuta lortutako GWh-ak. Industria, 161 seriearen arabera.') + ' ' + t('La potencia fotovoltaica publicada por 10.000 habitantes incluye instalaciones de distinta escala.', '10.000 biztanleko potentzia fotovoltaikoak eskala ezberdinak biltzen ditu.'), link(balance.sources.total, '159 · ' + t('Total', 'Guztira')) + link(balance.sources.other, '160 · ' + t('No industrial', 'Ez-industriala')) + link(balance.sources.industry, '161 · Industria') + link(balance.sources.population, '162 · ' + t('Población', 'Biztanleria')) + link(territory.pvSource.url, '96 · ' + tech.solar + ' · ' + date(territory.retrieved)))}
 ${section('MITECO · ' + gen, date(plants.date) + ' · ' + plants.plants.length + ' ' + t('centrales seleccionadas. La selección no es un censo. La generación provincial procede de una estadística independiente.', 'zentral hautatu. Hautaketa ez da errolda bat. Lurraldeko sorkuntza beste estatistika batetik dator.'), link(plants.url, 'ELECTRA') + generation.years.map((r) => link(r.url, 'GWh · ' + r.year)).join(''))}
 ${section(t('Cartografía y territorio', 'Kartografia eta lurraldea'), t('Límites municipales simplificados y líneas BTA5 del Gobierno Vasco. Inmuebles de GeoAraba y AAD a 13/12/2026. Posición aproximada de centrales según OSM.', 'Eusko Jaurlaritzaren udal-muga sinplifikatuak eta BTA5 lineak. GeoArabako eta AGAko higiezinak, 2026/12/13. Zentralen gutxi gorabeherako kokapena, OSMren arabera.'), link(territory.mapSource.url, 'geoEuskadi · CC BY 4.0') + link('https://geo.araba.eus/es/', 'GeoAraba · CC BY 4.0') + link(locations.url, '© OpenStreetMap · ODbL 1.0 · ' + locations.date.slice(0, 10)) + site({ red: 1 }, t('Trazados y recintos', 'Trazadurak eta esparruak')))}
 ${section(t('Cobertura pendiente', 'Osatu gabeko estaldura'), t('Faltan series por código postal de Datadis, autoconsumo agregado, recarga, zonificación PTS, ayudas, calidad del suministro y seguimiento de obra por satélite. Los huecos se muestran con una raya.', 'Falta dira Datadisen posta-kodeko serieak, autokontsumo agregatua, karga, LPSren zonifikazioa, laguntzak, horniduraren kalitatea eta obren satelite bidezko jarraipena. Hutsuneek marra bat dute.'), link('https://datadis.es/', 'Datadis') + link('https://www.eve.eus/', 'EVE'))}</div>`;
  }

  function table(head, rows) {
    return `<div class="scroll"><table><thead><tr>${head.map((h) => '<th scope="col">' + e(h) + '</th>').join('')}</tr></thead><tbody>${rows.map((row) => '<tr>' + row.map((v) => '<td>' + e(v ?? '—') + '</td>').join('') + '</tr>').join('')}</tbody></table></div>`;
  }
  const stats = (pairs) =>
    `<dl>${pairs.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value ?? '—')}</dd></div>`).join('')}</dl>`;
  function chart(name, series, unit) {
    const max = Math.max(0, ...series.map((a) => a[1] ?? 0)) || 1;
    return `<div class="chartHead"><b>${e(name)}</b> <small>${unit}</small></div><div class="bars">${series.map(([label, v]) => `<div title="${e(label)} · ${num(v)} ${unit}"><span>${series.length <= 7 ? num(v) : ''}</span><i style="height:${v == null ? 0 : Math.max(1, (66 * v) / max)}px"></i><small>${series.length > 10 ? String(label).slice(-2) : e(label)}</small></div>`).join('')}</div>`;
  }
  function related(title, rows) {
    if (!rows.length) return '';
    return (
      heading(title) +
      `<div class="related">${rows.map((r) => openItem(r, line(r.name, r.town || r.park || names[r.kind], r.extra || ''))).join('')}</div>`
    );
  }
  const nearbyList = (r, items, n = 5) =>
    nearby(r.xy, items)
      .slice(0, n)
      .map(({ item, km }) => ({ ...item, extra: num(km, 2) + ' km' }));
  function pointTable(kind, rows) {
    const yes = (v) => (v == null ? '—' : v ? t('Sí', 'Bai') : t('No', 'Ez'));
    const td = kind === 'td' || kind === 'tg',
      isGen = ['generation', 'tg'].includes(kind);
    const cols = [
      'ID',
      'kV',
      ...criteria[kind].map((k) => fields[k]),
      occupied,
      isGen
        ? t('Sin resolver', 'Ebatzi gabe')
        : t('Sin evaluar', 'Ebaluatu gabe'),
      t('Reserva', 'Erreserba'),
      ...(td
        ? [
            t('Pos. libres', 'Pos. libreak'),
            t('Pos. ocupadas', 'Pos. okupatuak'),
          ]
        : ['0*']),
      ...(isGen ? ['RdT', 'Scc'] : []),
      ...(kind === 'td'
        ? ['Alm. · ' + occupied, 'Alm. · ' + t('Sin evaluar', 'Ebaluatu gabe')]
        : []),
    ];
    const rowsText = rows.map((r) => [
      r.id,
      num(r.kv),
      ...criteria[kind].map((k) => num(r[k], 4)),
      num(r.occupied, 4),
      num(r.pending, 4),
      yes(r.reserved),
      ...(td ? [r.free, r.used] : [yes(r.zero)]),
      ...(isGen ? [r.upstream, yes(r.scc)] : []),
      ...(kind === 'td' ? [num(r.storageOccupied), num(r.storagePending)] : []),
    ]);
    return (
      heading(useNames[kind] + ' · MW') +
      (rows.length
        ? table(cols, rowsText)
        : note(
            t(
              'Sin registros en este corte.',
              'Aldi honetan ez dago erregistrorik.',
            ),
          ))
    );
  }
  function stationDetail(r) {
    const keys = r.transport ? ['td', 'tg'] : ['demand', 'generation'];
    const plans = entries.filter(
      (a) => a.kind === 'plan' && mentions(a, shortName(r)),
    );
    const x = r.demand[0] || r.generation[0];
    const hist = data.history
      .filter((c) => c.period <= cut.period)
      .map((c) => [c.period, group(c).get(r.id)]);
    const trends = keys.flatMap((k) =>
      criteria[k].map((key) =>
        chart(
          useNames[k] + ' · ' + fields[key],
          hist.map(([d, s]) => [d, maximum(s?.[k] || [], key)]),
          'MW',
        ),
      ),
    );
    return (
      stats([
        [t('Municipio', 'Udalerria'), r.town],
        [t('Gestor', 'Kudeatzailea'), r.operator + ' · ' + r.company],
        ...(r.xy
          ? [
              [
                t('Longitud / latitud', 'Longitudea / latitudea'),
                r.xy.join(' / '),
              ],
            ]
          : []),
        ...(x && x.x != null && x.y != null
          ? [['UTM X / Y', x.x + ' / ' + x.y]]
          : []),
      ]) +
      note(caution) +
      keys.map((k) => pointTable(k, r[k])).join('') +
      note(
        t(
          'ID identifica la fila de esa capa y mes. Las filas que coinciden en tensión se conservan por separado. Reserva, 0* y Scc son indicadores del mapa CNMC. Un valor positivo con reserva no implica acceso libre.',
          'IDak geruza eta hilabete horretako errenkada identifikatzen du. Tentsio bera duten errenkadak banan-banan mantentzen dira. Erreserba, 0* eta Scc CNMCren adierazleak dira.',
        ),
      ) +
      `<div class="links">${keys.map((k) => link(cut.sources[k].url, 'CNMC · ' + useNames[k])).join('')}</div>` +
      heading(
        t('Histórico del máximo disponible', 'Gehieneko marjinaren historia'),
      ) +
      (hist.length > 1
        ? trends.join('')
        : note(
            t(
              'Primer corte. Hace falta otro mes para medir la evolución.',
              'Lehen bertsioa. Beste hilabete bat behar da bilakaera neurtzeko.',
            ),
          )) +
      related(
        names.town,
        entries.filter((a) => a.kind === 'town' && sameTown(a.name, r.town)),
      ) +
      related(
        t('Expedientes con el mismo topónimo', 'Izen bera duten espedienteak'),
        plans,
      ) +
      related(
        t('Recintos cartográficos cercanos', 'Inguruko esparru kartografikoak'),
        nearbyList(
          r,
          entries.filter((a) => a.kind === 'site'),
          2,
        ),
      ) +
      related(
        t('Inmuebles próximos', 'Inguruko higiezinak'),
        nearbyList(
          r,
          entries.filter((a) => a.kind === 'plot'),
        ),
      ) +
      note(geoNote) +
      related(
        t(
          'Centrales próximas · posición aproximada',
          'Inguruko zentralak · gutxi gorabeherako kokapena',
        ),
        nearbyList(
          r,
          entries.filter((a) => a.kind === 'plant'),
          3,
        ),
      ) +
      `<div class="links">${site({ red: 1, busca: shortName(r) }, t('Buscar en la cartografía', 'Kartografian bilatu'))}${site({ energia: 1 }, t('Evaluar demanda', 'Eskaria aztertu'))}</div>`
    );
  }
  function townDetail(r) {
    const { balance, territory, generation } = data;
    const pv = territory.pv[r.code],
      year = balance.years.at(-1),
      py = territory.years.at(-1);
    const province = r.code === '01';
    const annual = (a, b) => a.map((y, i) => [y, b[i]]);
    const series = unique([...balance.years, ...territory.years])
      .sort((a, b) => b - a)
      .map((y) => {
        const i = balance.years.indexOf(y);
        return [
          y,
          num(r.population[i], 0),
          num(r.total[i]),
          num(r.gwh[i]),
          num(r.industryGWh[i]),
          num(pv?.[territory.years.indexOf(y)]),
        ];
      });
    return (
      stats([
        [
          t('Facturación estimada', 'Fakturazio zenbatetsia') + ' · ' + year,
          num(r.gwh.at(-1)) + ' GWh',
        ],
        [
          t('Industria estimada', 'Industria zenbatetsia') + ' · ' + year,
          num(r.industryGWh.at(-1)) + ' GWh',
        ],
        ...(pv
          ? [[tech.solar + ' · ' + py, num(pv.at(-1)) + ' kW / 10.000 hab.']]
          : []),
      ]) +
      (province
        ? heading(
            t('Generación neta provincial', 'Lurraldeko sorkuntza garbia'),
          ) +
          chart(
            'MITECO',
            generation.years.map((y) => [y.year, y.net.total]),
            'GWh',
          ) +
          table(
            ['GWh', ...Object.values(tech), 'Total'],
            generation.years.map((y) => [
              y.year,
              ...Object.keys(tech).map((k) => num(y.net[k])),
              num(y.net.total),
            ]),
          ) +
          `<div class="links">${generation.years.map((y) => link(y.url, 'MITECO ' + y.year)).join('')}</div>`
        : '') +
      chart(
        t(
          'Consumo facturado · estimación',
          'Fakturatutako kontsumoa · zenbatespena',
        ),
        annual(balance.years, r.gwh),
        'GWh',
      ) +
      (pv
        ? chart(
            tech.solar + ' · Udalmap 96',
            annual(territory.years, pv),
            'kW / 10.000 hab.',
          )
        : '') +
      note(
        t(
          'Iberdrola. Facturación por habitante × población. La serie industrial 161 y la no industrial 160 pueden no sumar el total. La potencia fotovoltaica es una tasa publicada, no energía producida.',
          'Iberdrola. Biztanleko fakturazioa × biztanleria. 160 eta 161 serieen batura eta guztizkoa desberdinak izan daitezke. Potentzia fotovoltaikoa argitaratutako tasa da.',
        ),
      ) +
      `<details><summary>${t('Serie anual completa', 'Urteko serie osoa')}</summary>${table([t('Año', 'Urtea'), t('Habitantes', 'Biztanleak'), 'kWh/hab.', 'GWh', 'Ind. GWh', 'FV kW/10.000'], series)}</details><div class="links">${link(balance.sources.total, 'Udalmap 159') + link(balance.sources.other, '160') + link(balance.sources.industry, '161 · Industria') + link(balance.sources.population, '162') + link(territory.pvSource.url, '96') + site({ industria: 'balance' }, t('Balance horario', 'Orduko balantzea'))}</div>` +
      related(
        names.station,
        stations.filter((s) => sameTown(s.town, r.name)),
      ) +
      related(
        names.plant,
        entries.filter(
          (p) =>
            p.kind === 'plant' &&
            p.town.split(' · ').some((s) => sameTown(s, r.name)),
        ),
      ) +
      related(
        names.plan,
        entries.filter(
          (p) =>
            p.kind === 'plan' && r.name.split('/').some((v) => mentions(p, v)),
        ),
      )
    );
  }
  function detailBody(r) {
    if (['station', 'transport'].includes(r.kind)) return stationDetail(r);
    if (['town', 'area'].includes(r.kind)) return townDetail(r);
    if (r.kind === 'plan') {
      const timeline = [
        ...(r.events || []),
        [r.date, r.summary, r.summaryEu, r.url],
      ];
      return (
        stats([
          [t('Ámbito', 'Eremua'), r.place],
          [t('Hito', 'Mugarria'), planNames[r.status]],
          ...(r.owner ? [[t('Promotor', 'Sustatzailea'), r.owner]] : []),
          ...(r.ref ? [[t('Expediente', 'Espedientea'), r.ref]] : []),
          ...(r.mw
            ? [[t('Potencia del proyecto', 'Proiektuaren potentzia'), mw(r.mw)]]
            : []),
          ...(r.mwh
            ? [[t('Almacenamiento', 'Biltegiratzea'), num(r.mwh, 3) + ' MWh']]
            : []),
          ...(r.year
            ? [[t('Año previsto', 'Aurreikusitako urtea'), r.year]]
            : []),
        ]) +
        heading(t('Hitos documentados', 'Dokumentatutako mugarriak')) +
        timeline
          .map(
            ([when, es, ba, url]) =>
              `<article class="event"><time>${date(when)}</time><div><p>${e(t(es, ba))}</p>${link(url, url === r.url ? r.source : new URL(url).hostname)}</div></article>`,
          )
          .join('') +
        (r.url2 ? link(r.url2, r.source2 || source) : '') +
        note(
          t(
            'Una autorización o una fecha prevista no acredita puesta en servicio.',
            'Baimenak edo aurreikusitako datak ez du martxan jartzea egiaztatzen.',
          ),
        ) +
        related(
          t(
            'Subestaciones citadas por topónimo',
            'Izenaren araberako azpiestazioak',
          ),
          stations.filter((s) => mentions(r, shortName(s))),
        )
      );
    }
    if (r.kind === 'plant') {
      const pos = data.locations.points[r.name];
      return (
        stats([
          [t('Ubicación', 'Kokapena'), r.town],
          [
            t('Potencia neta registrada', 'Erregistratutako potentzia garbia'),
            mw(r.mw),
          ],
          [t('Tecnología', 'Teknologia'), tech[r.tech]],
          ['ELECTRA', r.ids.join(' · ')],
        ]) +
        (r.shared
          ? note(
              t(
                'Instalación compartida con Gipuzkoa.',
                'Gipuzkoarekin partekatutako instalazioa.',
              ),
            )
          : '') +
        table(
          [
            t('Fase', 'Fasea'),
            'MW',
            t('En servicio', 'Martxan'),
            t('Registro', 'Erregistroa'),
          ],
          r.phases.map((p) => [p.name, num(p.mw, 5), p.service, p.registered]),
        ) +
        (r.annual.length
          ? chart(
              t('Producción anual documentada', 'Urteko ekoizpen dokumentatua'),
              r.annual.map((y) => [y.year, y.mwh]),
              'MWh',
            ) +
            `<details><summary>${source + ' · MWh'}</summary><div class="links">${r.annual.map((y) => link(y.url, y.year + ' · ' + num(y.mwh))).join('')}</div></details>`
          : '') +
        (r.battery
          ? note(
              link(
                r.battery.url,
                t('Batería', 'Bateria') +
                  ' · ' +
                  mw(r.battery.mw) +
                  ' / ' +
                  r.battery.mwh +
                  ' MWh',
              ),
            )
          : '') +
        `<div class="links">${link(data.plants.url, 'ELECTRA · ' + data.plants.date)}${link(r.ref, source)}${pos ? link(pos.osm, 'OSM') : ''}${site({ industria: 'centrales', q: r.name }, names.plant)}</div>` +
        related(
          t(
            'Subestaciones próximas, sin asignación',
            'Inguruko azpiestazioak, esleipenik gabe',
          ),
          nearbyList(r, stations, 3),
        )
      );
    }
    if (r.kind === 'plot') {
      const power = data.utilities[r.park]?.power;
      return (
        stats([
          [names.town, r.town],
          [t('Polígono', 'Industrialdea'), r.park],
          [t('Superficie', 'Azalera'), r.area > 0 ? num(r.area) + ' m²' : '—'],
        ]) +
        note('GeoAraba · AAD · 13/12/2026') +
        (power ? note(link(power.url, eu ? power.eu : power.es)) : '') +
        (r.xy
          ? related(
              t('Distribución próxima', 'Inguruko banaketa'),
              nearbyList(r, stations).map((s) => ({
                ...s,
                extra:
                  s.extra +
                  ' · ' +
                  demand +
                  ' ' +
                  stationValue(s.demand) +
                  ' · ' +
                  gen +
                  ' ' +
                  stationValue(s.generation),
              })),
            ) + note(geoNote + ' ' + caution)
          : note(t('Sin ubicación precisa.', 'Kokapen zehatzik gabe.'))) +
        `<div class="links">${site({ ref: r.name }, t('Ver inmueble', 'Ikusi higiezina'))}${r.xy ? site({ red: 1, plot: r.name }, t('Ver red cercana', 'Ikusi inguruko sarea')) : ''}</div>`
      );
    }
    const [origin, when, url] = geoSource(r);
    if (r.kind === 'site') {
      return (
        stats([
          [names.town, r.town],
          [origin + ' · ' + when, r.id],
          ['kV', r.kv.join(' / ') || '—'],
          [
            t('Longitud / latitud', 'Longitudea / latitudea'),
            r.xy?.join(' / '),
          ],
        ]) +
        note(
          t(
            'La ubicación de un recinto cartográfico y su proximidad no confirman la identidad de una subestación publicada por la CNMC.',
            'Kartografiako esparru baten kokapenak eta hurbiltasunak ez dute CNMCk argitaratutako azpiestazio baten identitatea berresten.',
          ),
        ) +
        related(
          t('Distribución próxima', 'Inguruko banaketa'),
          nearbyList(r, stations, 3),
        ) +
        site(
          { red: 1, elemento: r.id },
          t('Ver recinto y procedencia', 'Ikusi esparrua eta jatorria'),
        )
      );
    }
    return (
      stats([
        [origin + ' · ' + when, r.id],
        [t('Longitud en Álava', 'Luzera Araban'), num(r.len / 1000) + ' km'],
        ['kV', r.kv.join(' / ') || '—'],
      ]) +
      table(
        [names.town, 'km'],
        r.via.map(([i, m]) => [data.grid.towns[i], num(m / 1000, 3)]),
      ) +
      note(
        t(
          'Las fuentes cartográficas pueden representar el mismo tramo. Las longitudes de distintas capas no se suman.',
          'Kartografia-iturriek tarte bera irudika dezakete. Ez dira geruza desberdinetako luzerak batzen.',
        ),
      ) +
      link(url, origin) +
      ' ' +
      site(
        { red: 1, src: r.layer, elemento: r.id },
        t('Ver trazado', 'Ikusi trazadura'),
      )
    );
  }
  function dialog(title, sub, body, controls = '') {
    modal.innerHTML = `<div class="modalHead"><div>${previous.length ? btn('back', t('Volver', 'Itzuli'), 'chevron-left') : ''}<small>${e(sub)}</small><h2 id="modalName">${e(title)}</h2></div>${btn('close', '', 'x', '', 'aria-label="' + t('Cerrar', 'Itxi') + '" autofocus')}</div>
 <div class="detailBody">${controls ? `<div class="obsTools">${controls}</div>` : ''}${body}</div>`;
    if (!modal.open) modal.showModal();
    modal.querySelector('.detailBody').scrollTop = 0;
    modal.querySelector('[autofocus]').focus({ preventScroll: true });
  }
  function open(id, remember = true) {
    const r = index.get(id);
    if (!r) {
      notice(
        t('La ficha no figura en este corte.', 'Fitxa ez dago aldi honetan.'),
      );
      return;
    }
    if (remember && selected && selected !== id) previous.push(selected);
    selected = id;
    sync();
    const dated = ['station', 'transport', 'plot'].includes(r.kind);
    dialog(
      r.name,
      names[r.kind] + (dated ? ' · CNMC · ' + month(cut.period) : ''),
      detailBody(r),
      (r.xy || r.g || r.kind === 'town'
        ? btn('locate', t('Ver en mapa', 'Mapan ikusi'), 'map', id)
        : '') +
        btn(
          'watch',
          watch.has(id)
            ? t('En seguimiento', 'Jarraipenean')
            : t('Seguir', 'Jarraitu'),
          'bookmark',
          id,
          `aria-pressed="${watch.has(id)}"`,
        ) +
        btn('share', t('Copiar enlace', 'Kopiatu esteka'), 'share-2') +
        btn('print', t('Imprimir', 'Inprimatu'), 'printer'),
    );
  }

  function usePeriod(period) {
    const next = data.history.find((c) => c.period === period);
    if (!next) return;
    cut = next;
    kv = band = '';
    buildIndex();
    render();
  }
  function setPage(name) {
    if (name === page) return;
    page = name;
    kind = filter = q = '';
  }
  function locate(r) {
    modal.close();
    if (['site', 'line', 'medium', 'dfa', 'osm'].includes(r.kind))
      return go({ red: 1, src: r.layer || 'h', elemento: r.id });
    if (r.kind === 'plot') return go({ red: 1, plot: r.name });
    if (r.kind === 'town') {
      metric ||= 'gwh';
      render();
      showMap();
      flyRows(
        [{ bounds: L.geoJSON(data.territory.polygons[r.code]).getBounds() }],
        15,
      );
      return;
    }
    if (r.kind === 'plant') showPlants = true;
    if (
      r.kind === 'station' &&
      (!showStations || !mapState.rows.some((s) => s.id === r.id))
    ) {
      showStations = true;
      band = kv = '';
      onlyFree = false;
    }
    render();
    showMap();
    map.setView([r.xy[1], r.xy[0]], Math.max(map.getZoom(), 16), {
      animate: false,
    });
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([csv(downloadRows)], { type: 'text/csv;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `ArabaLur-${page}-${cut.period}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function bind() {
    const panel = $('#obsPanel');
    const handleClick = async (ev) => {
      const b = ev.target.closest('button[data-action]');
      if (!b) return;
      const { action, value: v } = b.dataset;
      switch (action) {
        case 'page':
          setPage(v);
          render();
          break;
        case 'site':
          if (modal.open) modal.close();
          go(JSON.parse(v));
          break;
        case 'locate':
          locate(index.get(v));
          break;
        case 'period':
          page = 'home';
          q = kind = '';
          usePeriod(v);
          break;
        case 'open':
          open(v);
          break;
        case 'diff': {
          const item = events[Number(v)],
            c = item.change;
          dialog(
            item.name,
            month(c.period),
            note(e(item.body)) +
              heading(t('Antes', 'Lehen')) +
              pointTable(c.use, c.before) +
              heading(t('Después', 'Ondoren')) +
              pointTable(c.use, c.after),
          );
          break;
        }
        case 'close':
          modal.close();
          break;
        case 'back':
          open(previous.pop(), false);
          break;
        case 'watch': {
          if (watch.has(v)) watch.delete(v);
          else watch.add(v);
          try {
            localStorage.setItem('arl-watch', JSON.stringify([...watch]));
          } catch {
            getWatch();
            alert(
              t(
                'No se pudo guardar en el navegador.',
                'Ezin izan da nabigatzailean gorde.',
              ),
            );
          }
          open(v, false);
          if (page === 'index') updateInventory();
          if (page === 'radar') updateEvents();
          break;
        }
        case 'share':
          try {
            await navigator.clipboard.writeText(location.href);
            b.textContent = t('Copiado', 'Kopiatuta');
          } catch {
            prompt(t('Copiar enlace', 'Kopiatu esteka'), location.href);
          }
          break;
        case 'print':
          window.print();
          break;
        case 'csv':
          download();
          break;
        case 'more':
          limit += 100;
          updateInventory(true);
          break;
        case 'use':
          use = v;
          kv = band = '';
          showStations = true;
          for (const el of panel.querySelectorAll('.grTabs button'))
            el.setAttribute('aria-pressed', el.dataset.value === v);
          $('#stations').checked = true;
          $('#band').value = '';
          $('#kv').outerHTML = pick('kv', 'kV', voltages(), kv);
          updateMap();
          sync();
          break;
      }
    };
    panel.onclick = handleClick;
    modal.onclick = (ev) => {
      if (ev.target !== modal) return handleClick(ev);
      const rect = modal.getBoundingClientRect();
      if (
        ev.clientX < rect.left ||
        ev.clientX > rect.right ||
        ev.clientY < rect.top ||
        ev.clientY > rect.bottom
      )
        modal.close();
    };
    const search = $('#obsSearch');
    if (search)
      search.oninput = (ev) => {
        q = ev.target.value;
        if (page === 'home') {
          if (!q) return;
          page = 'index';
          kind = '';
          render();
          $('#obsSearch').focus();
          $('#obsSearch').setSelectionRange(q.length, q.length);
        } else if (page === 'index') updateInventory();
        else updateEvents();
        sync();
      };
    panel.onchange = (ev) => {
      const { id, value, checked } = ev.target;
      switch (id) {
        case 'cut':
          usePeriod(value);
          return;
        case 'kind':
          kind = value;
          updateInventory();
          sync();
          return;
        case 'filter':
          filter = value;
          updateEvents();
          sync();
          return;
        case 'band':
          band = value;
          break;
        case 'kv':
          kv = value;
          break;
        case 'year':
          year = Number(value);
          break;
        case 'metric':
          metric = value;
          break;
        case 'lineSource':
          changeSource(value);
          plotLines = true;
          $('#lines').checked = true;
          break;
        case 'lines':
          plotLines = checked;
          break;
        case 'plants':
          showPlants = checked;
          break;
        case 'stations':
          showStations = checked;
          break;
        case 'free':
          onlyFree = checked;
          break;
        default:
          return;
      }
      updateMap();
      sync();
    };
    modal.onclose = () => {
      if (modal.open) return;
      selected = null;
      previous = [];
      sync();
    };
  }
  cut =
    data.history.find((c) => c.period === params.get('corte')) ||
    data.history.at(-1);
  getWatch();
  buildIndex();
  if (!voltages().some(([v]) => v === kv)) kv = '';
  return {
    eu,
    setPage,
    render,
    open,
    state,
    get lines() {
      return plotLines;
    },
    layerButtons() {
      return [
        ['stations', names.station + ' · CNMC', showStations, '#008d62'],
        [
          'lines',
          t('Líneas', 'Lineak') +
            ' · ' +
            { h: 'BTA5 AT', m: 'BTA5 MT', f: 'GeoAraba', o: 'OSM' }[
              lineSource()
            ],
          plotLines,
          '#6a41c6',
        ],
        ['plants', names.plant, showPlants, '#364f78'],
      ]
        .map(
          ([k, label, enabled, color]) =>
            `<button class="layer" aria-pressed="${enabled}" data-act="grid:layer:${k}"><i style="--c:${color}"></i>${label}<em></em></button>`,
        )
        .join('');
    },
    toggle(k) {
      if (k === 'stations') showStations = !showStations;
      if (k === 'plants') showPlants = !showPlants;
      if (k === 'lines') plotLines = !plotLines;
      if (page === 'home')
        $('#' + k).checked = {
          stations: showStations,
          plants: showPlants,
          lines: plotLines,
        }[k];
      updateMap();
      sync();
    },
    draw(map, layer, interactive, taken) {
      if (mapState) drawThematic(map, layer, interactive, taken, mapState);
    },
    legend(el) {
      if (!mapState) return;
      el.className = 'legend gridLegend capacityLegend';
      el.innerHTML = thematicLegend(mapState);
      el.hidden = !el.innerHTML;
      $('#mapfooter').innerHTML =
        `<button data-act="grid:section:sources">${source}</button> · CNMC · Udalmap · geoEuskadi · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · IGN / PNOA`;
    },
    fit() {
      const points = mapState.rows
        .filter((r) => showStations && r.xy)
        .map((r) => r.xy);
      if (showPlants)
        for (const p of Object.values(data.locations.points))
          points.push([p.lon, p.lat]);
      if (points.length)
        flyRows(
          points.map(([x, y]) => ({ bounds: L.latLngBounds([[y, x]]) })),
          17,
        );
      else fitRegion();
    },
  };
}
export async function loadData(shared) {
  const files = {
    ree: 'observatorio/ree',
    history: 'observatorio/history',
    territory: 'observatorio/territory',
    boe: 'observatorio/boe',
    projects: 'observatorio/projects',
    locations: 'geo/generation-locations',
    ...Object.fromEntries(
      ['utilities', 'plans', 'generation', 'demand', 'plants', 'balance'].map(
        (k) => [k, 'geo/' + k],
      ),
    ),
  };
  return Object.fromEntries(
    await Promise.all(
      Object.entries(files).map(async ([k, path]) => [
        k,
        shared[k] ?? (await loadJSON(path + '.json')),
      ]),
    ),
  );
}

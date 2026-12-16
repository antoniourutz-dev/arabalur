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
import { renderMap } from './map.mjs';

const $ = (q) => document.querySelector(q);
const params = new URLSearchParams(location.search),
  eu = params.get('lang') === 'eu';
const t = (es, ba) => (eu ? ba : es),
  locale = t('es-ES', 'eu-ES');
const e = (s) =>
  String(s ?? '').replace(
    /[<>&"']/g,
    (x) =>
      ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[
        x
      ],
  );
const ico = (name, n = 17) =>
  `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
const num = (v, d = 2) =>
  Number.isFinite(v)
    ? v.toLocaleString('es-ES', { maximumFractionDigits: d, useGrouping: true })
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
  `<a class="site" href="./?${e(new URLSearchParams({ ...query, lang: eu ? 'eu' : 'es' }))}">${e(txt)} ${ico(icon, 15)}</a>`;
const btn = (action, txt, icon = '', value = '', attrs = '') =>
  `<button data-action="${action}" data-value="${e(value)}" ${attrs}>${icon ? ico(icon) : ''}${txt}</button>`;
const pick = (id, label, pairs, value) =>
  `<select id="${id}" aria-label="${e(label)}">${pairs.map(([v, title]) => `<option value="${e(v)}" ${v === value ? 'selected' : ''}>${e(title)}</option>`).join('')}</select>`;
const openItem = (item, html) => btn('open', html, '', item.id, 'class="open"');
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
  home: t('Panorama', 'Ikuspegi orokorra'),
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
  filter = '',
  onlyFree = false,
  use = params.get('uso') === 'demand' ? 'demand' : 'generation',
  band = '',
  kv = '',
  metric = 'gwh',
  year,
  plotLines = true,
  showPlants = false,
  showStations = true;
let data,
  cut,
  stationMap,
  stations,
  transport,
  entries,
  index,
  events,
  mapHandle,
  downloadRows = [],
  previous = [],
  selected,
  watch = new Set();
const modal = $('#detail');
function toast(txt) {
  $('#toast').textContent = txt;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($('#toast').textContent = ''), 3000);
}
const getWatch = () => {
  try {
    watch = new Set(JSON.parse(localStorage.getItem('arl-watch') || '[]'));
  } catch {
    watch = new Set();
  }
};
const get = async (path) => {
  const r = await fetch(path);
  if (!r.ok) throw Error(path);
  return r.json();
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
  const { balance, plants, plans, projects, grid, listings, locations } = data;
  entries = [
    ...typed(stations, 'station'),
    ...typed(transport, 'transport'),
    ...typed(
      balance.areas.slice(1).map((a) => ({ ...a, id: a.code })),
      'town',
    ),
    ...typed(
      [balance.areas[0], ...balance.regions].map((a) => ({ ...a, id: a.code })),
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
          (x.url.includes(h.id) || x.events?.some((a) => a[3].includes(h.id))),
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
function sync() {
  const url = new URL(location.href);
  url.search = '';
  for (const [k, v] of Object.entries({
    lang: eu ? 'eu' : '',
    vista: page === 'home' ? '' : page,
    q,
    tipo: kind,
    uso: use,
    corte: cut.period,
    id: selected,
  }))
    if (v) url.searchParams.set(k, v);
  history.replaceState(null, '', url);
}
function header() {
  $('#head').innerHTML =
    `<div class="frame"><a class="brand" href="./?lang=${eu ? 'eu' : 'es'}"><img width="34" height="34" src="mark.svg" alt=""><b>Araba<span>Lur</span></b></a>
 <nav>${Object.entries(views)
   .map(([v, title]) =>
     btn('page', title, '', v, page === v ? 'aria-current="page"' : ''),
   )
   .join('')}</nav>
 <div class="tools">${site({ red: 1 }, t('Visor de red', 'Sare-bisorea'), 'map')}<div class="lang">${['es', 'eu'].map((lang) => btn('lang', lang.toUpperCase(), '', lang, eu === (lang === 'eu') ? 'aria-pressed="true"' : '')).join('')}</div></div></div>`;
}
function render() {
  mapHandle?.remove();
  mapHandle = null;
  header();
  const home = page === 'home';
  $('#heading').innerHTML =
    `<div><div class="eyebrow"><i></i>${t('Álava · Sistema eléctrico', 'Araba · Sistema elektrikoa')}</div>
 <h1>${home ? t('Observatorio eléctrico', 'Behatoki elektrikoa') : views[page]}</h1></div>
 <div class="tools pageTools">${page === 'sources' ? '' : `<label class="search">${ico('search', 19)}<input type="search" id="search" autocomplete="off" placeholder="${page === 'radar' ? t('Buscar en el radar', 'Bilatu radarrean') : t('Municipio, nudo, planta, promotor…', 'Udalerria, korapiloa, zentrala, sustatzailea…')}" aria-label="${t('Buscar', 'Bilatu')}" value="${e(q)}"></label>`}
 ${
   ['index', 'home'].includes(page)
     ? pick(
         'cut',
         t('Corte CNMC', 'CNMCren aldia'),
         data.history
           .slice()
           .reverse()
           .map((c) => [c.period, 'CNMC · ' + c.period.replace('-', '/')]),
         cut.period,
       )
     : ''
 }</div>`;
  $('#kpis').innerHTML = home ? kpis() : '';
  if (home) panorama();
  else if (page === 'index') inventory();
  else if (page === 'radar') showEvents();
  else sources();
  sync();
}
function kpis() {
  const count = (k, test) => stations.filter((s) => test(maximum(s[k]))).length;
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
      t('Generación con margen publicado', 'Sorkuntza-marjina argitaratua'),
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
        (r) => (!kv || r.kv === Number(kv)) && (!onlyFree || r.reserved === 0),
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
  const towns = entries
    .filter((a) => a.kind === 'town')
    .map((a) => ({
      ...a,
      value: (pv ? data.territory.pv[a.code] : a[metric])[years.indexOf(year)],
    }));
  mapHandle = renderMap({
    rows,
    towns,
    metric,
    units,
    year,
    data,
    colors,
    use,
    plotLines,
    showPlants,
    showStations,
    open,
    ico,
    num,
    t,
    e,
    previous: mapHandle,
  });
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
  $('#content').innerHTML =
    `<div class="overview"><section class="panel mapPanel"><div class="sectionBar"><h2>${t('Mapa eléctrico', 'Mapa elektrikoa')}</h2><div class="tools">
 ${pick(
   'metric',
   names.town,
   [
     ['gwh', t('Consumo', 'Kontsumoa')],
     ['industryGWh', t('Industria', 'Industria')],
     ['pv', tech.solar],
   ],
   metric,
 )}<div id="mapYear"></div></div></div>
 <div class="mapBox"><div id="atlas"></div>${btn('fit', '', 'scan', '', 'class="fit" aria-label="' + t('Ver Álava', 'Araba ikusi') + '"')}</div>
 <div class="layers">${layer('stations', showStations, names.station)}${layer('lines', plotLines, 'BTA5 · AT')}${layer('plants', showPlants, names.plant)}<small id="mapCaption"></small></div></section>
 <section class="panel ranking"><div class="sectionBar"><h2>${names.station} <span id="stationCount"></span></h2>${btn('csv', 'CSV', 'download')}</div>
 <div class="seg">${seg('demand')}${seg('generation')}</div>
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
 ${pick(
   'kv',
   'kV',
   [
     ['', t('Toda tensión', 'Tentsio guztiak')],
     ...unique(stations.flatMap((s) => s[use].map((r) => r.kv)))
       .sort((a, b) => a - b)
       .map((k) => [String(k), k + ' kV']),
   ],
   kv,
 )}</div>
 <div class="hint">${layer('free', onlyFree, t('Solo filas sin reserva', 'Erreserbarik gabekoak soilik'))}<span>${t('Máximo por subestación', 'Azpiestazioko gehienekoa')}</span></div><div id="stationList" aria-live="polite"></div></section></div>
 <div class="lower"><section class="panel latest"><div class="sectionBar"><h2>${t('Últimos movimientos', 'Azken mugimenduak')}</h2>${btn('page', radar, 'radar', 'radar')}</div>${eventRows(events.slice(0, 3))}</section>
 <section class="panel warning"><h2>${ico('info', 19)}${t('Cómo leer los datos', 'Datuak nola irakurri')}</h2>${note(caution)}${transportNote()}<div class="tools">${site({ industria: 'balance' }, t('Balance horario', 'Orduko balantzea'))}${site({ energia: 1 }, t('Simular consumo', 'Kontsumoa simulatu'))}</div></section></div>`;
  updateMap();
}
function transportNote() {
  return cut.td.length || cut.tg.length
    ? note('CNMC · ' + (cut.td.length + cut.tg.length) + ' ' + names.transport)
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
  $('#content').innerHTML =
    `<section class="panel"><div class="sectionBar"><h2 id="found" aria-live="polite"></h2><div class="tools">${pick('kind', t('Tipo', 'Mota'), [['', all], ...Object.entries(names), ['saved', t('En seguimiento', 'Jarraipenean')]], kind)}${btn('csv', 'CSV', 'download')}</div></div><div id="results"></div></section>`;
  updateInventory();
}
function updateInventory(more = false) {
  if (!more) limit = 100;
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
  $('#results').innerHTML =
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
    $('#results').insertAdjacentHTML(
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
  $('#content').innerHTML =
    `<section class="panel"><div class="sectionBar"><h2 id="found" aria-live="polite"></h2><div class="tools">${pick('filter', t('Eventos', 'Gertaerak'), opts, filter)}${btn('csv', 'CSV', 'download')}</div></div>
 ${note(t('Los avisos del BOE se detectan por título. Solo las fichas vinculadas incluyen revisión documental. Las fechas de los cortes indican cuándo se incorporaron.', 'BOEko oharrak izenburuaren arabera hauteman dira. Lotutako fitxak berrikusi dira. Bertsioen datak noiz gehitu ziren adierazten du.'))}
 <div id="results"></div></section>`;
  updateEvents();
}
function updateEvents() {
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
  $('#results').innerHTML =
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
  const { plants, balance, territory, generation, boe, grid, locations } = data;
  const issues = Object.keys(boe.issues).sort();
  const section = (title, desc, links) =>
    `<section class="panel source"><h2>${title}</h2><p>${desc}</p><div class="links">${links}</div></section>`;
  const links = Object.entries(cut.sources)
    .map(
      ([k, s]) =>
        `<div>${link(s.url, (useNames[k] || t('Periodo', 'Aldia')) + ' · ' + s.count)} · ${link('observatorio/archive/' + cut.period + '/' + k + '.json', t('Archivo', 'Artxiboa'))}<code>SHA-256 · ${e(s.sha256)}</code></div>`,
    )
    .join('');
  $('#content').innerHTML =
    `<div class="sources">${section('CNMC · ' + month(cut.period), t('Mapas integrados. Consulta', 'Mapa bateratuak. Kontsulta') + ' ' + date(cut.retrieved) + '. ' + caution + ' ' + t('Los enlaces abren la versión en origen, que puede haber cambiado.', 'Estekek jatorriko bertsioa irekitzen dute. Baliteke aldatu izana.'), link(cnmc.demand, demand) + link(cnmc.generation, gen) + links)}
 <div class="stack">${section('REE · ' + names.transport, transportNote() + note(t('Seguimiento de enlaces desde ', 'Esteken jarraipena hasita ') + date(data.ree[0].date)), link(ree, t('Acceso y conexión', 'Sarbidea eta konexioa')) + link('https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-el-estado-de-las-solicitudes', t('Solicitudes', 'Eskaerak')) + link(data.demand.url, 'i-DE · ' + demand + ' · 03/12/2026') + link(grid.gurl, 'i-DE · ' + gen + ' · 03/12/2026'))}
 ${section('BOE · ' + issues.length + ' ' + t('sumarios', 'aurkibide'), date(issues[0]) + ' – ' + date(issues.at(-1)) + '. ' + t('Coincidencias automáticas por título. Selección manual de hitos del BOPV, BOTHA, BOE y planificación H2030.', 'Izenburuaren araberako bat-etortze automatikoak. EHAA, ALHAO, BOE eta H2030 plangintzako mugarri hautatuak.'), link(boe.base + issues.at(-1).replaceAll('-', ''), t('Último sumario', 'Azken aurkibidea')) + btn('page', radar, 'radar', 'radar'))}</div>
 ${section('Udalmap · ' + names.town, '2008–' + balance.years.at(-1) + ' · ' + t('Electricidad facturada por Iberdrola. GWh estimados al multiplicar los kWh por habitante por la población. Industria por diferencia.', 'Iberdrolak fakturatutako elektrizitatea. Biztanleko kWh-ak eta biztanleak biderkatuta lortutako GWh-ak. Industria, diferentziaz.') + ' ' + t('La potencia fotovoltaica publicada por 10.000 habitantes incluye instalaciones de distinta escala.', '10.000 biztanleko potentzia fotovoltaikoak eskala ezberdinak biltzen ditu.'), link(balance.sources.total, '159 · ' + t('Total', 'Guztira')) + link(balance.sources.other, '160 · ' + t('No industrial', 'Ez-industriala')) + link(balance.sources.population, '162 · ' + t('Población', 'Biztanleria')) + link(territory.pvSource.url, '96 · ' + tech.solar + ' · ' + date(territory.retrieved)))}
 ${section('MITECO · ' + gen, date(plants.date) + ' · ' + plants.plants.length + ' ' + t('centrales seleccionadas. La selección no es un censo. La generación provincial procede de una estadística independiente.', 'zentral hautatu. Hautaketa ez da errolda bat. Lurraldeko sorkuntza beste estatistika batetik dator.'), link(plants.url, 'ELECTRA') + generation.years.map((r) => link(r.url, 'GWh · ' + r.year)).join(''))}
 ${section(t('Cartografía y territorio', 'Kartografia eta lurraldea'), t('Límites municipales simplificados y líneas BTA5 del Gobierno Vasco. Inmuebles de GeoAraba y AAD a 13/12/2026. Posición aproximada de centrales según OSM.', 'Eusko Jaurlaritzaren udal-muga sinplifikatuak eta BTA5 lineak. GeoArabako eta AGAko higiezinak, 2026/12/13. Zentralen gutxi gorabeherako kokapena, OSMren arabera.'), link(territory.mapSource.url, 'geoEuskadi · CC BY 4.0') + link('https://geo.araba.eus/es/', 'GeoAraba · CC BY 4.0') + link(locations.url, '© OpenStreetMap · ODbL 1.0 · ' + locations.date.slice(0, 10)) + site({ red: 1 }, t('Visor de red', 'Sare-bisorea')))}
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
      ? [t('Pos. libres', 'Pos. libreak'), t('Pos. ocupadas', 'Pos. okupatuak')]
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
        'Iberdrola. Facturación por habitante × población. El consumo industrial se estima por diferencia y se omite si resulta negativo. La potencia fotovoltaica es una tasa publicada, no energía producida.',
        'Iberdrola. Biztanleko fakturazioa × biztanleria. Industria-kontsumoa diferentziaz kalkulatzen da, eta negatiboa bada ez da erakusten. Potentzia fotovoltaikoa argitaratutako tasa da.',
      ),
    ) +
    `<details><summary>${t('Serie anual completa', 'Urteko serie osoa')}</summary>${table([t('Año', 'Urtea'), t('Habitantes', 'Biztanleak'), 'kWh/hab.', 'GWh', 'Ind. GWh', 'FV kW/10.000'], series)}</details><div class="links">${link(balance.sources.total, 'Udalmap 159') + link(balance.sources.other, '160') + link(balance.sources.population, '162') + link(territory.pvSource.url, '96') + site({ industria: 'balance' }, t('Balance horario', 'Orduko balantzea'))}</div>` +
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
        [t('Longitud / latitud', 'Longitudea / latitudea'), r.xy?.join(' / ')],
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
 <div class="detailBody">${controls ? `<div class="tools">${controls}</div>` : ''}${body}</div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector('[autofocus]').focus({ preventScroll: true });
}
function open(id, remember = true) {
  const r = index.get(id);
  if (!r) {
    toast(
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
function navigate(name) {
  page = name;
  kind = filter = q = '';
  render();
  scrollTo(0, 0);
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
  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button[data-action]');
    if (!b) return;
    const { action, value: v } = b.dataset;
    switch (action) {
      case 'page':
        navigate(v);
        break;
      case 'lang': {
        const url = new URL(location.href);
        url.searchParams.set('lang', v);
        location.assign(url);
        break;
      }
      case 'period':
        page = 'home';
        q = kind = '';
        usePeriod(v);
        scrollTo(0, 0);
        break;
      case 'fit':
        mapHandle.fit();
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
        for (const el of document.querySelectorAll('.seg button'))
          el.setAttribute('aria-pressed', el.dataset.value === v);
        $('#stations').checked = true;
        $('#band').value = '';
        $('#kv').outerHTML = pick(
          'kv',
          'kV',
          [
            ['', t('Toda tensión', 'Tentsio guztiak')],
            ...unique(stations.flatMap((s) => s[use].map((r) => r.kv)))
              .sort((a, b) => a - b)
              .map((k) => [String(k), k + ' kV']),
          ],
          kv,
        );
        updateMap();
        sync();
        break;
    }
  });
  document.addEventListener('input', (ev) => {
    if (ev.target.id !== 'search') return;
    q = ev.target.value;
    if (page === 'home') {
      if (!q) return;
      page = 'index';
      kind = '';
      render();
      $('#search').focus();
      $('#search').setSelectionRange(q.length, q.length);
    } else if (page === 'index') updateInventory();
    else updateEvents();
    sync();
  });
  document.addEventListener('change', (ev) => {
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
  });
  modal.addEventListener('close', () => {
    selected = null;
    previous = [];
    sync();
  });
  modal.addEventListener('click', (ev) => {
    const rect = modal.getBoundingClientRect();
    if (
      ev.target === modal &&
      (ev.clientX < rect.left ||
        ev.clientX > rect.right ||
        ev.clientY < rect.top ||
        ev.clientY > rect.bottom)
    )
      modal.close();
  });
}
async function init() {
  document.documentElement.lang = eu ? 'eu' : 'es';
  document.title =
    t('Observatorio eléctrico de Álava', 'Arabako behatoki elektrikoa') +
    ' · ArabaLur';
  const files = {
    medium: 'geo/grid-medium',
    dfa: 'geo/grid-dfa',
    ree: 'observatorio/ree',
    history: 'observatorio/history',
    territory: 'observatorio/territory',
    boe: 'observatorio/boe',
    projects: 'observatorio/projects',
    locations: 'geo/generation-locations',
    ...Object.fromEntries(
      [
        'grid',
        'listings',
        'utilities',
        'plans',
        'generation',
        'demand',
        'plants',
        'balance',
      ].map((k) => [k, 'geo/' + k]),
    ),
  };
  data = Object.fromEntries(
    await Promise.all(
      Object.entries(files).map(async ([k, path]) => [
        k,
        await get(path + '.json'),
      ]),
    ),
  );
  cut =
    data.history.find((c) => c.period === params.get('corte')) ||
    data.history.at(-1);
  getWatch();
  buildIndex();
  bind();
  if (q && page === 'home') page = 'index';
  render();
  if (params.get('id')) open(params.get('id'));
}
init().catch((err) => {
  console.error(err);
  $('#heading').innerHTML =
    `<h2>${t('No se pudo cargar el observatorio.', 'Ezin izan da behatokia kargatu.')}</h2><a href="">${t('Reintentar', 'Saiatu berriro')}</a>`;
});

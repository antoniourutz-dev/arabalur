import {
  seriesInfo,
  series,
  fold,
  additive,
  change,
  csv,
  districts,
} from './core.mjs';
import { milestones, salesURL, sales } from './context.mjs';
const $ = (s) => document.querySelector(s),
  params = new URLSearchParams(location.search);
let saved;
try {
  saved = JSON.parse(localStorage.getItem('arlr-lang'));
} catch {}
const eu = (params.get('lang') || saved) === 'eu',
  lang = eu ? 'eu' : 'es',
  t = (a, b) => (eu ? b : a);
document.documentElement.lang = lang;
document.title = t('Álava industrial', 'Arabako industria') + ' · ArabaLur';
const esc = (x) =>
  String(x ?? '').replace(
    /[<>"'&]/g,
    (c) =>
      ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[
        c
      ],
  );
const ic = (k, n = 17) =>
  `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[k]}</svg>`;
const fmt = (x, n = 1) =>
  Number.isFinite(x)
    ? x.toLocaleString('es-ES', {
        maximumFractionDigits: n,
        useGrouping: 'always',
      })
    : '—';
const pct = (x, y) => {
  const a = change(x, y);
  return a === null ? '—' : (a > 0 ? '+' : '') + fmt(a, 1) + ' %';
};
const source = (url, label) =>
  `<a class="source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ${ic('external-link', 13)}</a>`;
const go = (spec, label, icon = 'map') =>
  `<a class="action" href="./?${esc(new URLSearchParams({ ...spec, lang }))}">${ic(icon)}${esc(label)}</a>`;
const opts = (entries, val) =>
  entries
    .map(
      ([id, n]) =>
        `<option value="${esc(id)}" ${String(id) === String(val) ? 'selected' : ''}>${esc(n)}</option>`,
    )
    .join('');
const select = (id, entries, val, label) =>
  `<select id="${id}" aria-label="${esc(label)}">${opts(entries, val)}</select>`;
const label = (k) => seriesInfo[k][+eu];
const unit = (k) =>
  ({
    'hab.': t('hab.', 'bizt.'),
    'kWh/hab.': t('kWh/hab.', 'kWh/bizt.'),
    personas: t('personas', 'pertsona'),
  })[seriesInfo[k][2]] || seriesInfo[k][2];
const button = (act, txt, cls = '') =>
  `<button data-do="${esc(act)}" class="${cls}">${txt}</button>`;
const pill = (v, c = '') => `<span class="pill ${c}">${esc(v)}</span>`;
const table = (head, body) =>
  `<div class="scroll"><table><thead><tr>${head.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${body.map((r) => '<tr>' + r.map((x) => `<td>${x}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`;
const tabs = {
  overview: ['map', t('Territorio', 'Lurraldea')],
  parks: ['factory', t('Polígonos', 'Industrialdeak')],
  firms: ['building-2', t('Empresas', 'Enpresak')],
  power: ['zap', t('Generación', 'Sorkuntza')],
  prices: ['warehouse', t('Precios', 'Prezioak')],
  future: ['chart-no-axes-combined', t('Horizonte', 'Etorkizuna')],
};
const tech = {
  chp: t('Cogeneración', 'Kogenerazioa'),
  solar: t('Fotovoltaica', 'Fotovoltaikoa'),
  wind: t('Eólica', 'Eolikoa'),
  hydro: t('Hidráulica', 'Hidraulikoa'),
  fuel: t('Combustibles', 'Erregaiak'),
};
const tabNames = {
  sectors: t('Ramas industriales', 'Industria-adarrak'),
  sites: t('Establecimientos', 'Establezimenduak'),
  prtr: t('Complejos PRTR', 'PRTR instalazioak'),
  sales: t('Top 10 por ventas', 'Top 10 salmentetan'),
  plants: t('Centrales', 'Zentralak'),
  phases: t('Fases registrales', 'Erregistro-faseak'),
  mix: t('Producción anual', 'Urteko ekoizpena'),
};
const all = t('Toda Álava', 'Araba osoa'),
  areas = t('Cuadrillas', 'Kuadrillak'),
  municipal = t('Municipios', 'Udalerriak'),
  dataLabel = t('Fuentes y método', 'Iturriak eta metodoa');
const theme = [
  '162',
  'industryGWh',
  '19',
  '2',
  'gwh',
  '18',
  '3',
  '198',
  '56',
  '153',
  '61',
  '43',
  '27',
  '26',
  'industry',
  'pv',
];
const colors = ['#008060', '#c27421', '#267899', '#9663a2'];
let data,
  bal,
  territory,
  osm,
  parks,
  plants,
  geo,
  gen,
  refs,
  plans,
  towns,
  lookup,
  view,
  zone,
  metric,
  sub,
  layer,
  against,
  year,
  focus,
  filter = '',
  query = '',
  page = 0,
  map,
  exportRows = [],
  visible = [],
  detailMap;
const zoneName = (c) => (c === '01' ? all : districts[c]?.[+eu] || lookup[c]);
const codes = () =>
  data.districts[zone] || (zone === '01' ? towns.map((x) => x.code) : [zone]);
const activeParks = () => data.parks.filter((p) => codes().includes(p.code));
const park = (id) => data.parks[id - 1];
const trend = (k, c = zone) => series(data, bal, territory, k, c);
const district = (c) =>
  Object.keys(districts).find((k) => data.districts[k].includes(c));
const places = () => [
  ['01', all],
  ...Object.keys(districts).map((k) => [k, zoneName(k)]),
  ...towns.map((a) => [a.code, a.name]),
];
const parkName = (p) => p.name.replace('JUNDIZ', 'JÚNDIZ');
const keyBySource = (k) =>
  ({ industryGWh: '161', industry: '161', gwh: '159', pv: '96' })[k] || k;
const method = (k) =>
  ({
    industryGWh: bal.sources.industry,
    industry: bal.sources.industry,
    gwh: bal.sources.total,
    pv: territory.pvSource.url,
  })[k] ?? data.sources[k === '162' ? 'pop' : 'i' + k].url;
const now = () => trend(metric);
const zoneOptions = () =>
  opts([['01', all]], zone) +
  `<optgroup label="${areas}">${opts(places().slice(1, 8), zone)}</optgroup><optgroup label="${municipal}">${opts(places().slice(8), zone)}</optgroup>`;
const tabsFor = () =>
  view === 'firms'
    ? ['sites', 'sectors', 'prtr', 'sales']
    : view === 'power'
      ? ['plants', 'phases', 'mix']
      : [];
const scoped = () =>
  !['prices', 'future'].includes(view) &&
  !['sectors', 'sales', 'phases', 'mix'].includes(sub);
const canDisplay = (k, c) =>
  !districts[c] || c === 'vg' || additive.includes(k);
const heading = t('Álava industrial', 'Arabako industria');
const exportLabel = t('Exportar CSV', 'CSVra esportatu');
const areasLabel = t('Ámbito territorial', 'Lurralde-eremua');
const pack = () =>
  new URLSearchParams({
    view,
    lang,
    zone,
    ...(sub ? { sub } : {}),
    ...(view === 'overview' ? { metric, against, layer, year } : {}),
    ...(query ? { q: query } : {}),
    ...(filter ? { filter } : {}),
    ...(focus ? { park: focus } : {}),
  });
function save() {
  history.replaceState(null, '', '?' + pack());
}
function reset() {
  filter = '';
  query = '';
  page = 0;
  focus = null;
}
function choose(c) {
  zone = c;
  reset();
  if (!canDisplay(metric, c)) metric = 'industryGWh';
  if (against === zone) against = '';
  render();
}
function openTab(next, mode = '') {
  view = next;
  sub = mode || tabsFor()[0] || '';
  reset();
  render();
}
function header() {
  $('#nav').innerHTML =
    `<a href="./?lang=${lang}" class="brand"><img src="mark.svg" alt="">Araba<span>Lur</span></a>
 <div class="navlinks"><a href="mapa.html?lang=${lang}">${ic('map')}${t('Explorar', 'Arakatu')}</a>
 <a href="implantacion.html?lang=${lang}">${ic('compass')}${t('Implantación', 'Kokapena')}</a>
 <a href="atlas.html?lang=${lang}" aria-current="page">${ic('chart-column-big')}${t('Panel', 'Panela')}</a>
 <a href="./?red=1&lang=${lang}">${ic('utility-pole')}${t('Red eléctrica', 'Sare elektrikoa')}</a><a href="./?energia=1&lang=${lang}">${ic('zap')}${t('Energía', 'Energia')}</a></div>
 <div class="right">${'<button class="sources" data-do="sources" aria-label="' + dataLabel + '">' + ic('book-open') + '<span>' + t('Fuentes', 'Iturriak') + '</span></button>'}<div class="langs">${['es', 'eu'].map((c) => button('lang:' + c, c.toUpperCase(), lang === c ? 'on' : '')).join('')}</div>
 <a class="action" href="./?lang=${lang}#proyecto">${ic('briefcase-business')}${t('Mi proyecto','Nire proiektua')}</a><portal-menu></portal-menu></div>`;
  $('footer').innerHTML =
    `<span>ArabaLur · ${t('Visor independiente', 'Bisore independentea')} · ${t('Corte', 'Data')} ${data.date}</span>${button('sources', ic('info') + dataLabel)}`;
}
function render() {
  if (map) {
    map.remove();
    map = null;
  }
  if (view === 'overview') {
    if (!canDisplay(metric, zone)) metric = 'industryGWh';
    if (!canDisplay(metric, against) || against === zone) against = '';
    if (!now().some((r) => r[0] === year)) year = now().at(-1)[0];
  }
  save();
  $('#title').innerHTML =
    `<div><div class="kicker"><i></i>${t('Panel territorial', 'Lurralde-panela')}</div><h1>${heading}</h1></div>
 <div class="actions">${scoped() ? `<label class="zone">${ic('map-pin')}<select id="zone" aria-label="${areasLabel}">${zoneOptions()}</select></label>` : pill(t('Ámbito provincial', 'Lurralde historikoa'))}
 ${sub === 'sales' ? '' : button('export', ic('download') + exportLabel, 'outline')}</div>`;
  $('#tabs').innerHTML = Object.entries(tabs)
    .map(
      ([k, [i, n]]) =>
        `<button data-do="tab:${k}" aria-pressed="${k === view}">${ic(i)}${n}</button>`,
    )
    .join('');
  $('#content').innerHTML =
    (sub
      ? `<div class="segments">${tabsFor()
          .map((k) => button('sub:' + k, tabNames[k], sub === k ? 'on' : ''))
          .join('')}</div>`
      : '') + '<div id="body"></div>';
  if (view === 'overview') overview();
  else if (view === 'prices') market();
  else if (view === 'future') future();
  else if (sub === 'mix') mix();
  else if (sub === 'sectors') sectors();
  else if (sub === 'sales') ranking();
  else directory();
}
function svgLine(rows, other = [], mini = false, color = colors[0]) {
  const values = [...rows, ...other].map((r) => r[1]).filter(Number.isFinite);
  if (!values.length) return '<p>—</p>';
  const w = mini ? 110 : 465,
    h = mini ? 45 : 186,
    margin = mini ? 3 : 12;
  const low = Math.min(...values),
    high = Math.max(...values),
    ext = high - low || 1;
  const x = (y) =>
    margin +
    ((w - margin * 2) * (y - rows[0][0])) / (rows.at(-1)[0] - rows[0][0] || 1);
  const y = (v) => h - margin - ((h - margin * 2) * (v - low)) / ext;
  const color2 = '#cd741d';
  function draw(list, c, fill) {
    let start = true,
      d = '';
    for (const [a, b] of list) {
      if (!Number.isFinite(b)) {
        start = true;
        continue;
      }
      d += (start ? 'M' : 'L') + x(a).toFixed(2) + ' ' + y(b).toFixed(2) + ' ';
      start = false;
    }
    const gid = 'shade' + c.slice(1) + (mini ? 's' : 'b');
    return `${fill && list.every((r) => Number.isFinite(r[1])) ? `<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${c}" stop-opacity=".21"/><stop offset="1" stop-color="${c}" stop-opacity=".01"/></linearGradient></defs><path d="${d}L${w - margin} ${h} L${margin} ${h} Z" fill="url(#${gid})"/>` : ''}
 <path d="${d}" stroke="${c}" stroke-width="${mini ? 2 : 2.8}" stroke-linejoin="round" stroke-linecap="round" fill="none" vector-effect="non-scaling-stroke"/>
 ${list
   .filter(([a, b]) => Number.isFinite(b) && (!mini || a === list.at(-1)[0]))
   .map(
     ([a, b]) =>
       `<circle cx="${x(a)}" cy="${y(b)}" r="${mini ? 2.7 : a === year ? 5 : 3.1}" stroke="${c}" stroke-width="2" fill="${a === year || mini ? c : 'white'}"><title>${a} · ${fmt(b, 2)}</title></circle>`,
   )
   .join('')}`;
  }
  const scale = mini
    ? ''
    : `<div class="axis"><span>${fmt(high, 2)}</span><span>${fmt((high + low) / 2, 2)}</span><span>${fmt(low, 2)}</span></div>`;
  return `<div class="${mini ? 'tiny' : 'graph'}">${scale}<svg class="${mini ? 'spark' : 'line'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${mini ? '' : [0, 0.25, 0.5, 0.75, 1].map((f) => `<path d="M0 ${y(low + ext * f)} H${w}" stroke="#d7e5df" stroke-dasharray="4 4"/>`).join('')}${draw(rows, color, !other.length)}${other.length ? draw(other, color2, false) : ''}</svg></div>`;
}
function stat(k, i) {
  const r = trend(k),
    [date, val] = r.at(-1),
    [prev, base] = r.at(-2);
  return button(
    'metric:' + k,
    `<div class="statlabel"><span>${label(k)}</span><small>${date}</small></div>
 <div class="num">${fmt(val, 2)} <em>${unit(k)}</em></div><div class="delta">${pct(val, base)} <span>vs. ${prev}</span></div>${svgLine(r.slice(-10), [], true, colors[i])}`,
    'stat s' + i + (metric === k ? ' selected' : ''),
  );
}
function overview() {
  const list = now(),
    latest = list.at(-1),
    a = against ? trend(metric, against) : [],
    index = list.findIndex((r) => r[0] === year),
    v = list[index][1];
  const topics = theme.filter((k) => canDisplay(k, zone));
  const compareTo = [
    ['', t('Sin comparación', 'Konparaziorik gabe')],
    ...places().filter(([c]) => c !== zone && canDisplay(metric, c)),
  ];
  const rows = towns
    .filter((a) => codes().includes(a.code))
    .map(({ code, name }) => {
      const z = trend(metric, code);
      return {
        code,
        name,
        value: z[index][1],
        prev: z[index - 1]?.[1],
        parks: data.parks.filter((p) => p.code === code).length,
      };
    })
    .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity));
  const values = rows.map((r) => r.value).filter(Number.isFinite);
  const caption = t('Evolución', 'Bilakaera');
  const key = metric;
  const unitName = unit(key);
  const compareVal = a[index]?.[1];
  const min = Math.min(...values),
    max = Math.max(...values);
  const stats =
    data.districts[zone] && zone !== 'vg'
      ? ['162', 'industryGWh', 'gwh']
      : ['162', 'industryGWh', '19', '2'];
  const tag = t('Municipio', 'Udalerria');
  exportRows = [
    [
      tag,
      ...list.map((r) => r[0]),
      t('Indicador', 'Adierazlea'),
      t('Unidad', 'Unitatea'),
      t('Fuente', 'Iturria'),
    ],
    ...[
      ...new Set([zone, against, ...rows.map((r) => r.code)].filter(Boolean)),
    ].map((c) => [
      zoneName(c),
      ...trend(key, c).map((r) => r[1]),
      label(key),
      unitName,
      method(key),
    ]),
  ];
  $('#body').innerHTML = `<div class="stats">${stats.map(stat).join('')}</div>
 <div class="layout">
 <section class="card mapcard"><div class="bar"><h2>${t('Mapa de Álava', 'Arabako mapa')}</h2>
 ${select(
   'layer',
   [
     ['bounds', areas],
     ['data', label(key)],
     ['parks', tabs.parks[1]],
     ['power', tabNames.plants],
   ],
   layer,
   t('Capa del mapa', 'Maparen geruza'),
 )}</div>
 <div id="atlasMap" aria-label="${heading}"></div>
 <div class="mapkey">${
   layer === 'bounds'
     ? Object.keys(districts)
         .map((c) =>
           button(
             'zone:' + c,
             `<i style="background:${districts[c][2]}"></i>${zoneName(c)}`,
             zone === c ? 'on' : '',
           ),
         )
         .join('')
     : layer === 'data'
       ? `<span>${year} · ${unitName}</span>${values.length ? `<b>${fmt(min, 2)}</b><i class="ramp"></i><b>${fmt(max, 2)}</b>` : ''}<span>${t('Gris sin dato', 'Grisa daturik gabe')}</span>`
       : layer === 'parks'
         ? button(
             'tab:parks',
             activeParks().length +
               ' ' +
               tabs.parks[1] +
               ' ' +
               ic('chevron-right'),
           )
         : button(
             'tab:power',
             t(
               'Solo centrales con posición documentada',
               'Kokapen ezaguna duten zentralak soilik',
             ) + ic('chevron-right'),
           )
 }</div>
 </section>
 <section class="card chartcard"><div class="bar"><h2>${caption}</h2>${select(
   'metric',
   topics.map((k) => [k, label(k)]),
   key,
   t('Indicador', 'Adierazlea'),
 )}</div>
 <div class="chartbody"><div class="reading"><div><span class="seriesname">${esc(zoneName(zone))}</span><b>${fmt(v, 2)} <em>${unitName}</em></b></div>
 ${a.length ? `<div><span class="seriesname other">${esc(zoneName(against))}</span><b>${fmt(compareVal, 2)} <em>${unitName}</em></b></div>` : `<div><small>${index ? 'vs. ' + list[index - 1][0] : ''}</small><b class="change">${pct(v, list[index - 1]?.[1])}</b></div>`}</div>
 <div class="plot"></div>
 <div class="compare"><label for="year">${t('Año', 'Urtea')}</label>${select(
   'year',
   list
     .slice()
     .reverse()
     .map(([y]) => [y, y]),
   year,
   t('Año', 'Urtea'),
 )}<label for="against">${t('Comparar', 'Konparatu')}</label>${select('against', compareTo, against, t('Comparar con', 'Konparatu honekin'))}</div>
 <p class="note">${source(method(key), 'Udalmap ' + keyBySource(key))} · ${explain(key)}</p></div></section>
 </div>
 ${snapshot()}<section class="card panel"><div class="bar"><h2>${municipal} · ${esc(zoneName(zone))}</h2>${button('tab:parks', activeParks().length + ' ' + tabs.parks[1] + ' ' + ic('chevron-right'), 'text')}</div>
 ${table(
   [
     tag,
     areas,
     tabs.parks[1],
     esc(label(key)) + ' · ' + year + ' (' + unitName + ')',
     index ? 'vs. ' + list[index - 1][0] : '—',
   ],
   rows.map((r) => [
     button('zone:' + r.code, esc(r.name), 'text'),
     zoneName(district(r.code)),
     r.parks,
     fmt(r.value, 2),
     pct(r.value, r.prev),
   ]),
 )}
 </section>`;
  const plot = $('.plot');
  const labels = [list[0], [(list[0][0] + latest[0]) / 2], latest].filter(
    ([a]) => Number.isInteger(a),
  );
  plot.innerHTML =
    svgLine(list, a) +
    '<div class="ticks">' +
    labels.map((r) => '<span>' + r[0] + '</span>').join('') +
    '</div>';
  plot.onclick = (e) => {
    const box = plot.querySelector('svg').getBoundingClientRect();
    const target =
      list[0][0] +
      ((latest[0] - list[0][0]) * (e.clientX - box.left)) / box.width;
    year = list.reduce((p, c) =>
      Math.abs(c[0] - target) < Math.abs(p[0] - target) ? c : p,
    )[0];
    render();
  };
  drawMap(rows, min, max);
}
function explain(k) {
  if (k === 'industryGWh' || k === 'gwh')
    return t(
      'GWh estimados con la facturación de Iberdrola por habitante y la población.',
      'GWh-ak estimatzeko, Iberdrolaren biztanleko fakturazioa eta biztanleria erabili dira.',
    );
  if (k === '162')
    return t(
      'Población residente. Las cuadrillas suman sus municipios.',
      'Biztanle egoiliarrak. Kuadrilla bakoitzean udalerriak batu dira.',
    );
  if (k === '19')
    return t(
      'Peso de la industria sobre todos los establecimientos.',
      'Industriaren pisua establezimendu guztietan.',
    );
  if (k === '2')
    return t(
      'Porcentaje del valor añadido bruto generado por la industria.',
      'Industriak sortutako balio erantsi gordinaren ehunekoa.',
    );
  if (['26', '27'].includes(k))
    return t('Por cada mil habitantes.', 'Mila biztanleko.');
  return label(k) + ' · ' + unit(k);
}
function baseMap(el) {
  const m = L.map(el, {
    zoomControl: false,
    zoomSnap: 0.1,
    zoomDelta: 0.6,
    minZoom: 7,
    maxZoom: 17,
    scrollWheelZoom: false,
    attributionControl: false,
    zoomAnimation: false,
    fadeAnimation: false,
  });
  L.tileLayer('base/{x}_{y}.webp', {
    minNativeZoom: 10,
    maxNativeZoom: 10,
    maxZoom: 17,
    noWrap: true,
    bounds: [
      m.unproject([500 * 256, 381 * 256], 10),
      m.unproject([509 * 256, 373 * 256], 10),
    ],
    className: 'relief',
  }).addTo(m);
  L.tileLayer(
    'https://www.ign.es/wmts/ign-base?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=IGNBaseTodo&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&FORMAT=image/png&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}',
    {
      minZoom: 12,
      maxZoom: 17,
      noWrap: true,
      updateWhenIdle: true,
      opacity: 0.85,
    },
  ).addTo(m);
  L.control
    .zoom({
      position: 'topright',
      zoomInTitle: t('Acercar', 'Hurbildu'),
      zoomOutTitle: t('Alejar', 'Urrundu'),
    })
    .addTo(m);
  L.control
    .attribution({ prefix: false })
    .addAttribution(
      'IGN · geoEuskadi · DFA · OpenFreeMap · <a href="https://www.openstreetmap.org/copyright">© OSM</a>',
    )
    .addTo(m);
  return m.setView([42.822, -2.69], 9);
}
function drawMap(rows, min, max) {
  const m = (map = baseMap('atlasMap')),
    bounds = L.latLngBounds([]),
    scope = codes(),
    selected = zone !== '01';
  for (const { code, name } of towns) {
    const d = district(code),
      value = rows.find((r) => r.code === code)?.value;
    const inside = scope.includes(code),
      ratio = max === min ? 0.6 : (value - min) / (max - min);
    const color =
      layer === 'data'
        ? Number.isFinite(value)
          ? `hsl(160,55%,${86 - 61 * ratio}%)`
          : '#b3bdba'
        : districts[d][2];
    const area = L.geoJSON(territory.polygons[code], {
      style: {
        color: inside ? 'white' : '#8ba69f',
        weight: inside ? 1.2 : 0.6,
        fillColor: color,
        fillOpacity: inside
          ? layer === 'parks' || layer === 'power'
            ? 0.24
            : 0.87
          : 0.1,
      },
    }).addTo(m);
    if (inside) bounds.extend(area.getBounds());
    area.bindTooltip(
      `<b>${esc(name)}</b><br>${zoneName(d)}${inside ? '<br>' + year + ' · ' + esc(label(metric)) + ' · ' + fmt(value, 2) + ' ' + unit(metric) : ''}`,
      { sticky: true },
    );
    area.on('click', () => choose(layer === 'bounds' && !selected ? d : code));
    area.on('mouseover', () => area.setStyle({ color: '#173f39', weight: 2 }));
    area.on('mouseout', () =>
      area.setStyle({
        color: inside ? 'white' : '#8ba69f',
        weight: inside ? 1.2 : 0.6,
      }),
    );
  }
  if (layer === 'bounds' && !selected)
    for (const [id, d] of Object.entries(districts)) {
      L.marker([d[3], d[4]], {
        icon: L.divIcon({
          className: 'caption',
          html: `<span>${zoneName(id)}</span>`,
          iconSize: [0, 0],
        }),
        keyboard: false,
        interactive: false,
      }).addTo(m);
    }
  if (layer === 'parks')
    for (const p of activeParks()) {
      const g = L.geoJSON(parks[p.id - 1].geometry, {
        style: { color: '#075a48', fillOpacity: 0.9, weight: 1.6 },
      }).addTo(m);
      L.circleMarker(g.getBounds().getCenter(), {
        color: '#fff',
        weight: 1.2,
        fillColor: '#086b51',
        fillOpacity: 1,
        radius: 5,
      }).addTo(g);
      g.bindTooltip(esc(parkName(p))).on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        showPark(p.id);
      });
    }
  if (layer === 'power')
    for (const p of plantRows()) {
      const pos = geo.points[p.name];
      if (pos)
        L.circleMarker([pos.lat, pos.lon], {
          color: '#fff',
          weight: 1.4,
          radius: 5 + Math.sqrt(p.mw),
          fillColor: '#99491f',
          fillOpacity: 0.95,
        })
          .addTo(m)
          .bindTooltip(esc(p.name) + ' · ' + fmt(p.mw, 3) + ' MW')
          .on('click', () =>
            location.assign(
              './?' +
                new URLSearchParams({
                  industria: 'centrales',
                  q: p.name,
                  lang,
                }),
            ),
          );
    }
  const fit = () => m.fitBounds(bounds, { padding: [16, 18], animate: false });
  fit();
  const home = L.control({ position: 'topleft' });
  home.onAdd = () => {
    const el = L.DomUtil.create('div', 'home');
    el.innerHTML = button(
      'zone:01',
      ic('map') +
        ' ' +
        (selected
          ? all
          : '7 ' + areas.toLowerCase() + ' · 51 ' + municipal.toLowerCase()),
    );
    L.DomEvent.disableClickPropagation(el);
    el.querySelector('button').onclick = (e) => {
      e.stopPropagation();
      choose('01');
    };
    return el;
  };
  home.addTo(m);
  const ro = new ResizeObserver(() => {
    m.invalidateSize();
    fit();
  });
  ro.observe(m.getContainer());
  m.on('unload', () => ro.disconnect());
}
function showDialog(title, html) {
  const d = $('#detail');
  if (detailMap) {
    detailMap.remove();
    detailMap = null;
  }
  d.innerHTML = `<div class="bar"><h2 id="modalTitle">${esc(title)}</h2><button aria-label="${t('Cerrar', 'Itxi')}" data-do="close">${ic('x', 22)}</button></div><div class="inside">${html}</div>`;
  d.setAttribute('aria-labelledby', 'modalTitle');
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function showPark(id) {
  const p = park(id);
  if (!p) return;
  const sites = osm.sites.filter((x) => x.park === id);
  focus = id;
  save();
  showDialog(
    parkName(p),
    `<div class="actions">${button('town:' + p.code, ic('map-pin') + esc(lookup[p.code]) + (p.code === '01059' ? '' : ' · ' + zoneName(district(p.code))), 'text')}
 ${p.offers ? go({ park: p.name }, p.offers + ' ' + t('espacios', 'espazio')) : ''}</div>
 <div id="parkMap"></div><div class="facts">${[
   [t('Contorno', 'Ingurunea'), fmt(p.ha, 2) + ' ha'],
   [t('Empresas', 'Enpresak'), fmt(p.companies)],
   [t('Empleo', 'Enplegua'), fmt(p.jobs)],
   [
     t('Ocupación', 'Okupazioa'),
     p.occupancy == null ? '—' : p.occupancy + ' %',
   ],
 ]
   .map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`)
   .join('')}</div>
 <p class="note">${source(data.sources.parks.url, 'GeoAraba · DFA')} · ${t('Superficie calculada sobre el contorno. Las cifras de empresas, empleo y ocupación no tienen fecha de vigencia confirmada.', 'Azalera ingurunearen arabera kalkulatuta. Enpresa, enplegu eta okupazio datuen indarraldia baieztatu gabe dago.')}</p>
 <h3>${tabNames.sites} · ${sites.length}</h3>
 <p class="note">${t('Referencias de OpenStreetMap dentro del recinto. La cobertura es parcial y una marca puede tener varios puntos.', 'OpenStreetMapeko erreferentziak eremuaren barruan. Estaldura partziala da eta marka batek hainbat puntu izan ditzake.')}</p>
 <div class="siteList">${sites.map((x, i) => button('pin:' + i, `<b>${i + 1}</b> ${esc(x.name)}`) + source('https://www.openstreetmap.org/' + x.osm, 'OSM')).join('')}</div>
 <p class="note">© OpenStreetMap contributors · ODbL 1.0</p>`,
  );
  detailMap = baseMap('parkMap');
  const shape = L.geoJSON(parks[id - 1].geometry, {
    style: { color: '#007856', weight: 2, fillOpacity: 0.18 },
  }).addTo(detailMap);
  detailMap.fitBounds(shape.getBounds(), { padding: [20, 20] });
  const pins = sites.map((x, i) =>
    L.marker([x.y, x.x], {
      icon: L.divIcon({
        className: 'point',
        html: String(i + 1),
        iconSize: [23, 23],
      }),
      title: x.name,
    })
      .bindPopup(esc(x.name))
      .addTo(detailMap),
  );
  document.querySelectorAll('.siteList button').forEach(
    (el, i) =>
      (el.onclick = () => {
        detailMap.setView(pins[i].getLatLng(), 16);
        pins[i].openPopup();
        $('#parkMap').scrollIntoView({ block: 'center' });
      }),
  );
}
function plantRows() {
  return plants.plants
    .filter(
      (p) =>
        zone === '01' ||
        codes().some((c) =>
          lookup[c]
            .split('/')
            .some((s) => p.town.split(/[·/]/).some((v) => fold(s) === fold(v))),
        ),
    )
    .sort((a, b) => b.mw - a.mw);
}
function directory() {
  const isPark = view === 'parks',
    isSites = sub === 'sites',
    isPrtr = sub === 'prtr',
    isPlant = sub === 'plants';
  const name = isPark ? tabs.parks[1] : tabNames[sub];
  const parkList = activeParks(),
    siteList = osm.sites.filter((x) => parkList.some((p) => p.id === x.park));
  const choice = isPlant
    ? Object.entries(tech).filter(([k]) =>
        plants.plants.some((p) => p.tech === k),
      )
    : isPark
      ? [
          ['offers', t('Con oferta', 'Eskaintzarekin')],
          ['names', t('Con establecimientos', 'Establezimenduekin')],
        ]
      : isSites
        ? parkList
            .filter((p) => siteList.some((x) => x.park === p.id))
            .map((p) => [p.id, parkName(p)])
        : isPrtr
          ? ['2024', '2023', '2022'].map((y) => [y, y])
          : [];
  if (!choice.some(([k]) => String(k) === filter))
    filter = isPrtr ? '2024' : '';
  const picker = choice.length
    ? select(
        'filter',
        isPrtr
          ? choice
          : [
              [
                '',
                isSites
                  ? t('Todos los polígonos', 'Industrialde guztiak')
                  : t('Todos', 'Guztiak'),
              ],
              ...choice,
            ],
        filter,
        isPrtr ? t('Año', 'Urtea') : t('Filtrar', 'Iragazi'),
      )
    : '';
  const notes = isPark
    ? t(
        'Recintos de GeoAraba. Las hectáreas se calculan sobre el contorno. El empleo y la ocupación carecen de fecha confirmada. Abre un polígono para ver los establecimientos identificados.',
        'GeoArabako eremuak. Hektareak ingurunearen arabera kalkulatu dira. Enplegua eta okupazioa datarik gabe. Ireki industrialdea bertako establezimenduak ikusteko.',
      )
    : isSites
      ? t(
          'Establecimientos con nombre dentro de los recintos. Incluye industria, servicios y comercio. Cobertura parcial sin comprobación de actividad.',
          'Eremuen barruko izendun establezimenduak. Industria, zerbitzuak eta merkataritza. Estaldura partziala, jarduera egiaztatu gabe.',
        )
      : isPrtr
        ? t(
            'Registro ambiental de complejos, incluidos los históricos. Emisiones al aire en kg/año. Una raya indica que falta el dato. Una empresa puede tener varios registros.',
            'Instalazioen ingurumen-erregistroa, historikoak barne. Aireko isuriak kg/urtean. Marrak daturik eza adierazten du. Enpresa batek hainbat erregistro izan ditzake.',
          )
        : isPlant
          ? t(
              'Selección con potencia neta registral. La cogeneración incluye turbina de gas en Michelin y biogás en Gardelegui. Elgea y Urkilla se comparten con Gipuzkoa. Consulta el detalle de cada fase.',
              'Erregistroko potentzia garbia duten zentral hautatuak. Kogenerazioan gas-turbina dago Michelinen eta biogasa Gardelegin. Elgea eta Urkilla Gipuzkoarekin partekatzen dira.',
            )
          : t(
              'ELECTRA publica la comunidad autónoma. Este filtro usa la referencia 01 de Euskadi, con alta y sin baja registrada. Puede omitir centrales sin código e incluir fases compartidas. Las filas no equivalen a centrales operativas.',
              'ELECTRAk autonomia-erkidegoa dakar. Iragazkiak Euskadiko 01 erreferentziak hartzen ditu, alta eta baja gabe. Koderik gabekoak kanpoan gera daitezke. Faseak ez dira jarduneko zentralen kopurua.',
            );
  const attribution = isPark
    ? source(data.sources.parks.url, 'GeoAraba · DFA · 13/12/2026')
    : isSites
      ? source(
          'https://www.openstreetmap.org/copyright',
          '© OpenStreetMap contributors · ODbL 1.0 · ' + osm.date.slice(0, 10),
        )
      : isPrtr
        ? source(
            'https://prtr-es.miteco.gob.es/informes/descargasEmisiones.aspx',
            'MITECO · PRTR-España',
          ) +
          ' ' +
          source(data.sources['prtr.zip'].url, 'ZIP')
        : source(plants.url, 'MITECO · ELECTRA · ' + plants.date);
  $('#body').innerHTML =
    `<section class="card panel"><div class="bar wrapbar"><h2>${name} <span id="count"></span></h2><div class="actions"><label class="find">${ic('search')}<input type="search" id="search" placeholder="${t('Buscar…', 'Bilatu…')}" aria-label="${t('Buscar', 'Bilatu')}" value="${esc(query)}"></label>${picker}</div></div>
 <p class="note">${attribution} · ${notes}</p><div id="rows"></div></section>`;
  const town = t('Municipio', 'Udalerria'),
    place = t('Polígono', 'Industrialdea'),
    jobs = t('Empleo', 'Enplegua'),
    yr = t('Alta', 'Alta'),
    type = t('Tecnología', 'Teknologia');
  const head = isPark
    ? [
        place,
        town,
        'ha',
        jobs,
        t('Ocupación', 'Okupazioa'),
        t('Puntos OSM', 'OSM puntuak'),
        t('Espacios', 'Espazioak'),
      ]
    : isSites
      ? [
          t('Establecimiento', 'Establezimendua'),
          place,
          town,
          t('Etiqueta OSM', 'OSM etiketa'),
          t('Fuente', 'Iturria'),
        ]
      : isPrtr
        ? [
            t('Complejo', 'Instalazioa'),
            town,
            'PRTR',
            'CNAE',
            'CO₂ · kg',
            'NOₓ · kg',
            'PM10 · kg',
          ]
        : isPlant
          ? [
              t('Central', 'Zentrala'),
              town,
              type,
              'MW',
              t('Año de fase', 'Fasearen urtea'),
              t('Detalle', 'Xehetasunak'),
            ]
          : [
              t('Registro', 'Erregistroa'),
              t('Fase', 'Fasea'),
              yr,
              t('Puesta en servicio', 'Abiaraztea'),
              'kW',
            ];
  const linkPark = (p) => button('park:' + p.id, esc(parkName(p)), 'text');
  const records = isPark
    ? parkList
        .filter((p) =>
          filter === 'offers'
            ? p.offers
            : filter === 'names'
              ? siteList.some((x) => x.park === p.id)
              : true,
        )
        .sort((a, b) => b.ha - a.ha)
        .map((p) => [
          parkName(p),
          lookup[p.code],
          p.ha,
          p.jobs,
          p.occupancy,
          siteList.filter((s) => s.park === p.id).length,
          p.offers,
          p.id,
          p.companies,
        ])
    : isSites
      ? siteList
          .filter((x) => !filter || String(x.park) === filter)
          .sort((a, b) => a.name.localeCompare(b.name, lang))
          .map((x) => [
            x.name,
            parkName(park(x.park)),
            lookup[park(x.park).code],
            x.tag,
            'https://www.openstreetmap.org/' + x.osm,
            x.park,
            x.y,
            x.x,
          ])
      : isPrtr
        ? data.prtr
            .filter((x) => codes().includes(x.code))
            .map((x) => [
              x.name,
              lookup[x.code],
              x.id,
              x.cnae,
              ...['CO2', 'NOx', 'PM10'].map((k) => x.air[filter]?.[k]),
            ])
            .sort((a, b) => (b[4] ?? -1) - (a[4] ?? -1))
        : isPlant
          ? plantRows()
              .filter((x) => !filter || x.tech === filter)
              .map((x) => [
                x.name,
                x.town,
                tech[x.tech],
                x.mw,
                x.year,
                x.ref,
                x.ids.join(' · '),
              ])
          : data.phases.slice().sort((a, b) => b[4] - a[4]);
  const draw = (r) =>
    isPark
      ? [
          linkPark(park(r[7])),
          esc(r[1]),
          fmt(r[2], 2),
          fmt(r[3]),
          r[4] == null ? '—' : r[4] + ' %',
          r[5],
          r[6] ? go({ park: park(r[7]).name }, r[6] + '', 'map-pin') : '0',
        ]
      : isSites
        ? [
            esc(r[0]),
            linkPark(park(r[5])),
            esc(r[2]),
            esc(r[3]),
            source(r[4], 'OSM'),
          ]
        : isPrtr
          ? r.map((x, i) => (i < 4 ? esc(x) || '—' : fmt(x, 2)))
          : isPlant
            ? [
                go({ industria: 'centrales', q: r[0] }, r[0], 'zap'),
                esc(r[1]),
                pill(r[2]),
                fmt(r[3], 4),
                r[4],
                source(r[5], r[6]),
              ]
            : r.map((x, i) => (i === 4 ? fmt(x, 3) : esc(x) || '—'));
  const extras = isPark
    ? ['ID', tabs.firms[1]]
    : isSites
      ? ['ID', 'Lat', 'Lon']
      : isPlant
        ? ['ID']
        : [];
  function results() {
    const q = fold(query);
    visible = records.filter((r) => !q || fold(r.join(' ')).includes(q));
    const link = isPark
      ? data.sources.parks.url
      : isSites
        ? '© OpenStreetMap contributors · ODbL 1.0'
        : isPrtr
          ? data.sources['air' + filter + '.zip'].url
          : plants.url;
    exportRows = [
      [...head, ...extras, t('Procedencia', 'Jatorria')],
      ...visible.map((r) => [...r, link]),
    ];
    $('#count').textContent = fmt(visible.length);
    const size = 20,
      pages = Math.ceil(visible.length / size);
    $('#rows').innerHTML = visible.length
      ? table(head, visible.slice(page * size, (page + 1) * size).map(draw)) +
        `<div class="pagination">${page ? button('prev', ic('chevron-left') + t('Anterior', 'Aurrekoa'), 'outline') : ''}<span>${page + 1} / ${pages}</span>${page + 1 < pages ? button('next', t('Siguiente', 'Hurrengoa') + ic('chevron-right'), 'outline') : ''}</div>`
      : `<p class="empty">${t('Sin registros para esta selección.', 'Ez dago hautaketa honetarako erregistrorik.')} ${button('zone:01', t('Quitar filtros', 'Kendu iragazkiak'), 'text')}</p>`;
    save();
  }
  $('#search').oninput = (e) => {
    query = e.target.value.slice(0, 120);
    page = 0;
    results();
  };
  results();
}
function sectorTotals() {
  const d = data.census;
  return [2, 3].map((i) => d.industry.reduce((sum, r) => sum + (r[i] ?? 0), 0));
}
function snapshot() {
  if (zone !== '01') return '';
  const [n, jobs] = sectorTotals();
  return `<section class="card call census"><div><h2>${t('Industria y energía', 'Industria eta energia')} · 2026</h2><p class="note">Eustat · DIRAE · 01/01/2026</p></div>
 <div><b>${fmt(n)}</b><span>${tabNames.sites}</span></div>
 <div><b>${fmt(jobs)}</b><span>${t('Personas empleadas', 'Pertsona enplegatuak')}</span></div>
 <div><b>${fmt((100 * jobs) / data.census.total[1])} %</b><span>${t('Del empleo total', 'Enplegu osoaren gainean')}</span></div>
 ${button('sectors', t('Ver por rama', 'Adarrak ikusi') + ic('chevron-right'), 'outline')}</section>`;
}
function sectors() {
  const d = data.census,
    [n, jobs] = sectorTotals(),
    url = data.sources.d5835.url,
    local = data.sources.dir2.url;
  const industry = t('Industria y energía', 'Industria eta energia');
  const titles = [
    t('Rama', 'Adarra'),
    tabNames.sites,
    t('Personas empleadas', 'Pertsona enplegatuak'),
    t('Peso en el empleo industrial', 'Industriako enpleguaren pisua'),
  ];
  const rows = d.industry
    .slice()
    .sort((a, b) => (b[3] ?? -1) - (a[3] ?? -1))
    .map((r) => [
      r[+eu],
      r[2],
      r[3],
      r[3] === null ? null : (100 * r[3]) / jobs,
    ]);
  const localRows = d.towns.map(([c, n, j, total, totalJobs]) => [
    lookup[c],
    n,
    j,
    total,
    totalJobs,
  ]);
  exportRows = [
    [t('Ámbito', 'Eremua'), ...titles.slice(0, 3), '%', 'URL'],
    ...rows.map((r) => ['Álava', ...r, url]),
    ...localRows.map(([name, count, people]) => [
      name,
      industry,
      count,
      people,
      null,
      local,
    ]),
  ];
  $('#body').innerHTML =
    `<section class="card panel"><div class="bar"><h2>${industry} · ${fmt(n)} ${tabNames.sites.toLowerCase()} · ${fmt(jobs)} ${titles[2].toLowerCase()}</h2>${source(url, 'Eustat · DIRAE')}</div>
 <p class="note">${t('Álava, 1 de enero de 2026. La agrupación incluye saneamiento. Las cifras se refieren a establecimientos y personas empleadas, con independencia de la sede de la sociedad.', 'Araba, 2026ko urtarrilaren 1a. Saneamendua barne. Establezimenduen eta enplegatuen datuak dira, sozietatearen egoitza edozein dela ere.')}</p>
 ${table(
   titles,
   rows.map(([name, sites, j, p]) => [
     esc(name),
     fmt(sites),
     fmt(j),
     p === null
       ? '—'
       : `<div class="track"><i style="width:${p}%"></i><b>${fmt(p, 2)} %</b></div>`,
   ]),
 )}</section>
 <section class="card panel"><div class="bar"><h2>${t('Municipios con más de 10.000 habitantes', '10.000 biztanletik gorako udalerriak')}</h2>${source(local, 'Eustat · 01/01/2026')}</div>
 ${table(
   [
     municipal,
     t('Centros industriales', 'Industria-zentroak'),
     t('Empleo industrial', 'Industria-enplegua'),
     t('Centros de todos los sectores', 'Sektore guztietako zentroak'),
     t('Empleo total', 'Enplegua guztira'),
   ],
   localRows.map(([name, ...r]) => [esc(name), ...r.map((v) => fmt(v))]),
 )}</section>`;
}

function ranking() {
  $('#body').innerHTML =
    `<section class="card panel"><div class="bar"><h2>${tabNames.sales} · 2025</h2>${source(salesURL, 'elEconomista · INFORMA')}</div>
 <p class="note">${t('Sociedades del ranking provincial de todos los sectores. Las ventas de la sociedad pueden abarcar otras ubicaciones. Las fábricas con sede social fuera de Álava pueden quedar excluidas.', 'Lurraldeko sektore guztietako sozietateak. Salmentek beste kokalekuak ere har ditzakete. Egoitza Arabatik kanpo duten lantegiak kanpoan gera daitezke.')}</p>
 ${table(
   [
     '#',
     t('Sociedad', 'Sozietatea'),
     'CNAE',
     t('Ventas', 'Salmentak') + ' · €',
   ],
   sales.map(([name, value, cnae], i) => [
     i + 1,
     esc(name),
     cnae,
     `<div class="track"><i style="width:${(value / sales[0][1]) * 100}%"></i><b>${fmt(value)}</b></div>`,
   ]),
 )}</section>`;
}
function comparePlot(title, first, second, n1, n2) {
  return `<section class="card panel"><div class="bar"><h2>${title}</h2></div>
 <div class="reading">${[
   [n1, first],
   [n2, second],
 ]
   .map(
     ([n, s], i) =>
       `<div><span class="seriesname ${i ? 'other' : ''}">${n} · ${s.at(-1)[0]}</span><b>${fmt(s.at(-1)[1], 2)}</b></div>`,
   )
   .join('')}</div>
 ${svgLine(first, second)}<div class="ticks"><span>${first[0][0]}</span><span>${first.at(-1)[0]}</span></div></section>`;
}
function market() {
  const n1 = 'Álava',
    n2 = 'Vitoria-Gasteiz',
    idx = data.market;
  const values = (code, k) =>
    Object.entries(idx[code]).map(([a, r]) => [Number(a), r[k]]);
  const years = Object.keys(idx['01']).map(Number).reverse();
  const price = t('Naves · €/m² construido', 'Pabiloiak · €/m² eraikia'),
    sold = t('Compraventas de naves', 'Pabiloien salerosketak'),
    ref = refs['JUNDIZ-S6'];
  const cols = [
    t('Año', 'Urtea'),
    t('Zona', 'Eremua'),
    t('Operaciones', 'Eragiketak'),
    '€/m²',
    t('Precio medio · €', 'Batez besteko prezioa · €'),
  ];
  const rows = years.flatMap((y) =>
    ['01', '01059'].map((c) => {
      const [n, total, m] = idx[c][y];
      return [y, c === '01' ? n1 : n2, n, m, total];
    }),
  );
  const from = data.sources['otros_inmuebles_2025T4.xlsx'].url;
  exportRows = [[...cols, 'URL'], ...rows.map((r) => [...r, from])];
  $('#body').innerHTML =
    `<div class="layout equal">${comparePlot(price, values('01', 2), values('01059', 2), n1, n2)}${comparePlot(sold, values('01', 0), values('01059', 0), n1, n2)}</div>
 <section class="card call"><div><h2>${t('Suelo de Júndiz', 'Jundizko lurzorua')} · ${ref.year}</h2><p class="note">${esc(ref[lang])} ${source(ref.url, 'GILSA')}</p></div><b>${fmt(ref.min, 2)} €/m²</b></section>
 <section class="card panel"><div class="bar"><h2>${t('Naves industriales', 'Industria-pabiloiak')}</h2>${source(from, 'ECVI · T3.1–3 · XLSX')}</div><p class="note">${t('Gobierno Vasco. Datos interanuales del cuarto trimestre. El total de Álava incluye la capital. Los puntos omitidos carecen de precio publicado. Las ventas de naves incluyen la construcción.', 'Eusko Jaurlaritza. Laugarren hiruhilekoko urte arteko datuak. Arabako guztizkoak hiriburua hartzen du. Hutsuneek prezio argitaraturik eza adierazten dute. Pabiloien prezioak eraikina hartzen du.')}</p>
 ${table(
   cols,
   rows.map((r) => r.map((v, i) => (i > 1 ? fmt(v, 2) : v))),
 )}</section>`;
}
function mix() {
  const keys = ['wind', 'hydro', 'solar', 'chp', 'fuel'];
  const rows = gen.years.map((r) => [
    r.year,
    ...keys.map((k) => r.net[k]),
    r.net.total,
  ]);
  const cols = [
    t('Año', 'Urtea'),
    ...keys.map((k) => tech[k]),
    t('Total', 'Guztira'),
  ];
  exportRows = [
    [...cols.map((c, i) => (i ? c + ' (GWh)' : c)), 'URL'],
    ...rows.map((r, i) => [...r, gen.years[i].url]),
  ];
  const last = rows.at(-1);
  $('#body').innerHTML =
    `<section class="card panel"><div class="bar"><h2>${t('Generación neta en Álava', 'Arabako sorkuntza garbia')} · ${last[0]}</h2>${go({ industria: 'balance' }, t('Balance eléctrico', 'Balantze elektrikoa'), 'zap')}</div>
 <div class="heroNum">${fmt(last.at(-1), 2)} <em>GWh</em></div><div class="mix">${keys.map((k, i) => `<div><span>${tech[k]}</span><div class="meter"><i style="width:${(100 * last[i + 1]) / last.at(-1)}%"></i></div><b>${fmt((100 * last[i + 1]) / last.at(-1))} %</b></div>`).join('')}</div>
 <p class="note">${t('MITECO · Estadística provincial independiente del catálogo de centrales. Valores en GWh.', 'MITECO · Zentralen katalogotik bereizitako lurralde-estatistika. GWh-tan.')} ${gen.years.map((r) => source(r.url, r.year)).join(' · ')}</p>
 ${table(
   cols,
   rows.map((r) => r.map((x, i) => (i ? fmt(x, 2) : x))),
 )}</section>`;
}
function future() {
  const proj = Object.entries(data.projection).map(([y, v]) => [Number(y), v]),
    last = proj.at(-1);
  const status = {
    planning: t('Planificación', 'Plangintza'),
    processing: t('Tramitación', 'Izapidetzea'),
    authorized: t('Autorización', 'Baimena'),
  };
  const ordered = plans.slice().sort((a, b) => b.date.localeCompare(a.date));
  const upcoming = t('Hitos y proyectos', 'Mugarriak eta proiektuak');
  const rows = [
    ...milestones.map((r) => [
      r[0],
      r[1],
      r[3 + Number(eu)],
      r[2],
      r[5 + Number(eu)],
      r[7],
    ]),
    ...ordered.map((p) => [
      p.year,
      p.date,
      eu ? p.eu : p.title,
      status[p.status],
      eu ? p.summaryEu : p.summary,
      p.url,
    ]),
  ];
  exportRows = [
    [
      t('Horizonte', 'Epea'),
      t('Documento', 'Dokumentua'),
      t('Proyecto', 'Proiektua'),
      t('Dato o fase', 'Datua edo fasea'),
      t('Detalle', 'Xehetasunak'),
      'URL',
    ],
    ...rows,
    ...proj.map(([y, v]) => [
      y,
      'Eustat',
      t('Población proyectada', 'Biztanleria-proiekzioa'),
      v,
      'hab.',
      data.sources.proj.url,
    ]),
  ];
  $('#body').innerHTML = `<div class="layout equal">
 <section class="card panel"><div class="bar"><h2>${t('Población proyectada', 'Biztanleria-proiekzioa')}</h2>${source(data.sources.proj.url, 'Eustat')}</div><div class="heroNum">${fmt(last[1])} <em>· ${last[0]}</em></div>
 <div class="steps">${proj.map(([y, n]) => `<div><b>${fmt(n / 1000)}</b><i style="height:${28 + 3 * (n / 1000 - 340)}px"></i>${y}</div>`).join('')}</div>
 <p class="note">${t('Miles de habitantes. Proyección oficial 2026–2045, redondeada al millar.', 'Milaka biztanle. 2026–2045eko proiekzio ofiziala, milakora biribildua.')}</p></section>
 <section class="card panel scenario"><div class="bar"><h2>${t('Escenario eléctrico industrial', 'Industriako elektrizitate-agertokia')}</h2>${pill(t('Simulación', 'Simulazioa'))}</div>
 <div class="heroNum" id="sim" aria-live="polite"></div><label for="rate">${t('Variación anual', 'Urteko aldaketa')} <strong id="percent"></strong></label><input id="rate" type="range" min="-5" max="5" step=".25" value="0">
 <p class="note">${t('Base provincial de 2024 × (1 + tasa)⁶. Elige una hipótesis para 2030. Este cálculo no predice el consumo ni la capacidad de red.', '2024ko Arabako oinarria × (1 + tasa)⁶. Aukeratu 2030erako hipotesia. Kalkuluak ez du kontsumoa edo sarearen gaitasuna iragartzen.')} ${source(bal.sources.industry, 'Udalmap 161')}</p>
 ${go({ red: 1 }, t('Consultar la red', 'Sarea kontsultatu'), 'utility-pole')}</section></div>
 <h2 class="sectiontitle">${upcoming}</h2>
 <div class="cards">${milestones.map(([when, date, num, es, ba, desc, descEU, url]) => `<article class="card"><small>${when}</small><b>${num}</b><h3>${t(es, ba)}</h3><p>${t(desc, descEU)}</p>${source(url, date)}</article>`).join('')}</div>
 <section class="card panel"><div class="bar"><h2>${t('Actuaciones eléctricas', 'Jarduketa elektrikoak')} · ${ordered.length}</h2>${go({ industria: 'planes' }, t('Ver expedientes', 'Espedienteak ikusi'), 'list')}</div>
 <p class="note">${t('Fase según el documento enlazado. La fecha de un hito puede cambiar. Un proyecto autorizado puede seguir pendiente de ejecución.', 'Fasea estekatutako dokumentuaren araberakoa da. Data alda daiteke eta baimendutako proiektua gauzatzeke egon daiteke.')}</p>
 ${table(
   [
     upcoming,
     t('Fase', 'Fasea'),
     t('Primer hito', 'Lehen mugarria'),
     t('Documento', 'Dokumentua'),
   ],
   ordered.map((p) => [
     esc(eu ? p.eu : p.title),
     pill(status[p.status]),
     p.year || '—',
     source(p.url, p.date),
   ]),
 )}</section>`;
  const rate = $('#rate');
  rate.oninput = () => {
    const r = Number(rate.value);
    $('#percent').textContent = fmt(r, 2) + ' %';
    $('#sim').innerHTML =
      fmt(
        trend('industryGWh', '01').find((a) => a[0] === 2024)[1] *
          (1 + r / 100) ** 6,
      ) + ' <em>GWh · 2030</em>';
  };
  rate.oninput();
}
function sources() {
  showDialog(
    dataLabel,
    `<p>${t('Cada indicador conserva su periodo. Una raya corresponde a un dato sin publicar o no disponible. Las variaciones comparan las dos observaciones indicadas.', 'Adierazle bakoitzak bere aldia du. Marrak daturik eza adierazten du. Aldaketek adierazitako bi behaketak alderatzen dituzte.')}</p>
 <h3>Udalmap · ${t('Gobierno Vasco', 'Eusko Jaurlaritza')}</h3>
 ${table(
   [t('Indicador', 'Adierazlea'), t('Periodo', 'Aldia')],
   theme.map((k) => {
     const r = trend(k, '01');
     return [
       source(method(k), keyBySource(k) + ' · ' + label(k)),
       r[0][0] + ' – ' + r.at(-1)[0],
     ];
   }),
 )}
 <p>${t('Se suman población y GWh municipales por cuadrilla. Las tasas se muestran donde existe el indicador. La energía facturada por Iberdrola se estima multiplicando los kWh por habitante por la población. Las estimaciones municipales pueden no sumar el dato provincial. La serie industrial 161 puede no coincidir con la resta de 159 y 160.', 'Kuadrilletan udalerrietako biztanleria eta GWh-ak batzen dira. Tasak adierazlea dagoenean soilik ageri dira. Iberdrolak fakturatutako energia biztanleko kWh-ak eta biztanleria biderkatuta lortzen da. Udaletako estimazioen batura eta lurraldeko balioa desberdinak izan daitezke. 161 seriea eta 159 eta 160ren arteko aldea desberdinak izan daitezke.')}</p>
 <h3>${t('Territorio y actividad', 'Lurraldea eta jarduera')}</h3>
 <p>${source(data.sources.districts.url, 'BOTHA · 125')} · ${source(territory.mapSource.url, 'geoEuskadi')} · ${source(data.sources.parks.url, 'GeoAraba')} · Arabako Foru Aldundia / Diputación Foral de Álava · CC BY 4.0. ${t('Límites simplificados sin terrenos comunales independientes. Se excluye Las Cañas en Logroño y se conserva el centro logístico sin duplicar la envolvente del aeropuerto.', 'Mugak sinplifikatuta daude, herri-lur independenteak kenduta. Logroñoko Las Cañas baztertu da eta Forondako logistika-zentroa behin zenbatu da.')}</p>
 <p>${source('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors')} · OpenFreeMap · OpenMapTiles · Mapzen. ${source('atlas/osm.json', 'OSM · ODbL 1.0')} · ${source(osm.url, 'Geofabrik')}. ${t('Puntos y edificios con nombre dentro de un único polígono. Las etiquetas pueden estar desactualizadas. Los recuentos de fuentes distintas se solapan.', 'Industrialde bakar batean izena duten puntuak eta eraikinak. Etiketak zaharkituta egon daitezke. Iturriek elementu berdinak izan ditzakete.')}</p>
 <p>${source('https://prtr-es.miteco.gob.es/informes/descargas.aspx', 'PRTR-España · MITECO')} · ${source('https://prtr-es.miteco.gob.es/informes/descargasEmisiones.aspx', t('Emisiones', 'Isuriak'))} · ${source(plants.url, 'ELECTRA')} · ${source(salesURL, 'INFORMA · elEconomista')} · ${source(data.sources['otros_inmuebles_2025T4.xlsx'].url, 'ECVI')} · ${source(data.sources.proj.url, 'Eustat')}</p>
 <p>${t('Los registros administrativos no acreditan actividad actual, disponibilidad de suelo ni acceso a red. Las tablas de proyectos enlazan cada documento.', 'Erregistroek ez dute egungo jarduera, lurzoruaren eskuragarritasuna edo sareko sarbidea egiaztatzen. Proiektu bakoitzak bere dokumentuaren esteka du.')}</p>`,
  );
}
function download() {
  const url = URL.createObjectURL(
    new Blob([csv(exportRows)], { type: 'text/csv;charset=utf-8' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download =
    'ArabaLur-' +
    (sub || view) +
    '-' +
    (scoped() ? zone : '01') +
    (view === 'overview' ? '-' + metric : sub === 'prtr' ? '-' + filter : '') +
    '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function events() {
  $('#detail').onclose = () => {
    if (detailMap) {
      detailMap.remove();
      detailMap = null;
    }
    focus = null;
    save();
  };
  document.addEventListener('change', (e) => {
    const id = e.target.id,
      v = e.target.value;
    if (id === 'zone') return choose(v);
    if (id === 'metric') {
      metric = v;
      year = now().at(-1)[0];
      layer = 'data';
    } else if (id === 'layer') layer = v;
    else if (id === 'against') against = v;
    else if (id === 'year') year = Number(v);
    else if (id === 'filter') {
      filter = v;
      page = 0;
    } else return;
    render();
    $('#' + id)?.focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-do]');
    if (!el) return;
    const [action, v] = el.dataset.do.split(':');
    if (action === 'lang') {
      try {
        localStorage.setItem('arlr-lang', JSON.stringify(v));
      } catch {}
      const arg = pack();
      arg.set('lang', v);
      location.assign('?' + arg);
      return;
    }
    if (action === 'tab') openTab(v);
    if (action === 'sub') openTab(view, v);
    if (action === 'sectors') {
      openTab('firms', 'sectors');
      window.scrollTo(0, 0);
    }
    if (action === 'sources') sources();
    if (action === 'export') download();
    if (action === 'close') $('#detail').close();
    if (action === 'park') showPark(Number(v));
    if (action === 'town') {
      $('#detail').close();
      view = 'overview';
      sub = '';
      layer = 'data';
      choose(v);
      window.scrollTo(0, 0);
    }
    if (action === 'zone') {
      const fromTable = !!el.closest('table');
      choose(v);
      if (fromTable) window.scrollTo(0, 0);
    }
    if (action === 'metric') {
      metric = v;
      layer = 'data';
      year = now().at(-1)[0];
      render();
    }
    if (['prev', 'next'].includes(action)) {
      page += action === 'next' ? 1 : -1;
      render();
      $('#tabs').scrollIntoView();
    }
  });
}
async function start() {
  const paths = [
    'atlas/data',
    'geo/balance',
    'observatorio/territory',
    'atlas/osm',
    'geo/parks',
    'geo/plants',
    'geo/generation-locations',
    'geo/generation',
    'geo/refs',
    'geo/plans',
  ];
  [data, bal, territory, osm, parks, plants, geo, gen, refs, plans] =
    await Promise.all(
      paths.map(async (p) => {
        const r = await fetch(p + '.json');
        if (!r.ok) throw Error(p);
        return r.json();
      }),
    );
  parks = parks.features;
  towns = bal.areas.slice(1);
  lookup = Object.fromEntries(towns.map((a) => [a.code, a.name]));
  const get = (k, keys, d) =>
    keys.includes(params.get(k)) ? params.get(k) : d;
  view = get('view', Object.keys(tabs), 'overview');
  sub = get('sub', tabsFor(), tabsFor()[0] || '');
  zone = get(
    'zone',
    places().map((x) => x[0]),
    '01',
  );
  against = get(
    'against',
    places().map((x) => x[0]),
    '',
  );
  metric = get('metric', theme, '162');
  year = Number(params.get('year'));
  layer = get('layer', ['bounds', 'data', 'parks', 'power'], 'bounds');
  filter = params.get('filter') || '';
  query = (params.get('q') || '').slice(0, 120);
  const id = Number(params.get('park'));
  header();
  events();
  render();
  if (Number.isInteger(id) && id >= 1 && id <= 99) showPark(id);
}
start().catch((e) => {
  console.error(e);
  $('#content').innerHTML =
    `<p role="alert">${t('No se han podido cargar los datos.', 'Ezin izan dira datuak kargatu.')} <a href="">${t('Reintentar', 'Saiatu berriro')}</a></p>`;
});

import {
  clean,
  budget,
  timeline,
  rowsFrom,
  fold,
  assess,
  distance,
  editionEvents,
} from './model.mjs';
import { seriesInfo, csv } from '../atlas/core.mjs';

import { health, healthKeys, testFit, dimensions, propose, approach } from './planning.mjs';
const $ = (q) => document.querySelector(q);
const read = (k, fallback, local = false) => {
  try {
    return (
      JSON.parse((local ? localStorage : sessionStorage).getItem('arlr-' + k)) ?? fallback
    );
  } catch {
    return fallback;
  }
};
const store = (k, value, local = false) => {
  try {
    (local ? localStorage : sessionStorage).setItem('arlr-' + k, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
const lang =
  (new URLSearchParams(location.search).get('lang') || read('lang', 'es', true)) === 'eu'
    ? 'eu'
    : 'es';
document.documentElement.lang = lang;
const t = (es, eu) => (lang === 'eu' ? eu : es);
const esc = (s) =>
  String(s ?? '').replace(
    /[<>"'&]/g,
    (k) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[k],
  );
const ic = (k, n = 20) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${glyphs[k]}</svg>`;
const arrow =
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
const fmt = (n, d = 0) =>
  Number.isFinite(n)
    ? n.toLocaleString(lang === 'eu' ? 'eu-ES' : 'es-ES', {
        useGrouping: 'always',
        maximumFractionDigits: d,
      })
    : '—';
const money = (n) => (Number.isFinite(n) ? fmt(n) + ' €' : '—');
const cents = (n) =>
  Number.isFinite(n) ? n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' }) : '—';
const pending = t('Por confirmar', 'Egiaztatzeko'),
  missing = t('Sin dato', 'Daturik ez');
const link = (href, label, i = '', cls = 'btn') =>
  `<a class="${cls}" href="${esc(href)}">${i ? ic(i) : ''}${label}</a>`;
const btn = (a, label, i = '', cls = 'btn') =>
  `<button type="button" class="${cls}" data-action="${esc(a)}">${i ? ic(i) : ''}${label}</button>`;
const ext = (url, label) =>
  /^https?:\/\//i.test(url)
    ? `<a class="out" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}${ic('external-link', 15)}</a>`
    : missing;
const map = (opt = {}) => 'mapa.html?' + new URLSearchParams({ lang, ...opt });
const atlas = (view = 'overview', zone = '01') =>
  'atlas.html?' + new URLSearchParams({ lang, view, zone });
const cases = 'implantacion.html?lang=' + lang;
const logo = `<a href="#inicio" class="brand"><img src="mark.svg" width="37" height="37" alt=""><b>Araba<span>Lur</span></b></a>`;
const mainLinks = {
  inicio: t('Inicio', 'Hasiera'),
  espacios: t('Espacios', 'Espazioak'),
  territorio: t('Territorio', 'Lurraldea'),
  costes: t('Costes y financiación', 'Kostuak eta finantzaketa'),
  tramites: t('Trámites', 'Izapideak'),
};
const titles = {
  ...mainLinks,
  entorno: t('Entorno y Catastro', 'Ingurunea eta katastroa'),
  estudio: t('Implantación 3D', '3D kokapena'),
  solvencia: t('Evaluar solvencia', 'Kaudimena aztertu'),
  proyecto: t('Mi proyecto', 'Nire proiektua'),
  ficha: t('Ficha del espacio', 'Espazioaren fitxa'),
  comparar: t('Comparar', 'Konparatu'),
  bancos: t('Financiación bancaria', 'Banku-finantzaketa'),
  ayudas: t('Ayudas e impuestos', 'Laguntzak eta zergak'),
  informe: t('Mi informe', 'Nire txostena'),
  guardados: t('Guardados', 'Gordeak'),
  fuentes: t('Fuentes y cambios', 'Iturriak eta aldaketak'),
  energia: t('Energía y suministros', 'Energia eta hornidurak'),
};
const projectTypes = {
  any: t('Otra actividad', 'Beste jarduera bat'),
  log: t('Logística', 'Logistika'),
  industry: t('Industria', 'Industria'),
  food: t('Agroalimentación', 'Nekazaritzako elikagaiak'),
  services: t('Servicios', 'Zerbitzuak'),
};
const types = {
  all: t('Todos los tipos', 'Mota guztiak'),
  0: t('Parcela', 'Lursaila'),
  1: t('Pabellón', 'Pabiloia'),
  2: t('Oficina', 'Bulegoa'),
};
const nodes = {
  none: t('Sin preferencia', 'Lehentasunik ez'),
  0: t('Puerto seco de Arasur', 'Arasurko portu lehorra'),
  1: t('Terminal ferroviaria de Júndiz', 'Jundizko tren-terminala'),
  2: t('Aeropuerto de Vitoria · Foronda', 'Gasteizko aireportua · Foronda'),
  3: 'Mercedes-Benz',
  4: 'Michelin',
};
let p = clean(read('plan', {})),
  d,
  rows = [],
  places = {},
  route,
  id,
  page = 1,
  q = '',
  mode = 'good',
  sort = 'match',
  zone = '01',
  compareZone = '',
  confirmations,
  marks,
  chosen;
const loadLists = () => {
  const keys = (k) => {
    const a = read(k, [], true);
    return Array.isArray(a)
      ? [...new Set(a)].filter((k) => rows.some((r) => r.code === k))
      : [];
  };
  confirmations = read('confirm-v3', {}, true);
  marks = keys('saved');
  chosen = keys('cmp').slice(0, 4);
};
const find = (code) => rows.find((a) => a.code === code);
const persist = () => {
  if (!store('plan', p))
    message(
      t(
        'Solo se conserva mientras tengas esta página abierta.',
        'Orria irekita dagoen bitartean bakarrik gordeko da.',
      ),
    );
};
let timeout;
function message(s) {
  clearTimeout(timeout);
  $('#toast').textContent = s;
  timeout = setTimeout(() => ($('#toast').textContent = ''), 3600);
}
const slug = (a) => '#ficha/' + encodeURIComponent(a.code);
const note = (s, warn = false) =>
  `<div class="note${warn ? ' warn' : ''}">${ic(warn ? 'triangle-alert' : 'info', 19)}<div>${s}</div></div>`;
const row = (k, v) => `<div class="pair"><span>${k}</span><b>${v}</b></div>`;
const stat = (k, v, detail = '') =>
  `<div class="stat"><span>${k}</span><strong>${v}</strong>${detail ? `<small>${detail}</small>` : ''}</div>`;
const panel = (title, body, i = '') =>
  `<section class="panel"><h2>${i ? ic(i, 23) : ''}${title}</h2>${body}</section>`;
const foldout = (title, body, open = false) =>
  `<details${open ? ' open' : ''}><summary>${title}</summary><div>${body}</div></details>`;
const info = (title, sub, extra = '') =>
  `<div class="pagehead"><div><div class="crumb">${link('#inicio', mainLinks.inicio, '', '')}${ic('chevron-right', 14)}${titles[route]}</div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${extra}</div></div>`;
const option = (items, v) =>
  Object.entries(items)
    .map(
      ([k, label]) =>
        `<option value="${esc(k)}" ${String(v) === k ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('');
const select = (key, label, items, val = p[key], other = false) =>
  `<label>${label}<select ${other ? 'id' : 'data-field'}="${key}">${option(items, val)}</select></label>`;
const field = (key, label, unit = '', max = 1e12, step = 'any', min = 0) =>
  `<label>${label}<span class="input"><input type="number" inputmode="${step === 1 ? 'numeric' : 'decimal'}" data-field="${key}" min="${min}" max="${max}" step="${step}" placeholder="—" value="${esc(p[key])}" ${min > 0 ? 'required' : ''}>${unit ? `<span>${unit}</span>` : ''}</span></label>`;
const txt = (key, label, placeholder = '', type = 'text') =>
  `<label>${label}<input type="${type}" maxlength="100" placeholder="${esc(placeholder)}" data-field="${key}" value="${esc(p[key])}"></label>`;
const tick = (key, label) =>
  `<label class="tick"><input type="checkbox" data-field="${key}" ${p[key] ? 'checked' : ''}>${label}</label>`;
const fields = (...s) => `<div class="fields">${s.join('')}</div>`;
const guide = t('Ejemplos de implantación', 'Kokapen-adibideak');
const tools = () => [
  ['#entorno', titles.entorno, 'map-pinned'],
  ['#estudio', titles.estudio, 'box'],
  ['#solvencia', titles.solvencia, 'scale'],
  [map(), t('Mapa de espacios', 'Espazioen mapa'), 'map'],
  [cases, guide, 'compass'],
  [atlas(), t('Atlas municipal', 'Udal-atlasa'), 'layers'],
  [atlas('parks'), t('Polígonos', 'Industrialdeak'), 'factory'],
  [atlas('firms'), t('Empresas y sectores', 'Enpresak eta sektoreak'), 'building-2'],
  [atlas('prices'), t('Precios históricos', 'Prezio historikoak'), 'badge-euro'],
  [atlas('future'), t('Futuro de Álava', 'Arabaren etorkizuna'), 'chart-area'],
  ['#energia', titles.energia, 'zap'],
  [map({ red: 1 }), t('Red eléctrica', 'Sare elektrikoa'), 'utility-pole'],
  [map({ energia: 1 }), t('Simular consumos', 'Kontsumoak simulatu'), 'calculator'],
  [
    map({
      study: 1,
      portal: 1,
      ...(p.town ? { city: rows.find((a) => a.town === p.town)?.city || '' } : {}),
    }),
    t('Estudio técnico', 'Azterketa teknikoa'),
    'ruler',
  ],
  ['#fuentes', titles.fuentes, 'history'],
];
function header() {
  const active =
    {
      estudio: 'espacios',
      entorno: 'territorio',
      solvencia: 'costes',
      ficha: 'espacios',
      comparar: 'espacios',
      guardados: 'espacios',
      ayudas: 'costes',
      bancos: 'costes',
      energia: 'territorio',
    }[route] || route;
  const item = (k) =>
    `<a ${active === k ? 'aria-current="page"' : ''} href="#${k}">${mainLinks[k]}</a>`;

  $('#banner').innerHTML =
    `<div class="wrap bar">${logo}<nav aria-label="${t('Principal', 'Nagusia')}">${Object.keys(mainLinks).map(item).join('')}</nav>
  <div class="actions"><a href="#guardados" class="bookmark" aria-label="${titles.guardados} · ${marks.length}" title="${titles.guardados}">${ic('bookmark', 21)}${marks.length ? `<b>${marks.length}</b>` : ''}</a>
  <button class="language" data-action="lang" aria-label="${t('Euskara', 'Castellano')}">${lang.toUpperCase()} ${ic('chevron-down', 14)}</button>
  ${link('#proyecto', titles.proyecto, 'briefcase-business', 'btn dark')}<button id="toggle" aria-expanded="false" aria-controls="mobile" data-action="menu" aria-label="${t('Menú', 'Menua')}"><svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></div></div>
  <div id="mobile" hidden>${Object.keys(mainLinks).map(item).join('')}${tools()
    .slice(0, 3)
    .map(([h, l, i]) => link(h, l, i, ''))
    .join(
      '',
    )}${link('#bancos', titles.bancos, 'badge-euro', '')}${link('#guardados', titles.guardados + ' · ' + marks.length, 'bookmark', '')}${link(map(), t('Mapa', 'Mapa'), 'map', '')}</div>
  <div id="language" hidden><a data-lang="es" href="?lang=es${esc(location.hash)}">Castellano</a><a data-lang="eu" href="?lang=eu${esc(location.hash)}">Euskara</a></div>`;
}
function footer() {
  $('#footer').innerHTML =
    `<div class="wrap"><div class="foot-top">${logo}<span>${t('Portal independiente para empresas en Álava', 'Arabako enpresentzako atari independentea')}</span></div><div class="toolbox">${tools()
      .map(([url, name, i]) => link(url, name, i, ''))
      .join(
        '',
      )}</div><div class="fine">${t('Ofertas de AAD y GeoAraba · Corte del 13/12/2026. Confirma la disponibilidad con el vendedor. Portada ilustrativa creada con IA.', 'AAD eta GeoArabaren eskaintzak · 2026/12/13ko datuak. Egiaztatu erabilgarritasuna saltzailearekin. Azaleko irudia AArekin sortu da.')}</div></div>`;
}
const tile = (href, i, label, caption, accent = '') =>
  `<a class="tile ${accent}" href="${esc(href)}"><div><i>${ic(i, 25)}</i>${arrow}</div><h3>${label}</h3><p>${caption}</p></a>`;
function home() {
  const brief = !!(
    p.title ||
    p.min ||
    p.jobs ||
    p.location ||
    p.equity ||
    p.activity !== 'any'
  );
  return `<section class="hero"><div class="wrap"><div class="eyebrow">${t('Álava · País Vasco', 'Araba · Euskadi')}</div>
  <h1>${t('Instala tu empresa<br>en Álava', 'Kokatu zure enpresa<br>Araban')}</h1>
  <p>${t('Para instalarte o ampliar, explora cada polígono, diseña tu nave en 3D y calcula cómo financiarla.', 'Ezartzeko edo handitzeko, arakatu industrialdeak, diseinatu pabiloia 3Dn eta kalkulatu nola finantzatu.')}</p>
  <div class="actions">${link('#proyecto', (brief ? t('Continuar mi proyecto', 'Nire proiektuarekin jarraitu') : t('Empezar mi proyecto', 'Nire proiektua hasi')) + arrow, '', 'btn bright')}${link(map(), t('Explorar el mapa', 'Mapa arakatu'), 'map', 'btn glass')}</div></div></section>
  <div class="wrap home"><h2>${t('¿Qué necesitas resolver?', 'Zer argitu nahi duzu?')}</h2>
  <div class="homeSteps">
  ${tile('#espacios', 'map-pin', t('Buscar un espacio', 'Espazio bat bilatu'), t('Compara parcelas, pabellones y oficinas.', 'Konparatu lursailak, pabiloiak eta bulegoak.'))}
${tile('#entorno', 'map-pinned', titles.entorno, t('Consulta parcelas, empresas, autobuses y bidegorris.', 'Ikusi lursailak, enpresak, autobusak eta bidegorriak.'), 'blue')}
${tile('#estudio', 'box', titles.estudio, t('Sitúa tu nave, el patio y las plazas de aparcamiento.', 'Kokatu pabiloia, patioa eta aparkalekuak.'), 'violet')}
  ${tile('#costes', 'calculator', t('Calcular costes', 'Kostuak kalkulatu'), t('Estima la inversión y los gastos a 10 años.', 'Kalkulatu 10 urteko inbertsioa eta gastuak.'), 'amber')}
  ${tile('#bancos', 'badge-euro', t('Financiar mi proyecto', 'Proiektua finantzatu'), t('Compara préstamos, cuotas y ayudas.', 'Konparatu maileguak, kuotak eta laguntzak.'), 'violet')}
${tile('#solvencia', 'scale', t('Antes de pedir crédito', 'Kreditua eskatu aurretik'), t('Evalúa tu solvencia y solicita tu calificación al banco.', 'Aztertu kaudimena eta eskatu kalifikazioa bankuari.'), 'blue')}</div>
  <div class="homeMore">
  <section><h2>${t('Encuentra un espacio en Álava', 'Aurkitu espazio bat Araban')}</h2>
  <form id="quick"><input id="quickQuery" aria-label="${t('Buscar', 'Bilatu')}" placeholder="${t('Municipio, polígono o referencia', 'Udalerria, industrialdea edo erreferentzia')}"><button class="btn dark">${ic('search')}${t('Buscar', 'Bilatu')}</button></form>
  <div class="numbers">${[0, 1, 2].map((k, i) => `<a href="#espacios" data-kind="${k}"><b>${rows.filter((a) => a.kind === k).length}</b>${[t('parcelas', 'lursail'), t('pabellones', 'pabiloi'), t('oficinas', 'bulego')][i]}</a>`).join('')}</div></section>
  <section class="check"><h2>${t('Antes de abrir', 'Ireki aurretik')}</h2>${[
    ['#territorio', t('Población, empleo y futuro', 'Biztanleak, enplegua eta etorkizuna')],
    ['#tramites', t('Preparar los trámites y los plazos', 'Izapideak eta epeak prestatu')],
    ['#energia', t('Comprobar la conexión eléctrica', 'Konexio elektrikoa aztertu')],
    ['#ayudas', titles.ayudas],
    [cases, guide],
  ]
    .map(([h, l]) => link(h, l + arrow, '', ''))
    .join('')}</section></div></div>`;
}

const townOptions = () =>
  Object.fromEntries(
    Object.entries(places)
      .filter(([k]) => k !== '01')
      .sort((a, b) => a[1].localeCompare(b[1], lang)),
  );
const surface = () =>
  field('min', t('Superficie mínima', 'Gutxieneko azalera'), 'm²', 9999999);
const typeField = () => select('kind', t('Qué buscas', 'Zer behar duzu'), types);
const locationField = () =>
  select('town', t('Municipio', 'Udalerria'), {
    '': t('Toda Álava', 'Araba osoa'),
    ...townOptions(),
  });
const projectLink = () => link('#informe', titles.informe, 'file-text');
const guideText = t(
  'Puedes dejar en blanco lo que aún no sabes.',
  'Oraindik ez dakizuna hutsik utz dezakezu.',
);
const selectSite = () => {
  const a = find(p.location);
  return a
    ? `<div class="strip">${ic('map-pin')}${link(slug(a), esc(a.title + ' · ' + a.ref), '', 'out')}${btn('detach', t('Quitar', 'Kendu'), 'x', 'quiet')}</div>`
    : '';
};
function project() {
  const local = read('myProjects', [], true);
  return (
    info(t('Cuéntanos qué necesitas', 'Zer behar duzu?'), guideText, projectLink()) +
    `<div class="layout"><div>
  ${panel(t('Tu actividad y el espacio', 'Jarduera eta espazioa'), fields(txt('title', t('Nombre del proyecto', 'Proiektuaren izena'), t('Opcional', 'Aukerakoa')), select('activity', t('Actividad', 'Jarduera'), projectTypes), select('purpose', t('Objetivo', 'Helburua'), { new: t('Nueva implantación', 'Kokapen berria'), expand: t('Ampliación de actividad', 'Jarduera handitzea') }), typeField(), surface(), locationField(), field('jobs', t('Puestos de trabajo', 'Lanpostuak'), '', 1000000, 1)) + `<div class="actions cta">${link('#espacios', t('Ver espacios', 'Espazioak ikusi') + arrow, '', 'btn dark')}${link('#costes', t('Calcular inversión', 'Inbertsioa kalkulatu'), 'calculator')}</div>`, 'briefcase-business')}
  ${expansion()}${foldout(t('Transporte, energía y agua', 'Garraioa, energia eta ura'), fields(select('node', t('Destino prioritario', 'Lehentasunezko helmuga'), nodes), field('maxKm', t('Radio máximo en línea recta', 'Gehieneko erradioa lerro zuzenean'), 'km'), field('demand', t('Potencia necesaria', 'Behar den potentzia'), 'kW'), field('usage', t('Electricidad anual', 'Urteko elektrizitatea'), 'kWh'), field('water', t('Agua anual', 'Urteko ura'), 'm³'), select('shifts', t('Turnos diarios', 'Eguneko txandak'), { 1: '1', 2: '2', 3: '3' })) + `<p>${t('Un radio de 0 km deja la búsqueda sin límite. La potencia es la máxima que necesitas a la vez.', '0 km-ko erradioak ez du mugarik ezartzen. Potentzia aldi berean behar duzun gehienekoa da.')}</p>`)}
  ${foldout(t('Proceso, plantilla y apertura', 'Prozesua, langileak eta irekiera'), fields(txt('cnae', t('Código de actividad (CNAE)', 'Jarduera-kodea (EJSN)')), txt('target', t('Fecha de apertura deseada', 'Irekitzeko helburua'), '', 'date'), txt('process', t('Qué vas a fabricar o hacer', 'Zer ekoitzi edo egingo duzu')), txt('people', t('Perfiles profesionales', 'Lanbide-profilak'))) + processChoices())}
  ${foldout(t('Probar un ejemplo', 'Adibide bat probatu'), `<p>${t('Sustituye los datos de esta sesión tras pedirte confirmación. Las cifras económicas son ficticias.', 'Berretsi ondoren saio honetako datuak ordezten ditu. Zenbateko ekonomikoak asmatuak dira.')}</p><div class="actions">${['log', 'industry', 'food'].map((k) => btn('example:' + k, projectTypes[k])).join('')}</div>`)}
  </div><aside>
  ${panel(t('Tu plan', 'Zure plana'), selectSite() + nearbyButtons(find(p.location)) + `<div id="briefSummary">${progress()}</div><div class="stack">${link('#bancos', titles.bancos, 'badge-euro')}${link('#tramites', titles.tramites, 'clipboard-check')}${projectLink()}</div>`, 'target')}
  ${panel(t('Guardar y recuperar', 'Gorde eta berreskuratu'), `<p>${t('El borrador dura lo que esta pestaña. Guarda una copia solo en un dispositivo privado. Quien use este navegador podrá verla.', 'Zirriborroa fitxa honetan mantentzen da. Gailu pribatu batean soilik gorde. Nabigatzaile hau erabiltzen duen edonork ikus dezake.')}</p><div class="actions">${btn('saveplan', t('Guardar copia', 'Kopia gorde'), 'save')}${btn('reset', t('Nuevo', 'Berria'), 'plus')}</div>${Array.isArray(local) ? local.map((entry, i) => `<div class="strip">${btn('load:' + i, esc(entry.label), '', 'quiet')}${btn('delete:' + i, t('Borrar', 'Ezabatu'), 'trash-2', 'quiet')}</div>`).join('') : ''}`, 'save')}
  </aside></div>`
  );
}
function processChoices() {
  return `<div class="checks">${tick('works', t('Obra o reforma', 'Obra edo eraberritzea'))}${tick('discharge', t('Vertidos de proceso', 'Prozesuko isurketak'))}${tick('chemicals', t('Sustancias peligrosas', 'Substantzia arriskutsuak'))}${tick('food', t('Manipulación de alimentos', 'Elikagaien manipulazioa'))}${tick('pollution', t('Emisiones, ruido o residuos industriales', 'Isuriak, zarata edo industria-hondakinak'))}</div>`;
}
const verdict = (a) => assess(a, p, confirmations);
const passed = (a) => !verdict(a).stop.length;
function progress() {
  return (
    row(
      t('Posibles opciones', 'Aukera posibleak'),
      `${rows.filter(passed).length} / ${rows.length}`,
    ) +
    row(t('Inversión y previsiones', 'Inbertsioa eta aurreikuspenak'), money(budget(p).uses)) +
    row(
      t('Tareas revisadas', 'Berrikusitako zereginak'),
      `${tasks().filter((k) => p.done[k.key]).length} / ${tasks().length}`,
    ) +
    `<p>${t('Falta verificar precio, disponibilidad y suministros con cada responsable.', 'Arduradunekin egiaztatu prezioa, erabilgarritasuna eta hornidurak.')}</p>`
  );
}
const size = (a) => (a.size ? fmt(a.size, 2) + ' m²' : pending);
const km = (v) => (Number.isFinite(v) ? fmt(v, 1) + ' km' : missing);
const issues = {
  award: t('Aviso de adjudicación', 'Esleipen-abisua'),
  kind: t('Otro tipo de espacio', 'Beste espazio mota bat'),
  size: t('Superficie', 'Azalera'),
  radius: t('Radio de búsqueda', 'Bilaketa-erradioa'),
  town: t('Otro municipio', 'Beste udalerri bat'),
  power: t('Potencia', 'Potentzia'),
  geo: t('Ubicación', 'Kokapena'),
  soil: t('Suelo inventariado', 'Inbentariatutako lurzorua'),
  flood: t('Inundabilidad', 'Uholde-arriskua'),
};
const tag = (s, w = false) => `<span class="tag ${w ? 'alert' : ''}">${s}</span>`;
function state(a) {
  const v = verdict(a);
  return v.stop.length
    ? tag(
        t('Fuera de selección', 'Hautaketatik kanpo') +
          ' · ' +
          v.stop.map((k) => issues[k]).join(', '),
        true,
      )
    : tag(
        t('Por verificar', 'Egiaztatzeko') +
          ' · ' +
          [t('Disponibilidad', 'Erabilgarritasuna'), ...v.review.map((k) => issues[k])].join(
            ', ',
          ),
      );
}
function saveButton(a) {
  return btn(
    'star:' + a.code,
    marks.includes(a.code) ? t('Guardado', 'Gordeta') : t('Guardar', 'Gorde'),
    'bookmark',
    marks.includes(a.code) ? 'btn picked' : 'btn',
  );
}
function compareButton(a) {
  return btn(
    'compare:' + a.code,
    chosen.includes(a.code)
      ? t('Quitar de comparación', 'Konparaziotik kendu')
      : titles.comparar,
    chosen.includes(a.code) ? 'check' : 'plus',
    chosen.includes(a.code) ? 'btn picked' : 'btn',
  );
}
function photo(a) {
  return a.thumb
    ? `<img loading="lazy" src="thumb/${a.thumb}.webp" alt="${esc(t('Ortofoto del entorno', 'Inguruko ortoargazkia') + ' · ' + a.ref)}">`
    : `<div class="unlocated">${ic('map-pin-off')}${t('Sin coordenadas', 'Koordenaturik gabe')}</div>`;
}
const navCount = () =>
  link(
    '#comparar',
    `${titles.comparar} (${chosen.length}/4)`,
    'columns-2',
    chosen.length >= 2 ? 'btn dark' : 'btn',
  );
function listing(a) {
  return `<article class="listing"><a href="${slug(a)}" class="ortho">${photo(a)}<span>${types[a.kind]}</span></a><div class="ld"><small>${esc(a.city)} · ${esc(a.ref)}</small><h3>${link(slug(a), esc(a.title), '', '')}</h3><div class="met">${size(a)}${p.node !== 'none' ? ` · ${km(a.km[p.node])}` : ''}</div>${state(a)}<div class="actions">${saveButton(a)}${compareButton(a)}</div>${link(slug(a), t('Ver ficha', 'Fitxa ikusi') + arrow, '', 'more')}</div></article>`;
}
function inventory() {
  const saved = route === 'guardados';
  return (
    info(
      saved ? titles.guardados : t('Busca tu espacio', 'Aurkitu zure espazioa'),
      t(
        'Filtra por tamaño y ubicación. Confirma la disponibilidad con el vendedor.',
        'Iragazi tamainaren eta kokapenaren arabera. Egiaztatu erabilgarritasuna saltzailearekin.',
      ),
      `${link(map(mapOptions()), t('Ver mapa', 'Mapa ikusi'), 'map')}${link('#proyecto', titles.proyecto, 'briefcase-business')}`,
    ) +
    `
  <div class="panel filters searchPanel"><div class="fields"><label>${t('Buscar', 'Bilatu')}<input type="search" id="search" value="${esc(q)}" placeholder="${t('Júndiz, Amurrio, nave…', 'Jundiz, Amurrio, pabiloia…')}"></label>${typeField()}${surface()}${locationField()}</div>
  <div class="moreFilters">${btn('filters', t('Filtros del proyecto', 'Proiektuaren iragazkiak'), 'sliders-horizontal', 'quiet')}<span id="activeFilters">${filterLabel()}</span></div>
  ${foldout(t('Cercanía y suministros', 'Hurbiltasuna eta hornidurak'), fields(select('node', t('Destino de referencia', 'Erreferentziazko helmuga'), nodes), field('maxKm', t('Radio en línea recta', 'Lerro zuzeneko erradioa'), 'km'), field('demand', t('Potencia eléctrica', 'Potentzia elektrikoa'), 'kW')))}
  <div class="actions split"><small>${t('Estos filtros se aplican a tu proyecto.', 'Iragazki hauek zure proiektuan aplikatzen dira.')}</small>${btn('clear', t('Restablecer filtros', 'Iragazkiak berrezarri'), 'rotate-ccw', 'quiet')}</div></div>
  <div class="strip controls">${select('scope', t('Mostrar', 'Erakutsi'), { all: t('Todo el inventario', 'Inbentario osoa'), good: t('Posibles opciones', 'Aukera posibleak'), bad: t('Descartados y motivos', 'Baztertuak eta arrazoiak') }, mode, true)}${select('sort', t('Ordenar', 'Ordenatu'), { match: t('Más ajustados', 'Egokienak'), large: t('Mayor superficie', 'Handienak'), small: t('Menor superficie', 'Txikienak'), airport: t('Cerca de Foronda', 'Forondatik hurbil') }, sort, true)}<div id="cmp">${navCount()}</div></div><div id="list"></div>`
  );
}
function filterLabel() {
  const n =
    Number(p.kind !== 'all') +
    Number(p.min > 0) +
    Number(!!p.town) +
    Number(p.node !== 'none') +
    Number(p.demand > 0);
  return n ? n + ' ' + t('activos', 'aktibo') : '';
}
function mapOptions() {
  const o = {};
  if (p.kind !== 'all') o.type = p.kind;
  if (+p.min > 0) o.min = p.min;
  if (p.town) o.city = rows.find((a) => a.town === p.town)?.city || places[p.town];
  if (p.node !== 'none') {
    o.node = p.node;
    if (+p.maxKm) o.dist = p.maxKm;
  }
  if (q) o.q = q;
  return o;
}
function results() {
  const saved = route === 'guardados',
    matches = rows.filter(
      (a) =>
        (!saved || marks.includes(a.code)) &&
        fold(q)
          .split(/\s+/)
          .every((word) => a.search.includes(word)),
    );
  const dist = (a, key) => a.km[key] ?? Infinity;
  const order = (a, b) =>
    sort === 'airport'
      ? dist(a, 2) - dist(b, 2)
      : sort === 'large'
        ? b.size - a.size
        : sort === 'match' && p.node !== 'none'
          ? dist(a, p.node) - dist(b, p.node)
          : (a.size || Infinity) - (b.size || Infinity);
  const items = matches
    .filter((a) => mode === 'all' || (mode === 'good') === passed(a))
    .sort(
      (a, b) =>
        Number(passed(b)) - Number(passed(a)) || order(a, b) || a.title.localeCompare(b.title),
    );
  const n = matches.filter(passed).length;
  $('#cmp').innerHTML = navCount();
  $('#activeFilters').textContent = filterLabel();
  const mapLink = $('.pagehead a[href^="mapa"]');
  if (mapLink) mapLink.href = map(mapOptions());
  $('#list').innerHTML =
    `<div class="strip"><h2>${fmt(items.length)} ${t('espacios', 'espazio')}</h2><small>${n} ${t('opciones por revisar de', 'berrikusteko aukerak /')} ${matches.length}</small></div>
  <p>${t('Primero se separan las incompatibilidades y adjudicaciones.', 'Lehenik bateraezintasunak eta esleipenak bereizten dira.')} ${sort === 'match' ? (p.node === 'none' ? t('Después se prioriza la menor superficie suficiente.', 'Ondoren nahikoa den azalera txikiena lehenesten da.') : t('Después se ordena por cercanía a ', 'Gero hurbiltasunaren arabera ordenatzen da · ') + nodes[p.node]) : ''} ${t('Distancias en línea recta.', 'Distantziak lerro zuzenean.')}</p>
  ${n === 0 && matches.length ? note(t('No hay coincidencias individuales. Revisa los filtros o explora cómo agrupar varias fincas.', 'Ez dago banakako emaitzarik. Berrikusi iragazkiak edo ikusi lursailak nola elkartu.') + ' ' + link(cases, guide, '', 'out'), true) : ''}
  ${
    items.length
      ? `<div class="listings">${items
          .slice(0, page * 12)
          .map(listing)
          .join('')}</div>`
      : note(
          t('No hay resultados con esta selección.', 'Ez dago emaitzarik hautaketa honekin.') +
            ' ' +
            (saved
              ? link('#espacios', mainLinks.espacios, '', 'out')
              : btn('clear', t('Ver todos', 'Ikusi guztiak'), '', 'quiet')),
        )
  }
  ${items.length > page * 12 ? `<div class="center">${btn('more', t('Mostrar más', 'Erakutsi gehiago'), 'plus')}</div>` : ''}
  ${chosen.length ? `<div class="dock">${navCount()} ${btn('emptycmp', t('Vaciar', 'Hustu'), 'x', 'quiet')}</div>` : ''}`;
}

const src = {
  geo: 'https://geoaraba.maps.arcgis.com/home/item.html?id=429fe47626e049e8b739b7bebdd6c40b',
  spr: 'https://www.spri.eus/es/ayudas/',
  dfa: 'https://web.araba.eus/es/desarrollo-economico/ayudas',
  eve: 'https://www.eve.eus/programa-de-ayudas/',
  state: 'https://administracion.gob.es/ayudas/buscador',
  eu: 'https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/home',
  tax: 'https://web.araba.eus/es/hacienda/sociedades/preguntas-frecuentes',
  permits: 'https://www.euskadi.eus/informacion/actividades-clasificadas/web01-tramite/es/',
  ura: 'https://uragentzia.euskadi.eus/informacion/preguntas-frecuentes-vertidos/webura00-0105faqs/es/',
  risk: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11268',
  bde: 'https://clientebancario.bde.es/pcb/es/menu-horizontal/podemosayudarte/simuladores/simulador_prestamo_hipotecario_personal_carencia.html',
  elk: 'https://elkargi.es/areas/financiacion/',
  ivf: 'https://www.ivf-fei.euskadi.eus/ivf/lineas-financiacion/',
  ico: 'https://www.ico.es/',
};
function metric(k, zone) {
  const entry = d.data.indicators[k];
  const values = entry?.values[zone];
  const i = values?.findLastIndex((n) => Number.isFinite(n));
  if (i == null || i < 0) return null;
  return {
    value: values[i],
    year: entry.years[i],
    url: d.data.sources[k === '162' ? 'pop' : 'i' + k]?.url,
  };
}
const metricText = (k, z) => {
  const m = metric(k, z);
  return m ? `${fmt(m.value, 2)} ${seriesInfo[k][2]} · ${m.year}` : missing;
};
const screen = (a, key) =>
  !a.checks
    ? null
    : a.checks[key]?.length
      ? t('Hay cruce. Revisar', 'Gainjartzea. Berrikusi')
      : t('Sin cruce detectado', 'Ez da gainjartzerik aurkitu');
const way = (a, n) =>
  a.xy && d.nodes[n]
    ? `https://www.google.com/maps/dir/?api=1&origin=${[...a.xy].reverse().join(',')}&destination=${[...d.nodes[n].xy].reverse().join(',')}&travelmode=driving`
    : null;
const refName = (a) => esc(a.title + ' · ' + a.ref);
const selectedQuote = (a) => Object.hasOwn(p.prices, a.code);
function quote(a) {
  return `<label>${t('Precio de compra previsto', 'Aurreikusitako erosketa-prezioa')}<span class="input"><input type="number" inputmode="decimal" min="0" max="1000000000000" step="any" placeholder="€" data-price="${esc(a.code)}" value="${selectedQuote(a) ? p.prices[a.code] : ''}"><span>€</span></span></label>`;
}
const levels = t(
  'A · Registro directo   B · Referencia parcial   C · Cálculo o supuesto   D · Falta confirmación',
  'A · Zuzeneko erregistroa   B · Erreferentzia partziala   C · Kalkulua edo hipotesia   D · Egiaztatu gabe',
);
const reasonText = (a) =>
  verdict(a)
    .stop.map(
      (k) =>
        ({
          award: esc(a.issue?.[lang]),
          kind: t(
            'El tipo no coincide. Cambia el tipo de espacio.',
            'Mota ez dator bat. Aldatu espazio mota.',
          ),
          size: t(
            'No alcanza el mínimo. Pregunta por la agrupación de fincas.',
            'Ez da gutxienekora iristen. Galdetu lursailak elkartu daitezkeen.',
          ),
          radius: t(
            'Supera el radio. Revisa la ruta y el límite.',
            'Erradioa gainditzen du. Berrikusi ibilbidea eta muga.',
          ),
          town: t(
            'Fuera del municipio elegido. Amplía la búsqueda.',
            'Udalerritik kanpo dago. Zabaldu bilaketa.',
          ),
          power: t(
            'La respuesta registrada es inferior a tu demanda. Pide otra solución de conexión.',
            'Erregistratutako erantzuna eskaria baino txikiagoa da. Eskatu beste konexio bat.',
          ),
        })[k],
    )
    .join(' ');
const routeAdvice = t(
  'Pide al gestor un punto alternativo, una ampliación, una conexión por fases, acceso flexible o un estudio de autoconsumo con almacenamiento. Cada vía requiere validación.',
  'Galdetu kudeatzaileari beste puntu batez, handitzeaz, fasekako loturaz, sarbide malguaz edo biltegiratze bidezko autokontsumoaz. Aukera bakoitza egiaztatu behar da.',
);
function matrix(a) {
  const grid = map({ ref: a.code, red: 1 }),
    site = map({ ref: a.code }),
    land = a.checks?.land?.map(([code]) => code).join(', ');
  const known = verdict(a).supplied,
    ask = t('Pedir al comercializador', 'Eskatu saltzaileari'),
    city = t('Consultar al ayuntamiento', 'Galdetu udalari'),
    operator = t('Pedir respuesta al gestor', 'Eskatu erantzuna kudeatzaileari');
  const data = t('GeoAraba · 13/12/26', 'GeoAraba · 2026/12/13'),
    date = t('Proyecto · sesión', 'Proiektua · saioa');
  const list = [];
  function add(k, v, level, label = data, url = site) {
    list.push([k, v || pending, v ? level : 'D', label, url]);
  }
  add(t('Referencia', 'Erreferentzia'), a.code, 'A');
  add(t('Tipo publicado', 'Argitaratutako mota'), types[a.kind], 'A');
  add(
    t('Superficie anunciada', 'Iragarritako azalera'),
    a.size ? size(a) : null,
    'B',
    a.size ? data : ask,
  );
  add(t('Comercializador', 'Saltzailea'), a.seller, 'A');
  add(
    t('Disponibilidad', 'Erabilgarritasuna'),
    a.issue ? issues.award : null,
    'B',
    a.issue ? '08/05/26' : ask,
    a.issue?.url || site,
  );
  add(
    t('Compra prevista', 'Aurreikusitako erosketa'),
    selectedQuote(a) ? money(p.prices[a.code]) : null,
    'C',
    selectedQuote(a) ? date : ask,
    '#costes',
  );
  add(
    t('Registro catastral', 'Katastroa'),
    a.checks?.cad?.map(([c]) => c).join(', '),
    'C',
    'INSPIRE CP · 01/11/26',
    nearLink(a.code),
  );
  add(t('Código de planeamiento', 'Plangintza kodea'), land, 'C');
  add(
    t('Compatibilidad del uso', 'Erabileraren bateragarritasuna'),
    null,
    'D',
    city,
    '#tramites',
  );
  add(
    t('Cabida del edificio', 'Eraikinaren azalera erabilgarria'),
    null,
    'D',
    t('Estudiar encaje', 'Egokitasuna aztertu'),
    a.kind === 0 ? map({ study: 1, portal: 1, ref: a.code }) : site,
  );
  add(t('Riesgo de inundación', 'Uholde-arriskua'), screen(a, 'flood'), 'C');
  add(t('Suelos inventariados', 'Inbentariatutako lurzoruak'), screen(a, 'soil'), 'C');
  add(
    t('Servidumbres y espacios protegidos', 'Zortasunak eta eremu babestuak'),
    null,
    'D',
    city,
  );
  for (const k of [2, 1, 0])
    add(nodes[k], a.xy ? km(a.km[k]) : null, 'C', data, way(a, k) || site);
  add(
    t('Acceso de camiones', 'Kamioien sarbidea'),
    null,
    'D',
    t('Revisar el giro y visitar', 'Biraketa aztertu eta bisitatu'),
  );
  add(
    t('Potencia en la parcela', 'Lursaileko potentzia'),
    known ? `${fmt(known.qty, 2)} kW` : null,
    'B',
    known ? `${known.source} · ${known.date}` : operator,
    grid,
  );
  for (const [k, l] of Object.entries({
    water: t('Agua', 'Ura'),
    gas: t('Gas', 'Gasa'),
    fiber: t('Fibra', 'Zuntza'),
  })) {
    const o = a.services?.[k];
    add(
      l,
      o?.[lang],
      'B',
      o ? t('Zona · dic. 2026', 'Eremua · 2026ko abe.') : operator,
      o?.url || site,
    );
  }
  add(
    t('Vertido', 'Isurketa'),
    null,
    'D',
    t('URA o gestor local', 'URA edo tokiko kudeatzailea'),
    src.ura,
  );
  for (const k of ['162', '3', '61', '19']) {
    const m = metric(k, a.town);
    add(
      seriesInfo[k][lang === 'eu' ? 1 : 0],
      m ? metricText(k, a.town) : null,
      'B',
      'Udalmap · ' + (m?.year || '—'),
      m?.url || atlas('overview', a.town),
    );
  }
  add(
    t('Personal contratable', 'Kontrata daitezkeen langileak'),
    null,
    'D',
    t('Contrastar perfiles con Lanbide', 'Profilak Lanbiderekin egiaztatu'),
    'https://www.lanbide.euskadi.eus/',
  );
  add(
    t('Ayudas concedidas', 'Emandako laguntzak'),
    null,
    'D',
    t('Consultar resolución', 'Ebazpena kontsultatu'),
    '#ayudas',
  );
  add(
    t('Coste parcial a 10 años', '10 urteko kostu partziala'),
    selectedQuote(a) && budget(p, a.code).bank
      ? money(budget(p, a.code).horizon(10).total)
      : null,
    'C',
    date,
    '#costes',
  );
  add(
    t('Apertura estimada', 'Aurreikusitako irekiera'),
    timeline(p) ? timeline(p).total + t(' meses', ' hilabete') : null,
    'C',
    date,
    '#tramites',
  );
  return list;
}
const coverage = (m) => `${m.filter((x) => x[2] !== 'D').length}/${m.length}`;
function matrixTable(arr) {
  const matrices = arr.map(matrix);
  return `<p class="fine">${levels}</p><p>${t('La cobertura cuenta datos parciales y calculados. Las distancias son en línea recta. Los indicadores describen el municipio.', 'Estaldurak datu partzialak eta kalkulatuak ere zenbatzen ditu. Distantziak lerro zuzenean daude. Adierazleak udalerrikoak dira.')}</p><div class="scroll"><table class="matrix"><thead><tr><th>${t('Cobertura', 'Estaldura')}</th>${arr.map((a, i) => `<th>${refName(a)} · ${coverage(matrices[i])}</th>`).join('')}</tr></thead><tbody>${matrices[0]
    .map(
      ([k], i) =>
        `<tr><th>${esc(k)}</th>${matrices
          .map((m) => {
            const [, v, l, name, url] = m[i];
            return `<td><span class="grade ${l}">${l}</span>${esc(v)}<small>${url.startsWith('http') ? ext(url, name) : link(url, esc(name), '', 'out')}</small></td>`;
          })
          .join('')}</tr>`,
    )
    .join('')}</tbody></table></div>`;
}
function detail(a) {
  if (!a)
    return info(
      t('No encontramos esa referencia', 'Ez da erreferentzia aurkitu'),
      '',
      link('#espacios', mainLinks.espacios),
    );
  const stop = reasonText(a),
    m = matrix(a);
  return (
    info(
      refName(a),
      `${esc(a.city)} · ${types[a.kind]} · ${size(a)}`,
      link('#espacios', mainLinks.espacios, 'chevron-left') + navCount(),
    ) +
    `<div class="layout"><div>
  ${panel(
    t('¿Encaja con mi proyecto?', 'Egokia al da nire proiekturako?'),
    state(a) +
      (stop
        ? note(stop, true)
        : note(
            t(
              'Antes de reservar, pide disponibilidad y precio por escrito y confirma la compatibilidad urbanística.',
              'Erreserbatu aurretik eskatu prezioa eta erabilgarritasuna idatziz, eta egiaztatu hirigintza-bateragarritasuna.',
            ),
          )) +
      row(
        t('Superficie anunciada / mínima', 'Iragarritako / gutxieneko azalera'),
        size(a) + ' / ' + (p.min ? fmt(+p.min, 2) + ' m²' : '—'),
      ) +
      row(
        t('Potencia solicitada', 'Eskatutako potentzia'),
        (p.demand ? fmt(+p.demand, 2) + ' kW · ' : '') +
          (verdict(a).supplied
            ? fmt(verdict(a).supplied.qty) + ' kW ' + t('registrados', 'erregistratuta')
            : pending),
      ) +
      row(t('Población municipal', 'Udalerriko biztanleria'), metricText('162', a.town)) +
      row(t('Cobertura de la ficha', 'Fitxaren estaldura'), coverage(m)) +
      `<div class="actions cta">${btn('choose:' + a.code, t('Usar en mi proyecto', 'Nire proiektuan erabili'), 'briefcase-business', 'btn dark')}${saveButton(a)}${compareButton(a)}</div>`,
  )}
  ${surroundings(a)}${panel(t('Accesos y rutas', 'Sarbideak eta ibilbideak'), `<p>${t('Distancia en línea recta. Abre la ruta para calcular el recorrido por carretera y comprueba restricciones de camiones.', 'Distantzia lerro zuzenean. Ireki ibilbidea errepideko distantzia kalkulatzeko eta egiaztatu kamioien mugak.')}</p>` + [2, 1, 0, 3, 4].map((n) => row(nodes[n], km(a.km[n]) + ' ' + (a.xy ? ext(way(a, n), t('Ruta', 'Ibilbidea')) : ''))).join(''), 'route')}
  </div><aside>${panel(t('Ubicación y contacto', 'Kokapena eta kontaktua'), `<div class="ortho big">${photo(a)}</div><p>${esc(a.seller)} · ${esc(a.code)}</p><div class="stack">${link(map({ ref: a.code }), t('Abrir ficha técnica y mapa', 'Fitxa teknikoa eta mapa ireki'), 'map')}${a.file ? ext(a.file, t('Documento comercial', 'Merkataritza-agiria')) : ''}${ext(a.source || src.geo, 'AAD · GeoAraba')}${link('#territorio/' + a.town, t('Conocer el municipio', 'Udalerria ezagutu'), 'building-2')}${link('#energia', titles.energia, 'zap')}</div>`)}
  ${panel(t('Presupuesto para esta opción', 'Aukera honen aurrekontua'), quote(a) + `<p>${t('Solo para tu simulación. Se suma al resto de partidas del proyecto en lugar del precio general.', 'Zure simulaziorako bakarrik. Proiektuaren gainerako partidei gehitzen zaie prezio orokorraren ordez.')}</p>` + btn('costsite:' + a.code, t('Calcular financiación', 'Finantzaketa kalkulatu'), 'calculator'))}</aside></div>` +
    panel(
      t('Las 30 comprobaciones', '30 egiaztapenak'),
      `<div id="singleMatrix">${matrixTable([a])}</div>`,
    )
  );
}
function compare() {
  const arr = chosen.map(find).filter(Boolean);
  return (
    info(
      t('Compara tus opciones', 'Konparatu zure aukerak'),
      t(
        'Selecciona de dos a cuatro espacios. Los motivos de descarte aparecen antes de los costes.',
        'Aukeratu bi eta lau espazio artean. Baztertzeko arrazoiak kostuen aurretik agertzen dira.',
      ),
      link('#espacios', mainLinks.espacios, 'plus') +
        (arr.length >= 2 ? btn('share', t('Copiar enlace', 'Esteka kopiatu'), 'share-2') : ''),
    ) +
    (!arr.length
      ? note(
          t(
            'En Espacios, pulsa «Comparar» en las fichas que te interesen.',
            'Espazioak atalean sakatu «Konparatu» interesatzen zaizkizun fitxetan.',
          ),
        )
      : '') +
    `<div class="grid4">${arr.map((a) => `<div class="panel">${link(slug(a), refName(a), '', 'out')}<p>${state(a)}</p><p>${reasonText(a)}</p>${quote(a)}<div class="stack">${compareButton(a)}</div></div>`).join('')}</div>` +
    (arr.length > 1
      ? `<div id="commute"></div><div id="comparecost">${compareCost(arr)}</div>${panel(t('Comparación detallada', 'Konparazio xehatua'), `<div id="matrices">${matrixTable(arr)}</div>`)}${link('mapa.html?lang=' + lang + arr.map((a) => '&compare=' + encodeURIComponent(a.code)).join(''), t('Comparador técnico', 'Konparatzaile teknikoa'), 'columns-2')}`
      : '')
  );
}
function compareCost(arr) {
  return panel(
    t('Coste parcial a diez años', 'Hamar urteko kostu partziala'),
    `<p>${t('Utiliza los importes de compra indicados aquí y los gastos comunes del proyecto. Solo se calcula con precio propio. El enlace comparte las referencias sin datos económicos.', 'Hemen adierazitako prezioa eta gastu komunak erabiltzen ditu. Prezioa behar da. Estekak erreferentziak soilik partekatzen ditu.')}</p><div class="scroll"><table><thead><tr><th>${t('Referencia', 'Erreferentzia')}</th><th>${t('Favorable', 'Aldekoa')}</th><th>${t('Base', 'Oinarria')}</th><th>${t('Prudente', 'Zuhurra')}</th></tr></thead><tbody>${arr.map((a) => `<tr><th>${esc(a.ref)}</th>${[-1, 0, 1].map((s) => `<td>${selectedQuote(a) ? money(budget(p, a.code, s).horizon(10)?.total) : pending}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` +
      shockNote() +
      link('#costes', titles.costes, 'calculator'),
  );
}

const briefNotice = () =>
  p.example
    ? note(
        t(
          'Estás usando un ejemplo con importes ficticios. Sustitúyelos por tus presupuestos.',
          'Asmatutako zenbatekoak dituen adibidea da. Ordeztu zure aurrekontuekin.',
        ),
        true,
      )
    : '';
const cashField = (k, l) => field(k, l, '€');
const profitCaption = t('Ventas anuales previstas', 'Aurreikusitako urteko salmentak');
const costNames = {
  land: t('Compra del espacio', 'Espazioaren erosketa'),
  construction: t('Obra y adecuación', 'Obra eta egokitzapena'),
  equipment: t('Maquinaria y equipos', 'Makineria eta ekipoak'),
  other: t('Conexiones, estudios y otros', 'Konexioak, azterketak eta bestelakoak'),
};
const months = t('meses', 'hilabete');
const errorLoan = () =>
  note(
    t(
      'Revisa el plazo y la carencia. La carencia tiene que terminar antes del último vencimiento.',
      'Berrikusi epea eta gabealdia. Gabealdia azken epemuga baino lehen amaitu behar da.',
    ),
    true,
  );
function financeTop(h, s) {
  return (
    info(h, s, projectLink()) +
    `<nav class="tabs">${['costes', 'bancos', 'solvencia', 'ayudas'].map((k) => link('#' + k, k === 'costes' ? t('Presupuesto', 'Aurrekontua') : titles[k], '', k === route ? 'on' : '')).join('')}</nav>` +
    briefNotice() +
    selectSite()
  );
}
const expectedAid = t('Ayuda ponderada', 'Laguntza haztatua');
const partial = t('Coste parcial', 'Kostu partziala');
const shockNote = () =>
  `<p class="fine">${t('Escenarios ilustrativos. Favorable reduce el tipo un punto (mínimo 0 %), la electricidad un 20 % y el agua un 10 %. Prudente los aumenta en esas magnitudes y elimina las ayudas.', 'Adibideko agertokiak. Aldekoak puntu bat jaisten du tasa (% 0 gutxienez), elektrizitatea % 20 eta ura % 10. Zuhurrak neurri berean igotzen ditu eta laguntzak kentzen ditu.')}</p>`;
const combined = t(
  'El coste suma inversión, retraso, operación, tributos e intereses y gastos bancarios. Resta la ayuda ponderada desde el año de cobro. El principal ya está incluido en la inversión. La reserva de caja solo se usa para la necesidad inicial. Euros constantes, sin descuento, IVA, valor residual ni inflación. Los campos vacíos quedan fuera.',
  'Kostuak inbertsioa, atzerapena, eragiketak, zergak, interesak eta banku-gastuak biltzen ditu. Laguntza haztatua kobrantza-urtetik kentzen da. Kapitala inbertsioan sartuta dago. Kutxako erreserba hasierako beharrerako da. Euro konstanteak, deskontu, BEZ, hondar-balio eta inflaziorik gabe. Eremu hutsak kanpo geratzen dira.',
);
const bankLabel = t('Propuesta', 'Proposamena');
function costs() {
  const a = find(p.location);
  return (
    financeTop(
      t('¿Cuánto costará instalarte?', 'Zenbat kostako da ezartzea?'),
      t(
        'Empieza con las cifras que tienes. Verás el gasto inicial, lo que cuesta operar y cómo cambia al financiarlo.',
        'Hasi dituzun datuekin. Hasierako gastua, jardueraren kostua eta finantzaketaren eragina ikusiko dituzu.',
      ),
    ) +
    `<div class="layout"><div>${panel(t('Inversión inicial', 'Hasierako inbertsioa'), fields(a ? quote(a) : cashField('land', costNames.land), ...['construction', 'equipment', 'other'].map((k) => cashField(k, costNames[k])), cashField('once', t('Impuestos y tasas iniciales', 'Hasierako zergak eta tasak')), cashField('buffer', t('Reserva para circulante', 'Zirkulatzailerako erreserba'))) + (a ? `<p>${t('Si dejas el precio vacío se usa el general', 'Prezioa hutsik uzten baduzu orokorra aplikatzen da')} · ${money(+p.land)}</p>` : '') + link(atlas('prices'), t('Consultar referencias históricas', 'Erreferentzia historikoak kontsultatu'), 'chart-column-big', 'out'), 'warehouse')}
  ${panel(
    t('Gastos de funcionamiento', 'Funtzionamendu-gastuak'),
    fields(
      field('jobs', t('Personas', 'Pertsonak'), '', 1e6, 1),
      cashField('pay', t('Coste anual por persona', 'Urteko kostua pertsonako')),
      field('usage', t('Electricidad anual', 'Urteko argindarra'), 'kWh'),
      field('unitPower', t('Precio electricidad', 'Argindarraren prezioa'), '€/kWh'),
      field('water', t('Agua anual', 'Urteko ura'), 'm³'),
      field('unitWater', t('Precio del agua', 'Uraren prezioa'), '€/m³'),
      cashField('rent', t('Alquiler mensual', 'Hileko alokairua')),
      cashField('overhead', t('Otros gastos anuales', 'Urteko beste gastuak')),
      cashField('tax', t('Impuestos anuales', 'Urteko zergak')),
      cashField('revenue', profitCaption),
    ) +
      `<p>${t('Incluye seguros, mantenimiento, gas, transporte y otros costes de explotación en el importe anual.', 'Sartu aseguruak, mantentzea, gasa, garraioa eta beste gastu batzuk urteko zenbatekoan.')}</p>` +
      link(
        map({ energia: 1, ref: p.location }),
        t('Estimar consumos con el simulador', 'Kontsumoak kalkulatu simulagailuarekin'),
        'zap',
        'out',
      ),
    'calculator',
  )}
  ${panel(t('Retraso en la apertura', 'Irekieraren atzerapena'), fields(field('delay', t('Retraso previsto', 'Aurreikusitako atzerapena'), months, 120, 1), cashField('lost', t('Gasto extra por mes', 'Hileko gastu gehigarria'))), 'history')}
  </div><aside><div id="financials">${costSummary()}</div></aside></div><div id="scenarios">${horizons()}</div>`
  );
}
function costSummary() {
  const b = budget(p);
  return (
    panel(
      t('Resumen del presupuesto', 'Aurrekontuaren laburpena'),
      row(t('Inversión con tributos', 'Inbertsioa zergekin'), money(b.fixed)) +
        row(t('Coste del retraso', 'Atzerapenaren kostua'), money(b.delay)) +
        row(t('Reserva de caja', 'Kutxako erreserba'), money(+p.buffer)) +
        stat(
          t('Necesidad inicial antes de financiar', 'Hasierako beharra finantzatu aurretik'),
          money(b.uses),
        ) +
        row(t('Personal al año', 'Urteko langile-kostua'), money(b.people)) +
        row(t('Luz y agua al año', 'Urteko argia eta ura'), money(b.power + b.water)) +
        row(t('Total anual de explotación', 'Urteko ustiapena guztira'), money(b.operating)) +
        row(expectedAid, money(b.expected)) +
        `<div class="stack">${link('#bancos', t('Calcular financiación', 'Finantzaketa kalkulatu') + arrow, '', 'btn dark')}${link('#ayudas', titles.ayudas, 'badge-euro')}</div>`,
      'chart-area',
    ) + gaps()
  );
}
function gaps() {
  const list = [];
  const lack = (yes, s) => {
    if (yes) list.push(s);
  };
  lack(
    !selectedQuote(find(p.location) || { code: '' }) && p.land === '' && p.rent === '',
    t('Precio o alquiler', 'Prezioa edo alokairua'),
  );
  lack(p.jobs === '' || (+p.jobs && p.pay === ''), t('Personal', 'Langileak'));
  lack(p.usage === '' || (+p.usage && p.unitPower === ''), t('Electricidad', 'Argindarra'));
  lack(p.water === '' || (+p.water && p.unitWater === ''), t('Agua', 'Ura'));
  lack(p.tax === '' || p.once === '', t('Impuestos', 'Zergak'));
  lack(p.overhead === '', t('Otros gastos', 'Beste gastuak'));
  return list.length
    ? note(
        `<b>${t('Partidas sin completar', 'Osatu gabeko partidak')}</b><br>${list.join(' · ')}`,
        true,
      )
    : '';
}
function horizons() {
  const b = budget(p);
  if (!b.bank) return errorLoan();
  const year = t('Año', 'Urtea');
  return panel(
    t('Qué pagarías a 1, 5 y 10 años', '1, 5 eta 10 urteko kostua'),
    `<div class="scroll"><table><thead><tr><th>${partial} · ${esc(p.plan)}</th>${[1, 5, 10].map((y) => `<th>${year} ${y}</th>`).join('')}</tr></thead><tbody>${[
      [-1, t('Favorable', 'Aldekoa')],
      [0, t('Base', 'Oinarria')],
      [1, t('Prudente', 'Zuhurra')],
    ]
      .map(
        ([s, name]) =>
          `<tr><th>${name}</th>${[1, 5, 10].map((y) => `<td>${money(budget(p, p.location, s).horizon(y)?.total)}</td>`).join('')}</tr>`,
      )
      .join('')}</tbody></table></div>` +
      shockNote() +
      foldout(t('Cómo se calcula', 'Nola kalkulatzen da'), combined),
  );
}
const pct = (k, l) => field(k, l, '%', 100);
function terms(s) {
  const suffix = s === 'B' ? 'B' : '';
  return `<div>${fields(pct('rate' + suffix, t('Interés nominal anual fijo', 'Urteko interes nominal finkoa')), field('term' + suffix, t('Plazo total', 'Epe osoa'), t('años', 'urte'), 40, 1, 1), field('grace' + suffix, t('Carencia de capital', 'Kapital-gabealdia'), months, 479, 1), pct('fee' + suffix, t('Comisión de apertura', 'Irekiera-komisioa')), cashField('guarantees' + suffix, t('Otros gastos iniciales', 'Hasierako beste gastuak')), cashField('annualFee' + suffix, t('Aval y gastos anuales', 'Abala eta urteko gastuak')))}</div>`;
}
const bankCaution = t(
  'Ejemplo de cálculo con tipos editables. Sustituye los valores por los de cada oferta. Ninguna entidad ha aprobado estas condiciones. Las ayudas futuras no reducen el dinero que necesitas al inicio.',
  'Tasa editagarriak dituen kalkulu-adibidea. Jarri eskaintza bakoitzaren balioak. Inongo erakundek ez ditu baldintza hauek onartu. Etorkizuneko laguntzek ez dute hasierako diru-beharra murrizten.',
);
function banks() {
  return (
    financeTop(
      t('¿Cuánto pedir al banco?', 'Zenbat eskatu bankuari?'),
      t(
        'Parte del presupuesto, compara dos propuestas y comprueba qué cuota podría asumir tu empresa.',
        'Hasi aurrekontutik, konparatu bi proposamen eta aztertu enpresak ordain dezakeen kuota.',
      ),
    ) +
    note(bankCaution) +
    '<div class="actions launch">' +
    link(
      '#solvencia',
      t('Analizar mi capacidad de pago', 'Ordaintzeko gaitasuna aztertu'),
      'scale',
      'btn dark',
    ) +
    '</div>' +
    `<div class="mobileQuote" aria-live="polite">${instant()}</div><div class="layout"><div>` +
    panel(
      t('Dinero que necesitas', 'Behar duzun dirua'),
      fields(
        cashField('equipment', costNames.equipment),
        cashField('equity', t('Fondos propios', 'Baliabide propioak')),
        cashField('ownLoan', t('Préstamo a solicitar', 'Eskatu nahi den mailegua')),
        cashField('revenue', profitCaption),
      ) +
        `<p>${t('Deja el préstamo en blanco para financiar la diferencia entre presupuesto y fondos propios. Con 0 € simulas una compra sin préstamo.', 'Utzi mailegua hutsik aurrekontuaren eta baliabide propioen arteko aldea finantzatzeko. 0 € jarriz gero, mailegurik gabeko erosketa simulatzen da.')}</p>` +
        link(
          '#costes',
          t('Editar el presupuesto completo', 'Aurrekontu osoa editatu'),
          'calculator',
          'out',
        ),
      'badge-euro',
    ) +
    panel(
      t('Condiciones del banco', 'Bankuaren baldintzak'),
      `<p>${t('La carencia está incluida en el plazo. Durante esos meses pagas solo intereses. Introduce los avales como gastos, no como el importe garantizado.', 'Gabealdia epearen barruan dago. Hilabete horietan interesak bakarrik ordaintzen dituzu. Abaletan kostua soilik sartu.')}</p>${foldout(bankLabel + ' A', terms('A'), true)}${foldout(bankLabel + ' B', terms('B'))}${select('plan', t('Usar en mi presupuesto e informe', 'Nire aurrekontuan eta txostenean erabili'), { A: bankLabel + ' A', B: bankLabel + ' B' })}`,
    ) +
    `</div><aside><div id="financials">${bankSummary()}</div></aside></div>
  <div id="banks">${bankCompare()}</div><div id="scenarios">${horizons()}</div>` +
    panel(
      t('Prepara la reunión con el banco', 'Prestatu bankuko bilera'),
      `<p>${t('Lleva el plan de actividad, presupuestos, cuentas, previsión mensual de cobros y pagos, deuda actual, garantías disponibles y permisos pendientes. Pide por escrito el tipo, la TAE, los gastos vinculados, el aval, el calendario y las condiciones de amortización anticipada.', 'Eraman jarduera-plana, aurrekontuak, kontuak, hileko kobrantza eta ordainketen aurreikuspena, zorra, bermeak eta falta diren baimenak. Eskatu idatziz tasa, UTBa, lotutako gastuak, abala, egutegia eta aurretiazko amortizazioa.')}</p>` +
        row(
          t('Préstamos y financiación pública', 'Maileguak eta finantzaketa publikoa'),
          ext(src.ico, 'ICO') + ' · ' + ext(src.ivf, 'IVF'),
        ) +
        row(t('Financiación y avales', 'Finantzaketa eta abalak'), ext(src.elk, 'Elkargi')) +
        row(t('Método de cálculo', 'Kalkulua'), ext(src.bde, 'Banco de España')) +
        `<p>${t('Comprueba vigencia, finalidad, garantías y entidad tramitadora antes de solicitar una línea.', 'Egiaztatu indarraldia, helburua, bermeak eta erakunde izapidegilea eskaera egin aurretik.')}</p>` +
        projectLink(),
      'briefcase-business',
    )
  );
}
function instant() {
  const bank = budget(p).bank;
  return `<div class="split">${t('Cuota tras carencia', 'Gabealdi ondoko kuota')} · ${esc(p.plan)} <b>${cents(bank?.payment)}</b></div>`;
}
function bankSummary() {
  const b = budget(p),
    l = b.bank;
  if (!l) return errorLoan();
  const good = b.balance >= -0.005;
  return (
    panel(
      `${bankLabel} ${esc(p.plan)}`,
      row(t('Necesidad inicial', 'Hasierako beharra'), money(b.uses)) +
        row(t('Préstamo', 'Mailegua'), cents(l.principal)) +
        row(t('Gastos al firmar', 'Sinadurako gastuak'), cents(l.opening)) +
        stat(
          t('Cuota mensual tras la carencia', 'Gabealdiaren ondoko hileko kuota'),
          cents(l.payment),
        ) +
        row(
          good
            ? t('Saldo al inicio', 'Hasierako saldoa')
            : t('Falta aportar al inicio', 'Hasieran falta dena'),
          cents(Math.abs(b.balance)),
        ) +
        (!good
          ? note(
              t(
                'El préstamo y los fondos propios no cubren todos los desembolsos iniciales.',
                'Maileguak eta baliabide propioek ez dituzte hasierako ordainketa guztiak estaltzen.',
              ),
              true,
            )
          : '') +
        row(t('Intereses totales', 'Interesak guztira'), cents(l.interest)) +
        row(t('Coste financiero total', 'Finantza-kostu osoa'), cents(l.cost)) +
        row(
          t('Cuotas y gastos de un año completo', 'Urte osoko kuotak eta gastuak'),
          money(b.service),
        ) +
        row(
          t('Cobertura orientativa', 'Gutxi gorabeherako estaldura'),
          b.coverage == null ? '—' : fmt(b.coverage, 2) + ' ×',
        ) +
        `<p class="fine">${t('Ventas menos gastos anuales, dividido entre 12 cuotas ordinarias y gastos bancarios anuales. No mide la liquidez mes a mes.', 'Salmentak ken urteko gastuak, 12 kuota arrunten eta urteko banku-gastuen artean zatituta. Ez du hileko likidezia neurtzen.')}</p>` +
        (b.coverage !== null && b.coverage < 1
          ? note(
              t(
                'Con estas cifras la actividad no cubre el pago anual de la deuda.',
                'Datu hauekin jarduerak ez du urteko zorra ordaintzeko adina sortzen.',
              ),
              true,
            )
          : '') +
        (!l.principal
          ? note(
              t(
                'Introduce el importe del préstamo o completa el presupuesto.',
                'Sartu maileguaren zenbatekoa edo osatu aurrekontua.',
              ),
            )
          : ''),
      'calculator',
    ) + gaps()
  );
}
const scheduleNames = [
  t('Mes', 'Hilabetea'),
  t('Cuota', 'Kuota'),
  t('Capital', 'Kapitala'),
  t('Interés', 'Interesa'),
  t('Otros gastos', 'Beste gastuak'),
  t('Deuda pendiente', 'Ordaintzeko zorra'),
];
const scheduleRow = (r) => [r.m, r.paid, r.amort, r.charge, r.charges, r.balance];
function bankCompare() {
  const offers = ['A', 'B'].map((k) => budget(p, p.location, 0, k).bank),
    b = budget(p);
  const items = [
    [
      t('Cuota en carencia', 'Gabealdiko kuota'),
      (x, i) => (+p[i ? 'graceB' : 'grace'] ? x.during : 0),
    ],
    [t('Cuota ordinaria', 'Kuota arrunta'), (x) => x.payment],
    [t('Intereses del plazo completo', 'Epe osoko interesak'), (x) => x.interest],
    [t('Comisiones y gastos', 'Komisioak eta gastuak'), (x) => x.cost - x.interest],
    [t('Coste total de financiar', 'Finantzaketaren kostu osoa'), (x) => x.cost],
    [
      t('Total devuelto con gastos', 'Guztira itzulitakoa gastuekin'),
      (x) => x.principal + x.cost,
    ],
    [
      t('Cuota si el tipo inicial subiera 1 punto', 'Kuota hasierako tasa puntu bat igota'),
      (x, i) => budget(p, p.location, 1, i ? 'B' : 'A').bank?.payment,
    ],
  ];
  return (
    panel(
      t('Dos propuestas, el mismo capital', 'Bi proposamen, kapital bera'),
      `<div class="scroll"><table><thead><tr><th>${t('Concepto', 'Kontzeptua')}</th><th>${bankLabel} A</th><th>${bankLabel} B</th></tr></thead><tbody>${financeDetails()}${items.map(([l, f]) => `<tr><th>${l}</th>${offers.map((x, i) => `<td>${x ? cents(f(x, i)) : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` +
        (offers.some((x) => !x) ? errorLoan() : '') +
        `<p>${t('Sistema francés a tipo fijo, con intereses mensuales sobre saldo vivo. Los gastos iniciales se pagan al firmar y los recurrentes al final de cada año. Los importes se redondean al mostrarlos.', 'Sistema frantsesa tasa finkoarekin, hileko interesak ordaindu gabeko saldoaren gainean. Hasierako gastuak sinatzean eta gainerakoak urte amaieran ordaintzen dira. Kopuruak bistaratzean biribiltzen dira.')}</p>` +
        (b.bank
          ? foldout(
              t('Calendario mensual', 'Hileko egutegia') + ' · ' + esc(p.plan),
              btn('schedule', t('Descargar CSV', 'CSV deskargatu'), 'download') +
                `<div class="scroll tall"><table><thead><tr>${scheduleNames.map((k) => `<th>${k}</th>`).join('')}</tr></thead><tbody>${b.bank.rows
                  .map(
                    (r) =>
                      `<tr>${scheduleRow(r)
                        .map((v, i) => `<td>${i ? cents(v) : v}</td>`)
                        .join('')}</tr>`,
                  )
                  .join('')}</tbody></table></div>`,
            )
          : ''),
      'columns-2',
    ) + flow()
  );
}

function grants() {
  return (
    financeTop(
      t('Ayudas e impuestos', 'Laguntzak eta zergak'),
      t(
        'Verifica las bases antes de contratar o iniciar las obras. Introduce los importes que se apliquen a tu caso.',
        'Egiaztatu oinarriak kontratatu edo obrak hasi aurretik. Sartu zure kasuko zenbatekoak.',
      ),
    ) +
    `<div class="layout"><div>${panel(
      t('Dónde buscar ayudas', 'Non bilatu laguntzak'),
      [
        [
          t('Inversión y competitividad', 'Inbertsioa eta lehiakortasuna'),
          src.dfa,
          t('Diputación Foral de Álava', 'Arabako Foru Aldundia'),
        ],
        [t('Industria y transformación', 'Industria eta eraldaketa'), src.spr, 'SPRI'],
        [t('Eficiencia y renovables', 'Eraginkortasuna eta berriztagarriak'), src.eve, 'EVE'],
        [t('Buscador estatal', 'Estatuko bilatzailea'), src.state, 'Administración General'],
        [t('Programas europeos', 'Europako programak'), src.eu, 'Funding & Tenders'],
      ]
        .map(([label, url, k]) => row(label, ext(url, k)))
        .join('') +
        `<p>${t('Comprueba plazo, tamaño de empresa, ubicación, gastos admitidos, compatibilidad y calendario de cobro. Son buscadores oficiales. La elegibilidad se introduce manualmente.', 'Begiratu epea, enpresaren tamaina, kokapena, gastu onartuak, bateragarritasuna eta kobrantzak. Bilatzaile ofizialak dira. Hautagarritasuna eskuz sartzen da.')}</p>`,
      'search',
    )}
  ${panel(t('Simular una convocatoria', 'Deialdi bat simulatu'), fields(txt('aidName', t('Programa', 'Programa')), select('category', t('Partida financiable', 'Partida finantzagarria'), costNames), select('allowed', t('¿Las bases admiten este gasto?', 'Oinarriek gastua onartzen dute?'), { unknown: pending, no: t('No', 'Ez'), yes: t('Sí, lo he comprobado', 'Bai, egiaztatu dut') }), cashField('eligible', t('Gasto admitido por las bases', 'Onartutako gastua')), cashField('aid', t('Ayuda que solicitarías', 'Eskatuko zenukeen laguntza')), pct('chance', t('Probabilidad que estimas', 'Ustezko probabilitatea')), field('receive', t('Año de cobro', 'Kobrantza urtea'), '', 40, 1, 1)) + `<p>${t('La estimación se limita al gasto admitido y presupuestado. El cobro se imputa al final del año elegido.', 'Estimazioa onartutako eta aurrekontuko gastura mugatzen da. Kobrantza urtearen amaieran sartzen da.')}</p>`, 'badge-euro')}
  ${panel(t('Fiscalidad de tu ubicación', 'Zure kokapeneko zergak'), `<p>${t('Pide al ayuntamiento las liquidaciones de obras (ICIO), bienes inmuebles (IBI), actividades (IAE), tasas y posibles bonificaciones. Confirma con tu asesoría el impuesto sobre sociedades aplicable. Introduce importes netos, sin duplicar partidas.', 'Eskatu udalari obren, higiezinen eta jardueren likidazioak, tasak eta hobariak. Egiaztatu aholkularitzarekin sozietateen gaineko zerga. Sartu zenbateko garbiak behin bakarrik.')}</p>` + fields(cashField('once', t('Al instalarse', 'Ezartzean')), cashField('tax', t('Cada año', 'Urtero'))) + ext(src.tax, t('Hacienda Foral de Álava', 'Arabako Foru Ogasuna')), 'file-text')}</div>
  <aside id="financials">${grantSummary()}</aside></div><div id="scenarios">${horizons()}</div>`
  );
}
function grantSummary() {
  const b = budget(p);
  return panel(
    expectedAid,
    stat(t('Estimación del proyecto', 'Proiektuaren estimazioa'), money(b.expected)) +
      row(t('Base admisible', 'Oinarri onargarria'), money(b.eligible)) +
      row(
        t('Probabilidad introducida', 'Sartutako probabilitatea'),
        p.chance === '' ? '—' : fmt(+p.chance, 2) + ' %',
      ) +
      row(t('Disponible al inicio', 'Hasieran eskuragarri'), '0 €') +
      (p.allowed !== 'yes'
        ? note(
            p.allowed === 'no'
              ? t(
                  'Gasto excluido. No se descuenta la ayuda.',
                  'Baztertutako gastua. Laguntza ez da kentzen.',
                )
              : t(
                  'Hasta comprobar las bases la ayuda computa como cero.',
                  'Oinarriak egiaztatu arte laguntza zero da.',
                ),
            true,
          )
        : note(
            t(
              'La probabilidad es una hipótesis tuya. No equivale a una concesión.',
              'Probabilitatea zure hipotesia da. Ez da emandako laguntza.',
            ),
          )) +
      `<div class="stack">${link('#costes', titles.costes, 'calculator')}${link('#bancos', titles.bancos, 'badge-euro')}</div>`,
  );
}

function territory() {
  const z = places[id] ? id : zone,
    town = d.balance.areas.find((a) => a.code === z),
    all = z === '01';
  const unitRows = all ? rows : rows.filter((a) => a.town === z);
  const local = d.data.census.towns.find((s) => s[0] === z);
  const vals = d.data.indicators['162'],
    pop = metric('162', z);
  const data = vals.values[z]
    .map((n, i) => [vals.years[i], n])
    .filter((x) => Number.isFinite(x[1]))
    .slice(-10);
  const max = Math.max(...data.map((x) => x[1])),
    min = Math.min(...data.map((x) => x[1]));
  const keys = ['162', '3', '18', '19', '198', '61', '56', '43', '27', '26'];
  const second = compareZone && compareZone !== z;
  const coords = data
    .map(
      ([, n], i) =>
        `${(i * 600) / (data.length - 1)},${110 - (90 * (n - min)) / (max - min || 1)}`,
    )
    .join(' ');
  return (
    info(
      t('Conoce el territorio', 'Lurraldea ezagutu'),
      t(
        'Compara los 51 municipios de Álava y consulta el año de cada indicador.',
        'Konparatu Arabako 51 udalerriak eta adierazle bakoitzaren urtea.',
      ),
      link(atlas('overview', z), t('Mapa de indicadores', 'Adierazleen mapa'), 'map'),
    ) +
    `<div class="panel filters">${fields(select('zone', t('Zona', 'Eremua'), { '01': t('Toda Álava', 'Araba osoa'), ...townOptions() }, z, true), select('against', t('Comparar con', 'Konparatu honekin'), { '': t('Sin comparación', 'Konparaziorik gabe'), ...places }, compareZone, true))}</div>
    <div class="layout"><div>${panel(
      esc(places[z]),
      `<div class="fields">${stat(t('Habitantes', 'Biztanleak'), fmt(pop?.value), 'Udalmap · ' + pop?.year)}${stat(t('Espacios en inventario', 'Inbentarioko espazioak'), unitRows.length, 'GeoAraba · 13/12/26')}</div>
    <p>${t('Evolución de la población', 'Biztanleriaren bilakaera')}</p><svg class="trend" role="img" aria-label="${t('Población', 'Biztanleak')} ${fmt(data[0][1])} – ${fmt(data.at(-1)[1])}" viewBox="-4 0 608 124"><path fill="#d9f3e7" d="M0 124 L${coords} L600 124Z"/><polyline fill="none" stroke="#078059" stroke-width="4" points="${coords}"/></svg>
    <div class="split fine"><span>${data[0][0]} · ${fmt(data[0][1])}</span><span>${pop.year} · ${fmt(pop.value)}</span></div>
    <p>${t('Electricidad industrial', 'Industriako argindarra')} · ${fmt(town.industryGWh.at(-1), 2)} GWh · ${d.balance.years.at(-1)} · ${ext(d.balance.sources.industry, 'Udalmap')}</p>` +
        (all
          ? row(t('Establecimientos', 'Establezimenduak'), fmt(d.data.census.total[0])) +
            row(
              t('Empleos en establecimientos', 'Establezimenduetako lanpostuak'),
              fmt(d.data.census.total[1]),
            )
          : local
            ? row(t('Establecimientos', 'Establezimenduak'), fmt(local[3])) +
              row(
                t('Empleos en establecimientos', 'Establezimenduetako lanpostuak'),
                fmt(local[4]),
              )
            : '') +
        (all || local ? `<p>${ext(d.data.sources.dir2.url, 'Eustat · 01/01/2026')}</p>` : '') +
        note(
          t(
            'Los empleos existentes no indican cuántas personas hay disponibles para trabajar. Contrasta los perfiles y tiempos de desplazamiento con Lanbide.',
            'Dauden lanpostuek ez dute erakusten zenbat lagun dauden lan egiteko prest. Egiaztatu profilak eta joan-etorriak Lanbiderekin.',
          ) +
            ' ' +
            ext('https://www.lanbide.euskadi.eus/', 'Lanbide'),
        ) +
        (unitRows.length
          ? btn(
              'town:' + z,
              t('Ver espacios de esta zona', 'Eremuko espazioak ikusi'),
              'map-pin',
              'btn dark',
            )
          : link(
              atlas('parks', z),
              t('Consultar polígonos', 'Industrialdeak ikusi'),
              'factory',
            )),
    )}
    </div><aside>${panel(
      t('Empresas y futuro', 'Enpresak eta etorkizuna'),
      `<div class="stack">${tools()
        .slice(3, 8)
        .map(([h, l, i]) => link(h, l, i))
        .join('')}</div>` +
        row(
          t('Álava en 2045', 'Araba 2045ean'),
          fmt(d.data.projection['2045']) + ' ' + t('hab.', 'bizt.'),
        ) +
        `<small>${ext(d.data.sources.proj.url, t('Proyección de Eustat', 'Eustaten proiekzioa'))}</small>`,
    )}
    ${panel(t('Accesos y logística', 'Sarbideak eta logistika'), `<p>${t('Ordena los espacios por cercanía. Desde cada ficha podrás calcular la ruta por carretera.', 'Ordenatu espazioak hurbiltasunaren arabera. Fitxa bakoitzean errepideko ibilbidea kalkula dezakezu.')}</p><div class="stack">${[2, 1, 0].map((k) => link(map({ node: k, order: 'near' }), nodes[k], ['truck', 'train-front', 'plane'][k])).join('')}${ext('https://www.aena.es/es/vitoria/conocenos/carga-aerea.html', 'Aena · Foronda')}</div>`, 'route')}</aside></div>` +
    panel(
      t('Empleo, renta y actividad', 'Enplegua, errenta eta jarduera'),
      `<div class="scroll"><table><thead><tr><th>Udalmap</th><th>${esc(places[z])}</th>${second ? `<th>${esc(places[compareZone])}</th>` : ''}</tr></thead><tbody>${keys.map((k) => `<tr><th>${ext(metric(k, z)?.url, seriesInfo[k][+(lang === 'eu')])}</th><td>${metricText(k, z)}</td>${second ? `<td>${metricText(k, compareZone)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`,
    )
  );
}
function energy() {
  const a = find(p.location),
    snap = d.history.at(-1),
    bars = snap.demand;
  const counts = bars.filter((x) => x.available > 0);
  const close = a?.xy
    ? bars
        .filter((x) => x.xy)
        .map((x) => ({ ...x, km: distance(a.xy, x.xy) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 4)
    : [];
  return (
    info(
      t('¿Se puede conectar mi empresa?', 'Nire enpresa konekta daiteke?'),
      t(
        'Consulta los datos publicados y prepara la solicitud al gestor de red.',
        'Kontsultatu argitaratutako datuak eta prestatu sare-kudeatzailearentzako eskaera.',
      ),
      link(map({ red: 1 }), t('Mapa eléctrico', 'Sare elektrikoaren mapa'), 'utility-pole'),
    ) +
    selectSite() +
    `<div class="layout"><div>${panel(
      t('Potencia y consumo', 'Potentzia eta kontsumoa'),
      fields(
        field('demand', t('Potencia simultánea', 'Aldi bereko potentzia'), 'kW'),
        field('usage', t('Consumo anual', 'Urteko kontsumoa'), 'kWh'),
        field('water', t('Agua anual', 'Urteko ura'), 'm³'),
      ) +
        tag(`${snap.period} · CNMC · ${snap.retrieved}`) +
        row(
          t(
            'Barras con capacidad disponible positiva',
            'Ahalmen erabilgarri positiboa duten barrak',
          ),
          `${counts.length} / ${bars.length}`,
        ) +
        note(
          t(
            'La distancia a una subestación no garantiza potencia. Pide confirmación escrita de punto, capacidad, coste y plazo.',
            'Azpiestazioarekiko distantziak ez du potentzia bermatzen. Eskatu idatziz puntua, ahalmena, kostua eta epea.',
          ),
          true,
        ) +
        (close.length
          ? close
              .map((x) =>
                row(
                  esc(x.name) + ' · ' + x.kv + ' kV',
                  km(x.km) +
                    ' · ' +
                    (x.available == null ? missing : fmt(x.available, 3) + ' MW'),
                ),
              )
              .join('') +
            `<p>${t('En línea recta desde el centro del recuadro del espacio. El gestor asigna el punto de conexión.', 'Espazioa inguratzen duen laukizuzenaren erditik lerro zuzenean. Kudeatzaileak esleitzen du konexioa.')}</p>`
          : link(
              '#espacios',
              t(
                'Elegir ubicación para ver la red próxima',
                'Aukeratu kokapena inguruko sarea ikusteko',
              ),
              'map-pin',
            )) +
        `<p>${routeAdvice}</p>`,
      'zap',
    )}</div>
  <aside>${panel(t('Estudiar alternativas', 'Aukerak aztertu'), `<div class="stack">${link(map({ energia: 1, ref: a?.code || '' }), t('Simular energía y autoconsumo', 'Energia eta autokontsumoa simulatu'), 'sun')}${link(atlas('power'), t('Generación en Álava', 'Sorkuntza Araban'), 'factory')}${link('#costes', titles.costes, 'calculator')}${link('#ayudas', titles.ayudas, 'badge-euro')}${link('#fuentes', titles.fuentes, 'history')}</div>`)}</aside></div>`
  );
}
function tasks() {
  const a = find(p.location),
    v = [];
  const add = (group, key, title, text, url = src.permits) =>
    v.push({ group, key: key + '-' + (p.location || 'project'), title, text, url });
  add(
    0,
    'seller',
    t('Precio y disponibilidad', 'Prezioa eta erabilgarritasuna'),
    t(
      'Pide al vendedor una oferta fechada, cargas y condiciones de reserva.',
      'Eskatu saltzaileari data duen eskaintza, kargak eta erreserba-baldintzak.',
    ),
    a?.source || src.geo,
  );
  add(
    0,
    'use',
    t('Uso permitido', 'Baimendutako erabilera'),
    t(
      'Presenta al ayuntamiento la referencia, actividad y proceso. Pide informe urbanístico y consulta servidumbres, patrimonio y Natura 2000.',
      'Eman udalari erreferentzia, jarduera eta prozesua. Eskatu hirigintza-txostena eta galdetu zortasunez, ondareaz eta Natura 2000z.',
    ),
    src.geo,
  );
  if (a?.checks?.soil?.length || a?.checks?.flood?.length)
    add(
      0,
      'hazard',
      t('Revisar el cruce ambiental', 'Ingurumen-gainjartzea berrikusi'),
      t(
        'Solicita al ayuntamiento y al organismo competente la delimitación del riesgo y las condiciones.',
        'Eskatu udalari eta erakunde eskudunari arriskuaren mugaketa eta baldintzak.',
      ),
      src.geo,
    );
  add(
    0,
    'power',
    t('Potencia y acometidas', 'Potentzia eta hartuneak'),
    `${p.demand ? fmt(+p.demand) + ' kW · ' : ''}` +
      t(
        'Solicita al distribuidor punto, coste y fecha de conexión. Confirma también el agua con el gestor.',
        'Eskatu banatzaileari konexio-puntua, kostua eta data. Egiaztatu ura kudeatzailearekin.',
      ),
    '#energia',
  );
  add(
    0,
    'finance',
    t('Financiación y ayudas', 'Finantzaketa eta laguntzak'),
    t(
      'Compara ofertas vinculantes y comprueba la fecha de inicio subvencionable antes de comprometer gasto.',
      'Konparatu eskaintza lotesleak eta egiaztatu laguntzaren hasiera-data gastua konprometitu aurretik.',
    ),
    '#bancos',
  );
  add(
    1,
    'local',
    t('Actividad y medio ambiente', 'Jarduera eta ingurumena'),
    t(
      'Entrega memoria y planos al ayuntamiento. Confirma la vía de licencia o comunicación y si hace falta evaluación ambiental.',
      'Eman memoria eta planoak udalari. Egiaztatu lizentzia edo jakinarazpena eta ingurumen-ebaluazioa.',
    ),
  );
  if (p.works)
    add(
      1,
      'works',
      t('Licencia de obra', 'Obra-lizentzia'),
      t(
        'Consulta proyecto técnico, tasas e ICIO en urbanismo municipal.',
        'Galdetu udal-hirigintzan proiektu teknikoaz, tasez eta zergaz.',
      ),
      src.geo,
    );
  if (p.discharge || +p.water > 0)
    add(
      1,
      'water',
      t('Abastecimiento y vertido', 'Hornidura eta isurketa'),
      t(
        'Documenta caudal, composición y destino. Consulta al gestor de saneamiento o a la autoridad hidráulica.',
        'Zehaztu emaria, osaera eta helmuga. Galdetu saneamenduaren kudeatzaileari edo ur-agintaritzari.',
      ),
      src.ura,
    );
  if (p.pollution || p.activity === 'industry')
    add(
      1,
      'aai',
      t('Emisiones, residuos y ruido', 'Isuriak, hondakinak eta zarata'),
      t(
        'Contrasta proceso y capacidad con los umbrales de autorización ambiental y obligaciones de gestión.',
        'Egiaztatu prozesua eta ahalmena ingurumen-baimenaren atalaseekin eta kudeaketa-betebeharrekin.',
      ),
      'https://www.euskadi.eus/informacion/aai/web01-tramite/es/',
    );
  if (p.chemicals)
    add(
      1,
      'seveso',
      t('Sustancias y almacenamiento', 'Substantziak eta biltegiratzea'),
      t(
        'Reúne fichas de seguridad y cantidades máximas. Pide revisión técnica de APQ y de los umbrales y sumas del anexo I de Seveso.',
        'Bildu segurtasun-fitxak eta gehieneko kantitateak. Eskatu APQ eta Sevesoren I. eranskineko atalase eta batuketen berrikuspena.',
      ),
      src.risk,
    );
  if (p.food || p.activity === 'food')
    add(
      2,
      'food',
      t('Registro alimentario', 'Elikadura-erregistroa'),
      t(
        'Consulta con Salud el registro o autorización que corresponde al producto y canal.',
        'Egiaztatu Osasunarekin produktuari eta kanalari dagokien erregistroa edo baimena.',
      ),
      'https://www.euskadi.eus/registro/registro-de-establecimientos-alimentarios/web01-tramite/es/',
    );
  add(
    2,
    'final',
    t('Puesta en marcha', 'Abian jartzea'),
    t(
      'Reúne certificados de instalaciones y seguridad, prevención laboral y justificantes municipales. Revisa el expediente con un técnico.',
      'Bildu instalazioen eta segurtasunaren ziurtagiriak, lan-prebentzioa eta udal-egiaztagiriak. Berrikusi espedientea teknikari batekin.',
    ),
  );
  return v;
}
const stages = [
  t('Antes de reservar', 'Erreserbatu aurretik'),
  t('Antes de las obras', 'Obren aurretik'),
  t('Antes de abrir', 'Ireki aurretik'),
];
function checklist() {
  const ts = tasks();
  return (
    `<p id="count">${ts.filter((k) => p.done[k.key]).length} / ${ts.length} ${t('revisados', 'berrikusita')}</p>` +
    stages
      .map((s, i) =>
        panel(
          `${i + 1}. ${s}`,
          ts
            .filter((k) => k.group === i)
            .map(
              (k) =>
                `<div class="task"><label class="tick"><input type="checkbox" data-done="${esc(k.key)}" ${p.done[k.key] ? 'checked' : ''}>${k.title}</label><p>${k.text} ${k.url.startsWith('#') ? link(k.url, t('Abrir', 'Ireki'), '', 'out') : ext(k.url, t('Consultar', 'Kontsultatu'))}</p></div>`,
            )
            .join(''),
        ),
      )
      .join('')
  );
}
const timeNames = {
  tech: t('Estudio previo', 'Aurretiko azterketa'),
  permit: t('Permisos', 'Baimenak'),
  build: t('Obras', 'Obrak'),
  supply: t('Conexión', 'Konexioa'),
  launch: t('Puesta en marcha', 'Abian jartzea'),
};
function eta() {
  const line = timeline(p);
  if (!line)
    return note(
      t(
        'Introduce los meses de cada etapa. Usa 0 si no aplica.',
        'Idatzi etapa bakoitzeko hilabeteak. Jarri 0 ez badagokio.',
      ),
    );
  const now = new Date(),
    date = new Date(now.getFullYear(), now.getMonth() + line.total, 1);
  const late = p.target && date > new Date(p.target + 'T23:59:59');
  return (
    stat(
      t('Apertura estimada desde hoy', 'Gaurtik aurreikusitako irekiera'),
      line.total + ' ' + months,
      date.toLocaleDateString(lang === 'eu' ? 'eu-ES' : 'es-ES', {
        month: 'long',
        year: 'numeric',
      }),
    ) +
    (late
      ? note(
          t(
            'La estimación supera el mes objetivo.',
            'Aurreikuspenak helburuko hilabetea gainditzen du.',
          ),
          true,
        )
      : '') +
    Object.keys(timeNames)
      .map(
        (k) =>
          `<div class="timebar">${row(timeNames[k], p[k] + ' ' + months)}<div><i style="margin-left:${(100 * { tech: 0, permit: line.setup, build: line.setup + Number(p.permit), supply: line.setup, launch: line.total - p.launch - p.delay }[k]) / (line.total || 1)}%;width:${(100 * p[k]) / (line.total || 1)}%"></i></div></div>`,
      )
      .join('')
  );
}
function permits() {
  return (
    info(
      t('Pasos para abrir', 'Irekitzeko urratsak'),
      t(
        'Marca lo que hayas revisado. Esta lista orientativa cambia según el proceso y la ubicación. Confirma los requisitos con cada organismo.',
        'Markatu berrikusitakoa. Zerrenda prozesuaren eta kokapenaren arabera egokitzen da. Egiaztatu betekizunak erakunde bakoitzarekin.',
      ),
      projectLink(),
    ) +
    selectSite() +
    `<div class="layout"><div>${panel(t('¿Qué incluye la actividad?', 'Zer hartzen du jarduerak?'), select('activity', t('Actividad', 'Jarduera'), projectTypes) + processChoices(), 'factory')}<div id="tasks">${checklist()}</div></div>
  <aside>${panel(t('Calendario de apertura', 'Irekiera-egutegia'), `<p>${t('Usa tus plazos en meses. Se supone que la conexión se tramita en paralelo con permisos y obra. Se añade el retraso del presupuesto.', 'Erabili zure epeak hilabetetan. Konexioa baimenekin eta obrekin batera izapidetzen dela jo da. Aurrekontuko atzerapena gehitzen da.')}</p>` + fields(...Object.entries(timeNames).map(([k, label]) => field(k, label, months, 240, 1)), txt('target', t('Fecha deseada', 'Helburuko data'), '', 'date')) + `<div id="eta">${eta()}</div>`, 'history')}${link('#costes', t('Calcular el coste de un retraso', 'Atzerapenaren kostua kalkulatu'), 'calculator')}</aside></div>`
  );
}

const asof = '26/12/2026';
function sources() {
  const raw = 'observatorio/archive/',
    h = d.history.at(-1),
    g = rows.filter((a) => a.xy).length;
  return (
    info(
      t('Origen y cobertura de los datos', 'Datuen jatorria eta estaldura'),
      t(
        'Cada fuente tiene su propio corte. Verifica las condiciones antes de contratar.',
        'Iturri bakoitzak bere data du. Egiaztatu baldintzak kontratatu aurretik.',
      ),
      link(cases, guide, 'compass'),
    ) +
    freshness() +
    sourceBlock() +
    panel(
      t('Inventario industrial', 'Industria-inbentarioa'),
      `<p>${levels}</p>` +
        row('AAD · GeoAraba · 13/12/2026', ext(src.geo, t('Fuente', 'Iturria'))) +
        row(t('Referencias únicas', 'Erreferentzia bakarrak'), rows.length) +
        row(t('Geometrías disponibles', 'Geometria eskuragarriak'), g) +
        row(
          t('Cruces cartográficos', 'Gainjartze kartografikoak'),
          rows.filter((a) => a.checks).length,
        ) +
        row(
          t('Avisos comerciales', 'Merkataritza-abisuak'),
          rows.filter((a) => a.issue).length,
        ) +
        `<p>${t('Los registros únicos incluyen 99 parcelas, 12 pabellones y 36 oficinas según el campo de tipo de GeoAraba. El recuento previo de 46 pabellones y 2 oficinas no coincide con esta fuente. GILJ21M18 figura dos veces con idéntica geometría y se cuenta una. METJU601 carece de geometría. La fecha y el precio de venta requieren contacto directo.', 'GeoArabako motaren arabera 99 lursail, 12 pabiloi eta 36 bulego daude. Aurreko sailkapen bat bestelakoa zen. GILJ21M18 bi aldiz agertzen da geometria berarekin eta behin zenbatzen da. METJU601 ez dago kokatuta. Salmenta data eta prezioa zuzenean egiaztatu behar dira.')}</p>
  <p>${t('Las distancias usan la fórmula de Haversine desde el centro del rectángulo de cada geometría a los puntos publicados. Los cruces son orientativos. Ortofotos PNOA. GeoAraba, Diputación Foral de Álava, CC BY 4.0.', 'Distantziek Haversineren formula erabiltzen dute geometriaren laukizuzenaren erditik argitaratutako puntuetara. Gainjartzeak orientagarriak dira. PNOA ortoargazkiak. GeoAraba, Arabako Foru Aldundia, CC BY 4.0.')}</p>
  <div class="actions">${link('geo/listings.json', t('Inventario', 'Inbentarioa'), 'braces')}${link('geo/checks.json', t('Cruces', 'Gainjartzeak'), 'braces')}${link('geo/poi.json', t('Destinos', 'Helmugak'), 'braces')}</div>`,
    ) +
    panel(
      t('Red eléctrica y territorio', 'Sare elektrikoa eta lurraldea'),
      row(
        'CNMC · ' + h.period + ' · ' + h.retrieved,
        link(map({ red: 1 }), t('Cambios en la red', 'Sareko aldaketak'), '', 'out'),
      ) +
        d.history
          .slice()
          .reverse()
          .map(
            (s) =>
              `<div class="strip">${s.period} ${['manifest', 'demand', 'generation', 'td', 'tg'].map((k) => link(`${raw}${s.period}/${k}.json`, k, '', 'out')).join(' ')}</div>`,
          )
          .join('') +
        row(
          'REE',
          link(
            'observatorio/ree.json',
            t('Histórico de publicaciones', 'Argitalpenen historikoa'),
            '',
            'out',
          ),
        ) +
        row(
          'Udalmap · Eustat · ' + d.data.date,
          link('atlas/data.json', t('Series y fuentes', 'Serieak eta iturriak'), '', 'out'),
        ) +
        row(
          t('Consumos', 'Kontsumoak') + ' · ' + d.balance.asOf,
          link('geo/balance.json', t('Datos municipales', 'Udal-datuak'), '', 'out'),
        ) +
        note(
          t(
            'Los cambios eléctricos se consultan en el observatorio. Los demás cortes se revisan de forma manual. No enviamos alertas.',
            'Aldaketa elektrikoak behatokian kontsultatzen dira. Gainerako datak eskuz berrikusten dira. Ez dugu abisurik bidaltzen.',
          ),
        ),
    ) +
    panel(
      t('Cálculos y límites', 'Kalkuluak eta mugak'),
      `<p>${asof} · ${combined}</p><p>${bankCaution}</p>` +
        ext(src.bde, 'Banco de España') +
        `<p>${t('Solo las comparaciones de ejemplo contienen un estudio manual de agrupaciones. Una ficha individual no acredita edificabilidad, empleo disponible ni conexión.', 'Adibideko konparazioek bakarrik dute multzoen eskuzko azterketa. Fitxa indibidualak ez du eraikigarritasunik, langile eskuragarririk edo konexiorik egiaztatzen.')}</p>`,
    )
  );
}
function report() {
  const a = find(p.location),
    b = budget(p);
  return (
    info(
      esc(p.title) || titles.informe,
      t(
        'Resumen para revisar con el banco, el ayuntamiento y tu equipo.',
        'Bankuarekin, udalarekin eta taldearekin berrikusteko laburpena.',
      ) +
        ' · ' +
        new Date().toLocaleDateString('es-ES'),
      link('#proyecto', titles.proyecto, 'briefcase-business') +
        btn(
          'print',
          t('Imprimir o guardar PDF', 'Inprimatu edo PDFa gorde'),
          'printer',
          'btn dark',
        ),
    ) +
    briefNotice() +
    `<div class="layout equal"><div>${panel(
      t('Proyecto', 'Proiektua'),
      row(
        t('Objetivo', 'Helburua'),
        p.purpose === 'expand'
          ? t('Ampliación', 'Handitzea')
          : t('Nueva implantación', 'Kokapen berria'),
      ) +
        row(t('Actividad', 'Jarduera'), projectTypes[p.activity] + ' · ' + esc(p.cnae)) +
        row(t('Proceso', 'Prozesua'), esc(p.process) || '—') +
        row(
          t('Espacio mínimo', 'Gutxieneko espazioa'),
          types[p.kind] + ' · ' + (p.min ? fmt(+p.min) + ' m²' : '—'),
        ) +
        row(
          t('Empleo y turnos', 'Enplegua eta txandak'),
          esc(p.jobs || '—') + ' · ' + esc(p.shifts),
        ) +
        row(t('Perfiles', 'Profilak'), esc(p.people) || '—') +
        row(
          t('Suministros', 'Hornidurak'),
          `${esc(p.demand || '—')} kW · ${esc(p.usage || '—')} kWh · ${esc(p.water || '—')} m³`,
        ) +
        (a
          ? `<h3>${refName(a)}</h3>${state(a)}<p>${reasonText(a)}</p>${link(slug(a), titles.ficha, 'map-pin')}`
          : link('#espacios', t('Seleccionar ubicación', 'Aukeratu kokapena'), 'map-pin')) +
        progress(),
    )}
 ${p.purpose === 'expand' && p.homeRef ? row(t('Sede de origen', 'Jatorrizko egoitza'), esc(p.homeRef)) : ''}
  ${panel(
    t('Partidas iniciales', 'Hasierako partidak'),
    Object.entries(costNames)
      .map(([k, l]) =>
        row(l, k === 'land' ? money(b.property) : p[k] === '' ? missing : money(+p[k])),
      )
      .join('') +
      row(t('Tributos iniciales', 'Hasierako zergak'), money(+p.once)) +
      row(t('Fondos propios', 'Baliabide propioak'), money(+p.equity)) +
      row(profitCaption, p.revenue === '' ? missing : money(+p.revenue)) +
      row(t('Ayuda', 'Laguntza'), esc(p.aidName) || '—') +
      row(expectedAid, money(b.expected) + ' · ' + t('año ', 'urtea ') + esc(p.receive)),
  )}</div><div>
  ${costSummary()}${bankSummary()}</div></div><div class="layout equal"><div>${surroundings(a)}${modelReport(a)}</div><div>${healthKeys.some((k) => p[k] !== '') ? diagnosis(true) : link('#solvencia', titles.solvencia, 'scale')}</div></div>${horizons()}${bankCompare()}${panel(t('Plazos estimados', 'Aurreikusitako epeak'), eta())}${checklist()}${a ? panel(t('Ficha y fuentes', 'Fitxa eta iturriak'), matrixTable([a])) : ''}<p>${bankCaution}</p>` +
    link('#fuentes', titles.fuentes, 'history')
  );
}
function routeChange(top = true) {
  teardown();
  teardown = () => {};
  const [key, encoding = ''] = location.hash.slice(1).split('/');
  if (key === 'espacios' && route === 'proyecto') {
    q = '';
    mode = 'good';
    sort = 'match';
    page = 1;
  }
  route = Object.hasOwn(titles, key) ? key : 'inicio';
  try {
    id = decodeURIComponent(encoding);
  } catch {
    id = '';
  }
  loadLists();
  if (route === 'comparar' && id) {
    chosen = [...new Set(id.split('|'))].filter(find).slice(0, 4);
  }
  if (route === 'guardados') {
    mode = 'all';
    q = '';
  }
  const pages = {
    inicio: home,
    entorno: around,
    estudio: studio,
    solvencia: solvency,
    proyecto: project,
    espacios: inventory,
    guardados: inventory,
    ficha: () => detail(find(id)),
    comparar: compare,
    territorio: territory,
    energia: energy,
    costes: costs,
    bancos: banks,
    ayudas: grants,
    tramites: permits,
    informe: report,
    fuentes: sources,
  };
  document.title =
    (route === 'inicio'
      ? t('Instala tu empresa en Álava', 'Kokatu zure enpresa Araban')
      : titles[route]) + ' · ArabaLur';
  header();
  footer();
  $('#content').innerHTML =
    route === 'inicio'
      ? home()
      : `<div class="wrap page view-${route}">${trail()}${pages[route]()}</div>`;
  const mount = (selector, fn) => {
    const el = $(selector);
    if (el)
      fn(el).catch((e) => {
        console.error(e);
        if (el.isConnected) el.innerHTML = problem();
      });
  };
  updateExpansion();
  mount('#plant', mountStudio);
  mount('#near', mountArea);
  mount('#commute', transportComparison);
  mount('#quickData', (box) => quickData(box, find(route === 'ficha' ? id : p.location)));
  mount('#sketch', async (box) => {
    const site = await geoLoad('plant/' + encodeURIComponent(p.modelCode));
    const v = modelRead();
    if (box.isConnected && v)
      box.innerHTML = planSVG(
        { ...site, lots: d.land[p.modelCode].lots },
        v,
        testFit(site, v),
        { after: true, neighbours: true, cad: true },
      );
  });
  $('.trail [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  if ($('#list')) results();
  if (top) {
    $('#content').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function redraw() {
  updateExpansion();
  if ($('#health')) $('#health').innerHTML = diagnosis();
  if ($('#list')) {
    page = 1;
    results();
  }
  if ($('#briefSummary')) $('#briefSummary').innerHTML = progress();
  if ($('#financials') && route !== 'informe')
    $('#financials').innerHTML = {
      costes: costSummary,
      bancos: bankSummary,
      ayudas: grantSummary,
    }[route]();
  if ($('.mobileQuote')) $('.mobileQuote').innerHTML = instant();
  if ($('#banks')) $('#banks').innerHTML = bankCompare();
  if ($('#scenarios')) $('#scenarios').innerHTML = horizons();
  if ($('#tasks')) $('#tasks').innerHTML = checklist();
  if ($('#eta')) $('#eta').innerHTML = eta();
  if ($('#singleMatrix')) $('#singleMatrix').innerHTML = matrixTable([find(id)]);
  if ($('#comparecost')) {
    const arr = chosen.map(find).filter(Boolean);
    $('#comparecost').innerHTML = compareCost(arr);
    const matrixEl = $('#matrices');
    if (matrixEl) matrixEl.innerHTML = matrixTable(arr);
  }
}
function syncForm(e) {
  const el = e.target,
    { field: key, price, done } = el.dataset;
  if (el.id === 'search') {
    q = el.value;
    redraw();
    return;
  }
  if (el.id === 'scope') {
    mode = el.value;
    redraw();
    return;
  }
  if (el.id === 'sort') {
    sort = el.value;
    redraw();
    return;
  }
  if (el.id === 'zone') {
    zone = el.value;
    location.hash = 'territorio/' + zone;
    return;
  }
  if (el.id === 'against') {
    compareZone = el.value;
    routeChange(false);
    return;
  }
  if (!key && !price && !done) return;
  if (!el.validity.valid) {
    el.setAttribute('aria-invalid', 'true');
    message(
      t(
        'Valor inválido. Se conserva el último válido.',
        'Balioa ez da zuzena. Azken balio zuzena mantendu da.',
      ),
    );
    return;
  }
  el.removeAttribute('aria-invalid');
  if (key) p[key] = el.type === 'checkbox' ? el.checked : el.value;
  if (price) {
    if (el.value === '') delete p.prices[price];
    else p.prices[price] = +el.value;
  }
  if (done) {
    if (el.checked) p.done[done] = true;
    else delete p.done[done];
  }
  persist();
  if (done) {
    const ts = tasks();
    $('#count').textContent =
      `${ts.filter((k) => p.done[k.key]).length} / ${ts.length} ` +
      t('revisados', 'berrikusita');
  } else redraw();
}
function verify(label, ok) {
  const dlg = $('#prompt');
  dlg.innerHTML = `<form method="dialog"><h2>${label}</h2><div class="actions"><button value="cancel" class="btn">${t('Cancelar', 'Utzi')}</button><button value="yes" class="btn dark">${t('Continuar', 'Jarraitu')}</button></div></form>`;
  dlg.returnValue = '';
  dlg.onclose = () => {
    if (dlg.returnValue === 'yes') ok();
  };
  dlg.showModal();
}
const replaceDraft = t(
  '¿Sustituir el borrador de esta pestaña? Guarda una copia si quieres conservarlo.',
  'Fitxa honen zirriborroa ordeztu? Gorde kopia bat mantendu nahi baduzu.',
);
function sample(k) {
  const [min, demand, jobs, usage, water, equipment, equity, construction] = {
    log: [30000, 1000, 80, 2800000, 5000, 350000, 2000000, 4500000],
    industry: [15000, 5000, 60, 22000000, 8000, 4000000, 3000000, 3500000],
    food: [12000, 600, 40, 1300000, 30000, 850000, 900000, 2100000],
  }[k];
  return clean({
    activity: k,
    kind: '0',
    example: true,
    title: projectTypes[k],
    min,
    jobs,
    demand,
    usage,
    water,
    equipment,
    construction,
    equity,
    food: k === 'food',
    discharge: k === 'food',
    works: true,
    node: k === 'log' ? '2' : 'none',
    pay: 41000,
    unitPower: 0.14,
    unitWater: 2.1,
    shifts: k === 'industry' ? '3' : '1',
  });
}
function downloadSchedule() {
  const b = budget(p);
  if (!b.bank) return;
  const data = csv([
    scheduleNames,
    [0, 0, 0, 0, +b.bank.opening.toFixed(2), b.principal],
    ...b.bank.rows.map((r) => scheduleRow(r).map((v) => +v.toFixed(2))),
  ]);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
  a.download = 'ArabaLur-' + p.plan + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function changePlan(next) {
  store('draft3d', {});
  p = clean(next);
  q = '';
  page = 1;
  mode = 'all';
  persist();
  routeChange();
}
function updateChosen(arr) {
  chosen = arr;
  store('cmp', arr, true);
  if (route === 'comparar' && id) history.replaceState(null, '', '#comparar');
}
function toggleKey(list, key) {
  return list.includes(key) ? list.filter((x) => x !== key) : [...list, key];
}
function closeMenus() {
  $('#mobile').hidden = true;
  $('#language').hidden = true;
  $('#toggle').setAttribute('aria-expanded', 'false');
}
async function actions(e) {
  const el = e.target.closest('button,a');
  if (!el) {
    closeMenus();
    return;
  }
  if (el.dataset.lang) store('lang', el.dataset.lang, true);
  const action = el.dataset.action || '';
  const [key, ...rest] = action.split(':'),
    k = rest.join(':');
  if (key === 'menu' || key === 'lang') {
    const pane = key === 'menu' ? $('#mobile') : $('#language'),
      hidden = pane.hidden;
    closeMenus();
    pane.hidden = !hidden;
    $('#toggle').setAttribute('aria-expanded', String(!$('#mobile').hidden));
    return;
  }
  closeMenus();
  if (el.dataset.kind) {
    p.kind = el.dataset.kind;
    mode = 'good';
    q = '';
    page = 1;
    persist();
  }
  if (!key) return;
  switch (key) {
    case 'copyrequest':
      try {
        await navigator.clipboard.writeText(bankRequest);
        message(t('Solicitud copiada', 'Eskaera kopiatu da'));
      } catch {
        window.prompt(t('Copia este texto', 'Kopiatu testu hau'), bankRequest);
      }
      break;
    case 'wipehealth':
      verify(
        t(
          'Vaciar los datos de solvencia del borrador',
          'Zirriborroko kaudimen-datuak garbitu',
        ),
        () => {
          for (const k of healthKeys) p[k] = '';
          persist();
          routeChange(false);
        },
      );
      break;
    case 'filters': {
      const open = $('.searchPanel').classList.toggle('expanded');
      el.setAttribute('aria-expanded', String(open));
      el.innerHTML =
        ic('sliders-horizontal') +
        (open
          ? t('Ocultar filtros', 'Ezkutatu iragazkiak')
          : t('Filtros del proyecto', 'Proiektuaren iragazkiak'));
      break;
    }
    case 'clear':
      Object.assign(p, { kind: 'all', min: '', node: 'none', maxKm: '', town: '' });
      q = '';
      mode = 'all';
      sort = 'match';
      page = 1;
      persist();
      routeChange(false);
      break;
    case 'town':
      p.town = k === '01' ? '' : k;
      q = '';
      mode = 'good';
      page = 1;
      persist();
      location.hash = 'espacios';
      break;
    case 'more':
      page++;
      results();
      break;
    case 'star':
      marks = toggleKey(marks, k);
      store('saved', marks, true);
      header();
      if ($('#list')) results();
      else routeChange(false);
      break;
    case 'compare':
      if (!chosen.includes(k) && chosen.length === 4) {
        message(
          t(
            'Ya has elegido cuatro espacios. Quita uno para añadir otro.',
            'Lau espazio aukeratu dituzu. Kendu bat beste bat gehitzeko.',
          ),
        );
        return;
      }
      updateChosen(toggleKey(chosen, k));
      if ($('#list')) results();
      else routeChange(false);
      break;
    case 'emptycmp':
      updateChosen([]);
      results();
      break;
    case 'choose':
    case 'costsite':
      p.location = k;
      persist();
      location.hash = key === 'choose' ? 'proyecto' : 'bancos';
      break;
    case 'detach':
      p.location = '';
      persist();
      routeChange(false);
      break;
    case 'example':
      verify(replaceDraft, () => changePlan(sample(k)));
      break;
    case 'reset':
      verify(replaceDraft, () => changePlan({}));
      break;
    case 'saveplan': {
      const list = read('myProjects', [], true);
      const label =
        (p.title || projectTypes[p.activity]) + ' · ' + new Date().toLocaleString('es-ES');
      if (!store('myProjects', [{ label, p }, ...list], true))
        return message(t('No se pudo guardar la copia.', 'Ezin izan da kopia gorde.'));
      routeChange(false);
      message(t('Copia guardada en este navegador.', 'Kopia nabigatzaile honetan gorde da.'));
      break;
    }
    case 'delete':
      verify(t('¿Borrar esta copia local?', 'Tokiko kopia hau ezabatu?'), () => {
        store(
          'myProjects',
          read('myProjects', [], true).filter((_, i) => String(i) !== k),
          true,
        );
        routeChange(false);
      });
      break;
    case 'load':
      verify(replaceDraft, () => changePlan(read('myProjects', [], true)[k]?.p));
      break;
    case 'schedule':
      downloadSchedule();
      break;
    case 'share': {
      const url = new URL('./', location.href);
      url.searchParams.set('lang', lang);
      url.hash = 'comparar/' + encodeURIComponent(chosen.join('|'));
      try {
        await navigator.clipboard.writeText(url.href);
        message(
          t(
            'Enlace copiado. Solo incluye las referencias.',
            'Esteka kopiatu da. Erreferentziak soilik ditu.',
          ),
        );
      } catch {
        window.prompt(t('Copia este enlace', 'Kopiatu esteka hau'), url.href);
      }
      break;
    }
    case 'print':
      window.print();
      break;
  }
}

const healthLabels = {
  funds: t(
    'Caja anual disponible antes de pagar deudas',
    'Zorrak ordaindu aurreko urteko kutxa erabilgarria',
  ),
  existingService: t('Cuotas anuales de deudas actuales', 'Egungo zorren urteko kuotak'),
  shortAssets: t('Activo corriente', 'Aktibo korrontea'),
  shortLiabilities: t('Pasivo corriente', 'Pasibo korrontea'),
  netAssets: t('Patrimonio neto', 'Ondare garbia'),
  assets: t('Activo total', 'Aktiboa guztira'),
  debt: t('Deuda financiera pendiente', 'Ordaintzeko finantza-zorra'),
  ebitda: t('EBITDA anual previsto', 'Aurreikusitako urteko EBITDA'),
};
const bankRequest = t(
  'Solicito el documento Información Financiera-Pyme de mi empresa, incluida la calificación del riesgo y su explicación. Les ruego que me comuniquen previamente la documentación necesaria, el plazo y el coste, si procede.',
  'Nire enpresaren ETEentzako Finantza Informazioa dokumentua eskatu nahi dut, arriskuaren kalifikazioa eta azalpena barne. Jakinaraz iezadazue aldez aurretik zer agiri behar diren, epea eta, halakorik bada, kostua.',
);
function solvency() {
  const inp = (k) =>
    field(
      k,
      healthLabels[k],
      '€',
      1e12,
      'any',
      ['funds', 'netAssets', 'ebitda'].includes(k) ? -1e12 : 0,
    );
  return (
    financeTop(
      t('Antes de pedir crédito', 'Kreditua eskatu aurretik'),
      t(
        'Comprueba si la empresa puede atender la nueva cuota y cómo solicitar la calificación de tu banco.',
        'Egiaztatu enpresak kuota berria ordain dezakeen eta nola eskatu bankuaren kalifikazioa.',
      ),
    ) +
    `<div class="layout"><div>${panel(t('Cómo conocer tu calificación bancaria', 'Nola jakin zure banku-kalifikazioa'), `<p>${t('Si eres pyme o autónomo, pide a tu entidad el documento Información Financiera-Pyme. Incluye la calificación de riesgo que te asigna y el historial de financiación. Revisa también en CIRBE los préstamos y avales declarados a tu nombre.', 'ETEa edo autonomoa bazara, eskatu bankuari Información Financiera-Pyme dokumentua. Erakundeak emandako arrisku-kalifikazioa eta finantzaketa-historia jasotzen ditu. Begiratu CIRBEn zure izenean aitortutako maileguak eta abalak ere.')}</p><div class="actions">${ext('https://clientebancario.bde.es/pcb/es/menu-horizontal/podemosayudarte/pymesautonomos/guia_textual/financiacion-a-pymes/', 'Información Financiera-Pyme')}${ext('https://clientebancario.bde.es/pcb/es/menu-horizontal/podemosayudarte/cirbe/', t('Pedir informe CIRBE', 'CIRBE txostena eskatu'))}</div>` + foldout(t('Texto para solicitarlo al banco', 'Bankuari eskatzeko testua'), `<p>${bankRequest}</p>` + btn('copyrequest', t('Copiar solicitud', 'Eskaera kopiatu'), 'copy')), 'badge-check')}
    ${panel(t('1 · Préstamo del proyecto', '1 · Proiektuaren mailegua'), fields(field('ownLoan', t('Importe solicitado', 'Eskatutako kopurua'), '€'), select('plan', t('Oferta a analizar', 'Aztertzeko eskaintza'), { A: 'A', B: 'B' })) + `<p>${t('Si dejas el importe vacío, se calcula desde tu presupuesto. Ajusta el tipo, plazo y comisiones en', 'Zenbatekoa hutsik uzten baduzu, aurrekontutik kalkulatuko da. Doitu tasa, epea eta komisioak hemen')} ${link('#bancos', titles.bancos, '', 'out')}.</p>`)}
    ${panel(t('2 · Un año normal de actividad', '2 · Jardueraren ohiko urte bat'), `<p>${t('Incluye el nuevo proyecto y el resto de la empresa. Descuenta de la caja impuestos, circulante e inversión de mantenimiento. Incluye capital e intereses en las cuotas actuales. Introduce 0 si no existen.', 'Sartu proiektu berria eta gainerako jarduera. Kendu kutxatik zergak, zirkulatzailea eta mantentze-inbertsioa. Sartu kapitala eta interesak egungo kuotetan. Idatzi 0 halakorik ez badago.')}</p>` + fields(inp('funds'), inp('existingService'), inp('ebitda'), inp('debt')) + `<p class="fine">${t('EBITDA es el resultado antes de intereses, impuestos y amortizaciones. La deuda pendiente debe excluir el préstamo solicitado.', 'EBITDA interesak, zergak eta amortizazioak kendu aurreko emaitza da. Ez sartu eskatutako mailegua ordaintzeko zorrean.')}</p>`)}
    ${panel(t('3 · Último balance cerrado', '3 · Itxitako azken balantzea'), fields(...healthKeys.slice(2, 6).map(inp)) + `<p class="fine">${t('El cálculo se realiza en esta pestaña. Si guardas el proyecto, los importes se conservarán en este navegador.', 'Kalkulua fitxa honetan egiten da. Proiektua gordez gero, zenbatekoak nabigatzailean gordeko dira.')}</p>` + btn('wipehealth', t('Vaciar datos de empresa', 'Enpresaren datuak garbitu'), 'trash-2'))}
    </div><aside><div id="health" aria-live="polite">${diagnosis()}</div></aside></div>`
  );
}
function diagnosis(print = false) {
  const r = health(p),
    b = r.b,
    ratio = (n) => (n == null ? '—' : fmt(n, 2) + ' ×');
  const guidance = {
    cash: t(
      'Revisa el plazo o aporta más capital para reducir las cuotas.',
      'Berrikusi epea edo handitu kapitala kuotak murrizteko.',
    ),
    current: t(
      'Prepara una previsión mensual de cobros y pagos.',
      'Prestatu hileko kobrantzen eta ordainketen aurreikuspena.',
    ),
    capital: t(
      'Revisa los fondos propios con tu asesoría.',
      'Aztertu funts propioak aholkularitzarekin.',
    ),
    debt: t(
      'Justifica el resultado operativo y presenta un calendario de deuda.',
      'Justifikatu ustiapen-emaitza eta aurkeztu zorraren egutegia.',
    ),
    gap:
      t(
        'Falta cubrir la inversión y los gastos de apertura.',
        'Inbertsioa eta irekiera-gastuak estali behar dira.',
      ) +
      ' ' +
      money(-b.balance),
  };
  const label = [
    t('Margen favorable', 'Marjina ona'),
    t('Revisar antes de solicitar', 'Berrikusi eskatu aurretik'),
    t('Déficit o desequilibrio', 'Defizita edo desoreka'),
  ][r.level];
  return panel(
    t('Evaluación orientativa', 'Gutxi gorabeherako ebaluazioa'),
    row(bankLabel + ' ' + esc(p.plan), money(b.principal)) +
      row(t('Nuevo pago anual', 'Urteko ordainketa berria'), money(b.service)) +
      (!label
        ? note(
            !b.bank
              ? t('Revisa las condiciones del préstamo.', 'Berrikusi maileguaren baldintzak.')
              : !b.principal
                ? t('Indica el préstamo que necesitas.', 'Adierazi behar duzun mailegua.')
                : r.incomplete.length
                  ? t('Faltan datos', 'Datuak falta dira') +
                    ' · ' +
                    r.incomplete.length +
                    ' / 8'
                  : t(
                      'Comprueba que el activo sea positivo, el balance sea coherente y la deuda tenga cuotas.',
                      'Egiaztatu aktiboa positiboa dela, balantzea koherentea dela eta zorrak kuotak dituela.',
                    ),
            !r.incomplete.length,
          )
        : `<div class="verdict v${r.level}"><strong>${label}</strong><small>${t('Tras pagar todas las cuotas quedarían', 'Kuota guztiak ordaindu ondoren geratuko lirateke')}</small><b>${money(+p.funds - r.service)} / ${t('año', 'urte')}</b></div>` +
          row(t('Servicio total de deuda', 'Zorraren zerbitzu osoa'), money(r.service)) +
          row(t('Cobertura de pagos', 'Ordainketen estaldura'), ratio(r.cover)) +
          row(t('En escenario adverso', 'Egoera okerragoan'), ratio(r.stress)) +
          row(
            t('Liquidez corriente', 'Likidezia korrontea'),
            r.liquid === null
              ? t('Sin pasivo corriente', 'Pasibo korronterik gabe')
              : ratio(r.liquid),
          ) +
          row(t('Patrimonio / activo', 'Ondarea / aktiboa'), fmt(100 * r.net, 1) + ' %') +
          row(t('Deuda futura / EBITDA', 'Etorkizuneko zorra / EBITDA'), ratio(r.leverage)) +
          (r.reasons.length
            ? `<ul>${r.reasons.map((k) => `<li>${guidance[k]}</li>`).join('')}</ul>`
            : `<p>${t('Prepara cuentas anuales, previsión de tesorería, presupuestos y garantías para la reunión.', 'Prestatu urteko kontuak, diruzaintzaren aurreikuspena, aurrekontuak eta bermeak bilerarako.')}</p>`)) +
      `<p class="fine">${t('Simulación interna de ArabaLur. El banco valora también el historial, el sector y las garantías. Solo la entidad emite su calificación y decide la concesión.', 'ArabaLurren barne-simulazioa. Bankuak historia, sektorea eta bermeak ere aztertzen ditu. Erakundeak bakarrik ematen du bere kalifikazioa eta erabakitzen du mailegua onartzea.')}</p>` +
      (print
        ? link('#solvencia', titles.solvencia)
        : foldout(
            t('Qué se calcula', 'Zer kalkulatzen da'),
            `<p>${t('Caja anual dividida entre cuotas actuales, doce cuotas ordinarias nuevas y gastos anuales. La prueba adversa resta el 20 % del valor absoluto de la caja y suma un punto al tipo nuevo.', 'Urteko kutxa zati egungo kuotak, hamabi kuota arrunt berri eta urteko gastuak. Proba kaltegarriak kutxaren balio absolutuaren % 20 kentzen du eta puntu bat gehitzen dio tasa berriari.')}</p><p>${t('Criterios propios, ilustrativos. Déficit si la cobertura es inferior a 1, el patrimonio no es positivo o falta financiación inicial. Revisar si la cobertura es inferior a 1,25 o cae por debajo de 1 en la prueba, el activo corriente no cubre el pasivo corriente, el patrimonio es inferior al 20 % del activo, el EBITDA no es positivo o la deuda supera 4 veces el EBITDA. Favorable si se superan todas las comprobaciones.', 'Adibideko irizpide propioak. Defizita, estaldura 1etik beherakoa bada, ondarea positiboa ez bada edo hasierako finantzaketa falta bada. Berrikusi estaldura 1,25etik edo proban 1etik beherakoa bada, aktibo korronteak pasibo korrontea estaltzen ez badu, ondarea aktiboaren % 20tik beherakoa bada, EBITDA positiboa ez bada edo zorra EBITDA halako 4 baino handiagoa bada. Gainerakoetan, marjina ona.')}</p>` +
              ext(
                'https://boe.es/buscar/act.php?id=BOE-A-2016-6606',
                'Banco de España · Circular 6/2016',
              ),
          ) +
          `<div class="actions">${link('#bancos', titles.bancos, 'badge-euro')}${projectLink()}</div>`),
    'scale',
  );
}

let teardown = () => {},
  leafPromise;
const files = new Map();
function getData(key) {
  if (!files.has(key))
    files.set(
      key,
      fetch(key + '.json')
        .then((r) => {
          if (!r.ok) throw Error(key);
          return r.json();
        })
        .catch((e) => {
          files.delete(key);
          throw e;
        }),
    );
  return files.get(key);
}
const geoLoad = (key) => getData('portal/industrial/' + key);
const nearLink = (k) => '#entorno/' + encodeURIComponent(k);
const planLink = (k) => '#estudio/' + encodeURIComponent(k);
const plots = () => rows.filter((r) => r.kind === 0 && r.thumb);
const standard = () => plots().find((a) => a.code === 'GILJ21G18') || plots()[0];
const shortRef = (k) => (k.length === 11 ? k.slice(1, 3) + k.slice(5) : k);
const titleOf = (a) => a.title + ' · ' + a.ref;
const met = (m) => (Number.isFinite(m) ? (m < 1000 ? fmt(m) + ' m' : km(m / 1000)) : missing);
function trail() {
  const a =
    route === 'ficha'
      ? find(id)
      : ['estudio', 'entorno'].includes(route)
        ? find(id) || find(p.location)
        : find(p.location);
  const near = a?.xy ? nearLink(a.code) : '#entorno';
  const plant = a?.kind === 0 && a.thumb ? planLink(a.code) : '#estudio';
  const links = [
    ['proyecto', titles.proyecto],
    ['espacios', titles.espacios],
    ['entorno', t('Entorno', 'Ingurunea'), near],
    ['estudio', t('Implantación 3D', '3D kokapena'), plant],
    ['costes', t('Presupuesto', 'Aurrekontua')],
    ['solvencia', t('Crédito', 'Kreditua')],
    ['informe', titles.informe],
  ];
  const current =
    {
      ficha: 'espacios',
      guardados: 'espacios',
      comparar: 'espacios',
      territorio: 'entorno',
      bancos: 'solvencia',
      ayudas: 'costes',
    }[route] || route;
  return `<nav class="trail" aria-label="${t('Pasos del proyecto', 'Proiektuaren urratsak')}">${links.map(([k, label, h], i) => `<a ${k === current ? 'aria-current="step"' : ''} href="${esc(h || '#' + k)}"><i>${i + 1}</i>${label}</a>`).join('')}</nav>`;
}
function nearbyButtons(a) {
  if (!a?.xy) return '';
  return `<div class="actions launch">${link(nearLink(a.code), t('Catastro, empresas y transporte', 'Katastroa, enpresak eta garraioa'), 'map-pinned')}${a.kind === 0 && a.thumb ? link(planLink(a.code), titles.estudio, 'box', 'btn dark') : ''}</div>`;
}
function around() {
  return (
    info(
      t('¿Qué hay alrededor?', 'Zer dago inguruan?'),
      t(
        'Elige un polígono o un espacio para ver empresas, transporte y parcelas. También puedes buscar por referencia catastral.',
        'Aukeratu industrialdea edo espazioa enpresak, garraioa eta lursailak ikusteko. Katastro-erreferentziaren bidez ere bila dezakezu.',
      ),
      projectLink(),
    ) + `<div id="near" aria-busy="true">${waiting()}</div>`
  );
}
const waiting = () =>
  `<p role="status">${t('Cargando datos locales…', 'Tokiko datuak kargatzen…')}</p>`;
const problem = () =>
  note(
    t(
      'No se han podido leer los datos. Recarga la página para volver a intentarlo.',
      'Ezin izan dira datuak irakurri. Kargatu berriro orria.',
    ),
    true,
  );
const cadPortal = 'https://web.araba.eus/es/hacienda/catastro';
function renderParcel(r, rec) {
  if (!rec)
    return note(
      esc(r) +
        ' · ' +
        t(
          'No aparece en este corte. Verifica si ha cambiado la referencia.',
          'Ez da ageri bertsio honetan. Egiaztatu erreferentzia aldatu den.',
        ),
      true,
    );
  const [sqm, x, y, buildings = []] = rec;
  const types = {
    industrial: t('Industrial', 'Industria'),
    trade: t('Comercio', 'Merkataritza'),
    office: t('Oficina', 'Bulegoa'),
    residential: t('Vivienda', 'Etxebizitza'),
    publicServices: t('Servicios públicos', 'Zerbitzu publikoak'),
    ancillary: t('Auxiliar', 'Osagarria'),
    agriculture: t('Agrícola', 'Nekazaritza'),
  };
  const muni = +r.slice(0, 2),
    zone = +r.slice(2, 4),
    parcel = +r.slice(4);
  return (
    `<div class="cadresult"><h3>${esc(r)} · ${fmt(sqm, 2)} m²</h3><p>${t('Municipio', 'Udalerria')} ${esc(places['010' + r.slice(0, 2)] || muni)} · ${t('Polígono', 'Poligonoa')} ${zone} · ${t('Parcela', 'Lursaila')} ${parcel}</p><small>ETRS89 / UTM 30N · ${x}, ${y}</small>` +
    (buildings.length
      ? foldout(
          fmt(buildings.length) + ' · ' + t('Edificios vinculados', 'Lotutako eraikinak'),
          buildings
            .map(([suffix, year, height, floors, use, units, dwellings]) => {
              const sub = suffix[1] || '',
                n = Number(suffix.slice(2));
              const url =
                'https://catastroalava.tracasa.es/ref_catastral/unidades.aspx?C=' +
                muni +
                '&PO=' +
                zone +
                '&PA=' +
                parcel +
                (sub === '0' ? '' : '&S=' + encodeURIComponent(sub)) +
                '&E=' +
                n;
              return `<div class="parcel-line">${ext(url, r + suffix)} · ${esc(types[use] || missing)} · ${esc(year || pending)}<br>${height ? fmt(height, 1) + ' m ' + t('estimados', 'gutxi gorabehera') : missing} · ${floors || '—'} ${t('plantas', 'solairu')} · ${units} ${t('unidades', 'unitate')} · ${dwellings} ${t('viviendas', 'etxebizitza')}</div>`;
            })
            .join(''),
          buildings.length < 3,
        )
      : `<p>${t('Sin edificio vinculado en la descarga. Confirma la situación física.', 'Deskargan ez dago eraikin loturik. Egiaztatu egoera fisikoa.')}</p>`) +
    `</div>`
  );
}
function sourceBlock() {
  return foldout(
    t('Fuentes, fechas y límites', 'Iturriak, datak eta mugak'),
    `<p>${ext('https://geo.araba.eus/es/servicios-web', 'GeoAraba · INSPIRE CP / BU')} · 01/11/2026 · ${t('Parcelas y edificios sin titularidad ni valor protegido. Las referencias se cruzan geométricamente con el inventario y pueden haber cambiado.', 'Lursailak eta eraikinak, titulartasunik eta balio babesturik gabe. Erreferentziak geometrikoki gurutzatu dira inbentarioarekin eta aldatu ahal izan dira.')}</p><p>${ext('https://opendata.euskadi.eus/transport/moveuskadi/data-index-gtfs.json', 'Moveuskadi · GTFS')} · 28/12/2026 · TUVISA, ÁlavaBus, La Unión, Bizkaibus, Euskotren, Renfe. ${ext('https://www.vitoria-gasteiz.org/arcgis/rest/services/internet/10_u15grupo06/MapServer/11', 'Vitoria-Gasteiz · Bidegorriak')} · 28/12/2026 · APTO.</p><p>${ext('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors · ODbL 1.0')} · ${t('Empresas', 'Enpresak')} 19/12/2026 · ${t('Vías y bicicleta', 'Bideak eta bizikleta')} 27/12/2026. ${ext('https://download.geofabrik.de/europe/spain/pais-vasco.html', 'Geofabrik')} · ${link('atlas/osm.json', 'OSM · JSON', '', 'out')} · ${link('portal/industrial/access.json', 'GTFS + OSM · JSON', '', 'out')} · IGN / PNOA.</p>`,
  );
}
async function mountArea(root) {
  const [data, osm, times] = await Promise.all([
    geoLoad('access'),
    getData('atlas/osm'),
    getData('portal/shifts'),
  ]);
  if (!root.isConnected) return;
  const parks = d.data.parks;
  const key = Object.hasOwn(data.sites, id)
    ? id
    : Object.hasOwn(data.sites, p.location)
      ? p.location
      : standard().code;
  const site = data.sites[key],
    park = parks.find((o) => o.id === site.park),
    a = find(key),
    spot = site.xy;
  const same = rows.filter((b) => data.sites[b.code]?.park === park.id);
  const firms = osm.sites
    .filter((o) => o.park === park.id)
    .sort((a, b) => distance(spot, [a.x, a.y]) - distance(spot, [b.x, b.y]));
  const [dist, name, src, bx, by] = site.bike;
  const source =
    src === 'VG' ? 'Vitoria-Gasteiz' : ext('https://www.openstreetmap.org/way/' + src, 'OSM');
  const stops = site.bus.map(([k, m]) => [k, m, ...data.stops[k]]);
  const routeTo = (x, y, bike = false) =>
    ext(
      `https://www.google.com/maps/dir/?api=1&origin=${y},${x}&destination=${spot[1]},${spot[0]}&travelmode=${bike ? 'bicycling' : 'walking'}`,
      bike ? t('Ruta en bici', 'Bizikletaz') : t('A pie', 'Oinez'),
    );
  const pretty = (m) =>
    String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const showStops = () =>
    stops
      .map(([k, m, label, agency, mode, lines, x, y], i) => {
        const service = lines
          .map((l) => {
            const ts = times[k]?.[l] || [];
            return `<div class="parcel-line"><b>${esc(l)}</b><br>${ts.length ? `${pretty(ts[0])} – ${pretty(ts.at(-1))} · ${ts.length} ${t('pasos', 'igarotze')}` : t('Sin pasos registrados ese día', 'Egun horretan igarotzerik ez')}</div>`;
          })
          .join('');
        return foldout(
          `${met(m)} · ${esc(agency)} · ${esc(label)}`,
          service +
            `<div class="actions">${routeTo(x, y)}<button class="quiet" data-go="${x},${y}">${t('Ver parada', 'Geltokia ikusi')}</button></div>`,
          i === 0,
        );
      })
      .join('') || missing;
  const refs = a?.checks?.cad || [];
  const parkChoices = Object.fromEntries(
    [...parks]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => ['p' + p.id, p.name + ' · ' + (places[p.code] || p.code)]),
  );
  const siteChoices = Object.fromEntries([
    ['p' + park.id, t('Todo el polígono', 'Industrialde osoa')],
    ...same.map((o) => [o.code, types[o.kind] + ' · ' + o.ref]),
  ]);
  const role = a ? refName(a) : esc(park.name);
  root.innerHTML =
    `<div class="pickers">${select('parkChoice', t('Polígono industrial', 'Industrialdea'), parkChoices, 'p' + park.id, true)}${select('unitChoice', t('Ubicación', 'Kokapena'), siteChoices, key, true)}<div class="actions">${a ? link(slug(a), titles.ficha, 'land-plot') : link('#territorio/' + park.code, titles.territorio, 'building-2')}${a?.kind === 0 ? link(planLink(a.code), titles.estudio, 'box', 'btn dark') : ''}</div></div>
    ${!id && p.location !== key ? note(t('Ejemplo en Júndiz. Cambia la ubicación arriba para explorar otra zona.', 'Jundizko adibidea. Aldatu goiko kokapena beste eremu bat aztertzeko.')) : ''}
    <div class="nearStats"><div><small>${a ? t('Espacio', 'Espazioa') : t('Polígono', 'Industrialdea')}</small><strong>${role}</strong></div><div><small>${t('Autobús más próximo', 'Autobusik hurbilena')}</small><strong>${met(stops.find((s) => s[4] === '3')?.[1])}</strong></div><div><small>${t('Vía ciclista', 'Bizikleta-bidea')}</small><strong>${met(dist)}</strong></div><div><small>${park.companies != null ? t('Empresas · GeoAraba', 'Enpresak · GeoAraba') : t('Puntos de actividad · OSM', 'Jarduera-puntuak · OSM')}</small><strong>${park.companies ?? (firms.length || '—')}</strong></div></div>
    <div class="layout district"><div><div id="industryMap" aria-label="${t('Mapa del entorno', 'Ingurunearen mapa')}"></div><div class="legend"><span>● ${t('Ubicación', 'Kokapena')}</span><span>● ${t('Transporte', 'Garraioa')}</span><span>━ ${t('Bidegorri o vía ciclista', 'Bidegorria edo bizikleta-bidea')}</span><span>● ${t('Actividad', 'Jarduera')}</span></div>
    ${panel(t('Empresas y servicios', 'Enpresak eta zerbitzuak'), `<p>${esc(park.name)} · ${park.jobs ?? '—'} ${t('empleos', 'lanpostu')} · ${park.occupancy != null ? park.occupancy + ' % ' + t('ocupación', 'okupazioa') : pending}</p><p class="fine">${t('Los puntos de OpenStreetMap incluyen servicios y establecimientos. Son una muestra, pueden faltar empresas o haber cambiado. El total de GeoAraba procede de otra fuente.', 'OpenStreetMapeko puntuek zerbitzuak eta saltokiak ere jasotzen dituzte. Lagina da eta enpresak falta edo aldatu ahal izan dira. GeoArabaren kopuruak beste iturri bat du.')}</p><label>${t('Buscar en los 99 polígonos', 'Bilatu 99 industrialdeetan')}<input type="search" id="companyQuery" placeholder="${t('Nombre de empresa', 'Enpresaren izena')}"></label><div id="companyList" class="trim"></div>`, 'factory')}
    ${panel(t('Catastro de Álava', 'Arabako Katastroa'), `<p>${fmt(data.parcels)} ${t('parcelas', 'lursail')} · ${fmt(data.buildings)} ${t('edificios enlazados', 'eraikin lotuta')} · 01/11/2026</p>${refs.length ? `<p class="fine">${t('El porcentaje indica qué parte del espacio anunciado se superpone con cada parcela. Las áreas de Catastro corresponden a fincas completas.', 'Ehunekoak iragarritako espazioaren zer zati dagoen lursail bakoitzean adierazten du. Katastroko azalerak finka osoenak dira.')}</p><div id="linkedRefs">${waiting()}</div>` : ''}<form id="lookup"><label>${t('Referencia de parcela de 8 u 11 cifras', '8 edo 11 zifrako lursailaren erreferentzia')}<input id="refSearch" placeholder="59070135" inputmode="numeric" maxlength="18" required></label><button class="btn dark">${t('Consultar', 'Kontsultatu')}</button></form><div id="refResult" aria-live="polite"></div>${ext(cadPortal, t('Sede del Catastro foral', 'Foru Katastroaren egoitza'))}`, 'land-plot')}
    </div><aside>${panel(t('Llegar en bicicleta', 'Bizikletaz iritsi'), `<b>${met(dist)} · ${esc(name) || t('Tramo más cercano', 'Tarterik hurbilena')}</b><p>${source} · ${routeTo(bx, by, true)}</p><p class="fine">${t('Tramo más cercano en línea recta. Puede haber cruces o interrupciones. El mapa muestra vías en un radio de 1,6 km.', 'Hurbileneko tartea lerro zuzenean. Bidegurutzeak edo etenak egon daitezke. Mapak 1,6 km-ko erradioko bideak erakusten ditu.')}</p>`, 'route')}
    ${panel(t('Autobús, tranvía y tren', 'Autobusa, tranbia eta trena'), `<p class="fine">${t('Distancia en línea recta desde el punto marcado. Hasta ocho paradas de bus y tres por modo ferroviario. Primer y último paso programado el lunes 28/12/2026, agrupados por línea sin distinguir sentidos. Comprueba el horario de tu turno y el recorrido real.', 'Distantzia lerro zuzenean markatutako puntutik. Gehienez zortzi autobus-geltoki eta hiru trenbide mota bakoitzeko. 2026/12/28 asteleheneko lehen eta azken igarotzeak, lineaka, noranzkoak bereizi gabe. Egiaztatu txandako ordutegia eta benetako bidea.')}</p>${ext('https://www.moveuskadi.euskadi.eus/', t('Comprobar viaje y horarios', 'Bidaia eta ordutegiak egiaztatu'))}<div class="stops">${showStops()}</div>`, 'train-front')}
    ${panel(t('Más sobre esta zona', 'Zonari buruz gehiago'), `<div class="stack">${link('#territorio/' + park.code, t('Municipio y empleo', 'Udalerria eta enplegua'), 'building-2')}${link(atlas('firms', park.code), t('Sectores económicos', 'Sektore ekonomikoak'), 'factory')}${link(map({ park: park.name }), t('Mapa técnico', 'Mapa teknikoa'), 'map')}${a ? btn('choose:' + key, t('Usar en mi proyecto', 'Nire proiektuan erabili'), 'briefcase-business') : ''}</div>`)}
    </aside></div>` + sourceBlock();
  root.removeAttribute('aria-busy');
  for (const sel of ['#parkChoice', '#unitChoice'])
    $(sel).onchange = (e) => (location.hash = nearLink(e.target.value));
  const showCompanies = () => {
    const q = fold($('#companyQuery').value);
    const list = q ? osm.sites.filter((o) => fold(o.name).includes(q)) : firms;
    $('#companyList').innerHTML =
      `<p class="fine">${list.length} · ${q ? t('En toda Álava', 'Araba osoan') : esc(park.name)}</p>` +
      (list
        .map(
          (o) =>
            `<div class="firm">${ext('https://www.openstreetmap.org/' + o.osm, o.name)}${o.park === park.id ? `<button class="quiet" data-go="${o.x},${o.y}">${ic('map-pin', 15)} ${met(1000 * distance(spot, [o.x, o.y]))}</button>` : link(nearLink('p' + o.park), esc(parks.find((p) => p.id === o.park)?.name), 'map-pin', 'out')}</div>`,
        )
        .join('') ||
        `<p>${t('Sin nombres verificados en esta muestra.', 'Lagin honetan ez dago egiaztatutako izenik.')}</p>`);
  };
  $('#companyQuery').oninput = showCompanies;
  showCompanies();
  async function lookup(ref) {
    const k = shortRef(ref);
    if (
      !/^\d{8}$/.test(k) ||
      (ref.length === 11 && !/^0\d{2}00\d{6}$/.test(ref)) ||
      !validDistricts.includes(k.slice(0, 2))
    )
      return note(
        t(
          'Comprueba la referencia o consulta la sede foral.',
          'Egiaztatu erreferentzia edo kontsultatu foru egoitza.',
        ),
        true,
      );
    const db = await geoLoad('cad/' + k.slice(0, 2));
    return renderParcel(k, db[k]);
  }
  $('#lookup').onsubmit = async (e) => {
    e.preventDefault();
    const out = $('#refResult');
    out.innerHTML = await lookup($('#refSearch').value.replace(/[-\s/]/g, '')).catch(problem);
  };
  const target = $('#linkedRefs');
  if (target)
    Promise.all(
      refs.map(async ([r, pct]) => `<b>${fmt(pct, 1)} % · ${esc(r)}</b>` + (await lookup(r))),
    )
      .then((values) => (target.innerHTML = values.join('')))
      .catch(() => (target.innerHTML = problem()));
  const container = $('#industryMap');
  try {
    await localMap(container, site, stops, firms, data, a);
  } catch {
    container.innerHTML = problem();
  }
}

const validDistricts = [
  '01',
  '02',
  '03',
  '04',
  '06',
  '08',
  '09',
  '10',
  '11',
  '13',
  '14',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
  '26',
  '27',
  '28',
  '30',
  '31',
  '32',
  '33',
  '34',
  '35',
  '36',
  '37',
  '39',
  '41',
  '42',
  '43',
  '44',
  '46',
  '47',
  '49',
  '51',
  '52',
  '53',
  '54',
  '55',
  '56',
  '57',
  '58',
  '59',
  '60',
  '61',
  '62',
  '63',
  '64',
  '65',
];

async function localMap(container, site, stops, firms, data, a) {
  if (!leafPromise)
    leafPromise = new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = 'vendor/leaflet.js';
      s.onload = ok;
      s.onerror = fail;
      document.head.append(s);
    });
  const [, areas, cad] = await Promise.all([
    leafPromise,
    getData('geo/parks'),
    getData('geo/cad'),
  ]);
  if (!container.isConnected) return;
  const L = window.L,
    latlon = ([x, y]) => [y, x],
    here = latlon(site.xy);
  const m = L.map(container, {
    preferCanvas: true,
    zoomAnimation: false,
    fadeAnimation: false,
    scrollWheelZoom: false,
    minZoom: 11,
    maxZoom: 19,
  }).setView(here, 15);
  teardown = () => m.remove();
  m.attributionControl.setPrefix(false);
  m.attributionControl.addAttribution('IGN · GeoAraba · Moveuskadi · © OpenStreetMap');
  const layers = [L.layerGroup(), L.layerGroup(), L.layerGroup(), L.layerGroup()];
  const [parcel, bike, stop, firm] = layers;
  for (const f of cad.features) {
    const xy = f.geometry.coordinates.flat(Infinity).slice(0, 2);
    if (distance(xy, site.xy) > 2.8) continue;
    const ref = f.properties.ref;
    if (['05900070117', '05900070118'].includes(ref)) continue;
    L.geoJSON(f, { style: { weight: 0.9, color: '#718a88', fillOpacity: 0.05 } })
      .bindTooltip(esc(ref))
      .on('click', () => {
        $('#refSearch').value = ref;
        $('#lookup').requestSubmit();
        $('#lookup').scrollIntoView({ block: 'center' });
      })
      .addTo(parcel);
  }
  if (a) {
    const [thumbId, cx, cy] = d.thumb[a.code];
    const back = (x, y) => [
      (180 / Math.PI) * Math.atan(Math.sinh(y / 6378137)),
      ((x / 6378137) * 180) / Math.PI,
    ];
    const factor = Math.cos((back(cx, cy)[0] * Math.PI) / 180);
    for (const [ref, rings] of d.land[a.code].lots)
      L.polygon(
        rings.map((r) => r.map(([x, y]) => back(cx + x / factor, cy - y / factor))),
        { weight: 2, color: '#bd7a02', fillOpacity: 0.08 },
      )
        .bindTooltip(ref)
        .on('click', () => {
          $('#refSearch').value = ref;
          $('#lookup').requestSubmit();
          $('#lookup').scrollIntoView({ block: 'center' });
        })
        .addTo(parcel);
  }
  const bg = L.tileLayer(
    'https://www.ign.es/wmts/ign-base?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=IGNBaseTodo&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&FORMAT=image/png&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}',
    { opacity: 0.79, maxZoom: 19 },
  );
  bg.addTo(m);
  L.geoJSON(
    areas.features.find((x) => x.properties.OBJECTID === site.park),
    {
      style: { weight: 2, color: '#237365', fillOpacity: 0.07, dashArray: '6,4' },
      interactive: false,
    },
  ).addTo(m);
  if (a)
    L.geoJSON(
      d.listings.mapped.find((f) => f.properties.CODIGO_INTERNO === a.code),
      { style: { color: '#005545', weight: 2, fillOpacity: 0.4 }, interactive: false },
    ).addTo(m);
  for (const ix of site.lines) {
    const [source, line] = data.paths[ix];
    L.polyline(line.map(latlon), { color: '#129348', opacity: 0.86, weight: 4 })
      .bindTooltip(
        source === 'VG'
          ? 'Vitoria-Gasteiz · Bidegorriak'
          : 'OSM · ' + t('Vía ciclista', 'Bizikleta-bidea'),
      )
      .addTo(bike);
  }
  function marker(xy, label, group, color, rad = 6) {
    return L.circleMarker(latlon(xy), {
      fillColor: color,
      radius: rad,
      fillOpacity: 1,
      weight: 2,
      color: '#fff',
    })
      .bindTooltip(esc(label))
      .bindPopup(esc(label))
      .addTo(group);
  }
  const pins = new Map();
  for (const [, dist, name, agency, mode, lines, x, y] of stops)
    pins.set(
      x + ',' + y,
      marker(
        [x, y],
        name + ' · ' + agency + ' · ' + lines.join(' / ') + ' · ' + met(dist),
        stop,
        '#1365be',
      ),
    );
  for (const o of firms)
    pins.set(o.x + ',' + o.y, marker([o.x, o.y], o.name, firm, '#a24e0b'));
  layers.forEach((l) => l.addTo(m));
  L.control
    .layers(
      {},
      {
        [t('Catastro local', 'Tokiko katastroa')]: parcel,
        [t('Vías ciclistas', 'Bizikleta-bideak')]: bike,
        [t('Transporte', 'Garraioa')]: stop,
        [t('Empresas', 'Enpresak')]: firm,
      },
    )
    .addTo(m);
  marker(
    site.xy,
    a ? titleOf(a) : t('Referencia del polígono', 'Industrialdearen erreferentzia'),
    m,
    '#072e26',
    9,
  );
  const first = stops.find((s) => s[4] === '3');
  if (first && first[1] < 1900)
    m.fitBounds([here, [first[7], first[6]]], {
      padding: [52, 52],
      animate: false,
      maxZoom: 16,
    });
  $('#near').addEventListener('click', (e) => {
    const key = e.target.closest('[data-go]')?.dataset.go;
    if (!key) return;
    const pin = pins.get(key);
    if (pin) {
      if (!m.hasLayer(pin)) pin.addTo(m);
      m.setView(pin.getLatLng(), 17, { animate: false });
      pin.openPopup();
    }
    container.scrollIntoView({ block: 'center' });
  });
}
async function quickData(box, a) {
  if (!a?.xy) return;
  const [data, osm] = await Promise.all([geoLoad('access'), getData('atlas/osm')]);
  if (!box.isConnected) return;
  const site = data.sites[a.code],
    near = site.bus.find(([k]) => data.stops[k][2] === '3'),
    bus = near && data.stops[near[0]];
  const names = osm.sites
    .filter((o) => o.park === site.park)
    .sort((a, b) => distance(site.xy, [a.x, a.y]) - distance(site.xy, [b.x, b.y]))
    .slice(0, 4);
  box.innerHTML =
    row(
      t('Ref. catastral', 'Katastro-erref.'),
      a.checks?.cad?.map(([r]) => shortRef(r)).join(' · ') || missing,
    ) +
    row(
      t('Bus más próximo', 'Autobusik hurbilena'),
      near ? esc(bus[0]) + ' · ' + met(near[1]) : missing,
    ) +
    (near ? row(esc(bus[1]), esc(bus[3].join(' · '))) : '') +
    row(t('Vía ciclista', 'Bizikleta-bidea'), esc(site.bike[1]) + ' ' + met(site.bike[0])) +
    (names.length
      ? row(
          t('Muestra del polígono', 'Industrialdeko lagina'),
          names.map((o) => esc(o.name)).join(' · '),
        )
      : '') +
    `<p class="fine">${t('En línea recta', 'Lerro zuzenean')} · GeoAraba · Moveuskadi 28/12/2026 · VG · © OpenStreetMap</p>`;
}
function surroundings(a) {
  return a?.xy
    ? panel(
        t('Entorno del espacio', 'Espazioaren ingurunea'),
        `<div id="quickData">${waiting()}</div>` + nearbyButtons(a),
        'map-pinned',
      )
    : '';
}

function studio() {
  const a =
    plots().find((a) => a.code === (id || p.location || read('draft3d', {})?.id)) ||
    plots().find((a) => a.code === p.modelCode) ||
    standard();
  return (
    info(
      t('Diseña tu implantación', 'Diseinatu zure kokapena'),
      t(
        'Ajusta la nave y los exteriores sobre la parcela. Gira la escena con el ratón o con un dedo.',
        'Doitu pabiloia eta kanpoaldea lursailaren gainean. Biratu eszena saguarekin edo hatz batekin.',
      ),
      projectLink(),
    ) +
    `<div class="pickers studioPicker">${select(
      'plotChoice',
      t('Parcela de trabajo', 'Laneko lursaila'),
      Object.fromEntries(
        plots()
          .sort((a, b) => a.title.localeCompare(b.title))
          .map((a) => [a.code, titleOf(a) + ' · ' + size(a)]),
      ),
      a.code,
      true,
    )}<div class="actions">${link(slug(a), titles.ficha, 'land-plot')}${link(nearLink(a.code), titles.entorno, 'map-pinned')}</div></div>` +
    (p.location && p.location !== a.code
      ? note(
          t(
            'Estás probando otra ubicación. Tu proyecto conserva la anterior hasta que guardes esta propuesta.',
            'Beste kokapen bat probatzen ari zara. Aurrekoak bere horretan dirau proposamen hau gorde arte.',
          ),
        )
      : '') +
    (reasonText(a) ? note(reasonText(a), true) : '') +
    `<div id="plant" data-code="${esc(a.code)}">${waiting()}</div>`
  );
}
const fitText = (state) =>
  ({
    ok: t('Dentro del perímetro anunciado', 'Iragarritako perimetroaren barruan'),
    outside: t('La propuesta rebasa el límite', 'Proposamenak muga gainditzen du'),
    collision: t(
      'Solape con un edificio catastral',
      'Katastroko eraikin batekin gainjartzen da',
    ),
  })[state];
const sliders = {
  w: [t('Ancho', 'Zabalera'), 5, 1],
  d: [t('Fondo', 'Sakonera'), 5, 1],
  h: [t('Altura', 'Altuera'), 4, 1, 45],
  yard: [t('Patio frontal', 'Aurreko patioa'), 3, 1, 100],
  margin: [t('Franja libre', 'Eremu librea'), 0, 0.5, 40],
  angle: [t('Giro', 'Biraketa'), 0, 1, 359],
  x: [t('Este / oeste', 'Ekialdea / mendebaldea'), null, 0.1],
  y: [t('Sur / norte', 'Hegoa / iparra'), null, 0.1],
};
function modelRead() {
  try {
    const data = JSON.parse(p.modelValues);
    return data &&
      Object.keys(sliders).every((k) => Number.isFinite(data[k]) && Math.abs(data[k]) < 5000)
      ? data
      : null;
  } catch {
    return null;
  }
}
function planSVG(site, v, status, opts) {
  const s = site.span;
  const path = (rings, c, stroke = 'none', opacity = 1) =>
    `<path d="${rings.map((r) => 'M' + r.join('L') + 'Z').join(' ')}" fill="${c}" fill-rule="evenodd" stroke="${stroke}" stroke-width="${s / 420}" opacity="${opacity}"/>`;
  return `<svg class="planDrawing" viewBox="${-s / 2} ${-s / 2} ${s} ${s}" xmlns="http://www.w3.org/2000/svg"><image href="thumb/${site.photo}.webp" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}"/>${opts.neighbours ? site.existing.map((e) => path(e[2], '#ddd', '#455')).join('') : ''}${opts.cad ? site.lots.map((e) => path(e[1], 'none', '#ffd365')).join('') : ''}${path(site.poly, '#69c983', '#c4ff7d', 0.68)}${opts.after ? `<g transform="translate(${v.x} ${v.y}) rotate(${v.angle})"><rect x="${-v.w / 2 - v.margin}" y="${-(v.d + v.yard) / 2 - v.margin}" width="${v.w + 2 * v.margin}" height="${v.d + v.yard + 2 * v.margin}" stroke="white" fill="#709857" stroke-width="${s / 420}"/><rect x="${-v.w / 2}" y="${-(v.d + v.yard) / 2}" width="${v.w}" height="${v.d}" fill="${status === 'ok' ? '#216278' : '#ef6953'}"/><rect x="${-v.w / 2}" y="${(v.d - v.yard) / 2}" width="${v.w}" height="${v.yard}" fill="#b9bdbe"/></g>` : ''}</svg>`;
}
const studioNote = () =>
  `<p class="fine">${t('Estudio preliminar sobre ortofoto IGN / PNOA y suelo plano. El verde marca la oferta, el amarillo el Catastro y el gris los edificios con altura estimada (3 m si falta). Se comprueba el perímetro ofertado con la franja elegida y las huellas existentes. Acceso, aparcamiento y vegetación son ilustrativos. Verifica lindes, rasantes, retranqueos, edificabilidad, incendios, maniobra y acometidas con un técnico y el ayuntamiento.', 'Aurretiazko azterketa IGN / PNOA ortoargazkian eta lur lauan. Berdeak eskaintza markatzen du, horiak Katastroa eta grisak altuera zenbatetsiko eraikinak (3 m daturik ez badago). Eskaintzaren perimetroa, hautatutako zerrenda eta lehendik dauden oinplanoak egiaztatzen dira. Sarbidea, aparkalekua eta landaredia adibideak dira. Egiaztatu mugak, sestrak, tarteak, eraikigarritasuna, suteak, maniobrak eta hartuneak teknikariarekin eta udalarekin.')}</p>`;
async function mountStudio(root) {
  $('#plotChoice').onchange = (e) => (location.hash = planLink(e.target.value));
  const a = find(root.dataset.code),
    site = await geoLoad('plant/' + encodeURIComponent(a.code));
  site.lots = d.land[a.code].lots;
  if (!root.isConnected) return;
  const initial = propose(site);
  const shared = read('draft3d', {});
  const temp =
    shared?.id === a.code &&
    shared?.plan &&
    Object.keys(sliders).every(
      (k) => Number.isFinite(shared.plan[k]) && Math.abs(shared.plan[k]) < 5000,
    )
      ? shared.plan
      : null;
  let v = temp || (a.code === p.modelCode && modelRead()) || { ...initial };
  const opts = { after: true, solar: v.solar !== false, neighbours: true, cad: true };
  const control = (k, label) =>
    `<button type="button" class="viewBtn" data-view="${k}">${label}</button>`;
  const checks = (k, label) =>
    `<label class="tick"><input type="checkbox" data-display="${k}" ${opts[k] ? 'checked' : ''}>${label}</label>`;
  const limit = Math.ceil(site.span / 2);
  root.innerHTML = `<div class="workshop"><div class="workview"><div class="sceneCard"><div class="viewbar"><div>${control('focus', t('Perspectiva', 'Perspektiba'))}${control('north', t('Planta', 'Oinplanoa'))}${control('entry', t('Fachada', 'Fatxada'))}${control('wide', t('Entorno', 'Ingurunea'))}</div><div>${control('in', '+')}${control('out', '−')}</div></div><div id="stage">${waiting()}</div><div class="stageLegend"><button type="button" id="compareNow" class="btn dark"></button><small>IGN · GeoAraba · © OpenStreetMap</small></div></div>
    <div id="fitReading" aria-live="polite"></div><div class="displayTools">${checks('solar', t('Paneles solares', 'Eguzki-panelak'))}${checks('neighbours', t('Entorno construido', 'Eraikitako ingurunea'))}${checks('cad', t('Catastro', 'Katastroa'))}</div></div>
    <aside class="panel parameters"><div class="minihead"><h2>${t('Dimensiones', 'Neurriak')}</h2><button class="quiet" id="autoFit">${ic('rotate-ccw', 16)} ${t('Reajustar', 'Berregokitu')}</button></div>
    ${Object.entries(sliders)
      .map(([k, [label, lo, step, hi]]) => {
        const attrs = `min="${lo ?? -limit}" max="${hi ?? (lo === null ? limit : limit * 2)}" step="${step}"`;
        return `<div class="measure"><label for="num${k}">${label}</label><input id="num${k}" type="number" ${attrs} data-measure="${k}"><small>${k === 'angle' ? '°' : 'm'}</small><input type="range" aria-label="${label}" ${attrs} data-measure="${k}"></div>`;
      })
      .join('')}
    <p class="fine">${t('El patio admite una fila de plazas a partir de 12 m de fondo y 11 m de ancho. La franja libre rodea el conjunto. El vial ilustrativo se detiene antes del límite y no implica que exista un acceso autorizado.', 'Patioan aparkaleku ilara bat sartzen da 12 m-ko sakoneratik eta 11 m-ko zabaleratik aurrera. Eremu libreak multzo osoa inguratzen du. Irudikatutako bidea muga baino lehen amaitzen da eta sarbidea egiaztatu behar da.')}</p>
    <div class="stack"><button id="keepModel" class="btn dark">${ic('save')} ${t('Usar esta propuesta', 'Proposamen hau erabili')}</button><button id="saveImage" class="btn">${ic('download')} ${t('Guardar vista PNG', 'Gorde PNG irudia')}</button></div></aside></div>
    <div class="layout equal"><div>${panel(t('Obra y urbanización', 'Obra eta urbanizazioa'), fields(...['buildPrice', 'yardPrice'].map((k, i) => `<label>${i ? t('Patio pavimentado', 'Zolatutako patioa') : t('Nave', 'Pabiloia')} · €/m²<input type="number" min="0" max="1000000" step="any" placeholder="—" id="${k}" value="${p.modelCode === a.code ? esc(p[k]) : ''}"></label>`)) + `<div id="modelPrice"></div><p class="fine">${t('Introduce tus precios. Solo se incluyen la nave y el patio. El vial interior se valora aparte. Añade acometidas, licencias, movimiento de tierras y otras obras en el presupuesto.', 'Sartu zure prezioak. Pabiloia eta patioa bakarrik sartzen dira. Barne-bidea aparte baloratzen da. Gehitu hartuneak, lizentziak, lur-mugimenduak eta gainerako obrak aurrekontuan.')}</p><button id="postCost" class="btn">${t('Llevar al presupuesto', 'Aurrekontura eraman')}</button>`, 'calculator')}</div>
    <div>${panel(t('Antes de construir', 'Eraiki aurretik'), row(t('Cotas del terreno', 'Lurraren kotak'), fmt(site.slope[0], 1) + ' – ' + fmt(site.slope[1], 1) + ' m') + row(t('Pendiente estimada', 'Aldapa zenbatetsia'), fmt(site.slope[2], 2) + ' %') + studioNote() + sourceBlock(), 'hard-hat')}</div></div>`;
  let scene,
    estimate = null,
    status;
  const sync = () =>
    root.querySelectorAll('[data-measure]').forEach((x) => (x.value = v[x.dataset.measure]));
  function update(reset = false) {
    status = testFit(site, v);
    opts.access = status === 'ok' ? approach(site, v) : 0;
    store('draft3d', { id: a.code, plan: { ...v, solar: opts.solar } });
    const { area, paving, spaces } = dimensions(v);
    if (scene) scene.update(v, status, opts, reset);
    else $('#stage').innerHTML = planSVG(site, v, status, opts);
    $('#compareNow').textContent = opts.after
      ? t('Ver estado actual', 'Egungo egoera ikusi')
      : t('Ver propuesta', 'Proposamena ikusi');
    $('#fitReading').innerHTML =
      `<div class="readout"><strong class="${status === 'ok' ? '' : 'trouble'}">${ic(status === 'ok' ? 'circle-check' : 'triangle-alert', 17)} ${fitText(status)}</strong><span>${t('Nave', 'Pabiloia')} <b>${fmt(area)} m²</b></span><span>${t('Patio', 'Patioa')} <b>${fmt(paving)} m²</b></span><span>${t('Vial interior', 'Barne-bidea')} <b>${fmt(opts.access, 1)} m</b></span><span>${t('Ocupación de nave', 'Pabiloiaren okupazioa')} <b>${fmt((area / a.size) * 100, 1)} %</b></span><span>${t('Plazas', 'Aparkalekuak')} <b>${spaces}</b></span></div>`;
    const rates = [$('#buildPrice'), $('#yardPrice')];
    estimate = rates.every((x) => x.value !== '' && x.validity.valid)
      ? Math.round(area * rates[0].value + paving * rates[1].value)
      : null;
    $('#modelPrice').innerHTML = row(
      t('Obra estimada', 'Aurreikusitako obra'),
      money(estimate),
    );
    $('#postCost').disabled = estimate === null || status !== 'ok' || estimate > 1e12;
    $('#keepModel').disabled = status !== 'ok';
    $('#saveImage').disabled = !scene;
  }
  function save(costs) {
    const keep = () => {
      Object.assign(p, {
        location: a.code,
        modelCode: a.code,
        modelValues: JSON.stringify({ ...v, solar: opts.solar }),
        buildPrice: $('#buildPrice').value,
        yardPrice: $('#yardPrice').value,
        works: true,
      });
      if (costs) p.construction = estimate;
      persist();
      location.hash = costs ? 'costes' : 'informe';
    };
    if (costs || (p.location && p.location !== a.code))
      verify(
        (costs
          ? t('Sustituir la partida de obra por', 'Ordeztu obraren zenbatekoa honekin') +
            ' ' +
            money(estimate) +
            ' · '
          : '') +
          t('Usar esta parcela en el proyecto', 'Lursaila proiektuan erabili') +
          ' · ' +
          esc(a.code),
        keep,
      );
    else keep();
  }
  $('#keepModel').onclick = () => save(false);
  $('#postCost').onclick = () => save(true);
  $('#autoFit').onclick = () => {
    v = { ...initial };
    opts.after = true;
    sync();
    update(true);
  };
  $('#compareNow').onclick = () => {
    opts.after = !opts.after;
    update();
  };
  root.oninput = (e) => {
    const x = e.target,
      k = x.dataset.measure;
    if (k) {
      if (!x.validity.valid || x.value === '') return;
      v[k] = Number(x.value);
      opts.after = true;
      root.querySelectorAll(`[data-measure="${k}"]`).forEach((y) => {
        if (y !== x) y.value = x.value;
      });
    }
    if (x.dataset.display) opts[x.dataset.display] = x.checked;
    update();
  };
  root.onchange = (e) => {
    if (e.target.dataset.measure) sync();
  };
  root.onclick = (e) => {
    const cmd = e.target.closest('[data-view]')?.dataset.view;
    if (!cmd || !scene) return;
    if (cmd === 'in' || cmd === 'out') scene.zoom(cmd === 'in' ? 0.8 : 1.25);
    else scene.view(cmd);
  };
  $('#saveImage').onclick = () => {
    const c = $('#stage canvas');
    if (!c) return;
    const link = document.createElement('a');
    const out = document.createElement('canvas');
    out.width = c.width;
    out.height = c.height + 68;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#d5e5e0';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(c, 0, 0);
    ctx.fillStyle = '#123d30';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(
      'ArabaLur · ' +
        a.code +
        ' · ' +
        (opts.after ? t('Simulación', 'Simulazioa') : t('Estado actual', 'Egungo egoera')),
      14,
      out.height - 39,
      out.width - 28,
    );
    ctx.font = '13px sans-serif';
    ctx.fillText(
      'IGN / PNOA · GeoAraba · © OpenStreetMap contributors',
      14,
      out.height - 16,
      out.width - 28,
    );
    link.download = 'ArabaLur-' + a.code + '.png';
    link.href = out.toDataURL();
    link.click();
  };
  sync();
  update();
  try {
    const test = document.createElement('canvas').getContext('webgl2');
    if (!test) throw Error();
    test.getExtension('WEBGL_lose_context')?.loseContext();
    const mod = await import('./scene.mjs');
    if (!root.isConnected) return;
    scene = mod.createScene($('#stage'), site);
    teardown = () => scene.dispose();
    update(true);
  } catch {
    if (root.isConnected) {
      root.querySelector('.viewbar').innerHTML = note(
        t(
          'Vista en planta. Activa WebGL 2 para girar en 3D.',
          'Oinplanoa. Aktibatu WebGL 2 3Dn biratzeko.',
        ),
      );
      scene = null;
      update();
    }
  }
}
function modelReport(a) {
  const v = modelRead();
  if (!v || p.modelCode !== a?.code) return '';
  return panel(
    t('Implantación propuesta', 'Proposatutako kokapena'),
    `<div id="sketch"></div>` +
      row(
        t('Nave · ancho × fondo × altura', 'Pabiloia · zabalera × sakonera × altuera'),
        v.w + ' × ' + v.d + ' × ' + v.h + ' m',
      ) +
      row(
        t('Patio · plazas', 'Patioa · aparkalekuak'),
        fmt(v.w * v.yard) + ' m² · ' + dimensions(v).spaces,
      ) +
      row(
        t('Giro · franja', 'Biraketa · eremua'),
        v.angle + '° · ' + fmt(v.margin, 1) + ' m',
      ) +
      studioNote() +
      link(planLink(a.code), titles.estudio, 'box'),
    'box',
  );
}

function expansion() {
  return `<section id="expandPanel" class="panel" ${p.purpose === 'expand' ? '' : 'hidden'}><h2>${t('Ampliar cerca de tu sede', 'Handitu egoitzatik gertu')}</h2><p>${t('Introduce la referencia catastral de tu centro actual. Buscaremos los espacios más cercanos que superen los filtros de tu proyecto.', 'Sartu egungo lantokiaren katastro-erreferentzia. Proiektuko iragazkiak gainditzen dituzten gertuko espazioak bilatuko ditugu.')}</p>${txt('homeRef', t('Parcela de origen · 8 u 11 cifras', 'Jatorrizko lursaila · 8 edo 11 zifra'), '59070135')}<div id="expansion" aria-live="polite"></div></section>`;
}
async function nearestOffers(box) {
  const rawRef = String(p.homeRef).replace(/[\s/-]/g, '');
  const ref = shortRef(rawRef);
  const msg = (msg) => {
    if (box.isConnected) box.innerHTML = msg;
  };
  if (
    !/^\d{8}$/.test(ref) ||
    (rawRef.length === 11 && !/^0\d{2}00\d{6}$/.test(rawRef)) ||
    !validDistricts.includes(ref.slice(0, 2))
  )
    return msg(
      ref ? `<p>${t('Comprueba la referencia.', 'Egiaztatu erreferentzia.')}</p>` : '',
    );
  const db = await geoLoad('cad/' + ref.slice(0, 2));
  if (ref !== shortRef(String(p.homeRef).replace(/[\s/-]/g, ''))) return;
  if (!db[ref])
    return msg(
      note(
        t(
          'Referencia sin cruce en este corte.',
          'Erreferentzia hori ez dago bertsio honetan.',
        ),
        true,
      ),
    );
  const [area, x, y, bu] = db[ref];
  const offers = rows
    .filter((o) => passed(o) && d.land[o.code])
    .map((o) => {
      const [a, b] = d.land[o.code].utm;
      return [o, Math.hypot(x - a, y - b)];
    })
    .sort((a, b) => a[1] - b[1])
    .slice(0, 5);
  msg(
    `<p>${esc(ref)} · ${fmt(area, 2)} m² · ${bu?.length || 0} ${t('edificios enlazados', 'eraikin lotuta')}</p>` +
      (offers.length
        ? offers
            .map(
              ([a, m]) =>
                `<div class="firm">${link(slug(a), refName(a), 'map-pin', 'out')}<span>${met(m)} · ${size(a)}</span>${a.kind === 0 ? link(planLink(a.code), '3D', 'box', 'out') : link(nearLink(a.code), titles.entorno, '', 'out')}</div>`,
            )
            .join('')
        : note(
            t(
              'No hay coincidencias con estos filtros.',
              'Ez dago aukerarik iragazki hauekin.',
            ),
          )) +
      `<p class="fine">${t('En línea recta desde el punto catastral hasta un punto interior de cada oferta. Revisa disponibilidad, accesos, continuidad de la producción durante la obra y capacidad adicional de las redes.', 'Katastroko puntutik eskaintza bakoitzaren barneko puntu bateraino lerro zuzenean. Egiaztatu erabilgarritasuna, sarbideak, obretako ekoizpenaren jarraipena eta sareen gaitasun gehigarria.')}</p>`,
  );
}
function updateExpansion() {
  const node = $('#expandPanel');
  if (!node) return;
  node.hidden = p.purpose !== 'expand';
  if (!node.hidden)
    nearestOffers($('#expansion')).catch(() => {
      if (node.isConnected) $('#expansion').innerHTML = problem();
    });
}

async function transportComparison(el) {
  const [data, osm] = await Promise.all([geoLoad('access'), getData('atlas/osm')]);
  if (!el.isConnected) return;
  const list = chosen.map(find).filter((a) => a && data.sites[a.code]);
  el.innerHTML = panel(
    t('El desplazamiento de la plantilla', 'Langileen joan-etorria'),
    `<p>${t('Compara en línea recta la parada y el tramo ciclista más próximos. Revisa horarios, itinerarios y cruces antes de decidir los turnos.', 'Konparatu hurbileneko geltokia eta bizikleta-tartea lerro zuzenean. Txandak erabaki aurretik egiaztatu ordutegiak, ibilbideak eta bidegurutzeak.')}</p><div class="scroll"><table><thead><tr><th>${titles.espacios}</th><th>${t('Autobús', 'Autobusa')}</th><th>${t('Vía ciclista', 'Bizikleta-bidea')}</th><th>${t('Puntos de actividad · OSM', 'Jarduera-puntuak · OSM')}</th></tr></thead><tbody>` +
      list
        .map((a) => {
          const s = data.sites[a.code],
            near = s.bus.find(([k]) => data.stops[k][2] === '3'),
            bus = near && data.stops[near[0]];
          return `<tr><th>${link(nearLink(a.code), refName(a), '', 'out')}</th><td>${bus ? met(near[1]) + ' · ' + esc(bus[0]) + '<br>' + esc(bus[1]) + ' · ' + esc(bus[3].join(' · ')) : missing}</td><td>${met(s.bike[0])}</td><td>${osm.sites.filter((o) => o.park === s.park).length || missing}</td></tr>`;
        })
        .join('') +
      `</tbody></table></div><p class="fine">Moveuskadi · 28/12/2026 · VG · © OpenStreetMap</p>`,
    'route',
  );
}

async function init() {
  const keys = [
    'geo/listings',
    'portal/land',
    'geo/poi',
    'geo/checks',
    'geo/thumb',
    'geo/incidencias',
    'geo/utilities',
    'geo/balance',
    'atlas/data',
    'observatorio/history',
    'observatorio/ree',
  ];
  const files = await Promise.all(
    keys.map(async (path) => {
      const f = await fetch(path + '.json');
      if (!f.ok) throw Error(path);
      return [path.split('/')[1], await f.json()];
    }),
  );
  d = Object.fromEntries(files);
  d.nodes = d.poi.filter((o) => o.xy[1] > 42 && o.xy[1] < 44);
  rows = rowsFrom(d);
  for (const a of rows)
    if (a.checks && d.land[a.code]) a.checks = { ...a.checks, cad: d.land[a.code].cad };
  places = Object.fromEntries(d.balance.areas.map((x) => [x.code, x.name]));
  document.addEventListener('click', actions);
  document.addEventListener('input', syncForm);
  document.addEventListener('focusout', (e) => {
    const el = e.target;
    if (el.getAttribute?.('aria-invalid') === 'true') {
      el.value = el.dataset.price ? (p.prices[el.dataset.price] ?? '') : p[el.dataset.field];
      el.removeAttribute('aria-invalid');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenus();
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'quick') return;
    e.preventDefault();
    q = $('#quickQuery').value;
    page = 1;
    mode = 'all';
    location.hash = 'espacios';
  });
  window.addEventListener('hashchange', () => routeChange());
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      p = clean(read('plan', p));
      routeChange(false);
    }
  });
  routeChange();
}
init().catch((err) => {
  console.error(err);
  $('#content').innerHTML =
    `<div class="wrap page">${logo}<h1>${t('No se ha podido cargar el portal', 'Ezin izan da ataria kargatu')}</h1><div class="actions">${link('./', t('Reintentar', 'Saiatu berriro'))}${link(map(), 'Mapa', 'map')}${link(cases, guide)}</div></div>`;
});

function financeDetails() {
  const bank = budget(p).bank;
  if (!bank) return '';
  const labels = [
    t('Tipo nominal fijo', 'Tasa nominal finkoa'),
    t('Meses totales', 'Hilabeteak guztira'),
    t('Meses de carencia', 'Gabealdi-hilabeteak'),
    t('Comisión de apertura', 'Irekiera-komisioa'),
    t('Otros gastos iniciales', 'Bestelako hasierako gastuak'),
    t('Otros gastos al año', 'Urteko bestelako gastuak'),
  ];
  const values = (s) => [
    fmt(+p['rate' + s], 4) + ' %',
    fmt(12 * p['term' + s]),
    fmt(+p['grace' + s]),
    fmt(+p['fee' + s], 4) + ' %',
    cents(+p['guarantees' + s]),
    cents(+p['annualFee' + s]),
  ];
  const left = values(''),
    right = values('B');
  return labels
    .map((k, i) => `<tr><th>${k}</th><td>${left[i]}</td><td>${right[i]}</td></tr>`)
    .join('');
}
function flow() {
  const b = budget(p);
  if (!b.bank || !b.principal) return '';
  const years = b.bank.rows.filter((r) => r.m % 12 === 0);
  const title = t(
    'Pagos anuales y deuda pendiente',
    'Urteko ordainketak eta ordaintzeko zorra',
  );
  const body =
    `<p>${t('La primera fila incluye la comisión y los gastos de firma. Cada año suma cuotas y gastos periódicos. La última columna resta los pagos de deuda al margen de explotación estimado, sin contar ayudas.', 'Lehen lerroak komisioa eta sinadurako gastuak biltzen ditu. Urte bakoitzak kuotak eta aldizkako gastuak batzen ditu. Azken zutabeak zorraren ordainketak kentzen dizkio ustiapen-marjinari, laguntzarik gabe.')}</p>
  <div class="scroll"><table><thead><tr>${[t('Año', 'Urtea'), t('Pago al banco', 'Bankuari ordaindua'), t('Intereses', 'Interesak'), t('Deuda pendiente', 'Ordaintzeko zorra'), t('Margen tras pagos', 'Ordainketen ondoko marjina')].map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody><tr><th>${t('Firma', 'Sinadura')}</th><td>${cents(b.bank.opening)}</td><td>—</td><td>${cents(b.principal)}</td><td>—</td></tr>` +
    years
      .map((r, i) => {
        const due = r.service - (years[i - 1]?.service || 0);
        const accrued = b.bank.rows
          .slice(i * 12, (i + 1) * 12)
          .reduce((s, r) => s + r.charge, 0);
        return `<tr><th>${i + 1}</th><td>${cents(due)}</td><td>${cents(accrued)}</td><td>${cents(r.balance)}</td><td>${p.revenue === '' ? missing : cents(b.cash - due)}</td></tr>`;
      })
      .join('') +
    '</tbody></table></div>';
  return route === 'informe' ? panel(title, body) : foldout(title, body);
}
function freshness() {
  const snapshot = d.history.at(-1),
    ree = d.ree.at(-1);
  const refresh = (name, date, days) => {
    const age = Math.floor((Date.now() - Date.parse(date + 'T00:00:00Z')) / 86400000);
    return row(
      name,
      `${date} · ${age > days ? t('Revisar el corte', 'Berrikusi datuak') : t('En plazo de revisión', 'Berrikusteko epean')}`,
    );
  };
  const events = editionEvents(d.history, d.ree);
  return panel(
    t('Últimas ediciones y cambios', 'Azken edizioak eta aldaketak'),
    `<p>${t('Avisos internos de revisión a 30 días para el inventario, 45 para capacidad, 14 para publicaciones de REE y un año para indicadores. Las fechas indican el corte archivado.', 'Barne berrikuspen-epeak 30 egun dira inbentariorako, 45 ahalmenari dagokionez, 14 REEren argitalpenetarako eta urtebete adierazleetarako. Artxibatutako datak erakusten dira.')}</p>` +
      refresh('AAD · GeoAraba', '2026-12-13', 30) +
      refresh('CNMC', snapshot.retrieved, 45) +
      refresh('REE', ree.date, 14) +
      refresh('Udalmap · Eustat', d.data.date, 365) +
      (events.length
        ? events
            .slice(0, 20)
            .map((e) =>
              row(
                `${e.date} · ${e.kind} · ${esc(e.source)}`,
                ext(
                  e.url,
                  e.kind === 'REE'
                    ? t('Revisar documento', 'Dokumentua berrikusi')
                    : `${e.period} · ${e.from} → ${e.to}`,
                ),
              ),
            )
            .join('')
        : note(
            t(
              'Primera edición de referencia. Se necesitan dos cortes para comparar cambios.',
              'Lehen erreferentzia. Bi edizio behar dira aldaketak ikusteko.',
            ),
          )),
    'history',
  );
}

'use strict';
let toastTimer;
function notice(m) {
  let e = $('#toast');
  e.textContent = m;
  e.classList.add('up');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove('up'), 3500);
}

const close = () => $('#modal').close();
function modal(title, body, cls = '', foot = '') {
  const e = $('#modal');
  e.className = cls;
  e.innerHTML =
    '<div class="dialogHead"><h2 id="modalTitle">' +
    title +
    '</h2>' +
    btn('close', 'x', t('Cerrar', 'Itxi'), 'quiet', 21) +
    '</div><div class="inside">' +
    body +
    '</div>' +
    (foot ? '<div class="actions">' + foot + '</div>' : '');
  e.setAttribute('aria-labelledby', 'modalTitle');
  if (!e.open) e.showModal();
}
const countSaved = () => assets.filter((a) => saved.has(a.code)).length;

  function portalPath(route='proyecto',code=''){
    return './?lang='+(eu?'eu':'es')+'#'+route+(code?'/'+encodeURIComponent(code):'')
  }
  function projectHere(code){
    return `<a class="here" href="${portalPath('proyecto',code)}">${icon('briefcase-business',19)}<span>${t('Crear proyecto aquí','Sortu proiektua hemen')}</span>${icon('chevron-right',17)}</a>`
  }
  let marketLayer
  async function showMarket(){
    if(marketLayer&&map.hasLayer(marketLayer)){map.removeLayer(marketLayer);document.body.classList.remove('showSupply');map.closePopup();return}
    try{
      const [{market},geo]=await Promise.all([import('./portal/market.mjs'),loadJSON('portal/industrial/access.json')])
      const zones=new Map()
      for(const row of market)if(row[5]){const k=row[5];if(!zones.has(k))zones.set(k,[]);zones.get(k).push(row)}
      if(!marketLayer){
        marketLayer=L.layerGroup()
        for(const [id,items] of zones){
          const xy=geo.sites['p'+id]?.xy
          if(!xy)continue
          const label=items[0][2],popup=`<b>${esc(label)} · ${t('Zona aproximada','Gutxi gorabeherako eremua')}</b><p>${t('Marcador de zona. Las ofertas no tienen lindes verificados.','Eremuaren marka. Iragarkiek ez dute muga egiaztaturik.')}</p>`+items.map(([ref,,title,m,price])=>`<div class="zoneOffer"><a href="${portalPath('ficha','M-'+ref)}">${esc(ref)} · ${fmt(m)} m² · ${price?fmt(price)+' €':t('Consultar','Kontsultatu')}</a>${projectHere('M-'+ref)}</div>`).join('')+`<a href="${portalPath('mercado')}">${t('Todo el mercado','Merkatu osoa')}</a>`
          L.marker([xy[1],xy[0]],{title:label,zIndexOffset:950,icon:L.divIcon({className:'zoneBadge',html:String(items.length),iconSize:[32,32]})}).bindPopup(popup,{maxHeight:290,maxWidth:260}).addTo(marketLayer)
        }
      }
      marketLayer.addTo(map);document.body.classList.add('showSupply');mapMode(true);fitRegion()
      notice(t('En ámbar, anuncios agrupados por zona. Consulta el listado para ver también las ofertas sin zona.','Anbarrez, iragarkiak eremuka. Ikusi eremurik gabeko eskaintzak ere zerrendan.'))
    }catch{location.href=portalPath('mercado')}
  }


function header() {
  document.documentElement.lang = eu ? 'eu' : 'es';
  document.title =
    'ArabaLur · ' +
    t('Espacios industriales de Álava', 'Arabako industria-espazioak');
  const nav = (act, ic, txt, n = '') =>
    '<button data-act="' +
    act +
    '" aria-label="' +
    esc(txt) +
    '" class="' +
    (act === tab || (act === 'all' && tab === 'match') ? 'active' : '') +
    '">' +
    icon(ic, 19) +
    '<span>' +
    txt +
    '</span>' +
    (n !== '' ? '<small>' + n + '</small>' : '') +
    '</button>';
  $('#top').innerHTML =
    '<a class="brand" href="./?lang=' + (eu ? 'eu' : 'es') + '"><img src="mark.svg" alt=""><b>Araba<span>Lur</span></b></a><nav>' +
    nav('all', 'map', t('Explorar', 'Arakatu')) +
    nav('locationStudy', 'compass', t('Ejemplos', 'Adibideak')) +
    nav('atlas', 'chart-column-big', t('Atlas', 'Atlasa')) +
    nav('grid', 'utility-pole', t('Red eléctrica', 'Sare elektrikoa')) +
    nav('energy', 'zap', t('Energía', 'Energia')) +
    nav('saved', 'bookmark', t('Guardados', 'Gordeak'), countSaved()) +
    nav('compare', 'columns-2', t('Comparar', 'Konparatu'), chosen().length) +
    '</nav><div class="rightTop">' +
    btn(
      'guide:guide',
      'book-open',
      t('Guía de implantación', 'Ezartzeko gida'),
      'guide',
      20,
    ) +
    '<div class="lang"><button data-act="lang:es" class="' +
    (!eu ? 'current' : '') +
    '">ES</button><button data-act="lang:eu" class="' +
    (eu ? 'current' : '') +
    '">EU</button></div><a class="primary project" href="'+portalPath('proyecto',selected?.code)+'" aria-label="'+
    t('Mi proyecto','Nire proiektua')+'">'+icon('briefcase-business',19)+'<span>'+t('Mi proyecto','Nire proiektua')+'</span></a><portal-menu></portal-menu></div>';
}
const activeFilters = () =>
  Object.entries(f).filter(([k, v]) => v !== '' && v !== false && k !== 'q')
    .length + Number(!!viewport);
function searchbar() {
  const n = activeFilters();
  $('#searchbar').innerHTML =
    tab === 'saved'
      ? '<h1>' + t('Espacios guardados', 'Gordetako espazioak') + '</h1>'
      : inventoryTitle() +
       `<div class="supplyNav"><button data-act="showMarket">${icon('map-pin',15)}${t('Mercado en mapa','Merkatua mapan')}</button><a href="${portalPath('mercado')}">${t('Ofertas privadas','Eskaintza pribatuak')}</a><button data-act="project">${t('Estudio técnico','Azterketa teknikoa')}</button></div>` +
        '<label class="search">' +
        icon('search', 20) +
        '<input type="search" value="' +
        esc(f.q) +
        '" id="query" aria-label="' +
        t('Buscar', 'Bilatu') +
        '" placeholder="' +
        t(
          'Júndiz, M12, parcelas ≥ 5.000 m²…',
          'Jundiz, M12, lursailak ≥ 5.000 m²…',
        ) +
        '"></label><div id="typedArea" role="status">' +
        parseInventory(f.q)
          .constraints.map(
            ([op, n]) =>
              (op === '<'
                ? '&lt;'
                : op === '>'
                  ? '&gt;'
                  : ['≤', '<=', 'hasta', 'gehienez'].includes(op)
                    ? '≤'
                    : '≥') +
              ' ' +
              fmt(n) +
              ' m²',
          )
          .join(' · ') +
        '</div><div id="filters"><button data-act="filter:type" class="' +
        (f.type !== '' ? 'used' : '') +
        '">' +
        (f.type === '' ? t('Tipo', 'Mota') : types()[f.type]) +
        icon('chevron-down', 15) +
        '</button><button data-act="filter:size" class="' +
        (f.min || f.max ? 'used' : '') +
        '">' +
        t('Superficie', 'Azalera') +
        icon('chevron-down', 15) +
        '</button><button data-act="filter:all" class="filterbtn ' +
        (n ? 'used' : '') +
        '">' +
        icon('sliders-horizontal', 16) +
        t('Filtros', 'Iragazkiak') +
        (n ? ' (' + n + ')' : '') +
        '</button></div>' +
        (f.type === '' || f.type === '0'
          ? '<div class="lHome"><button class="home3" data-act="sites:open">' +
            icon('scan', 18) +
            t('¿Cabe mi nave?', 'Nabea sartzen da?') +
            '</button><button class="home3" data-act="lab:optimizar">' +
            icon('factory', 18) +
            t('Optimizar fábrica', 'Fabrika optimizatu') +
            '</button></div>'
          : '') +
        (n
          ? '<div id="clear"><span>' +
            esc(
              [
                f.type !== '' ? types()[f.type] : '',
                f.documents ? t('Con ficha', 'Fitxarekin') : '',
                f.only ? t('Con ubicación', 'Kokapenarekin') : '',
                f.prev ? t('Actividad previa', 'Aurretiko jarduera') : '',
                viewport ? t('Zona visible', 'Eremu ikusgaia') : '',
                f.min ? '≥ ' + area(f.min) : '',
                f.max ? '≤ ' + area(f.max) : '',
                f.city ? town(f.city) : '',
                zones()[f.zone],
                f.seller,
                f.park ? nice(f.park) : '',
                marketNames()[f.op],
                hasProject()
                  ? nodes()[f.node] + (f.dist ? ' · ' + f.dist + ' km' : '')
                  : '',
              ]
                .filter(Boolean)
                .join(' · '),
            ) +
            '</span><button data-act="reset">' +
            t('Limpiar', 'Garbitu') +
            icon('x', 14) +
            '</button></div>'
          : '');
}
function foot() {
  if (tab === 'grid' && !selected) return;
  $('#bottom').innerHTML =
    '<button class="muted" aria-label="' +
    t('Fuentes y fecha', 'Iturriak eta data') +
    ' · GeoAraba · ' +
    sourceDate +
    '" data-act="guide:sources">' +
    icon('info', 15) +
    'GeoAraba · ' +
    sourceDate +
    '</button>' +
    ((activeFilters() || f.q) && tab === 'all'
      ? btn(
          'share',
          'share-2',
          t('Copiar enlace de búsqueda', 'Kopiatu bilaketaren esteka'),
          'shareSearch',
          17,
        )
      : '') +
    '<button data-act="export" ' +
    (!visible.length ? 'disabled' : '') +
    '>' +
    icon('download', 16) +
    t('Exportar', 'Esportatu') +
    '</button>';
}
function options(pairs, key, empty = '') {
  return (
    (empty ? '<option value="">' + esc(empty) + '</option>' : '') +
    pairs
      .map(
        ([v, k]) =>
          '<option value="' +
          esc(v) +
          '" ' +
          (String(v) === String(key) ? 'selected' : '') +
          '>' +
          esc(k) +
          '</option>',
      )
      .join('')
  );
}
function sortbar() {
  const opts = [
    ['mix', t('Destacados', 'Nabarmenduak')],
    ['large', t('Mayor superficie', 'Handienak')],
    ['small', t('Menor superficie', 'Txikienak')],
    ['name', t('Polígono', 'Industrialdea')],
  ];
  if (hasProject()) opts.push(['near', t('Más cercanos', 'Hurbilenak')]);
  $('#sortbar').innerHTML =
    '<strong aria-live="polite">' +
    visible.length +
    ' ' +
    t(visible.length === 1 ? 'resultado' : 'resultados', 'emaitza') +
    (byPark && tab === 'all'
      ? '</strong><span class="parkTotal">' +
        parkRows().length +
        ' ' +
        t('polígonos', 'industrialde') +
        '</span>'
      : '</strong><label class="sort">' +
        icon('arrow-up-down', 15) +
        '<select id="sort" aria-label="' +
        t('Ordenar', 'Ordenatu') +
        '">' +
        options(opts, order) +
        '</select>' +
        icon('chevron-down', 14) +
        '</label>');
}
const labelType = (a) =>
  '<span class="tag type' + a.type + '">' + types()[a.type] + '</span>';
function book(a) {
  let y = saved.has(a.code);
  return btn(
    'star:' + a.code,
    'bookmark',
    y
      ? t('Quitar de guardados', 'Kendu gordetakoetatik')
      : t('Guardar', 'Gorde'),
    'bookmark' + (y ? ' starred' : ''),
    20,
  );
}
function comp(a) {
  let yes = cmp.includes(a.code);
  return (
    '<button data-act="cmp:' +
    esc(a.code) +
    '" aria-pressed="' +
    yes +
    '" class="check ' +
    (yes ? 'checked' : '') +
    '"><i>' +
    (yes ? icon('check', 13) : '') +
    '</i>' +
    t('Comparar', 'Konparatu') +
    '</button>'
  );
}
function card(a) {
  return (
    '<article class="card ' +
    (area(a.area).length >= 11 ? 'wide' : '') +
    '" id="r' +
    assets.indexOf(a) +
    '"><button class="cardopen" data-act="detail:' +
    esc(a.code) +
    '" aria-label="' +
    esc(a.title + ' ' + a.ref) +
    '">' +
    thumbnail(a) +
    '<span class="info">' +
    '<span class="tagline">' +
    labelType(a) +
    '<small>' +
    esc(a.ref) +
    '</small></span><b>' +
    esc(a.title) +
    '</b><span class="sub">' +
    icon('map-pin', 14) +
    esc(town(a.city)) +
    '</span><strong>' +
    area(a.area) +
    '</strong></span></button>' +
    book(a) +
    comp(a) +
    (!a.center || (hasProject() && tab === 'all')
      ? '<div class="distance">' +
        (!a.center
          ? icon('map-pin-off', 15) +
            t('Sin ubicación exacta', 'Kokapen zehatzik gabe')
          : icon('route', 15) +
            km(distance(a)) +
            ' · ' +
            nodes()[f.node] +
            (f.min ? ' · +' + areaPlus(a.area - f.min) : '')) +
        '</div>'
      : '') +
    (saleFlag(a)
      ? '<div class="flag3">' +
        icon('circle-alert', 14) +
        t(
          'Adjudicación anunciada · revisar',
          'Esleipena iragarrita · egiaztatu',
        ) +
        '</div>'
      : '') +
    '</article>'
  );
}
const areaPlus = (n) => fmt(n) + ' m²';
function list(keep = false) {
  visible = ranked();
  updateLegendCounts();
  limit = keep ? limit : 20;
  sortbar();
  foot();
  const el = $('#results'),
    scroll = keep ? el.scrollTop : 0;
  el.innerHTML = visible.length
    ? byPark && tab === 'all'
      ? parkCards()
      : visible.slice(0, limit).map(card).join('') +
        (visible.length > limit
          ? '<button data-act="more" class="more">' +
            t('Ver más resultados', 'Ikusi emaitza gehiago') +
            icon('chevron-down', 16) +
            '</button>'
          : '')
    : '<div class="empty">' +
      icon(tab === 'saved' ? 'bookmark' : 'search', 30) +
      '<h3>' +
      t(
        tab === 'saved' ? 'Aún no has guardado espacios' : 'Sin coincidencias',
        tab === 'saved' ? 'Ez duzu espaziorik gorde' : 'Ez dago emaitzarik',
      ) +
      '</h3><p>' +
      t(
        tab === 'saved'
          ? 'Pulsa el marcador de una ficha para tenerla aquí.'
          : 'Prueba otra referencia o amplía la zona de búsqueda.',
        tab === 'saved'
          ? 'Sakatu fitxaren laster-marka hemen gordetzeko.'
          : 'Saiatu beste erreferentzia batekin edo zabaldu bilaketa-eremua.',
      ) +
      '</p><button class="secondary" data-act="reset">' +
      t('Ver todos', 'Ikusi guztiak') +
      '</button></div>';
  el.scrollTop = scroll;
  mobileButton();
}
function mobileButton() {
  if (redIndustrial.active()) {
    redIndustrial.mobile();
    return;
  }
  let mapMode = document.body.classList.contains('onmap');
  $('#mobile').innerHTML =
    icon(mapMode ? 'list' : 'map', 17) +
    (mapMode
      ? selected
        ? t('Ver ficha', 'Fitxa ikusi')
        : t('Lista', 'Zerrenda') + ' · ' + visible.length
      : t('Ver mapa', 'Mapa ikusi'));
  $('#mobile').hidden = !!selected && !selected.center;
}
function render(fit = true, keep = false) {
  document.body.classList.toggle('gridMode', redIndustrial.active());
  document.body.classList.toggle('matching', siteFit.active());
  header();
  controls();
  $('#panel').classList.toggle('detail', !!selected);
  if (redIndustrial.active()) {
    redIndustrial.render(fit);
    return;
  }
  $('#results').setAttribute('aria-label', t('Resultados', 'Emaitzak'));
  if (selected) detail();
  else if (siteFit.active()) siteFit.paint();
  else if (tab === 'study') studyMapPanel();
  else {
    searchbar();
    list(keep);
  }
  if (fit) {
    if (!selected && !viewport && (activeFilters() || f.q || tab === 'saved'))
      flyRows(visible);
    else if (!viewport) fitRegion();
  }
  drawMap();
  mobileButton();
}
function resetAll() {
  resetSpot();
  f = reset();
  byPark = false;
  order = 'mix';
  viewport = null;
  tab = 'all';
  selected = null;
  closePop();
  render();
}
const field = (label, content) =>
  '<label class="field"><span>' + label + '</span>' + content + '</label>';
const select = (key, label, pairs, empty, current = f[key]) =>
  field(
    label,
    '<select name="' +
      key +
      '">' +
      options(pairs, current, empty) +
      '</select>',
  );
const number = (key, label, placeholder, unit = 'm²') =>
  field(
    label,
    '<div class="number"><input type="number" step="any" min="0" name="' +
      key +
      '" value="' +
      esc(f[key]) +
      '" placeholder="' +
      placeholder +
      '"><span>' +
      unit +
      '</span></div>',
  );
const check = (key, label) =>
  '<label class="opt"><input type="checkbox" name="' +
  key +
  '" ' +
  (f[key] ? 'checked' : '') +
  '>' +
  label +
  '</label>';
const uniques = (k) =>
  Array.from(new Set(assets.map((a) => a[k])))
    .sort()
    .map((v) => [v, k === 'city' ? town(v) : v]);
function filter(mode) {
  const project = mode === 'project',
    all = mode === 'all' || project;
  let body = '<form id="criteria" data-mode="' + mode + '">';
  if (project)
    body +=
      '<p class="lead">' +
      t(
        'Indica el espacio que necesitas y el nodo logístico que más te interesa. Ordenaremos las opciones por cercanía.',
        'Zehaztu behar duzun espazioa eta interesatzen zaizun gune logistikoa. Aukerak hurbiltasunaren arabera ordenatuko ditugu.',
      ) +
      '</p>';
  if (all || mode === 'type')
    body +=
      '<fieldset><legend>' +
      t('Tipo de espacio', 'Espazio mota') +
      '</legend><div class="choice">' +
      [['', t('Todos', 'Guztiak')], ...types().map((v, i) => [i, v])]
        .map(
          ([i, v]) =>
            '<label><input type="radio" name="type" value="' +
            i +
            '" ' +
            (String(f.type) === String(i) ? 'checked' : '') +
            '><span>' +
            v +
            '</span></label>',
        )
        .join('') +
      '</div></fieldset>';
  if (all || mode === 'size')
    body +=
      '<div class="duo">' +
      number('min', t('Superficie mínima', 'Gutxieneko azalera'), '0') +
      number('max', t('Máxima', 'Gehienez'), t('Sin límite', 'Mugarik gabe')) +
      '</div>';
  if (all) {
    body +=
      '<div class="duo node">' +
      select(
        'node',
        t('Proximidad a', 'Zer lekutatik gertu'),
        nodes().map((v, i) => [i, v]),
        t('Sin preferencia', 'Edozein'),
      ) +
      number('dist', t('Radio máximo', 'Gehieneko erradioa'), '—', 'km') +
      '</div><p class="muted">' +
      t(
        'Distancia en línea recta desde el centro del inmueble. Con radio se excluyen las fichas sin ubicación.',
        'Higiezinaren erdigunetik lerro zuzenean. Erradioa zehaztuz gero, kokapenik gabeko fitxak kanpoan geratuko dira.',
      ) +
      '</p>';
    body +=
      select(
        'op',
        t(
          'Modalidad orientativa del parque',
          'Parkeko gutxi gorabeherako modalitatea',
        ),
        Object.entries(marketNames()).filter(([k]) => k !== 'both'),
        t(
          'Todas, incluidas las pendientes de confirmar',
          'Guztiak, egiaztatu gabeak barne',
        ),
      ) +
      '<p class="muted">' +
      t(
        'Información por tipo de espacio y parque. No garantiza la oferta de una unidad concreta.',
        'Espazio motaren eta parkearen araberako informazioa. Ez du unitate jakin baten eskaintza bermatzen.',
      ) +
      '</p>';
    body +=
      '<div class="duo">' +
      select(
        'zone',
        t('Zona industrial', 'Industria-eremua'),
        Object.entries(zones()),
        t('Todas', 'Guztiak'),
      ) +
      select(
        'city',
        t('Municipio', 'Udalerria'),
        uniques('city'),
        t('Todos', 'Guztiak'),
      ) +
      '</div><div class="duo">' +
      select(
        'seller',
        t('Comercializa', 'Merkaturatzailea'),
        uniques('seller'),
        t('Cualquier entidad', 'Edozein erakunde'),
      ) +
      select(
        'prev',
        t('Uso previo', 'Aurreko erabilera'),
        [
          ['yes', t('Con actividad', 'Erabilia')],
          ['no', t('Sin actividad', 'Erabili gabea')],
        ],
        t('Indiferente', 'Edozein'),
      ) +
      '</div>' +
      check(
        'only',
        t('Solo inmuebles con ubicación', 'Kokapena dutenak soilik'),
      ) +
      check(
        'documents',
        t('Con información comercial enlazada', 'Informazio komertzialarekin'),
      );
  }
  body += '<p id="validation" role="alert"></p></form>';
  modal(
    project
      ? t('Estudio técnico', 'Azterketa teknikoa')
      : mode === 'type'
        ? t('Tipo de espacio', 'Espazio mota')
        : mode === 'size'
          ? t('Superficie', 'Azalera')
          : t('Filtros', 'Iragazkiak'),
    body,
    'criteria',
    '<button class="txt" data-act="clearForm">' +
      t('Restablecer', 'Berrezarri') +
      '</button><button class="primary" type="submit" form="criteria" id="apply"></button>',
  );
  formState();
}
function formState(apply = false) {
  let el = $('#criteria'),
    data = Object.fromEntries(new FormData(el));
  el.querySelectorAll('input[type=checkbox]').forEach(
    (e) => (data[e.name] = e.checked),
  );
  const k = { ...f, ...data };
  let msg = '';
  if (+k.min > +k.max && k.max !== '')
    msg = t(
      'El máximo debe ser igual o superior al mínimo.',
      'Gehienekoak gutxienekoaren berdina edo handiagoa izan behar du.',
    );
  if (k.dist && k.node === '')
    msg = t(
      'Selecciona el punto de origen del radio.',
      'Aukeratu erradioaren jatorria.',
    );
  if (k.dist && +k.dist <= 0)
    msg = t('El radio debe ser positivo.', 'Erradioa positiboa izan behar da.');
  $('#validation').textContent = msg;
  $('#apply').disabled = !!msg;
  const n = assets.filter((a) => matches(a, k)).length;
  $('#apply').textContent = t(
    'Ver ' + n + (n === 1 ? ' resultado' : ' resultados'),
    n + ' emaitza ikusi',
  );
  if (apply && !msg) {
    f = k;
    order = hasProject() ? 'near' : k.min ? 'small' : 'mix';
    tab = 'all';
    selected = null;
    viewport = null;
    close();
    render();
  }
}
function contact(rows) {
  const list = rows
    .map(
      (a) =>
        a.ref +
        ' · ' +
        a.title +
        ' · ' +
        town(a.city) +
        ' (' +
        area(a.area) +
        ')',
    )
    .join('\n');
  return (
    '<a class="primary" href="mailto:agencia@aad.eus?subject=' +
    encodeURIComponent(
      t('Consulta de disponibilidad', 'Eskuragarritasunari buruzko kontsulta'),
    ) +
    '&body=' +
    encodeURIComponent(
      t(
        'Buenos días,\n\nMe gustaría confirmar disponibilidad, precio y condiciones de venta o alquiler de las siguientes referencias.',
        'Egun on,\n\nOndorengo higiezinen eskuragarritasuna, prezioa eta salmenta- edo alokairu-baldintzak jakin nahi nituzke.',
      ) +
        '\n\n' +
        list +
        '\n\n' +
        t('Muchas gracias.', 'Eskerrik asko.'),
    ) +
    '">' +
    icon('mail') +
    t('Consultar a AAD', 'Galdetu AGAri') +
    '</a>'
  );
}
const dl = (arr) =>
  '<dl>' +
  arr
    .map(
      ([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>',
    )
    .join('') +
  '</dl>';
// These examples use a fixed set of parcels from the December 2026 snapshot.
function locationExamples(code) {
  const cases = [
    [0, ['GILJ21M18', 'GILJ21M19', 'GILJ21M20', 'GILJ21M21', 'GILJ21M22']],
    [1, ['GILJ21M19', 'GILJ21M20', 'GILJ21M21']],
    [2, ['GILJ21G18']],
    [6, ['AADCA242', 'AADCA243']],
    [7, ['AADCA244']],
    [8, ['AADCA242']],
  ];
  const lang = eu ? 'eu' : 'es';
  const labels = [
    t('Logística', 'Logistika'),
    t('Industria electrointensiva', 'Industria elektrointentsiboa'),
    t('Agroalimentación', 'Elikagaien industria'),
  ];
  return cases.filter(([, codes]) => codes.includes(code)).map(([id]) =>
    '<a class="doc" href="implantacion.html?lang=' + lang + '#f' + id + '-' + lang + '">' +
    icon('compass') + '<span>' + t('Caso de implantación', 'Kokapen-adibidea') +
    ' · ' + labels[id % 3] + '</span>' + icon('chevron-right', 16) + '</a>'
  ).join('');
}

function parkInfo(park) {
  const p = parksInfo[park];
  if (!p) return '';
  const [slug, s, i, ratio, occ] = p;
  return (
    '<h3>' +
    t('Parque empresarial', 'Enpresa-parkea') +
    '</h3>' +
    dl([
      [t('Superficie total', 'Azalera osoa'), area(s)],
      [t('Suelo industrial', 'Industria-lurzorua'), area(i)],
      [t('Edificabilidad', 'Eraikigarritasuna'), fmt(ratio) + ' m²/m²'],
      [t('Ocupación', 'Okupazioa'), occ],
    ]) +
    '<p class="muted">' +
    t(
      'Valores generales del parque. Comprueba la ordenanza específica de la parcela.',
      'Parke osoko datuak. Egiaztatu lursailari dagokion ordenantza.',
    ) +
    (slug === 'casablanca'
      ? t(
          ' AAD indica que la promoción carece de gas canalizado.',
          ' AGAren arabera, ez dago gas kanalizaturik.',
        )
      : '') +
    '</p>' +
    ext(
      slug === 'tellazar'
        ? official + 'parque-empresarial-tellazar/'
        : aad('parque-empresarial-' + slug, slug + '-enpresa-parkea'),
      t('Datos y ordenanzas del parque', 'Parkeko datuak eta ordenantzak'),
    ) +
    (slug === 'galzar'
      ? ''
      : ext(
          official +
            'wp-content/uploads/2021/04/Ordenanza-' +
            {
              tellazar: 'Tellazar',
              subillabide: 'Subillabide',
              'los-llanos': 'Los-Llanos-2',
              casablanca: 'Casablanca-2',
            }[slug] +
            '.pdf',
          t('Ordenanza · PDF', 'Ordenantza · PDF'),
        ))
  );
}
const landNames = (a) =>
  [...new Set((a.check?.land || []).map(([v]) => planning()[v] || v))].join(
    ', ',
  ) || '—';
function screening(a, k) {
  if (!a.check) return '—';
  return a.check[k]?.length
    ? k === 'flood'
      ? [
          ...new Set(a.check[k].map(([v]) => v.replace(/Q0*(\d+).*/, 'T$1'))),
        ].join(', ')
      : t('Revisar', 'Berrikusi')
    : t('Sin cruce detectado', 'Ez da gainjartzerik hauteman');
}
function detail() {
  const a = selected;
  $('#searchbar').innerHTML =
    '<div class="row"><button class="txt" data-act="back">' +
    icon('chevron-left') +
    t('Resultados', 'Emaitzak') +
    '</button><div class="inline">' +
    (a.center
      ? '<button class="detail-map" data-act="mobile">' +
        icon('map', 15) +
        t('Ver mapa', 'Mapa ikusi') +
        '</button>'
      : '') +
    btn('share', 'share-2', t('Copiar enlace', 'Kopiatu esteka')) +
    book(a) +
    '</div></div>'+projectHere(a.code);
  $('#sortbar').innerHTML = '';
  let s =
    '<div class="data">' +
    thumbnail(a) +
    '<div class="row">' +
    labelType(a) +
    '<span class="muted">' +
    esc(a.ref) +
    '</span></div><h2>' +
    esc(a.title) +
    '</h2><p class="sub">' +
    icon('map-pin', 15) +
    esc(town(a.city)) +
    '</p>' +
    '<div class="plotFacts"><b>' +
    area(a.area) +
    '</b><span>' +
    t('Comercializa', 'Merkaturatzailea') +
    ' · ' +
    esc(a.seller) +
    '</span></div>' +
    '<a class="doc" href="./?lang=' + (eu ? 'eu' : 'es') + '#ficha/' + encodeURIComponent(a.code) + '">' +
    icon('briefcase-business') + '<span>' + t('Evaluar y financiar este espacio', 'Espazioa ebaluatu eta finantzatu') +
    '</span>' + icon('chevron-right', 16) + '</a>' +
    (a.center ? '<a class="doc" href="./?lang=' + (eu ? 'eu' : 'es') + '#entorno/' + encodeURIComponent(a.code) + '">' +
      icon('map-pinned') + '<span>' + t('Catastro, empresas y transporte', 'Katastroa, enpresak eta garraioa') +
      '</span>' + icon('chevron-right', 16) + '</a>' : '') +
    (a.center && a.type === 0 ? '<a class="doc" href="./?lang=' + (eu ? 'eu' : 'es') + '#estudio/' + encodeURIComponent(a.code) + '">' +
      icon('box') + '<span>' + t('Diseñar implantación 3D', '3D kokapena diseinatu') +
      '</span>' + icon('chevron-right', 16) + '</a>' : '') +
    locationExamples(a.code) +
    visitActions(a) +
    studyEntry(a) +
    (a.type === 0 ? energyDesk.launch(a.code) : '') +
    demandContext.panel(a) +
    redIndustrial.near(a) +
    (!a.center
      ? '<p class="warn">' +
        t(
          'La fuente no publica una ubicación exacta.',
          'Iturriak ez du kokapen zehatzik argitaratu.',
        ) +
        '</p>'
      : '') +
    dl([
      [
        t('Pendiente del plano', 'Planoaren malda'),
        topo(a) ? pct(topo(a).grade) : demandContext.none(),
      ],
      [t('Actividad', 'Jarduera'), prior(a)],
      [t('Zona', 'Eremua'), zones()[a.zone]],
    ]) +
    '<p class="muted">' +
    t(
      'Confirma precio, disponibilidad y modalidad con la entidad comercializadora.',
      'Egiaztatu prezioa, eskuragarritasuna eta baldintzak merkaturatzailearekin.',
    ) +
    '</p>' +
    neighbors(a) +
    sellerInfo(a) +
    ext(
      a.url,
      t('Referencia en el visor AAD', 'Erreferentzia AGAren bisorean'),
      'map',
    );
  if (a.center) {
    s +=
      '<h3>' +
      t('Conexiones logísticas', 'Lotura logistikoak') +
      '</h3>' +
      dl(
        nodes()
          .slice(0, 3)
          .map((v, i) => [v, km(a.dists[i])]),
      ) +
      '<p class="muted">' +
      t(
        'Distancias en línea recta desde el centro de la geometría.',
        'Geometriaren erdigunetik lerro zuzenean neurtutako distantziak.',
      ) +
      '</p>';
    if (a.check) {
      s +=
        '<h3>' +
        t('Comprobaciones del terreno', 'Lurzoruaren egiaztapenak') +
        '</h3>' +
        dl([
          [
            'Catastro / Katastroa',
            a.check.cad.map(([r]) => r).join(', ') || '—',
          ],
          [t('Planeamiento', 'Plangintza'), landNames(a)],
          [t('Inundabilidad', 'Uholde-arriskua'), screening(a, 'flood')],
          [
            t('Inventario de suelos', 'Lurzoruen inbentarioa'),
            screening(a, 'soil'),
          ],
        ]) +
        '<p class="muted">' +
        t(
          'Cruces orientativos del 13/12/2026. T indica el periodo de retorno en años. Una coincidencia con el inventario de actividades potencialmente contaminantes no acredita contaminación.',
          '2026/12/13ko gainjartze orientagarriak. T letrak itzulera-denbora urtetan adierazten du. Kutsatzeko arriskua duten jardueren inbentarioan egoteak ez du esan nahi lurzorua kutsatuta dagoenik.',
        ) +
        '</p><button class="txt" data-act="checkmap">' +
        icon('layers') +
        t('Ver capas sobre la parcela', 'Ikusi geruzak lursailean') +
        '</button>';
    }
    s +=
      parkInfo(a.park) +
      ext(
        a.maps,
        t('Ubicación según la fuente', 'Kokapena iturriaren arabera'),
        'map-pin',
      ) +
      ext(a.kmz, t('Geometría KMZ', 'KMZ geometria'), 'download');
  }
  s +=
    ext(
      zoneUrl(a.zone),
      t('Conectividad de la zona', 'Eremuko loturak'),
      'route',
    ) +
    '<p class="muted">GeoAraba · ' +
    sourceDate +
    ' · ID ' +
    rowsByCode(a) +
    '<br>' +
    esc(a.code) +
    '</p></div>';
  $('#results').innerHTML = s;
  $('#results').scrollTop = 0;
  $('#bottom').innerHTML = comp(a) + contact([a]);
  mobileButton();
}
let oldScroll = 0,
  oldView = null;
function openDetail(code) {
  const a = get(code);
  if (!a) return;
  close();
  resetSpot();
  closePop();
  if (!selected) {
    oldScroll = $('#results').scrollTop;
    oldView = [
      map.getCenter(),
      map.getZoom(),
      base,
      document.body.classList.contains('onmap'),
    ];
  }
  if (ruler) {
    ruler = null;
    $('#map').classList.remove('measuring');
    drawRuler();
  }
  selected = a;
  document.body.classList.remove('onmap', 'full');
  map.invalidateSize();
  if (a.center) {
    base = 'ortho';
    flyRows([a], 19);
  } else fitRegion();
  changeBase();
  render(false);
}
function backToList() {
  resetSpot();
  selected = null;
  if (oldView) {
    const [p, z, b, mode] = oldView;
    base = b;
    document.body.classList.toggle('onmap', mode);
    map.setView(p, z, { animate: false });
  }
  changeBase();
  render(false, true);
  $('#results').scrollTop = oldScroll;
  oldView = null;
}
function compare() {
  const rows = chosen();
  if (!rows.length) {
    modal(
      t('Comparar espacios', 'Konparatu espazioak'),
      '<div class="empty">' +
        icon('columns-2', 32) +
        '<h3>' +
        t('Elige hasta cuatro espacios', 'Aukeratu lau espazio gehienez') +
        '</h3><p>' +
        t(
          'Marca «Comparar» en los resultados para revisar superficies, accesos y condiciones en paralelo.',
          'Markatu «Konparatu» emaitzetan azalerak, sarbideak eta baldintzak batera ikusteko.',
        ) +
        '</p><button class="primary" data-act="close">' +
        t('Elegir espacios', 'Aukeratu espazioak') +
        '</button></div>',
    );
    return;
  }
  let fields = [
    [t('Superficie', 'Azalera'), (a) => area(a.area)],
    [t('Tipo', 'Mota'), (a) => types()[a.type]],
    [
      t('Modalidad del parque', 'Parkeko modalitatea'),
      (a) => marketNames()[market(a) || 'unknown'],
    ],
    [t('Municipio', 'Udalerria'), (a) => town(a.city)],
    [t('Comercializa', 'Merkaturatzailea'), (a) => a.seller],
    [t('Uso previo', 'Erabilera'), prior],
    [
      t('Pendiente del plano', 'Planoaren malda'),
      (a) => (topo(a) ? pct(topo(a).grade) : demandContext.none()),
    ],
    [t('CNMC cercana · demanda', 'Gertuko CNMC · eskaria'), demandContext.line],
    [
      t('Alguna marca 0*', '0* markaren bat'),
      (a) => demandContext.flagText(demandContext.at(a)?.zero),
    ],
    ...nodes()
      .slice(0, 3)
      .map((v, i) => [v, (a) => km(a.dists[i])]),
    [t('Planeamiento', 'Plangintza'), landNames],
    [t('Inundabilidad', 'Uholde-arriskua'), (a) => screening(a, 'flood')],
    [
      t('Inventario de suelos', 'Lurzoruen inbentarioa'),
      (a) => screening(a, 'soil'),
    ],
  ];
  if (f.min)
    fields.splice(1, 0, [
      t('Sobre el mínimo', 'Gutxienekoarekiko aldea'),
      (a) => (a.area ? areaPlus(a.area - f.min) : '—'),
    ]);
  const html =
    (rows.filter((a) => a.type === 0).length >= 2
      ? energyDesk.launch('compare')
      : '') +
    (rows.some((a) => a.center)
      ? '<button class="simulate tripStart" data-act="trip">' +
        icon('route') +
        '<span>' +
        t('Planificar ruta de visita', 'Antolatu bisita-ibilbidea') +
        '</span>' +
        icon('chevron-right') +
        '</button>'
      : '') +
    '<div class="shareComparison"><button data-act="compareLink">' +
    icon('share-2', 15) +
    t('Copiar enlace de la selección', 'Kopiatu hautaketaren esteka') +
    '</button><input id="comparisonLink" readonly hidden aria-label="URL"></div>' +
    '<table><thead><tr><th>ArabaLur</th>' +
    rows
      .map(
        (a) =>
          '<th>' +
          btn('drop:' + a.code, 'x', t('Quitar', 'Kendu')) +
          '<button class="tablelink" data-act="detail:' +
          esc(a.code) +
          '">' +
          thumbnail(a) +
          esc(a.title) +
          '<small>' +
          esc(a.ref) +
          '</small></button></th>',
      )
      .join('') +
    '</tr></thead><tbody>' +
    fields
      .map(
        ([n, fn]) =>
          '<tr><th>' +
          n +
          '</th>' +
          rows.map((a) => '<td>' + esc(fn(a)) + '</td>').join('') +
          '</tr>',
      )
      .join('') +
    '<tr class="compareStreet"><th>Street View</th>' +
    rows
      .map(
        (a) =>
          '<td>' + (a.center ? streetLink(streetRef(a), 'txt') : '—') + '</td>',
      )
      .join('') +
    '</tr></tbody></table>' +
    '<p class="muted">' +
    t(
      'Distancias en línea recta. Los cruces son orientativos y requieren verificación. El inventario de suelos no confirma contaminación.',
      'Distantziak lerro zuzenean. Gainjartzeak orientagarriak dira eta egiaztatu egin behar dira. Lurzoruen inbentarioak ez du kutsadura baieztatzen.',
    ) +
    ' ' +
    demandContext.caution() +
    ' GeoAraba · geoEuskadi · IGN/PNOA · ' +
    sourceDate +
    '</p>';
  modal(
    t('Comparar espacios', 'Konparatu espazioak') + ' · ' + rows.length + '/4',
    html,
    'compare',
    '<button class="secondary" data-act="print">' +
      icon('printer') +
      ' PDF</button>' +
      contact(rows),
  );
}
function clusterList(rows) {
  modal(
    rows.length + ' ' + t('espacios', 'espazio'),
    rows
      .map(
        (a) =>
          '<button class="line" data-act="' +
          (tab === 'study' && !selected ? 'ds:analyze:' : 'detail:') +
          esc(a.code) +
          '">' +
          esc(a.title) +
          ' · ' +
          esc(a.ref) +
          '<b>' +
          area(a.area) +
          '</b></button>',
      )
      .join(''),
  );
}
function parkDetail(id) {
  const p = parks.find((v) => v.properties.OBJECTID == id).properties,
    rows = assets.filter((a) => a.park === p.POLIGONOS);
  modal(
    esc(nice(p.POLIGONOS)),
    (Number(id)<=99?projectHere('p'+id):'')+dl([
      [t('Municipio', 'Udalerria'), p.Munic],
      [t('Cuadrilla', 'Kuadrilla'), p.Cuadrilla],
      [t('Empresas', 'Enpresak'), p.Empresas || '—'],
      [t('Empleo', 'Enplegua'), p.No_trab || '—'],
      [
        t('Ocupación del polígono', 'Industrialdearen okupazioa'),
        p.Ocupacion || '—',
      ],
    ]) +
      '<p class="muted">' +
      t(
        'Capa auxiliar de GeoAraba. Cifras sin fecha de vigencia confirmada.',
        'GeoArabako geruza osagarria. Datuen indarraldia ez dago baieztatuta.',
      ) +
      '</p>' +
      (Number(id) <= 99
        ? '<p><a class="txt" href="atlas.html?view=parks&amp;park=' + Number(id) +
          '&amp;lang=' + (eu ? 'eu' : 'es') + '">' + icon('chart-column-big') +
          t('Ver establecimientos y datos de la zona', 'Ikusi establezimenduak eta eremuko datuak') + '</a></p>'
        : '') +
      parkInfo(p.POLIGONOS),
    '',
    '<button class="secondary" data-act="locatePark:' +
      id +
      '">' +
      icon('map') +
      t('Mapa', 'Mapa') +
      '</button><button class="primary" data-act="showPark:' +
      id +
      '" ' +
      (!rows.length ? 'disabled' : '') +
      '>' +
      rows.length +
      ' ' +
      t('espacios', 'espazio') +
      '</button>',
  );
}
function parkList(q = '') {
  $('#directory').innerHTML =
    parks
      .filter((v) =>
        norm(v.properties.POLIGONOS + ' ' + v.properties.Munic).includes(
          norm(q),
        ),
      )
      .map((v) => v.properties)
      .sort((a, b) => a.POLIGONOS.localeCompare(b.POLIGONOS))
      .map(
        (p) =>
          '<button class="line" data-act="park:' +
          p.OBJECTID +
          '"><span>' +
          esc(nice(p.POLIGONOS)) +
          '<small>' +
          esc(p.Munic) +
          '</small></span><b>' +
          assets.filter((a) => a.park === p.POLIGONOS).length +
          '</b></button>',
      )
      .join('') ||
    '<p>' + t('Sin coincidencias', 'Ez dago emaitzarik') + '</p>';
}
function guide(k) {
  let tabs =
    '<div class="guideNav">' +
    [
      ['guide', t('Zonas', 'Eremuak')],
      ['parks', t('Polígonos', 'Industrialdeak')],
      ['sources', t('Fuentes', 'Iturriak')],
    ]
      .map(
        ([v, n]) =>
          '<button data-act="guide:' +
          v +
          '" class="' +
          (k === v ? 'used' : '') +
          '">' +
          n +
          '</button>',
      )
      .join('') +
    '</div>';
  let body = '';
  if (k === 'parks')
    body =
      '<p>' +
      t(
        '100 polígonos y una zona singular de Foronda. La cifra indica las fichas del inventario asociadas por nombre.',
        '100 industrialde eta Forondako eremu berezi bat. Zenbakiak izenaren arabera lotutako fitxak adierazten ditu.',
      ) +
      '</p><input type="search" id="parkQ" placeholder="' +
      t('Polígono o municipio', 'Industrialdea edo udalerria') +
      '"><div id="directory"></div>';
  if (k === 'guide')
    body =
      '<p>' +
      t(
        'Elige una zona para ver sus espacios o consulta cómo se conecta con el resto del territorio.',
        'Hautatu eremu bat espazioak ikusteko edo kontsultatu lurraldeko beste guneekiko loturak.',
      ) +
      '</p>' +
      Object.entries(zones())
        .map(
          ([z, name]) =>
            '<div class="zone"><button class="line" data-act="zone:' +
            z +
            '">' +
            name +
            '<b>' +
            assets.filter((a) => a.zone === z).length +
            '</b></button><a title="' +
            t('Información de la zona', 'Eremuko informazioa') +
            '" href="' +
            zoneUrl(z) +
            '" target="_blank" rel="noopener">' +
            icon('external-link') +
            '</a></div>',
        )
        .join('') +
      '<h3>' +
      t('Recursos para instalarse', 'Kokatzeko baliabideak') +
      '</h3>' +
      ext(
        aad('inmuebles-de-aad', 'aribidean-dauden-promozioak'),
        t(
          'Promociones de AAD y oferta fuera de Álava',
          'AGAren sustapenak eta Arabatik kanpoko eskaintza',
        ),
        'building-2',
      ) +
      '<p class="muted">' +
      t(
        'AAD menciona Las Cañas (Logroño) y El Pradillo 3 (Pedrola, Zaragoza). Las capas de inmuebles consultadas no aportan fichas individuales para estos parques.',
        'AGAk Las Cañas (Logroño) eta El Pradillo 3 (Pedrola, Zaragoza) aipatzen ditu. Kontsultatutako geruzetan ez dago parke horietako banakako fitxarik.',
      ) +
      '</p>' +
      ext(
        aad('infraestructuras-logisticas', 'azpiegitura-logistikoak'),
        t(
          'CTVi, terminales, puertos y aeropuerto',
          'CTVi, terminalak, portuak eta aireportua',
        ),
        'route',
      ) +
      ext(
        aad('invertir-en-alava', 'araban-inbertitu'),
        t(
          'Incentivos, financiación e implantación',
          'Pizgarriak, finantzaketa eta ezarpena',
        ),
        'book-open',
      ) +
      ext(
        'https://investin.araba.eus/',
        t(
          'Invest in Álava · Apoyo a empresas',
          'Invest in Álava · Enpresentzako laguntza',
        ),
      ) +
      '<h3>' +
      t('Contacto con la Agencia', 'Agentziarekin harremanetan jarri') +
      '</h3><div class="inline"><a href="tel:+34945158070">945 15 80 70</a><a href="mailto:agencia@aad.eus">agencia@aad.eus</a></div>';
  if (k === 'sources') {
    let total = assets.reduce((s, a) => s + a.ids.length, 0);
    body =
      '<h3>' +
      t('Inventario de inmuebles', 'Higiezinen inbentarioa') +
      '</h3><p>' +
      t(
        'Visor independiente. La disponibilidad y las condiciones se deben confirmar con la entidad comercializadora.',
        'Bisore independentea. Egiaztatu eskuragarritasuna eta baldintzak erakunde merkaturatzailearekin.',
      ) +
      '</p>' +
      dl([
        [
          t('Consulta', 'Kontsulta'),
          (live
            ? t('Servicio GIS', 'GIS zerbitzua')
            : t('Copia local', 'Tokiko kopia')) +
            ' · ' +
            sourceDate,
        ],
        [t('Registros de origen', 'Jatorrizko erregistroak'), total],
        [t('Fichas únicas', 'Fitxa bakarrak'), assets.length],
        [
          t('Sin ubicación exacta', 'Kokapen zehatzik gabe'),
          assets.filter((a) => !a.center).length,
        ],
        ...types().map((s, i) => [
          s,
          assets.filter((a) => a.type === i).length,
        ]),
      ]) +
      '<button data-act="sync" class="txt">' +
      icon('refresh-cw', 16) +
      t('Comprobar inventario', 'Egiaztatu inbentarioa') +
      '</button><p>' +
      t(
        'En el corte del 13/12/2026, M18 de Júndiz figura dos veces (106 y 115). El visor agrupa las entradas idénticas. Una oficina con 0 m² se señala para confirmar. El punto de la futura terminal ferroviaria queda fuera de Álava y se excluye de las distancias.',
        '2026/12/13ko datuetan, Jundizko M18 bi aldiz ageri da (106 eta 115). Fitxa berdinak batu dira. 0 m²-ko bulegoaren azalera egiaztatu behar da. Etorkizuneko tren-terminalaren puntua Arabatik kanpo dagoenez, ez da distantzietan erabili.',
      ) +
      '</p>' +
      ext(
        aad('buscar-espacios', 'tokiak-bilatu'),
        t('Visor original de AAD', 'AGAren jatorrizko bisorea'),
        'map',
      ) +
      ext(feed(0), t('GeoAraba · Geometrías', 'GeoAraba · Geometriak')) +
      ext(
        feed(1),
        t('GeoAraba · Sin localización', 'GeoAraba · Kokapenik gabe'),
      ) +
      '<h3>' +
      t('Cartografía y alcance', 'Kartografia eta irismena') +
      '</h3><p>' +
      t(
        'Geometrías, referencias y capas auxiliares adaptadas de GeoAraba. Parcelas dotacionales y polígonos se muestran como contexto. Se consultan las dos capas de oferta al abrir. El resto de capas y los cruces corresponden al 13/12/2026.',
        'GeoArabatik moldatutako geometriak, erreferentziak eta geruza osagarriak. Zuzkidura-lursailak eta industrialdeak testuinguru gisa ageri dira. Bi eskaintza-geruzak irekitzean kontsultatzen dira. Gainerako geruzak eta gurutzaketak 2026/12/13koak dira.',
      ) +
      '</p>' +
      ext(
        'https://geo.araba.eus/es/',
        'Arabako Foru Aldundia / Diputación Foral de Álava · CC BY 4.0',
      ) +
      '<p>' +
      t(
        'geoEuskadi, URA y Udalplan. Geometrías recortadas en torno a las ofertas. Se indican solapamientos superiores al 0,1 % del contorno, sin efectos jurídicos. La ausencia de cruce no excluye riesgos. T10, T100 y T500 son periodos de retorno en años.',
        'geoEuskadi, URA eta Udalplan. Eskaintzen inguruko geometriak. % 0,1etik gorako gainjartzeak soilik ageri dira, ondorio juridikorik gabe. Gainjartzerik ezak ez du arriskurik eza bermatzen. T10, T100 eta T500 itzulera-denborak dira, urtetan.',
      ) +
      '</p>' +
      [
        ['V06GIS/V06GIS_AGS_URAWMS', '98', layerLabels().flood],
        [
          'S91B/INGURUMENA_CAS',
          '352',
          t(
            'Actividades potencialmente contaminantes',
            'Kutsatzeko arriskua duten jarduerak',
          ),
        ],
        ['U11/PLANEAMIENTO_CAS', '505', layerLabels().land],
      ]
        .map(([v, n, u]) =>
          ext(
            'https://www.geo.euskadi.eus/geoeuskadi/rest/services/' +
              v +
              '/MapServer/' +
              n,
            u,
          ),
        )
        .join('') +
      '<p>PNOA MA © ' +
      t(
        'Instituto Geográfico Nacional. Ortofotos de fechas variables. Contornos superpuestos por ArabaLur.',
        'Institutu Geografiko Nazionala. Hainbat datatako ortoargazkiak. ArabaLurrek gainjarritako mugak.',
      ) +
      ' IGN Base · CC BY 4.0.</p>' +
      ext(
        'https://pnoa.ign.es/pnoa-imagen/visualizadores-y-servicios-web',
        'IGN · PNOA',
      ) +
      ext(
        'https://www.openstreetmap.org/copyright',
        '© OpenStreetMap contributors · ODbL',
      ) +
      ext('https://openfreemap.org/', 'OpenFreeMap · OpenMapTiles') +
      '<p class="muted">' +
      t(
        'Puntos de calle estimados con vías de OpenStreetMap. Las indicaciones y panorámicas se abren en Google Maps y dependen de su cobertura. Los límites comunes se estiman con las geometrías de GeoAraba.',
        'Kaleko puntuak OpenStreetMapeko bideen bidez kalkulatu dira. Google Mapsen irekiko dira jarraibideak eta panoramikak, estalduraren arabera. Muga komunak GeoArabako geometriekin zenbatetsi dira.',
      ) +
      '</p>' +
      ext(
        'https://registry.opendata.aws/terrain-tiles/',
        'Terrain Tiles · Mapzen · 13/12/2026',
      ) +
      ext(
        'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
        'Mapzen · EU-DEM, SRTM',
      ) +
      '<p class="muted">Leaflet · Lucide · Inter · Manrope</p>';
  }
  modal(
    t('Guía de implantación', 'Ezartzeko gida'),
    tabs + body,
    'guideDialog',
  );
  if (k === 'parks') parkList();
}
function exportCsv() {
  let lines = [
    [
      t('Referencia', 'Erreferentzia'),
      t('Tipo', 'Mota'),
      t('Polígono', 'Industrialdea'),
      t('Municipio', 'Udalerria'),
      'm²',
      t('Comercializa', 'Merkaturatzailea'),
      t('Zona', 'Eremua'),
      t('Ficha', 'Fitxa'),
      'Lat',
      'Lon',
      'GeoAraba ID',
      t('Consulta', 'Kontsulta'),
      ...demandContext.headings,
    ],
    ...visible.map((a) => [
      a.ref,
      types()[a.type],
      a.title,
      town(a.city),
      a.area ? String(a.area).replace('.', ',') : '',
      a.seller,
      zones()[a.zone],
      commercial(a).url,
      a.center?.lat,
      a.center?.lng,
      rowsByCode(a),
      sourceDate,
      ...demandContext.cells(a),
    ]),
  ];
  let csv = lines
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            String(v ?? '')
              .replace(/^(?=[=+@-])/g, typeof v === 'number' ? '' : "'")
              .replaceAll('"', '""') +
            '"',
        )
        .join(';'),
    )
    .join('\r\n');
  let el = document.createElement('a');
  el.href = URL.createObjectURL(
    new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }),
  );
  el.download = 'ArabaLur.csv';
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 5000);
}
function mapMode(on) {
  document.body.classList.toggle('onmap', on);
  mobileButton();
  map.invalidateSize();
  if (on && selected?.center) flyRows([selected], 19);
}
function toggleCompare(code) {
  if (cmp.includes(code)) cmp = cmp.filter((c) => c !== code);
  else if (chosen().length >= 4) {
    notice(
      t('Ya has seleccionado cuatro espacios.', 'Lau espazio aukeratu dituzu.'),
    );
    return;
  } else cmp.push(code);
  write('cmp', cmp);
  header();
  updateActions(code);
}
function updateActions(code) {
  let a = get(code);
  if (!a) return;
  if (siteFit.active()) {
    const check = $('#r' + assets.indexOf(a) + ' .check');
    if (check) check.outerHTML = comp(a);
    return;
  }
  const wrap = selected ? $('#panel') : $('#r' + assets.indexOf(a));
  if (
    !wrap ||
    !wrap.querySelector('.bookmark') ||
    !wrap.querySelector('.check')
  )
    return;
  wrap.querySelector('.bookmark').outerHTML = book(a);
  wrap.querySelector('.check').outerHTML = comp(a);
}
function mapOnly() {
  document.body.classList.add('full');
  mapMode(true);
}
async function action(op) {
  const [a, ...rest] = op.split(':'),
    v = rest.join(':');
  if (!['layers', 'layer', 'dismiss'].includes(a)) closePop();
  if (
    [
      'measure',
      'recenter',
      'layers',
      'view',
      'kind',
      'zone',
      'mobile',
      'node',
      'checkmap',
      'reset',
      'home',
      'showPark',
      'locatePark',
      'all',
      'saved',
      'project',
      'filter',
    ].includes(a)
  )
    resetSpot(true);
  switch (a) {
    case 'locationStudy':
      location.assign('implantacion.html?lang=' + (eu ? 'eu' : 'es'));
      break;
    case 'atlas':
      location.assign('atlas.html?lang=' + (eu ? 'eu' : 'es'));
      break;
    case 'sites':
      siteFit.action(v);
      break;
    case 'group':
      byPark = !byPark;
      if (byPark && f.park) f.park = '';
      render();
      $('[data-act="group"]').focus();
      break;
    case 'park7':
      if (get(v)) {
        f.park = get(v).park;
        byPark = false;
        render();
        $('#query').focus();
      }
      break;
    case 'compareLink':
      selectionLink();
      break;
    case 'lab':
      await industrialLab.start(v);
      break;
    case 'energy':
      await energyDesk.open(v);
      break;
    case 'grid':
      await redIndustrial.action(v);
      break;
    case 'ds':
      command3(v);
      break;
    case 'street':
      activateStreet();
      break;
    case 'pickPlace':
      activateStreet(true);
      break;
    case 'clearSpot':
      resetSpot(true);
      break;
    case 'coords':
      await copyPoint();
      break;
    case 'aerialPoint':
      if (spot) {
        base = 'ortho';
        map.setView(spot.p, Math.max(map.getZoom(), 18), { animate: false });
        changeBase();
        controls();
      }
      break;
    case 'nearby':
      nearList();
      break;
    case 'trip':
      renderTrip(true);
      break;
    case 'stopUp':
      reorder(+v, -1);
      break;
    case 'stopDown':
      reorder(+v, 1);
      break;
    case 'pair':
      showPair(v);
      break;
    case 'fit':
      beginFit();
      break;
    case 'home':
    case 'reset':
      base = 'map';
      changeBase();
      resetAll();
      break;
    case 'all':
    case 'saved':
      if (selected) backToList();
      tab = a;
      mapMode(false);
      render();
      break;
    case 'compare':
      compare();
      break;
    case 'print':
      $('#print').innerHTML = $('#modal .inside').innerHTML;
      $('#print')
        .querySelectorAll('img')
        .forEach((im) => (im.loading = 'eager'));
      await Promise.allSettled(
        [...$('#print').querySelectorAll('img')].map((im) => im.decode()),
      );
      window.print();
      break;
    case 'showMarket':await showMarket(); break;
    case 'project':
      command3('new');
      break;
    case 'guide':
      guide(v);
      break;
    case 'filter':
      filter(v);
      break;
    case 'clearForm':
      $('#criteria')
        .querySelectorAll('input,select')
        .forEach((e) => {
          if (e.type === 'radio') e.checked = e.value === '';
          else if (e.type === 'checkbox') e.checked = false;
          else e.value = '';
        });
      formState();
      break;
    case 'kind':
      if (selected) backToList();
      f.type = f.type === v ? '' : v;
      tab = 'all';
      viewport = null;
      render();
      break;
    case 'zone':
      close();
      f = reset();
      f.zone = v;
      tab = 'all';
      order = 'mix';
      viewport = null;
      selected = null;
      render();
      break;
    case 'park':
      parkDetail(v);
      break;
    case 'showPark':
    case 'locatePark': {
      const p = parks.find((x) => x.properties.OBJECTID == v);
      close();
      f = reset();
      order = 'mix';
      viewport = null;
      tab = 'all';
      selected = null;
      if (a === 'showPark') {
        f.park = p.properties.POLIGONOS;
        render();
        mapMode(false);
      } else {
        render(false);
        mapMode(true);
        toggleLayer('parks', true);
        map.fitBounds(L.geoJSON(p).getBounds(), {
          padding: [50, 75],
          maxZoom: 17,
          animate: false,
        });
      }
      break;
    }
    case 'lang':
      eu = v === 'eu';
      write('lang', v);
      if (studyRows.length) studyRows = rankProject(project);
      render(false, true);
      break;
    case 'more':
      limit += 24;
      list(true);
      break;
    case 'detail':
      openDetail(v);
      break;
    case 'back':
      backToList();
      break;
    case 'cmp':
    case 'drop':
      toggleCompare(v);
      if (a === 'drop') compare();
      break;
    case 'star':
      saved.has(v) ? saved.delete(v) : saved.add(v);
      write('saved', [...saved]);
      header();
      if (tab === 'saved' && !selected) {
        list(true);
        drawMap();
      } else updateActions(v);
      break;
    case 'share': {
      let u = new URL(location.href);
      u.search = '';
      if (selected) u.searchParams.set('ref', selected.code);
      else {
        for (const [key, val] of Object.entries(f))
          if (val !== '' && val !== false) u.searchParams.set(key, String(val));
        if (byPark) u.searchParams.set('vista', 'parques');
        u.searchParams.set('order', order);
        if (viewport) u.searchParams.set('bbox', viewport.toBBoxString());
      }
      u.searchParams.set('lang', eu ? 'eu' : 'es');
      try {
        await navigator.clipboard.writeText(u.href);
        notice(t('Enlace copiado', 'Esteka kopiatuta'));
      } catch {
        modal(
          t('Copiar enlace', 'Kopiatu esteka'),
          '<input readonly value="' + esc(u.href) + '">',
        );
      }
      break;
    }
    case 'close':
      close();
      break;
    case 'export':
      exportCsv();
      break;
    case 'sync':
      close();
      await sync(true);
      break;
    case 'full':
      if (document.body.classList.contains('full')) {
        document.body.classList.remove('full');
        map.invalidateSize();
      } else mapOnly();
      controls();
      break;
    case 'mobile':
      mapMode(!document.body.classList.contains('onmap'));
      break;
    case 'node':
      f.node = v;
      order = 'near';
      tab = 'all';
      selected = null;
      viewport = null;
      map.closePopup();
      render();
      break;
    case 'plus':
      map.zoomIn(1);
      break;
    case 'minus':
      map.zoomOut(1);
      break;
    case 'layers':
      layerMenu ? closePop() : layersPanel();
      break;
    case 'dismiss':
      closePop();
      break;
    case 'layer':
      toggleLayer(v);
      break;
    case 'checkmap':
      mapMode(true);
      for (let k of ['soil', 'flood', 'cad']) toggleLayer(k, true);
      layersPanel();
      break;
    case 'recenter':
      if (redIndustrial.active()) {
        redIndustrial.fit();
        break;
      }
      if (selected?.center) flyRows([selected], 19);
      else if (
        tab === 'saved' ||
        tab === 'study' ||
        siteFit.active() ||
        f.q ||
        activeFilters()
      )
        flyRows(visible);
      else fitRegion();
      break;
    case 'base':
      base = v;
      changeBase();
      drawMap();
      controls();
      break;
    case 'view':
      if (redIndustrial.active()) {
        redIndustrial.action('viewport');
        break;
      }
      viewport = map.getBounds();
      showSearch = false;
      render(false);
      break;
    case 'measure':
      ruler = ruler ? null : [];
      $('#map').classList.toggle('measuring', !!ruler);
      controls();
      drawMap();
      break;
    case 'undo':
      ruler.pop();
      drawRuler();
      break;
  }
}
function initEvents() {
  document.addEventListener('click', (e) => {
    let b = e.target.closest('[data-act]');
    if (b) {
      e.preventDefault();
      action(b.dataset.act);
    } else if (e.target === $('#modal')) {
      let r = e.target.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        close();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (!document.querySelector('dialog[open]')) {
      if (
        e.key === '/' &&
        $('#query') &&
        !e.target.closest('input,textarea,select,[contenteditable]')
      ) {
        e.preventDefault();
        mapMode(false);
        $('#query').focus();
        return;
      }
      if (
        e.key === 'Enter' &&
        e.target.id === 'query' &&
        visible.length === 1
      ) {
        e.preventDefault();
        openDetail(visible[0].code);
        return;
      }
    }
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
      if (e.target.id === 'query' && e.target.value) return;
      if (layerMenu) closePop();
      else if (picking || spot || paired) resetSpot(true);
      else if (ruler) action('measure');
      else if (document.body.classList.contains('full')) action('full');
      else if (redIndustrial.active()) redIndustrial.action('back');
      else if (selected) backToList();
      else if (siteFit.active()) siteFit.action('back');
    }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'criteria') {
      e.preventDefault();
      formState(true);
    }
  });
  let timer, redraw;
  document.addEventListener('input', (e) => {
    if (e.target.id === 'query') {
      f.q = e.target.value;
      const hints = $('#typedArea');
      if (hints) {
        hints.textContent = parseInventory(f.q)
          .constraints.map(
            ([op, n]) =>
              (op === '<'
                ? '<'
                : op === '>'
                  ? '>'
                  : ['≤', '<=', 'hasta', 'gehienez'].includes(op)
                    ? '≤'
                    : '≥') +
              ' ' +
              fmt(n) +
              ' m²',
          )
          .join(' · ');
      }
      if (viewport) {
        viewport = null;
        const was = e.target.selectionStart;
        searchbar();
        const search = $('#query');
        search.focus();
        search.setSelectionRange(was, was);
      }
      list();
      cancelAnimationFrame(redraw);
      redraw = requestAnimationFrame(() => {
        if (!selected && tab === 'all') drawMap();
      });
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!selected && tab === 'all' && !viewport) {
          if (f.q || activeFilters()) flyRows(visible);
          else fitRegion();
        }
      }, 270);
    } else if (e.target.id === 'parkQ') parkList(e.target.value);
    else if (e.target.closest('#criteria')) formState();
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'sort') {
      order = e.target.value;
      list();
    }
  });
  for (let evt of ['mouseover', 'mouseout'])
    $('#results').addEventListener(evt, (e) => {
      let row = e.target.closest('.card');
      if (row && !row.contains(e.relatedTarget))
        $$('.pin[data-ids*=",' + row.id.slice(1) + ',"]').forEach((m) =>
          m.classList.toggle('lit', evt === 'mouseover'),
        );
    });
}
async function boot() {
  const extras = Promise.all([
    loadStudy(),
    redIndustrial.loadNear(),
    demandContext.load(),
    loadJSON(geo('visits')).catch(() => null),
  ]);
  const [raw, ch, th, po, pk, na, rd] = await Promise.all(
    ['listings', 'checks', 'thumb', 'poi', 'parks']
      .map((k) => loadJSON(geo(k)))
      .concat(loadJSON('base/names.json'), loadJSON('base/roads.json')),
  );
  const extra = await extras;
  try{
    const cadIndex=await loadJSON('portal/land.json')
    for(const [key,item] of Object.entries(cadIndex))if(ch[key])ch[key].cad=item.cad
  }catch{notice(t('Comprueba las referencias en Entorno y Catastro.','Egiaztatu erreferentziak Ingurunea eta Katastroa atalean.'))}
  if (extra[3]) visitData = extra[3];
  else {
    notice(
      t(
        'Puntos de calle no disponibles. Se usarán los centros de los inmuebles.',
        'Kaleko puntuak ezin dira erabili. Higiezinen erdiguneak erabiliko dira.',
      ),
    );
  }
  redIndustrial.setListings(raw);
  checks = ch;
  thumbs = th;
  pois = po
    .filter((p) => p.xy[1] > 42 && p.xy[1] < 44)
    .map((p) => ({ ...p, latlng: [p.xy[1], p.xy[0]] }));
  parks = pk.features;
  parks.at(-1).properties.OBJECTID = 'foronda';
  names = na;
  roadLabels = rd;
  baseGeo = Object.fromEntries(
    raw.mapped.map((o) => [
      o.properties.CODIGO_INTERNO,
      JSON.stringify(o.geometry),
    ]),
  );
  assets = normalize(raw);
  if (['0', '1', '2'].includes(params.get('type'))) f.type = params.get('type');
  for (let k of ['min', 'max', 'dist'])
    if (+params.get(k) > 0 && +params.get(k) < 10000000)
      f[k] = String(+params.get(k));
  if (['0', '1', '2', '3', '4'].includes(params.get('node'))) {
    f.node = params.get('node');
    order = 'near';
  } else f.dist = '';
  byPark = params.get('vista') === 'parques' && !params.has('red');
  if (params.has('q') && !params.has('red'))
    f.q = params.get('q').slice(0, 100);
  for (let key of ['only', 'documents']) f[key] = params.get(key) === 'true';
  for (let key of ['city', 'seller', 'park', 'zone', 'prev'])
    if (params.has(key) && assets.some((a) => a[key] === params.get(key)))
      f[key] = params.get(key);
  if (['sale', 'rent', 'unknown'].includes(params.get('op')))
    f.op = params.get('op');
  if (
    [
      'mix',
      'small',
      'large',
      'name',
      ...(hasProject() ? ['near'] : []),
    ].includes(params.get('order'))
  )
    order = params.get('order');
  if (params.get('portal') === '1') {
    // Only copy matching units. Annual water consumption is not a peak flow.
    try {
      const plan = JSON.parse(sessionStorage.getItem('arlr-plan'));
      if (plan) {
        project = {...project};
        if (plan.demand !== '' && +plan.demand >= 0 && +plan.demand <= 1e9) project.power = +plan.demand;
        if (+plan.min > 0) project.min = +plan.min;
        if (f.city) project.city = f.city;
        if (/^[0-4]$/.test(plan.node)) {
          project.node = +plan.node;
          project.dist = +plan.maxKm <= 500 ? +plan.maxKm : 0;
        }
      }
    } catch { /* The full study remains usable with storage blocked. */ }
  }
  startMap();
  if (params.has('bbox')) {
    const parts = params.get('bbox').split(',').map(Number);
    const [w, s, e, n] = parts;
    if (
      parts.length === 4 &&
      w < e &&
      s < n &&
      s > 35 &&
      n < 50 &&
      w > -10 &&
      e < 5
    ) {
      viewport = L.latLngBounds([s, w], [n, e]);
      map.fitBounds(viewport, { animate: false });
      showSearch = false;
    }
  }
  initEvents();
  if (
    params.get('red') === '1' &&
    !params.has('industria') &&
    !params.has('energia')
  ) {
    await redIndustrial.start(params);
    sync();
    return;
  }
  render();
  if(params.get('mercado')==='1')await showMarket();
  if (params.get('encaje') === '1') {
    siteFit.open(params);
    sync();
    return;
  }
  if (params.has('compare')) {
    const ids = [...new Set(params.getAll('compare'))]
      .filter((id) => get(id))
      .slice(0, 4);
    if (ids.length) {
      cmp = ids;
      header();
      list();
      compare();
    } else
      notice(
        t(
          'Las referencias compartidas no figuran en este inventario.',
          'Partekatutako erreferentziak ez daude inbentarioan.',
        ),
      );
    sync();
    return;
  }
  if (params.has('industria')) {
    await industrialLab.open(params.get('industria'), params);
    sync();
    return;
  }
  if (params.get('energia') === '1') {
    await energyDesk.open(params.get('ref') || '', params);
    sync();
    return;
  }
  if (params.get('ref')) openDetail(params.get('ref'));
  if (selected?.type === 0 && selected.geom && params.has('fit'))
    readFit(params.get('fit'));
  if (params.get('study') === '1' && !$('#modal').open)
    refresh3(selected?.type === 0 ? selected.code : null, 'summary', true);
  sync();
}
boot().catch((reason) => {
  $('#panel').innerHTML =
    '<div class="empty">' +
    t('No se pudo cargar el inventario.', 'Ezin izan da inbentarioa kargatu.') +
    ' <button class="txt" onclick="location.reload()">' +
    t('Reintentar', 'Saiatu berriro') +
    '</button></div>';
  console.error(reason);
});

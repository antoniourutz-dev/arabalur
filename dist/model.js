'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const read = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem('arlr-' + k)) ?? d;
    } catch {
      return d;
    }
  },
  write = (k, v) => {
    try {
      localStorage.setItem('arlr-' + k, JSON.stringify(v));
    } catch {}
  };
const params = new URLSearchParams(location.search);
let eu = (params.get('lang') || read('lang', 'es')) === 'eu';
const t = (es, ba) => (eu ? ba : es),
  esc = (x) =>
    String(x ?? '').replace(
      /[<>"'&]/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c],
    );
const icon = (s, n = 18) =>
  '<svg class="icon" aria-hidden="true" width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
  glyphs[s] +
  '</svg>';
const btn = (a, ic, name, cls = '', size = 18) =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  esc(a) +
  '" aria-label="' +
  esc(name) +
  '" title="' +
  esc(name) +
  '">' +
  icon(ic, size) +
  '</button>';
const ext = (url, title, ic = 'file-text') =>
  /^https?:\/\//i.test(url)
    ? '<a class="doc" rel="noopener noreferrer" target="_blank" href="' +
      esc(url) +
      '">' +
      icon(ic) +
      '<span>' +
      esc(title) +
      '</span>' +
      icon('external-link', 15) +
      '</a>'
    : '';
const geo = (k) => 'geo/' + k + '.json',
  loadJSON = async (url, opt) => {
    const r = await fetch(url, opt);
    if (!r.ok) throw Error(r.status);
    return r.json();
  };
const nf = new Intl.NumberFormat('es-ES', {
    maximumFractionDigits: 2,
    useGrouping: 'always',
  }),
  fmt = (v) => nf.format(v);
const area = (v) =>
    v > 0 ? fmt(v) + ' m²' : t('Por confirmar', 'Egiaztatzeko'),
  km = (v) =>
    Number.isFinite(v)
      ? v < 1
        ? Math.round(v * 1000) + ' m'
        : fmt(Math.round(v * 10) / 10) + ' km'
      : '—';
const norm = (v) =>
  String(v || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const nice = (s) =>
  String(s || '')
    .toLocaleLowerCase()
    .replace(/(^|\s|-)\p{L}/gu, (x) => x.toUpperCase())
    .replace('Jundiz', 'Júndiz')
    .replace('Aeropuerto De', 'Aeropuerto de')
    .replace('Ctv', 'CTV')
    .replace('Lantaron', 'Lantarón')
    .replace('San Jose De Los Llanos', 'Los Llanos')
    .replace(/-S(\d+)/, ' · S$1')
    .replace('-CTV', ' · CTV')
    .replace('Ali-Gobeo', 'Ali-Gobeo')
    .replace('Lladie 1 (s-14)', 'Lladie 1 (S-14)');
const town = (s) =>
  ({
    Salvatierra: 'Agurain / Salvatierra',
    'Iruña de Oca': t('Iruña de Oca', 'Iruña Oka'),
    Lantaron: 'Lantarón',
    Campezo: t('Campezo', 'Kanpezu'),
    'Valle de Arana': t('Valle de Arana', 'Harana'),
    Elburgo: t('Elburgo', 'Burgelu'),
  })[s] || s;
const kinds = ['Parcela', 'Pabellon', 'Oficina'],
  types = () => [
    t('Parcela', 'Lursaila'),
    t('Pabellón', 'Pabiloia'),
    t('Oficina', 'Bulegoa'),
  ],
  colors = ['#0a9968', '#367ce1', '#925bd2'],
  typeicons = ['land-plot', 'warehouse', 'building-2'];
const zones = () => ({
  EVG: t('Entorno de Vitoria-Gasteiz', 'Gasteizko ingurua'),
  VAY: t(
    'Valle de Ayala y entorno de Bilbao',
    'Aiarako ibarra eta Bilboko ingurua',
  ),
  A1N: t('Eje norte de la A-1', 'A-1 autobiaren iparraldea'),
  PAL: t('Arasur y Lantarón', 'Arasur eta Lantaron'),
  RYM: t('Rioja Alavesa y Montaña Alavesa', 'Arabako Errioxa eta Mendialdea'),
});
const planning = () => ({
  1: t('Urbano consolidado', 'Hiri-lurzoru finkatua'),
  '1a': t('Urbano consolidado', 'Hiri-lurzoru finkatua'),
  '1b': t('Urbano no consolidado', 'Finkatu gabeko hiri-lurzorua'),
  2: t('Urbanizable', 'Urbanizagarria'),
  '2c': t(
    'Urbanizable no sectorizado',
    'Sektorizatu gabeko lurzoru urbanizagarria',
  ),
  3: t('No urbanizable', 'Urbanizaezina'),
});
const parksInfo = {
  TELLAZAR: ['tellazar', 107051, 67028, 0.7, '60%'],
  'CASABLANCA 2': ['casablanca', 320141, 214943, 0.73, '59%'],
  SUBILLABIDE: ['subillabide', 994685, 611046, 0.9, '50% / 70%'],
  GALZAR: ['galzar', 340591, 231240, 0.7, '70%'],
  'SAN JOSE DE LOS LLANOS 2': ['los-llanos', 211331.69, 159077.74, 0.9, '70%'],
};
const official = 'https://www.aad.eus/',
  aad = (es, ba) => official + t(es + '/', ba + '/?lang=eu');
const zoneUrl = (z) =>
  aad(
    ...{
      EVG: ['entorno-de-vitoria-gasteiz', 'vitoria-gasteizko-ingurua'],
      VAY: [
        'valle-de-ayala-y-entorno-de-bilbao',
        'aiarako-ibarra-eta-bilboko-ingurua',
      ],
      A1N: [
        'eje-norte-de-la-autovia-a-1',
        'a-1-autobiaren-iparraldeko-ardatza',
      ],
      PAL: [
        'entorno-de-arasur-y-lantaron',
        'arasureko-eta-lantaroneko-ingurua',
      ],
      RYM: [
        'rioja-alavesa-y-montana-alavesa',
        'arabako-mendialdea-eta-arabako-errioxa',
      ],
    }[z],
  );
const nodes = () => [
  t('Puerto seco de Arasur', 'Arasurko portu lehorra'),
  t('Terminal de Júndiz', 'Jundizko terminala'),
  t('Carga aérea de Foronda', 'Forondako aireko zama'),
  'Mercedes-Benz',
  'Michelin',
];
const agency =
    'https://services3.arcgis.com/FfONGJKatjGGrJ92/arcgis/rest/services/',
  feed = (n) =>
    agency +
    (n ? 'Inmuebles_noGeom' : 'Inmuebles_publico_v4') +
    '/FeatureServer/0';
let roadLabels = [],
  assets = [],
  checks = {},
  thumbs = {},
  pois = [],
  parks = [],
  names = [],
  sourceDate = '13/12/2026',
  live = false,
  baseGeo = {},
  saved = new Set(read('saved', [])),
  cmp = read('cmp', []),
  selected = null,
  tab = 'all',
  order = 'mix',
  visible = [],
  limit = 20,
  viewport = null,
  layerMenu = false;
const reset = () => ({
  q: '',
  type: '',
  op: '',
  min: '',
  max: '',
  zone: '',
  seller: '',
  prev: '',
  city: '',
  park: '',
  node: '',
  dist: '',
  only: false,
  documents: false,
});
let f = reset();
const get = (code) => assets.find((x) => x.code === code),
  chosen = () => cmp.map(get).filter(Boolean);
const dist = (a, b) =>
  a && b ? L.latLng(a).distanceTo(L.latLng(b)) / 1000 : Infinity;
const hasProject = () => f.node !== '',
  distance = (x) => (hasProject() ? x.dists[+f.node] : Infinity);
const prior = (x) =>
  x.prev === 'yes'
    ? t('Con actividad anterior', 'Lehen erabilia')
    : x.prev === 'no'
      ? t('Sin actividad anterior', 'Orain arte erabili gabea')
      : t('Sin dato', 'Daturik gabe');
function normalize(data) {
  const rows = new Map();
  for (const mapped of [true, false]) {
    for (const entry of mapped ? data.mapped : data.other) {
      const p = entry.properties,
        code = p.CODIGO_INTERNO;
      if (
        !code ||
        !p.Referencia ||
        !kinds.includes(p.Tipo_de_Inmueble) ||
        !Object.hasOwn(zones(), p.Zona_Industrial) ||
        !Number.isInteger(p.OBJECTID) ||
        !(p.Superficie == null || Number.isFinite(p.Superficie)) ||
        (mapped && !['Polygon', 'MultiPolygon'].includes(entry.geometry?.type))
      )
        throw Error('Schema');
      const geom = mapped ? entry.geometry : null,
        prev = rows.get(code);
      if (prev) {
        if (
          prev.area !== (p.Superficie || 0) ||
          prev.ref !== p.Referencia ||
          prev.seller !== p.Vendedor ||
          prev.park !== p.Poligono_Industrial ||
          prev.type !== kinds.indexOf(p.Tipo_de_Inmueble) ||
          JSON.stringify(prev.geom) !== JSON.stringify(geom)
        )
          throw Error('Ambiguous reference');
        prev.ids.push(p.OBJECTID);
        continue;
      }
      const bounds = geom ? L.geoJSON(geom).getBounds() : null,
        center = bounds?.getCenter();
      const a = {
        code,
        ids: [p.OBJECTID],
        title: nice(p.Poligono_Industrial),
        park: p.Poligono_Industrial,
        ref: p.Referencia,
        type: kinds.indexOf(p.Tipo_de_Inmueble),
        zone: p.Zona_Industrial,
        city: p.Municipio,
        seller: p.Vendedor,
        area: p.Superficie || 0,
        prev: !p.Estado
          ? ''
          : p.Estado.includes('sin actividad')
            ? 'no'
            : 'yes',
        doc: p.Enlace_Ficha_Comercial,
        kmz: p.Enlace_KML?.replace('http://aad.eus/', 'https://www.aad.eus/'),
        url: p.Enlace_Visor,
        maps: p.Enlace_Google,
        geom,
        bounds,
        center,
        dists: pois.map((b) => dist(center, b.latlng)),
      };
      if (geom && baseGeo[code] === JSON.stringify(geom)) {
        a.check = checks[code];
        a.thumb = thumbs[code];
      }
      a.search = norm(
        [
          a.code,
          a.park,
          a.ref,
          a.city,
          a.title,
          a.zone,
          a.seller,
          types()[a.type],
          kinds[a.type],
          ['lursaila terreno solar', 'pabiloia nave', 'bulegoa'][a.type],
          a.park === 'MASKURIBAI' ? 'local comercial merkataritza lokala' : '',
          a.park === 'GOIAIN' ? 'gojain' : '',
          a.park === 'KANPEZU' ? 'kampezu' : '',
          a.park === 'JUNDIZ-S6' || a.park === 'JUNDIZ-S21' ? 'jundiz' : '',
          a.park === 'BAZAURI' ? 'basauri' : '',
          {
            Salvatierra: 'Agurain',
            'Vitoria-Gasteiz': 'Gasteiz',
            Campézo: 'Kanpezu',
            Campezo: 'Kanpezu',
            'Iruña de Oca': 'Iruña Oka Nanclares Langraiz',
            Elburgo: 'Burgelu',
            'Valle de Arana': 'Harana',
          }[a.city],
          ...(a.check?.cad || []).map((r) => r[0]),
        ].join(' '),
      );
      rows.set(code, a);
    }
  }
  return [...rows.values()];
}
// Parse area only with an explicit unit. Bare numbers can be cadastral references.
let lastQuery, parsedQuery;
function parseInventory(q) {
  if (q === lastQuery && parsedQuery) return parsedQuery;
  lastQuery = q;
  const constraints = [];
  const raw = q.replace(
    /(?<![a-z0-9.,])(<=|>=|≥|≤|<|>|hasta\b|desde\b|gutxienez\b|gehienez\b)?\s*(\d{1,3}(?:[. ]\d{3})+|\d+)([,.]\d+)?\s*(?:m²|m2|ha)(?![a-z0-9])/gi,
    (match, op, n, decimal) => {
      const value =
        Number(n.replace(/[. ]/g, '') + (decimal || '').replace(',', '.')) *
        (/ha$/i.test(match) ? 10000 : 1);
      constraints.push([op?.toLowerCase(), value]);
      return ' ';
    },
  );
  const aliases = {
    parcelas: 'parcela',
    lursailak: 'lursaila',
    pabellones: 'pabellon',
    naves: 'nave',
    pabiloiak: 'pabiloia',
    bulegoak: 'bulegoa',
    oficinas: 'oficina',
    terrenos: 'terreno',
  };
  const terms = norm(raw)
    .split(' ')
    .filter((v) => v && !['de', 'en'].includes(v))
    .map((v) => (Object.hasOwn(aliases, v) ? aliases[v] : v));
  return (parsedQuery = { terms, constraints });
}
function queryFits(a, q) {
  const { terms, constraints } = parseInventory(q);
  return (
    terms.every((v) => a.search.includes(v)) &&
    constraints.every(
      ([op, n]) =>
        a.area > 0 &&
        (op === '>'
          ? a.area > n
          : op === '<'
            ? a.area < n
            : ['≤', '<=', 'hasta', 'gehienez'].includes(op)
              ? a.area <= n
              : a.area >= n),
    )
  );
}
function matches(a, k = f) {
  return (
    (!k.q || queryFits(a, k.q)) &&
    (k.type === '' || a.type == k.type) &&
    (!k.min || (a.area >= +k.min && a.area > 0)) &&
    (!k.max || (a.area > 0 && a.area <= +k.max)) &&
    (!k.zone || k.zone === a.zone) &&
    (!k.seller || k.seller === a.seller) &&
    (!k.prev || a.prev === k.prev) &&
    (!k.city || k.city === a.city) &&
    (!k.park || a.park === k.park) &&
    (!k.only || !!a.center) &&
    (!k.documents || !!commercial(a).url) &&
    (!k.op ||
      (market(a) || 'unknown') === k.op ||
      (market(a) === 'both' && ['rent', 'sale'].includes(k.op))) &&
    (k.node === '' || !k.dist || a.dists[k.node] <= +k.dist)
  );
}
function ranked() {
  const rows = assets.filter((a) =>
    tab === 'saved'
      ? saved.has(a.code)
      : matches(a) && (!viewport || (a.center && viewport.contains(a.center))),
  );
  const priority = [
      'GILJ21M12',
      'CORJCT352',
      'ARAJU6Ofi 6',
      'AADSUB2',
      'AADGAL16',
      'AADSUB3A-16',
      'ARAGOIOfi B bj iz',
      'AADLL22',
      'AADCA241',
      'AADGAL22',
      'ARASLBPAB1',
      'ARAMASLocal 5',
    ],
    rank = (a) => {
      if (
        f.q &&
        tab === 'all' &&
        [norm(a.ref), norm(a.code)].includes(norm(f.q))
      )
        return -1;
      let i = a.geom ? priority.indexOf(a.code) : -1;
      return i >= 0 ? i : 1000 + a.ids[0];
    };
  const nsort = (a) => a.area || Infinity;
  return rows.sort(
    (a, b) =>
      (order === 'large'
        ? b.area - a.area
        : order === 'small'
          ? nsort(a) - nsort(b)
          : order === 'name'
            ? a.title.localeCompare(b.title, 'es')
            : order === 'near'
              ? distance(a) - distance(b)
              : 0) || rank(a) - rank(b),
  );
}
function thumbnail(a) {
  if (!a.thumb)
    return (
      '<div class="thumb none">' +
      icon(a.geom ? typeicons[a.type] : 'map-pin-off', 29) +
      '</div>'
    );
  const [id, x, y, s] = a.thumb;
  const rings =
    a.geom.type === 'Polygon' ? a.geom.coordinates : a.geom.coordinates.flat();
  const path = rings
    .map(
      (r) =>
        'M' +
        r
          .map(([lon, lat]) => {
            let p = L.CRS.EPSG3857.project(L.latLng(lat, lon));
            return (
              (50 + (100 * (p.x - x)) / s).toFixed(2) +
              ' ' +
              (50 - (100 * (p.y - y)) / s).toFixed(2)
            );
          })
          .join('L') +
        'Z',
    )
    .join('');
  return (
    '<div class="thumb"><img decoding="async" loading="lazy" src="thumb/' +
    id +
    '.webp" alt="' +
    t('Ortofoto del entorno', 'Inguruko ortoargazkia') +
    '"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><path d="' +
    path +
    '" stroke="#123b30" stroke-width="2.3" stroke-opacity=".45" fill="none"/><path d="' +
    path +
    '" stroke="white" stroke-width="1.35" fill="' +
    ['#37e76d', '#47adff', '#c594fb'][a.type] +
    '" fill-opacity=".29" fill-rule="evenodd"/></svg></div>'
  );
}
function rowsByCode(a) {
  return a.ids.join(' · ');
}
async function sync(manual = false) {
  if (sync.running) return;
  sync.running = true;
  if (manual) notice(t('Consultando GeoAraba…', 'GeoAraba kontsultatzen…'));
  try {
    const service = async (n) => {
      const q = feed(n) + '/query?where=1%3D1&',
        opt = {
          signal: AbortSignal.timeout(14000),
          referrerPolicy: 'no-referrer',
        };
      const [g, c] = await Promise.all([
        loadJSON(q + 'outFields=*&outSR=4326&f=geojson', opt),
        loadJSON(q + 'returnCountOnly=true&f=json', opt),
      ]);
      if (
        !Array.isArray(g.features) ||
        g.features.length !== c.count ||
        g.exceededTransferLimit
      )
        throw Error('Count');
      return g.features;
    };
    const [mapped, other] = await Promise.all([service(0), service(1)]);
    if (!mapped.length) throw Error('Empty');
    const next = normalize({ mapped, other });
    live = true;
    sourceDate = new Date().toLocaleDateString('es-ES', {
      timeZone: 'Europe/Madrid',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    if (
      JSON.stringify(
        next.map((a) => [
          a.code,
          a.zone,
          a.ref,
          a.type,
          a.url,
          a.maps,
          a.kmz,
          a.area,
          a.doc,
          a.seller,
          a.prev,
          a.park,
          a.city,
          a.geom,
          a.ids,
        ]),
      ) !==
      JSON.stringify(
        assets.map((a) => [
          a.code,
          a.zone,
          a.ref,
          a.type,
          a.url,
          a.maps,
          a.kmz,
          a.area,
          a.doc,
          a.seller,
          a.prev,
          a.park,
          a.city,
          a.geom,
          a.ids,
        ]),
      )
    ) {
      assets = next;
      sessionGeo.clear();
      studyRows = studyRows.length ? rankProject(project) : [];
      selected = get(selected?.code);
      render(false);
    } else if (!selected && tab !== 'grid' && tab !== 'study') foot();
    if (manual) notice(t('Inventario comprobado', 'Inbentarioa egiaztatuta'));
  } catch (e) {
    if (manual)
      notice(
        t(
          'Servicio sin respuesta. Se conserva la última consulta completa.',
          'Zerbitzuak ez du erantzun. Azken kontsulta osoa mantendu da.',
        ),
      );
  } finally {
    sync.running = false;
  }
}
const azRoot = 'https://azpilur.eus/es/poligonos/',
  az = {
    'ALI-GOBEO': 'edificio-la-azucarera-vitoria-gasteiz-araba',
    LANTARON: 'poligono-industrial-p23-s1',
    KANPEZU: 'poligono-industrial-s1-ue1',
    MASKURIBAI: 'poligono-industrial-maskuribai',
    SALBARTE: 'poligono-industrial-salbarte',
    'JUNDIZ-S6': 'poligono-industrial-jundiz',
    GOIAIN: 'poligono-industrial-gojain',
  };
const gilsa =
  'https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&lang=es&locale=es&uid=u_6f078112_15f9a5d3395__7ebe';
function commercial(a) {
  const p = a.park;
  const sellerLink =
    ['SPRILUR', 'Arabako Industrialdea'].includes(a.seller) && az[p]
      ? azRoot + az[p] + '/'
      : null;
  const doc = a.doc || '';
  if (p === 'KANPEZU' && ['I-1', 'I-3B', 'I-4'].includes(a.ref)) {
    const units = { 'I-1': 16218, 'I-3B': 17832, 'I-4': 55212 }[a.ref];
    return {
      url:
        'https://azpilur.eus/es/espacios/venta-de-parcela-' +
        units +
        '-00metros-en-kampezu-araba-poligono-industrial-s1-ue1/',
      label: t(
        'Azpilur · Parcela de superficie similar',
        'Azpilur · Antzeko azalera duen lursaila',
      ),
      extra: sellerLink,
    };
  }
  if (a.seller === 'GILSA')
    return {
      url: gilsa,
      label: t('GILSA · Oferta de suelo', 'GILSA · Lurzoru-eskaintza'),
      extra:
        'https://www.vitoria-gasteiz.org/wb021/was/contenidoAction.do?idioma=es&uid=u60de7bc9_160ba78c8bb__7fac',
      action: t('Solicitud de parcelas', 'Lursailak eskatzea'),
    };
  if (a.seller === 'CTV')
    return {
      url: 'https://www.ctv.eus/servicios/#plano',
      label: t('CTV · Plano de espacios', 'CTV · Espazioen planoa'),
    };
  if (doc.includes('promociones-en-curso/'))
    return {
      url: aad('inmuebles-de-aad', 'aribidean-dauden-promozioak'),
      label: t('Inmuebles gestionados por AAD', 'AGAk kudeatutako higiezinak'),
    };
  if (doc.includes('subillabide-iruna'))
    return {
      url: aad('parque-empresarial-subillabide', 'subillabide-enpresa-parkea'),
      label: 'AAD · Subillabide',
    };
  if (doc.includes('sprilur.spri.eus') || !doc)
    return {
      url: sellerLink,
      label: t('Azpilur · Oferta del parque', 'Azpilur · Parkeko eskaintza'),
    };
  return {
    url: doc,
    label: doc.toLowerCase().includes('.pdf')
      ? t('Dossier comercial · PDF', 'Txosten komertziala · PDF')
      : t('Información comercial', 'Merkataritza-informazioa'),
    extra: sellerLink,
  };
}
const market = (a) =>
  a.seller === 'GILSA' || a.park === 'KANPEZU' || a.park === 'GOIAIN'
    ? 'sale'
    : a.park === 'ALI-GOBEO'
      ? 'rent'
      : ['MASKURIBAI', 'SALBARTE', 'LANTARON'].includes(a.park) ||
          (a.park === 'JUNDIZ-S6' && a.seller === 'Arabako Industrialdea') ||
          (a.park === 'SUBILLABIDE' && a.type === 1)
        ? 'both'
        : '';
const marketNames = () => ({
  sale: t('Venta', 'Salmenta'),
  rent: t('Alquiler', 'Alokairua'),
  both: t('Alquiler o venta', 'Alokairua edo salmenta'),
  unknown: t('Por confirmar', 'Egiaztatzeko'),
});
function sellerInfo(a) {
  let d = commercial(a),
    m = market(a);
  return (
    (m
      ? '<h3>' +
        t('Modalidad en el parque', 'Parkeko modalitatea') +
        '</h3><b>' +
        marketNames()[m] +
        '</b><p class="muted">' +
        t(
          'Referencia general del comercializador para este tipo de espacio. Confirma la modalidad de esta unidad.',
          'Espazio mota honetarako merkaturatzailearen informazio orokorra. Egiaztatu unitate honen baldintzak.',
        ) +
        '</p>'
      : '') +
    (a.park === 'MASKURIBAI'
      ? '<p class="warn">' +
        t(
          'El GIS las clasifica como oficinas y Azpilur como locales comerciales. Comprueba el uso permitido.',
          'GISak bulegotzat eta Azpilurrek merkataritza-lokaltzat jotzen ditu. Egiaztatu baimendutako erabilera.',
        ) +
        '</p>'
      : '') +
    (['ALI-GOBEO', 'GOIAIN'].includes(a.park)
      ? '<p class="warn">' +
        t(
          'La oferta del comercializador y la capa GIS difieren. Contrasta la referencia antes de decidir.',
          'Merkaturatzailearen eskaintza eta GIS geruza ez datoz bat. Egiaztatu erreferentzia erabaki aurretik.',
        ) +
        '</p>'
      : '') +
    ext(d.url, d.label) +
    ext(
      d.extra,
      d.action ||
        t('Azpilur · Oferta del parque', 'Azpilur · Parkeko eskaintza'),
      'building-2',
    )
  );
}

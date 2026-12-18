'use strict';
let map,
  regional,
  standard,
  aerial,
  base = 'map',
  markLayer,
  labelLayer,
  shapeLayer,
  infraLayer,
  measureLayer,
  ruler = null,
  contextLayer = {},
  boundary,
  showSearch = false;
const overlays = new Set(['boundary']),
  cache = {},
  region = [
    [42.46, -3.285],
    [43.22, -2.23],
  ];
function startMap() {
  map = L.map('map', {
    attributionControl: false,
    zoomControl: false,
    zoomSnap: 0.125,
    zoomDelta: 1,
    maxZoom: 20,
    minZoom: 8.6,
    preferCanvas: true,
    zoomAnimation: true,
    maxBounds: [
      [41.65, -4.18],
      [43.94, -1.23],
    ],
    maxBoundsViscosity: 1,
    scrollWheelZoom: true,
  });
  const wmts = (route, layer, format) =>
    L.tileLayer(
      'https://www.ign.es/wmts/' +
        route +
        '?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=' +
        layer +
        '&STYLE=default&TILEMATRIXSET=GoogleMapsCompatible&FORMAT=image/' +
        format +
        '&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}',
      {
        maxNativeZoom: 19,
        maxZoom: 20,
        keepBuffer: 1,
        updateWhenIdle: true,
        noWrap: true,
        zIndex: 3,
      },
    );
  regional = L.tileLayer('base/{x}_{y}.webp', {
    minNativeZoom: 10,
    maxNativeZoom: 10,
    maxZoom: 20,
    noWrap: true,
    bounds: [
      map.unproject([500 * 256, 381 * 256], 10),
      map.unproject([509 * 256, 373 * 256], 10),
    ],
    className: 'regional',
    zIndex: 1,
  });
  standard = wmts('ign-base', 'IGNBaseTodo', 'png');
  aerial = wmts('pnoa-ma', 'OI.OrthoimageCoverage', 'jpeg');
  for (const l of [standard, aerial])
    l.on('tileerror', () => {
      if (map.hasLayer(l) && !l.fallback) {
        l.fallback = true;
        localPhoto();
      }
      if (
        map.hasLayer(l) &&
        !l.failed &&
        !localLayer &&
        (!window.matchMedia('(max-width:760px)').matches ||
          document.body.classList.contains('onmap'))
      ) {
        l.failed = true;
        notice(
          t(
            'El mapa del IGN se ha cargado parcialmente.',
            'IGNren mapa partzialki kargatu da.',
          ),
        );
      }
    });
  map.createPane('text').style.zIndex = 410;
  map.getPane('text').style.pointerEvents = 'none';
  map.createPane('parcels').style.zIndex = 430;
  map.createPane('measures').style.zIndex = 640;
  markLayer = L.layerGroup().addTo(map);
  labelLayer = L.layerGroup().addTo(map);
  shapeLayer = L.layerGroup().addTo(map);
  infraLayer = L.layerGroup().addTo(map);
  measureLayer = L.layerGroup().addTo(map);
  fitRegion();
  regional.addTo(map);
  changeBase();
  map.on('moveend', () => {
    changeBase();
    drawMap();
    toggleSearch();
  });
  map.on('zoomstart', () => labelLayer.clearLayers());
  map.on('dragstart', () => {
    if (!selected && !ruler && !picking && !spot) showSearch = true;
    closePop();
  });
  map.on('zoomend', () => {
    if (!selected && !ruler && !picking && !spot) showSearch = true;
  });
  map.on('click', (e) => {
    if (ruler) {
      ruler.push(e.latlng);
      drawRuler();
    } else if (picking) pickSpot(e.latlng, true);
    else if (layerMenu) closePop();
    else pickSpot(e.latlng);
  });
  L.control
    .scale({ position: 'bottomright', imperial: false, maxWidth: 105 })
    .addTo(map);
  new ResizeObserver(() => map.invalidateSize({ pan: false })).observe(
    $('#map'),
  );
  loadJSON(geo('boundary')).then((g) => {
    boundary = L.geoJSON(g, {
      interactive: false,
      style: {
        weight: 1.75,
        opacity: 0.76,
        color: '#40786a',
        dashArray: '5 5',
        fill: false,
      },
    });
    if (overlays.has('boundary')) boundary.addTo(map);
  });
  cache.parks = { type: 'FeatureCollection', features: parks };
}
function fitRegion() {
  let narrow = map.getSize().x < 600;
  map.fitBounds(
    narrow
      ? [
          [42.45, -3.2],
          [43.22, -2.25],
        ]
      : region,
    {
      paddingTopLeft: narrow ? [30, 63] : [35, 72],
      paddingBottomRight: narrow ? [30, 88] : [35, 75],
      maxZoom: 10.7,
      animate: false,
    },
  );
  showSearch = false;
  toggleSearch();
}
function flyRows(rows, zoom = 17) {
  const b = L.latLngBounds([]);
  rows.forEach((x) => {
    if (x.bounds) b.extend(x.bounds);
  });
  if (!b.isValid()) return fitRegion();
  if (hasProject() && !selected && rows === visible && tab === 'all')
    b.extend(pois[+f.node].latlng);
  map.fitBounds(b, {
    paddingTopLeft: [54, 90],
    paddingBottomRight: [60, 104],
    maxZoom: zoom,
    animate: false,
  });
  showSearch = false;
  toggleSearch();
}
// Keep the cached georeferenced PNOA crop behind any successful IGN tiles.
let localLayer, localId;
function localPhoto() {
  const target = selected || siteFit.focus();
  const thumb =
    map.getZoom() >= 15 &&
    target?.thumb &&
    (base === 'ortho' ? aerial : standard)?.fallback
      ? target.thumb
      : null;
  if (localLayer && localId !== thumb?.[0]) {
    map.removeLayer(localLayer);
    localLayer = null;
    localId = null;
  }
  if (thumb && !localLayer) {
    const [id, x, y, side] = thumb;
    const edge = (k) =>
      L.CRS.EPSG3857.unproject(L.point(x + (k * side) / 2, y + (k * side) / 2));
    localId = id;
    localLayer = L.imageOverlay('thumb/' + id + '.webp', [edge(-1), edge(1)], {
      pane: 'tilePane',
      zIndex: 2,
      className: 'localCoverage',
      interactive: false,
      alt: '',
    }).addTo(map);
  }
  const note = $('.localNote');
  if (note) note.hidden = !localLayer;
}
function changeBase() {
  const near =
    map.getZoom() >= 11.7 ||
    !L.latLngBounds(regional.options.bounds).contains(map.getBounds());
  const top = base === 'ortho' ? aerial : near ? standard : null;
  for (let l of [aerial, standard]) {
    if (l === top) {
      if (!map.hasLayer(l)) map.addLayer(l);
    } else if (map.hasLayer(l)) map.removeLayer(l);
  }
  $('#geoview').classList.toggle('ortho', base === 'ortho');
  if (boundary)
    boundary.setStyle({ color: base === 'ortho' ? '#fffbdd' : '#40786a' });
}
function toggleSearch() {
  const e = $('#inview');
  if (e)
    e.hidden =
      !showSearch ||
      !!selected ||
      tab === 'saved' ||
      tab === 'study' ||
      siteFit.active() ||
      (tab === 'grid' && redIndustrial.focused()) ||
      !!ruler ||
      picking ||
      !!spot;
}
function marker(pos, html, size, cls, settings = {}) {
  return L.marker(pos, {
    icon: L.divIcon({
      className: cls,
      html,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    }),
    riseOnHover: true,
    bubblingMouseEvents: false,
    ...settings,
  });
}
function drawNames(taken) {
  labelLayer.clearLayers();
  const z = map.getZoom(),
    size = map.getSize();
  if (z >= 11.7 || map.hasLayer(standard) || base === 'ortho') return;
  const blocks = [
    ...taken,
    [89, 41, 90, 35],
    [size.x - 119, 41, 132, 35],
    [145, size.y - 52, 166, 35],
  ];
  const roads = roadLabels;
  for (let a of names
    .concat(roads.map(([y, x, n]) => [y, x, n, n, 'road', 0]))
    .sort(
      (a, b) => (a[4] === 'road' ? 10 : a[5]) - (b[4] === 'road' ? 10 : b[5]),
    )) {
    let [y, x, es, ba, kind, rank] = a;
    let label = eu ? ba : es;
    if (es === 'Vitoria-Gasteiz') label = es;
    const city = kind === 'city',
      road = kind === 'road',
      tiny = kind === 'village';
    if (tiny && (z < 9.5 || rank > 11 + Math.max(1, (z - 9) * 2))) continue;
    if (!city && z < 9.4 && rank > 11) continue;
    if (road && z < 9.5 && !['A-1', 'AP-68', 'AP-1'].includes(es)) continue;
    let p = map.latLngToContainerPoint([y, x]);
    if (p.x < 5 || p.y < 10 || p.x > size.x - 5 || p.y > size.y - 12) continue;
    const big = es === 'Vitoria-Gasteiz',
      w =
        label.length *
          (big
            ? size.x < 600
              ? 7.2
              : 9.3
            : city
              ? 8.2
              : road
                ? 5.8
                : tiny
                  ? 5.55
                  : 6.7) +
        10,
      h = city ? 22 : 14;
    let options = big
      ? [
          [0, 38],
          [0, 49],
          [0, -48],
          [0, 57],
          [0, -60],
          [35, 28],
          [-22, 43],
          [65, 40],
          [0, 70],
        ]
      : [
          [0, 0],
          [0, 21],
          [0, -22],
          [0, 38],
          [0, -38],
          [w / 2 + 27, 0],
          [-w / 2 - 27, 0],
        ];
    if (tiny || road) options = options.slice(0, 1);
    for (const [dx, dy] of options) {
      const b = [p.x + dx, p.y + dy, w / 2 + 5, big ? h / 2 : h / 2 + 5];
      if (
        b[0] < w / 2 ||
        b[0] + w / 2 > size.x ||
        b[1] + h / 2 > size.y - 14 ||
        blocks.some(
          (q) =>
            Math.abs(b[0] - q[0]) < b[2] + q[2] &&
            Math.abs(b[1] - q[1]) < b[3] + q[3],
        )
      )
        continue;
      blocks.push(b);
      marker(
        map.containerPointToLatLng([b[0], b[1]]),
        '<span>' + esc(label) + '</span>',
        0,
        'placename ' + kind + (big ? ' capital' : ''),
        { interactive: false, keyboard: false, pane: 'text' },
      ).addTo(labelLayer);
      break;
    }
  }
}
function drawMap() {
  if (!map) return;
  localPhoto();
  markLayer.clearLayers();
  shapeLayer.clearLayers();
  infraLayer.clearLayers();
  if (redIndustrial.active()) {
    redIndustrial.draw();
    return;
  }
  redIndustrial.clear();
  const z = map.getZoom(),
    b = map.getBounds().pad(0.15),
    taken = [];
  let pts = visible.filter((a) => a.center && a.bounds.intersects(b)),
    clusters = [];
  if (selected && selected.center) {
    pts = assets.filter(
      (a) => a.center && a.bounds.intersects(b) && a.code !== selected.code,
    );
    pts.push(selected);
  }
  if (selected && !selected.center) pts = [];
  for (const a of pts) {
    let active = a === selected;
    if (z >= 14 || active) {
      let poly = L.geoJSON(a.geom, {
        pane: 'parcels',
        bubblingMouseEvents: false,
        interactive: !ruler && !picking && (!active || overlays.size <= 1),
        style: {
          weight: active ? 3 : 1.8,
          color: a === paired ? '#8f5307' : active ? '#063e32' : colors[a.type],
          fillColor:
            a === paired ? '#ffb620' : active ? '#33e994' : colors[a.type],
          fillOpacity: a === paired ? 0.61 : active ? 0.43 : 0.23,
        },
      });
      poly
        .on('click', (e) =>
          active
            ? pickSpot(e.latlng)
            : tab === 'study' && !selected
              ? openStudy(a.code)
              : openDetail(a.code),
        )
        .bindTooltip(esc(a.ref) + ' · ' + area(a.area), { sticky: true })
        .addTo(shapeLayer);
      siteFit.draw(a);
    }
    if (active || selected || ruler || (picking && z >= 14)) continue;
    const p = map.latLngToContainerPoint(a.center);
    let group = clusters.find(
      (q) => q.p.distanceTo(p) < (z < 11 ? 49 : z < 15 ? 43 : 32),
    );
    if (!group) clusters.push({ p, rows: [a] });
    else {
      group.rows.push(a);
      group.p = group.p.add(p.subtract(group.p).divideBy(group.rows.length));
    }
  }
  for (const q of clusters) {
    const n = q.rows.length,
      a = q.rows[0],
      multi = n > 1,
      sz = multi ? (n >= 30 ? 52 : n >= 10 ? 45 : 37) : z < 15 ? 32 : 25;
    const index3 =
      tab === 'study' || siteFit.active() ? visible.indexOf(a) + 1 : 0;
    const text = multi
      ? n + ' ' + t('espacios', 'espazio')
      : a.title + ' · ' + area(a.area);
    const el = marker(
      map.containerPointToLatLng(q.p),
      multi
        ? '<span>' + n + '</span>'
        : index3
          ? '<span>' + index3 + '</span>'
          : icon(typeicons[a.type], z < 15 ? 17 : 14),
      sz,
      'pin ' +
        (multi
          ? 'cluster'
          : index3
            ? 'single type0 rankpin'
            : 'single type' + a.type),
      { title: text, alt: text },
    );
    el.addTo(markLayer);
    el.getElement().setAttribute('aria-label', text);
    el.getElement().dataset.ids =
      ',' + q.rows.map((x) => assets.indexOf(x)).join(',') + ',';
    taken.push([q.p.x, q.p.y, sz / 2 + 3, sz / 2 + 3]);
    el.on('click', () => {
      closePop();
      if (picking) {
        const v = multi ? { p: el.getLatLng() } : streetRef(a);
        pickSpot(v.p, true, v.angle);
      } else if (!multi && tab === 'study') openStudy(a.code);
      else if (!multi) openDetail(a.code);
      else if (z >= 18 || q.rows.every((v) => dist(v.center, a.center) < 0.006))
        clusterList(q.rows);
      else {
        flyRows(q.rows, 19);
        showSearch = true;
        toggleSearch();
      }
    });
    el.on('mouseover', () => q.rows.forEach((v) => cardHighlight(v, true))).on(
      'mouseout',
      () => q.rows.forEach((v) => cardHighlight(v, false)),
    );
  }
  if (hasProject() && tab === 'all' && f.dist)
    L.circle(pois[+f.node].latlng, {
      color: '#146854',
      weight: 2,
      fillOpacity: 0.045,
      dashArray: '6 5',
      radius: +f.dist * 1000,
      interactive: false,
    }).addTo(infraLayer);
  if (
    !picking &&
    !ruler &&
    (overlays.has('poi') || (hasProject() && tab !== 'study'))
  )
    pois.forEach(({ latlng }, i) => {
      if (!overlays.has('poi') && i != f.node) return;
      const p = map.latLngToContainerPoint(latlng);
      const el = marker(
        latlng,
        icon(
          ['train-front', 'train-front', 'plane', 'factory', 'factory'][i],
          17,
        ),
        32,
        'pin poi',
        { title: nodes()[i], zIndexOffset: 200 },
      );
      el.bindPopup(
        '<strong>' +
          nodes()[i] +
          '</strong><br><button data-act="node:' +
          i +
          '" class="txt">' +
          t('Buscar cerca', 'Bilatu inguruan') +
          '</button>',
      ).addTo(infraLayer);
      taken.push([p.x, p.y, 18, 18]);
    });
  drawViewpoint();
  drawNames(taken);
}
function cardHighlight(v, y) {
  let el = $('#r' + assets.indexOf(v));
  if (el) el.classList.toggle('lit', y);
}
function layerLabels() {
  return {
    boundary: t('Límite de Álava', 'Arabako muga'),
    parks: t('Polígonos industriales', 'Industrialdeak'),
    poi: t('Logística y empresas', 'Logistika eta enpresak'),
    public: t('Parcelas dotacionales', 'Zuzkidura-lursailak'),
    cad: t('Catastro', 'Katastroa'),
    land: t('Suelo de actividad económica', 'Jarduera ekonomikoen lurzorua'),
    flood: t('Inundabilidad', 'Uholde-arriskua'),
    soil: t('Suelos inventariados', 'Inbentariatutako lurzoruak'),
  };
}
const layerColor = {
  boundary: '#40786a',
  parks: '#3979a8',
  poi: '#393955',
  public: '#bb8732',
  cad: '#7c655a',
  land: '#91902a',
  flood: '#2889ee',
  soil: '#d16544',
};
async function toggleLayer(k, force) {
  let on = force ?? !overlays.has(k);
  on ? overlays.add(k) : overlays.delete(k);
  if (layerMenu) layersPanel();
  if (k === 'boundary') {
    if (boundary) on ? boundary.addTo(map) : boundary.remove();
  } else if (k === 'poi') drawMap();
  else if (!on) contextLayer[k]?.remove();
  else {
    try {
      cache[k] ??= await loadJSON(geo(k));
      if (!overlays.has(k)) return;
      contextLayer[k]?.remove();
      contextLayer[k] = L.geoJSON(cache[k], {
        bubblingMouseEvents: false,
        style: (a) => ({
          color: layerColor[k],
          weight: k === 'cad' ? 1 : 1.6,
          fillOpacity:
            k === 'cad'
              ? 0.045
              : k === 'flood'
                ? 0.14 + ({ Q0010: 0.3, Q0100: 0.13 }[a.properties.ref] || 0)
                : 0.24,
        }),
        onEachFeature: (a, l) => {
          const p = a.properties;
          const val =
            k === 'parks'
              ? nice(p.POLIGONOS)
              : k === 'public'
                ? p.Poligono_industrial + ' · ' + area(p.Area)
                : k === 'land'
                  ? planning()[p.ref]
                  : k === 'flood'
                    ? 'T' + Number(p.ref.slice(1, 5)) + ' ' + t('años', 'urte')
                    : k === 'soil'
                      ? 'ID ' + p.ref
                      : p.ref;
          l.bindTooltip(esc(val || layerLabels()[k]), { sticky: true });
          l.on('click', (e) => {
            if (picking) {
              pickSpot(e.latlng, true);
              return;
            }
            if (spot || paired) resetSpot(true);
            if (ruler) {
              ruler.push(e.latlng);
              drawRuler();
              return;
            }
            if (k === 'parks') {
              parkDetail(p.OBJECTID);
              return;
            }
            L.popup()
              .setLatLng(e.latlng)
              .setContent(
                '<b>' +
                  layerLabels()[k] +
                  '</b><br>' +
                  esc(val || '—') +
                  (k === 'public'
                    ? '<br>' + esc(p.CODEGIS) + '<br>' + esc(p.Propietario)
                    : ''),
              )
              .openOn(map);
          });
        },
      }).addTo(map);
    } catch {
      overlays.delete(k);
      notice(t('No se pudo cargar la capa.', 'Ezin izan da geruza kargatu.'));
    }
  }
  controls();
  if (layerMenu) layersPanel();
}
function layersPanel() {
  layerMenu = true;
  $('#pop').innerHTML =
    '<div class="popover"><div class="row"><b>' +
    t('Capas del mapa', 'Maparen geruzak') +
    '</b>' +
    btn('dismiss', 'x', t('Cerrar', 'Itxi')) +
    '</div>' +
    (redIndustrial.active() ? redIndustrial.mapLayers() : '') +
    Object.entries(layerLabels())
      .map(
        ([k, label]) =>
          '<button class="layer" aria-pressed="' +
          overlays.has(k) +
          '" data-act="layer:' +
          k +
          '"><i style="--c:' +
          layerColor[k] +
          '"></i>' +
          label +
          '<em></em></button>',
      )
      .join('') +
    '<p class="muted">' +
    t(
      'Las tres últimas capas cubren el entorno de las ofertas. Pulsa una geometría para identificarla.',
      'Azken hiru geruzek eskaintzen ingurua hartzen dute. Sakatu geometria bat identifikatzeko.',
    ) +
    '</p>' +
    (redIndustrial.active()
      ? ''
      : '<button class="txt" data-act="grid">' +
        icon('utility-pole') +
        t('Red eléctrica', 'Sare elektrikoa') +
        '</button>') +
    '<button class="txt" data-act="guide:parks">' +
    t('Directorio de polígonos', 'Industrialdeen direktorioa') +
    '</button></div>';
}
function closePop() {
  layerMenu = false;
  $('#pop').innerHTML = '';
}
function drawRuler() {
  measureLayer.clearLayers();
  if (!ruler) return;
  ruler.forEach((p) =>
    L.circleMarker(p, {
      radius: 5,
      weight: 2,
      color: '#fff',
      fillColor: '#133c31',
      fillOpacity: 1,
      interactive: false,
      pane: 'measures',
    }).addTo(measureLayer),
  );
  L.polyline(ruler, {
    weight: 3,
    color: '#123d34',
    dashArray: '6 5',
    interactive: false,
    pane: 'measures',
  }).addTo(measureLayer);
  let length = ruler.reduce(
    (s, p, i) => (i ? s + dist(p, ruler[i - 1]) : s),
    0,
  );
  $('#measure').innerHTML =
    '<span>' +
    (!ruler.length
      ? t('Marca dos o más puntos', 'Hautatu bi puntu edo gehiago')
      : t('Distancia', 'Distantzia') + ' · ' + km(length)) +
    '</span>' +
    btn('undo', 'rotate-ccw', t('Deshacer', 'Desegin')) +
    btn('measure', 'x', t('Terminar', 'Amaitu'));
}
function controls() {
  let full = document.body.classList.contains('full');
  $('#controls').innerHTML =
    '<div class="float left"><div class="tools"><button data-act="layers" class="' +
    (overlays.size > 1 ? 'used' : '') +
    '">' +
    icon('layers', 19) +
    '<span>' +
    t('Capas', 'Geruzak') +
    (overlays.size > 1 ? ' · ' + overlays.size : '') +
    '</span></button>' +
    btn(
      'measure',
      'ruler',
      t('Medir distancia', 'Distantzia neurtu'),
      ruler ? 'used' : '',
      19,
    ) +
    '</div>' +
    streetTool() +
    '</div><div class="float right"><div class="seg"><button data-act="base:map" class="' +
    (base === 'map' ? 'active' : '') +
    '">' +
    t('Mapa', 'Mapa') +
    '</button><button data-act="base:ortho" class="' +
    (base === 'ortho' ? 'active' : '') +
    '">' +
    t('Ortofoto', 'Ortoargazkia') +
    '</button></div>' +
    btn(
      'full',
      full ? 'minimize' : 'maximize',
      full ? t('Salir', 'Irten') : t('Ampliar mapa', 'Handitu mapa'),
      'box',
      19,
    ) +
    '</div><div id="measure" ' +
    (!ruler ? 'hidden' : '') +
    '></div><button id="inview" data-act="view" hidden>' +
    icon('scan', 16) +
    t('Buscar en esta zona', 'Bilatu eremu honetan') +
    '</button><div class="float zoom">' +
    btn(
      'recenter',
      'scan',
      t('Encuadrar resultados', 'Emaitzak kokatu'),
      'box',
      20,
    ) +
    '<div class="tools">' +
    btn('plus', 'plus', t('Acercar', 'Hurbildu'), '', 21) +
    btn('minus', 'minus', t('Alejar', 'Urrundu'), '', 21) +
    '</div></div><div class="legend">' +
    types()
      .map(
        (n, i) =>
          '<button data-act="kind:' +
          i +
          '" class="type' +
          i +
          (f.type !== '' && f.type != i ? ' off' : '') +
          '"><i></i>' +
          n +
          '</button>',
      )
      .join('') +
    '</div>';
  $('#mapfooter').innerHTML =
    '<button data-act="guide:sources">' +
    t('Fuentes', 'Iturriak') +
    '</button> · <a target="_blank" rel="noopener" href="https://geo.araba.eus/">DFA / AFA</a> · © <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a target="_blank" rel="noopener" href="https://openfreemap.org/">OpenFreeMap</a> · IGN / PNOA';
  $('#controls').insertAdjacentHTML(
    'beforeend',
    '<span class="localNote" hidden>' +
      t(
        'Carga parcial · apoyo local PNOA de baja resolución',
        'Karga partziala · bereizmen txikiko tokiko PNOA',
      ) +
      '</span>',
  );
  localPhoto();
  if (siteFit.active())
    $('.legend').innerHTML =
      '<button data-act="recenter">' +
      icon('scan', 17) +
      t('Ver candidatas', 'Hautagaiak ikusi') +
      '</button>';
  if (redIndustrial.active()) redIndustrial.legend();
  toggleSearch();
  drawRuler();
  pointBar();
}

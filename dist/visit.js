'use strict';
let visitData = { views: {}, neighbors: {} },
  picking = false,
  spot = null,
  pin = null,
  trip = [];
const coordinates = (p) => p.lat.toFixed(6) + ',' + p.lng.toFixed(6);
function panorama(p, angle) {
  return (
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' +
    encodeURIComponent(coordinates(p)) +
    (Number.isFinite(angle) ? '&heading=' + angle + '&pitch=0&fov=90' : '')
  );
}
function drive(points) {
  let stops = [...new Set(points.map(coordinates))],
    end = stops.pop();
  return (
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(end) +
    '&travelmode=driving' +
    (stops.length ? '&waypoints=' + encodeURIComponent(stops.join('|')) : '')
  );
}
function streetRef(a) {
  const road = a?.thumb && visitData.views[a.code];
  return road
    ? {
        p: L.latLng(road[0], road[1]),
        angle: road[2],
        name: road[eu ? 4 : 3],
        gap: road[5],
        road: true,
      }
    : { p: a.center };
}
const peg = (sz = 19) =>
  '<i class="peg">' + icon('person-standing', sz) + '</i>';
const newWindow = ' target="_blank" rel="noopener noreferrer"';
function streetLink(v, cl = 'secondary') {
  return `<a class="svlink ${cl}" href="${esc(panorama(v.p, v.angle))}"${newWindow}>${peg()}Street View${icon('external-link', 13)}</a>`;
}
const driveLink = (pts, txt, cl = 'secondary') =>
  `<a class="${cl}" href="${esc(drive(pts))}"${newWindow}>${icon('navigation', 16)}${txt}</a>`;
function streetTool() {
  const name = t(
    'Pulsa en el mapa para abrir Street View',
    'Sakatu mapan Street View irekitzeko',
  );
  return `<button type="button" class="svtool box" data-act="street" aria-pressed="${picking}" aria-label="Street View · ${name}" title="${name}">${peg(20)}<span>Street View</span></button>`;
}
function visitActions(a) {
  if (!a.center) return '';
  const v = streetRef(a);
  return `<div class="visit-actions">${streetLink(v, 'primary')}${driveLink([v.p], t('Cómo llegar', 'Nola iritsi'))}</div>
 <div class="view-source">${icon('map-pin', 15)}<span>${esc(v.name || (v.road ? t('Calle cercana', 'Inguruko kalea') : t('Centro del inmueble', 'Higiezinaren erdigunea')))}${v.road ? ' · ' + v.gap + ' m ' + t('al borde', 'ertzera') : ''}</span><button class="txt" data-act="pickPlace">${t('Elegir punto', 'Hautatu puntua')}</button></div>
 <p class="visit-fine">${t('Punto orientativo. Google abre la panorámica más cercana si hay cobertura. Confirma la entrada antes de ir.', 'Gutxi gorabeherako puntua. Irudirik badago, Googlek hurbileneko panoramika irekiko du. Egiaztatu sarrera joan aurretik.')}</p>
 ${a.type === 0 ? `<button class="simulate" data-act="fit">${icon('box', 21)}<span>${t('Simular una nave', 'Simulatu industria-nabea')}</span>${icon('chevron-right', 17)}</button>` : ''}`;
}
function neighbors(a) {
  const near = a.thumb && visitData.neighbors[a.code];
  if (!near || a.type !== 0) return '';
  const pairs = Object.entries(near)
    .map(([code, m]) => [get(code), m])
    .filter(([b]) => b?.thumb && b.park === a.park && b.type === 0);
  if (!pairs.length) return '';
  return `<h3>${t('Parcelas colindantes', 'Ondoko lursailak')} · ${pairs.length}</h3>
 ${pairs
   .map(
     ([
       b,
       m,
     ]) => `<div class="neighbor"><button class="txt" data-act="detail:${esc(b.code)}">${esc(b.ref)} · ${area(b.area)}</button>
 <button class="duoView" data-act="pair:${esc(b.code)}">${icon('layers', 14)}${t('Ver juntas', 'Ikusi batera')}</button>
 <small>${fmt(m)} m ${t('en común', 'partekatuta')} ${a.area && b.area ? ' · ' + area(a.area + b.area) + ' ' + t('en total', 'guztira') : ''}</small></div>`,
   )
   .join('')}
 <p class="visit-fine">${t('Límite común estimado sobre el mapa. Consulta si se pueden agrupar.', 'Mapan zenbatetsitako muga komuna. Galdetu elkartu daitezkeen.')}</p>`;
}
let paired = null;
function showPair(code) {
  const b = get(code);
  if (!selected || !b) return;
  resetSpot();
  paired = b;
  mapMode(true);
  base = 'ortho';
  changeBase();
  flyRows([selected, b], 19);
  drawMap();
  controls();
}
function drawViewpoint() {
  if (
    !selected?.center ||
    ruler ||
    picking ||
    spot ||
    paired ||
    map.getZoom() < 14
  )
    return;
  const v = streetRef(selected);
  if (!v.road) return;
  const name = 'Street View · ' + (v.name || selected.ref);
  const el = marker(
    v.p,
    `<i class="sight" style="transform:rotate(${v.angle}deg)"></i>${peg(22)}`,
    35,
    'view-pin',
    { title: name, alt: name, zIndexOffset: 600 },
  );
  el.addTo(markLayer);
  el.getElement().setAttribute('aria-label', name);
  el.on('click', () => pickSpot(v.p, true, v.angle));
}
function resetSpot(redraw = false) {
  const changed = picking || spot || paired;
  picking = false;
  spot = null;
  paired = null;
  if (pin) {
    pin.remove();
    pin = null;
  }
  $('#geoview').classList.remove('picking', 'has-spot');
  $('#visit').innerHTML = '';
  if (changed && redraw) {
    drawMap();
    controls();
  }
}
function activateStreet(fromDetail = false) {
  const on = fromDetail || !picking;
  resetSpot();
  map.closePopup();
  if (ruler) {
    ruler = null;
    $('#map').classList.remove('measuring');
    drawRuler();
  }
  if (fromDetail) mapMode(true);
  picking = on;
  $('#geoview').classList.toggle('picking', on);
  drawMap();
  controls();
}
function pickSpot(p, launch = false, angle) {
  if (launch) window.open(panorama(p, angle), '_blank', 'noopener,noreferrer');
  resetSpot();
  closePop();
  map.closePopup();
  spot = { p, angle, launch };
  pin = marker(p, '<i></i>', 21, 'spot-pin', {
    interactive: false,
    keyboard: false,
    zIndexOffset: 680,
  }).addTo(map);
  $('#geoview').classList.add('has-spot');
  drawMap();
  controls();
  const pos = map.latLngToContainerPoint(p),
    h = $('#visit').offsetHeight;
  const top = map.getSize().y - h - (map.getSize().x < 560 ? 100 : 64);
  if (pos.y > top && top > 95) map.panBy([0, pos.y - top], { animate: false });
}
function pointBar() {
  const x = btn('clearSpot', 'x', t('Cerrar', 'Itxi'), 'quiet', 17);
  let html = '';
  if (picking)
    html = `<div class="pick-tip">${peg(20)}<span>${t('Pulsa un punto para abrir Street View', 'Sakatu puntu bat Street View irekitzeko')}</span>${x}</div>`;
  else if (paired && selected) {
    html = `<div class="pair-bar"><span><strong>${esc(selected.ref)} + ${esc(paired.ref)}</strong><small>${selected.area && paired.area ? area(selected.area + paired.area) : '—'} · ${t('Suma de superficies', 'Azaleren batura')}</small></span><button class="txt" data-act="detail:${esc(paired.code)}">${t('Ver', 'Ikusi')} ${esc(paired.ref)}${icon('chevron-right', 15)}</button>${x}</div>`;
  } else if (spot) {
    html = `<div class="point-bar">
   <div class="row"><button class="txt" data-act="coords" title="${t('Copiar coordenadas', 'Kopiatu koordenatuak')}">${icon('copy', 14)}${coordinates(spot.p).replace(',', ', ')}</button>${x}</div>
   <div class="visit-actions">${streetLink(spot, 'primary')}${driveLink([spot.p], t('Cómo llegar', 'Nola iritsi'))}</div>
   <div class="point-extras"><button class="txt" data-act="aerialPoint">${icon('satellite', 15)}${t('Ortofoto', 'Ortoargazkia')}</button><button class="txt" data-act="nearby">${icon('scan-search', 15)}${t('Espacios cercanos', 'Inguruko espazioak')}</button></div>
   <small>${t('¿Sin imágenes? Prueba otro punto de la calle o consulta la ortofoto.', 'Irudirik ez? Probatu kaleko beste puntu bat edo ikusi ortoargazkia.')}</small></div>`;
  }
  $('#visit').innerHTML = html;
}
function nearList() {
  if (!spot) return;
  const list = assets
    .filter((a) => a.center)
    .map((a) => [a, dist(spot.p, a.center)])
    .sort((a, b) => a[1] - b[1])
    .slice(0, 8);
  modal(
    t('Espacios cercanos', 'Inguruko espazioak'),
    `<p class="muted">${t('Las ocho referencias más próximas de todo el inventario, en línea recta desde el punto elegido.', 'Hautatutako puntutik lerro zuzenean hurbilen dauden inbentarioko zortzi erreferentziak.')}</p>${list.map(([a, d]) => `<button class="nearest" data-act="detail:${esc(a.code)}">${thumbnail(a)}<span>${esc(a.title)} · ${esc(a.ref)}<small>${types()[a.type]} · ${area(a.area)}</small></span><b>${km(d)}</b></button>`).join('')}`,
  );
}
function renderTrip(start = false) {
  if (start) trip = chosen().filter((a) => a.center);
  if (!trip.length) return;
  const miss = chosen().filter((a) => !a.center);
  const pts = trip.map((a) => streetRef(a).p);
  const n = new Set(pts.map(coordinates)).size;
  const note = t(
    'La ruta parte de tu ubicación si Google puede obtenerla. Las paradas son aproximadas. Comprueba los accesos.',
    'Googlek zure kokapena lor badezake, ibilbidea bertan hasiko da. Geldialdiak gutxi gorabeherakoak dira. Egiaztatu sarbideak.',
  );
  const html = `<p class="muted">${t('Ordena las visitas antes de abrir la ruta en Google Maps.', 'Antolatu bisitak ibilbidea Google Mapsen ireki aurretik.')}</p>
 ${trip
   .map((a, i) => {
     const v = streetRef(a);
     return `<div class="trip-stop"><b>${i + 1}</b><div><strong>${esc(a.title)} · ${esc(a.ref)}</strong><small>${esc(v.name || town(a.city))}</small>${streetLink(v, 'txt')}</div><div>${i ? btn('stopUp:' + i, 'arrow-up', t('Subir', 'Gora'), 'quiet') : ''}${i < trip.length - 1 ? btn('stopDown:' + i, 'arrow-down', t('Bajar', 'Behera'), 'quiet') : ''}</div></div>`;
   })
   .join('')}
 ${miss.length ? `<p class="warn">${t('Sin ubicación, fuera de la ruta', 'Kokapenik gabe, ibilbidetik kanpo')} · ${miss.map((a) => esc(a.ref)).join(', ')}</p>` : ''}
 ${n < trip.length ? `<p class="muted">${t('Las ubicaciones idénticas se agrupan en una parada.', 'Kokapen bereko bisitak geldialdi bakarrean bildu dira.')}</p>` : ''}
 <p class="muted">${note}</p>`;
  modal(
    t('Ruta de visita', 'Bisita-ibilbidea') + ' · ' + n,
    html,
    'trip',
    `<button class="txt" data-act="compare">${icon('chevron-left', 16)}${t('Comparar', 'Konparatu')}</button>${driveLink(pts, t('Abrir ruta', 'Ireki ibilbidea'), 'primary')}`,
  );
}
function reorder(i, step) {
  const j = i + step;
  if (i < 0 || i >= trip.length || j < 0 || j >= trip.length) return;
  [trip[i], trip[j]] = [trip[j], trip[i]];
  renderTrip();
}
async function copyPoint() {
  const value = coordinates(spot.p);
  try {
    await navigator.clipboard.writeText(value);
    notice(t('Coordenadas copiadas', 'Koordenatuak kopiatuta'));
  } catch {
    modal(
      t('Copiar coordenadas', 'Kopiatu koordenatuak'),
      '<input readonly value="' + value + '">',
    );
  }
}

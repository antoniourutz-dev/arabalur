import { status } from './core.mjs';

const thresholds = (metric) =>
  metric === 'pv' ? [1000, 2500, 5000, 10000] : [1, 5, 20, 100];
const palette = ['#d7ede0', '#a4d8c6', '#68bda6', '#369b90', '#176d6c'];

// Leaflet, the base layers, network lines and controls belong to the main viewer.
// Only add electrical features to its current layer group.
export function drawThematic(
  map,
  layer,
  interactive,
  taken,
  {
    rows,
    towns,
    metric,
    units,
    data,
    colors,
    showPlants,
    showStations,
    open,
    ico,
    num,
    t,
    e,
  },
) {
  const limits = thresholds(metric);
  const opacity = map.getZoom() < 12 ? 0.62 : 0.18;
  if (metric)
    for (const town of towns) {
      const fillColor =
        town.value == null
          ? '#b8bfbe'
          : palette[limits.filter((v) => town.value >= v).length];
      const shape = L.geoJSON(data.territory.polygons[town.code], {
        interactive,
        bubblingMouseEvents: false,
        style: {
          color: '#377663',
          weight: 1.2,
          opacity: 0.8,
          fillColor,
          fillOpacity: opacity,
        },
      }).addTo(layer);
      if (interactive)
        shape
          .bindTooltip(
            `<b>${e(town.name)}</b><br>${num(town.value)} ${units}`,
            { sticky: true },
          )
          .on('click', () => open(town.id));
    }
  function pin(xy, html, size, title, id, offset = 0) {
    if (!xy) return;
    const pos = L.latLng(xy[1], xy[0]);
    const pt = map.latLngToContainerPoint(pos);
    taken.push([pt.x, pt.y, size / 2 + 4, size / 2 + 4]);
    const marker = L.marker(pos, {
      icon: L.divIcon({
        html,
        className: 'capacityPin',
        iconSize: [size, size],
      }),
      title,
      alt: title,
      interactive,
      keyboard: interactive,
      bubblingMouseEvents: false,
      zIndexOffset: offset,
      riseOnHover: true,
    }).addTo(layer);
    marker.getElement()?.setAttribute('aria-label', title);
    if (interactive)
      marker
        .bindTooltip(e(title), { direction: 'top', offset: [0, -size / 2] })
        .on('click', () => open(id));
  }
  if (showStations)
    for (const station of rows) {
      const title =
        station.name +
        ' · ' +
        num(station.mw) +
        (station.mw !== null ? ' MW' : '') +
        (station.reserved ? ' · ' + t('Reserva', 'Erreserba') : '');
      pin(
        station.xy,
        `<i class="${station.reserved ? 'reservedPin' : ''}" style="background:${colors[status(station.mw)]}"></i>`,
        map.getZoom() >= 13 ? 24 : 17,
        title,
        station.id,
        station.mw > 0 ? 300 : 0,
      );
    }
  if (showPlants)
    for (const [name, p] of Object.entries(data.locations.points))
      pin([p.lon, p.lat], ico('zap', 14), 22, name, 'plant-' + name, 500);
}
export function thematicLegend({
  metric,
  units,
  year,
  showStations,
  use,
  colors,
  num,
  t,
}) {
  const limits = thresholds(metric);
  const scale = metric
    ? `<div><b>${units} · ${year}</b>${[0, ...limits].map((v, i) => `<span><i style="background:${palette[i]}"></i>${i ? '≥' : '<'}${num(v || limits[0])}</span>`).join('')}</div>`
    : '';
  const mw = showStations
    ? `<div><b>${use === 'demand' ? t('Demanda', 'Eskaria') : t('Generación', 'Sorkuntza')} · MW</b>${['zero', 'low', 'high', 'unknown'].map((k, i) => `<span><i style="background:${colors[k]}"></i>${['0', '0–20', '>20', '—'][i]}</span>`).join('')}<span><i class="ring"></i>${t('Reserva', 'Erreserba')}</span></div>`
    : '';
  return scale + mw;
}

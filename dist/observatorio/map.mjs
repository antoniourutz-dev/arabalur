import { status } from './core.mjs';
export function renderMap({
  rows,
  towns,
  metric,
  units,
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
  previous,
}) {
  const map =
    previous?.map ||
    L.map('atlas', {
      zoomControl: false,
      zoomSnap: 0.25,
      minZoom: 8,
      maxZoom: 15,
      scrollWheelZoom: false,
      attributionControl: false,
    });
  const bounds = L.latLngBounds([42.45, -3.3], [43.23, -2.16]);
  const fit = () =>
    map.fitBounds(bounds, { padding: [10, 13], animate: false });
  if (!previous) {
    L.control
      .zoom({
        position: 'topright',
        zoomInTitle: t('Acercar', 'Hurbildu'),
        zoomOutTitle: t('Alejar', 'Urrundu'),
      })
      .addTo(map);
    const credit = L.control.attribution({ prefix: false }).addTo(map);
    credit.addAttribution(
      '© <a href="https://www.geo.euskadi.eus/">geoEuskadi</a> · CNMC · © <a href="https://www.openstreetmap.org/copyright">OSM</a> · OpenMapTiles · OpenFreeMap · Mapzen',
    );
    L.tileLayer('base/{x}_{y}.webp', {
      minNativeZoom: 10,
      maxNativeZoom: 10,
      maxZoom: 15,
      noWrap: true,
      bounds: [
        map.unproject([500 * 256, 381 * 256], 10),
        map.unproject([509 * 256, 373 * 256], 10),
      ],
      className: 'terrain',
    }).addTo(map);
    fit();
  }
  previous?.overlays.remove();
  const overlays = L.layerGroup().addTo(map);
  const thresholds =
    metric === 'pv' ? [1000, 2500, 5000, 10000] : [1, 5, 20, 100];
  const palette = ['#d7ede0', '#a4d8c6', '#68bda6', '#369b90', '#176d6c'];
  const fill = (v) =>
    v == null ? '#b8bfbe' : palette[thresholds.filter((k) => v >= k).length];
  function pin(xy, html, size, title, id, offset = 0) {
    if (!xy) return;
    L.marker([xy[1], xy[0]], {
      icon: L.divIcon({ html, className: 'marker', iconSize: [size, size] }),
      title,
      alt: title,
      zIndexOffset: offset,
      riseOnHover: true,
    })
      .bindTooltip(e(title), { direction: 'top', offset: [0, -size / 2] })
      .on('click', () => open(id))
      .addTo(overlays);
  }
  for (const town of towns) {
    const normal = {
      color: '#fff',
      weight: 1.2,
      opacity: 0.94,
      fillOpacity: 0.78,
      fillColor: fill(town.value),
    };
    L.geoJSON(data.territory.polygons[town.code], { style: normal })
      .bindTooltip(`<b>${e(town.name)}</b><br>${num(town.value)} ${units}`, {
        sticky: true,
      })
      .on({
        mouseover: (ev) =>
          ev.target.setStyle({
            color: '#1e6357',
            weight: 2,
            fillOpacity: 0.92,
          }),
        mouseout: (ev) => ev.target.setStyle(normal),
        click: () => open(town.id),
      })
      .addTo(overlays);
  }
  if (plotLines)
    for (const l of data.grid.h) {
      L.geoJSON(l.g, {
        style: {
          weight: l.kv[0] >= 220 ? 1.9 : 1,
          color: l.kv[0] >= 400 ? '#a95b37' : '#314c67',
          opacity: 0.8,
        },
      })
        .bindTooltip(
          e(
            (l.name || l.id) +
              ' · ' +
              (l.kv.length ? l.kv.join('/') + ' kV' : '—'),
          ),
          { sticky: true },
        )
        .on('click', () => open(l.id))
        .addTo(overlays);
    }
  for (const [name, y, x] of [
    ['Vitoria-Gasteiz', 42.807, -2.665],
    ['Amurrio', 43.02, -2.99],
    ['Agurain', 42.81, -2.38],
    ['Laguardia', 42.523, -2.6],
    ['Añana', 42.8, -2.99],
  ]) {
    L.marker([y, x], {
      interactive: false,
      keyboard: false,
      icon: L.divIcon({
        html: name,
        className: 'placeLabel',
        iconSize: [120, 16],
      }),
      zIndexOffset: -500,
    }).addTo(overlays);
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
        `<i class="${station.reserved ? 'reservedPin' : ''}" style="--color:${colors[status(station.mw)]}"></i>`,
        16,
        title,
        station.id,
        station.mw > 0 ? 300 : 0,
      );
    }
  if (showPlants)
    for (const [name, p] of Object.entries(data.locations.points))
      pin([p.lon, p.lat], ico('zap', 14), 21, name, 'plant-' + name, 500);
  const legend = previous?.legend || L.control({ position: 'bottomleft' });
  if (!previous) {
    legend.onAdd = () => L.DomUtil.create('div', 'mapLegend');
    legend.addTo(map);
  }
  legend.getContainer().innerHTML = `<div><b>${units}</b> ${[0, ...thresholds].map((v, i) => `<span><i style="background:${palette[i]}"></i>${i ? '≥' : '<'}${num(v || thresholds[0])}</span>`).join('')}</div>
 ${showStations ? `<div><b>${use === 'demand' ? t('Demanda', 'Eskaria') : t('Generación', 'Sorkuntza')}</b>${['zero', 'low', 'high', 'unknown'].map((k, i) => `<span><i class="round" style="background:${colors[k]}"></i>${['0', '0–20', '>20', '—'][i]}</span>`).join('')} MW<span><i class="ring"></i>${t('Reserva', 'Erreserba')}</span></div>` : ''}`;
  const observer =
    previous?.observer ||
    new ResizeObserver(() => map.invalidateSize({ pan: false }));
  observer.observe(map.getContainer());
  return {
    map,
    overlays,
    legend,
    fit,
    observer,
    remove() {
      observer.disconnect();
      map.remove();
    },
  };
}

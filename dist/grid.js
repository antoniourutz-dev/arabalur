'use strict';
const redIndustrial = (() => {
  const active = () => tab === 'grid' && !selected;
  const urlBTA =
      'https://opendata.euskadi.eus/catalogo/-/base-topografica-armonizada-a-escala-1-5-000-de-gobierno-vasco-bta/temporal/',
    urlDFA =
      'https://geo.araba.eus/geoaraba/rest/services/OGC_ARABA/WMS_Lurraldea/MapServer/',
    urlOSM = 'https://www.openstreetmap.org/way/',
    urlREE =
      'https://www.ree.es/es/clientes/consumidor/acceso-conexion/conoce-la-capacidad-de-acceso',
    urlTown =
      'https://www.geo.euskadi.eus/limites-administrativos-del-pais-vasco/webgeo00-dataset/es/';
  const fresh = () => ({
    q: '',
    kind: 'all',
    src: 'h',
    town: '',
    kv: '',
    cap: '',
    view: null,
    plot: null,
    fromStudy: false,
  });
  const colors = {
    400: '#b21e59',
    220: '#6a41c6',
    132: '#00749d',
    66: '#c35605',
    other: '#177b66',
    unknown: '#586575',
  };
  let data = null,
    around = null,
    req = null,
    rows = [],
    sel = null,
    net = fresh(),
    byId = {},
    layer = null,
    focusLayer = null,
    cursor = null,
    zoomTown = '',
    limit = 35,
    history = [],
    last = 0,
    timer,
    pending = 0,
    mode = 'load',
    loading = false,
    error = false,
    scroll = 0;
  const sourceName = (k) =>
    ({
      ide: 'i-DE',
      bta: 'BTA5',
      dfa: 'GeoAraba',
      osm: 'OSM',
      h: 'BTA5',
      m: 'BTA5',
      o: 'OSM',
      f: 'GeoAraba',
    })[k] || '';
  const at = () =>
    t('Alta y muy alta tensión', 'Goi-tentsioa eta oso goi-tentsioa');
  const unknown = () => t('Sin dato', 'Daturik gabe');
  const asKv = (kv) =>
    kv?.length ? kv.map((x) => fmt(x)).join(' / ') + ' kV' : unknown();
  const distanceLabel = (m) =>
    m < 0.05
      ? t('Intersección', 'Gainjartzea')
      : m < 1
        ? '<1 m'
        : m < 1000
          ? fmt(Math.round(m)) + ' m'
          : fmt(m / 1000) + ' km';
  const displayKv = (a) =>
    a.kv.length
      ? asKv(a.kv)
      : a.kind === 'm'
        ? t('Media tensión', 'Erdi-tentsioa')
        : a.kind === 'h'
          ? t('Muy alta · sin kV', 'Oso goia · kV gabe')
          : t('Sin kV', 'kV gabe');
  const tag = (a) =>
    a.kind === 's'
      ? a.ide
        ? 'i-DE ' + a.ide.id
        : a.src.map(sourceName).join(' · ')
      : sourceName(a.kind) + ' · ' + a.id.toUpperCase();
  const c = (a) =>
    a.kind === 's'
      ? '#10483f'
      : colors[a.kv[0]] ||
        colors[a.kv.length || a.kind === 'm' ? 'other' : 'unknown'];
  const title = (a) =>
    a.name ||
    (a.kind === 's' ? t('Recinto', 'Esparrua') : t('Tramo', 'Tartea')) +
      ' ' +
      a.id.toUpperCase() +
      ' · ' +
      (data.towns[a.towns[0]] || 'Álava');
  const codename = (a) => title(a).replaceAll(' - ', ' – ');
  const item = (op, txt, ic = '', cl = '') =>
    `<button type="button" class="${cl}" data-act="grid:${esc(op)}">${ic ? icon(ic, 17) : ''}${esc(txt)}</button>`;
  const mini = (key, label, glyph) =>
    btn('grid:' + key, glyph, label, 'gridIcon', 18);
  const title3 = (ic, txt) => `<h3>${icon(ic, 18)}${txt}</h3>`;
  const note = () =>
    t(
      'La proximidad no acredita una conexión. Consulta el punto y la potencia con la distribuidora.',
      'Gertutasunak ez du konexioa bermatzen. Galdetu banatzaileari konexio-puntuari eta potentziari buruz.',
    );
  const baseInfo = (k, v) =>
    `<div><dt>${esc(k)}</dt><dd>${esc(v ?? unknown())}</dd></div>`;
  const kindText = (k) =>
    ({
      all: t('Toda la red', 'Sare osoa'),
      s: t('Subestaciones', 'Azpiestazioak'),
      h: t('Líneas', 'Lineak'),
      m: t('Media tensión', 'Erdi-tentsioa'),
      f: 'GeoAraba',
      o: 'OpenStreetMap',
    })[k];
  const livePlot = () =>
    net.plot && get(net.plot)?.thumb ? get(net.plot) : null;
  let listings;
  async function loadNear(raw) {
    if (raw) listings = raw;
    try {
      around = await loadJSON(geo('grid-near'));
    } catch {
      around = null;
    }
  }
  function observatoryLink(ref, site) {
    return `<button type="button" class="gridObservatory" data-act="grid:inspect:${esc(site || 'plot-' + ref)}">${icon('radar', 18)}${t('Capacidad en subestaciones cercanas', 'Inguruko azpiestazioen ahalmena')}${icon('chevron-right', 15)}</button>`;
  }
  function near(a) {
    const obs = a.thumb && around?.items[a.code];
    if (!obs) return '';
    const [sid, meters] = obs.i[0],
      [line, len] = obs.h[0],
      iv = around.labels[sid],
      hv = around.labels[line];
    return `<button type="button" class="gridNear" data-act="grid:around:${esc(a.code)}"><i>${icon('utility-pole', 21)}</i><span><b>${t('Red eléctrica cercana', 'Inguruko sare elektrikoa')}</b><small>${esc(iv[0] + ' · ' + distanceLabel(meters) + '   /   ' + (hv[1].length ? asKv(hv[1]) : t('Línea', 'Linea')) + ' · ' + distanceLabel(len))}</small></span>${icon('chevron-right', 17)}</button>${observatoryLink(a.code)}`;
  }
  function pdf(a) {
    const obs = a.thumb && around?.items[a.code];
    if (!obs) return '';
    const [sid, meters] = obs.i[0],
      [line, len] = obs.h[0],
      iv = around.labels[sid],
      hv = around.labels[line];
    return (
      t('Distancia en planta', 'Planoko distantzia') +
      ' · ' +
      iv[0] +
      ' ' +
      distanceLabel(meters) +
      ' · BTA5 ' +
      (hv[1].length ? asKv(hv[1]) : t('Línea', 'Linea')) +
      ' ' +
      distanceLabel(len)
    );
  }
  const xy = (p) => L.latLng(p[1], p[0]);
  function initRecords(group) {
    for (const a of group) {
      byId[a.id] = a;
      a.bounds =
        a.kind === 's'
          ? L.latLngBounds([xy(a.xy)])
          : L.latLngBounds(
              (a.g.type === 'LineString'
                ? a.g.coordinates
                : a.g.coordinates.flat()
              ).map(xy),
            );
      a.find = norm(
        [
          a.name,
          a.id,
          a.label,
          a.osm?.operator,
          a.osm?.name,
          a.osm?.['name:eu'],
          a.osm?.['name:es'],
          a.osm?.ref,
          a.ide?.municipality,
          a.ide?.id,
          ...(a.ide?.points || []).flatMap((p) => [p.id, p.name, p.gen?.rdt]),
          ...a.kv,
          ...a.towns.map((i) => data.towns[i]),
          ...(a.footprints?.map((z) => z.ref) || []),
        ].join(' '),
      );
    }
  }
  const sourceRequests = {};
  async function ensure(src) {
    if (!data) {
      if (!req)
        req = loadJSON(geo('grid'))
          .then((g) => {
            data = g;
            initRecords([...g.h, ...g.s, ...g.o]);
          })
          .catch((e) => {
            req = null;
            throw e;
          });
      await req;
    }
    if ((src === 'm' || src === 'f') && !data[src]) {
      sourceRequests[src] ??= loadJSON(
        geo(src === 'm' ? 'grid-medium' : 'grid-dfa'),
      )
        .then((features) => {
          initRecords(features);
          data[src] = features;
        })
        .finally(() => delete sourceRequests[src]);
      await sourceRequests[src];
    }
  }

  let desk,
    analysisData,
    analysisRequest,
    analytics = false,
    retryPage,
    retryParams;
  const showingDesk = () =>
    analytics && active() && !loading && !error && !!desk;
  function gridHeader(page) {
    const sections = [
      ['network', t('Red', 'Sarea')],
      ['home', t('Capacidad', 'Ahalmena')],
      ['index', t('Inventario', 'Inbentarioa')],
      ['radar', t('Radar', 'Radarra')],
    ];
    return `<div class="row"><h1>${t('Red eléctrica', 'Sare elektrikoa')}</h1><div class="energyGrid"><button type="button" data-act="energy">${icon('zap', 15)}${t('Evaluar MW', 'MW aztertu')}</button>${mini(page === 'network' ? 'info' : 'section:sources', t('Cobertura y fuentes', 'Estaldura eta iturriak'), 'info')}</div></div>
      <div class="grSections">${sections.map(([key, title]) => `<button data-act="grid:section:${key}" aria-pressed="${page === key}">${title}</button>`).join('')}</div>`;
  }
  function cleanDeskURL() {
    const u = new URL(location.href);
    if (!active() && !u.searchParams.has('red')) return;
    u.search = eu ? '?lang=eu' : '';
    if (active()) u.searchParams.set('red', '1');
    window.history.replaceState(null, '', u);
  }
  function mapLayers() {
    if (loading || error) return '';
    const on = showingDesk();
    const label = on
      ? t('Red y recintos', 'Sarea eta esparruak')
      : t('Capacidad CNMC', 'CNMCren ahalmena');
    return `<div class="gridLayers"><button class="txt" data-act="grid:section:${on ? 'network' : 'home'}">${icon('utility-pole', 16)}${label}${icon('chevron-right', 16)}</button>${on ? desk.layerButtons() : ''}</div>`;
  }
  function makeDesk(p) {
    return analysisData.module.createDesk({
      eu,
      data: analysisData.records,
      params: p,
      gridHeader,
      source: () => net.src,
      changeSource(src) {
        net.src = src;
        net.kv = '';
        if (net.kind === 's') net.kind = 'all';
      },
      redraw() {
        if (showingDesk()) {
          drawMap();
          legend();
          mobile();
        }
      },
      navigate(query) {
        const url = new URLSearchParams({ ...query, lang: eu ? 'eu' : 'es' });
        if (query.red) return start(url);
        if (query.energia) return energyDesk.open(query.ref || '', url);
        if (query.industria) return industrialLab.open(query.industria, url);
        if (query.ref) openDetail(query.ref);
      },
      showMap() {
        mapMode(true);
      },
    });
  }
  async function loadAnalysis() {
    const module = await import('./observatorio/app.mjs');
    const [extra] = await Promise.all([
      module.loadData(deskData),
      ensure('m'),
      ensure('f'),
    ]);
    return {
      module,
      records: { ...extra, grid: data, medium: data.m, dfa: data.f, listings },
    };
  }
  async function section(page, p = null) {
    clearTimeout(timer);
    closePop();
    if (cursor) {
      cursor.remove();
      cursor = null;
    }
    const token = ++pending;
    analytics = page !== 'network';
    error = false;
    loading = false;
    showSearch = false;
    if (!analytics) {
      cleanDeskURL();
      if (!data?.[net.src]) return refresh(false);
      render(false);
      return;
    }
    const options = p || new URLSearchParams({ vista: page });
    retryPage = page;
    retryParams = options;
    if (!analysisData) {
      loading = true;
      render(false);
      try {
        analysisRequest ??= loadAnalysis();
        analysisData = await analysisRequest;
      } catch (reason) {
        analysisRequest = null;
        console.error(reason);
        if (token === pending && active()) {
          error = true;
          loading = false;
          render(false);
        }
        return;
      }
    }
    if (token !== pending || !active()) return;
    loading = false;
    if (!desk || p || desk.eu !== eu)
      desk = makeDesk(p || desk?.state() || options);
    desk.setPage(page);
    render(false);
    if (p?.get('id')) desk.open(p.get('id'));
  }
  const tight = () => window.matchMedia('(max-width:760px)').matches;
  function openGrid() {
    resetSpot();
    closePop();
    close();
    map.closePopup();
    ruler = null;
    $('#map').classList.remove('measuring');
    drawRuler();
    selected = null;
    oldView = null;
    tab = 'grid';
    visible = [];
    document.body.classList.remove('full');
    mapMode(true);
  }
  async function start(p = null, plot = null, study = false) {
    const token = ++pending;
    clearTimeout(timer);
    if (analytics && active()) {
      cleanDeskURL();
      if (p?.has('red')) window.history.replaceState(null, '', '?' + p);
    }
    analytics = false;
    if (cursor) {
      cursor.remove();
      cursor = null;
    }
    rows = [];
    net = fresh();
    sel = null;
    zoomTown = '';
    history = [];
    scroll = 0;
    limit = 35;
    mode = 'load';
    error = false;
    if (p) {
      for (const [k, v] of [
        ['src', ['m', 'o', 'f', 'h']],
        ['kind', ['all', 's', 'h']],
        ['cap', ['ide', 'zero', 'gen', 'cart', 'dfa', 'bta', 'osm']],
      ])
        if (v.includes(p.get(k))) net[k] = p.get(k);
      net.q = (p.get('busca') || '').slice(0, 120);
      if (p.get('plot')) plot = get(p.get('plot'));
    }
    if (plot?.thumb && around?.items[plot.code]) {
      net.plot = plot.code;
      net.fromStudy = study;
    }
    loading = true;
    openGrid();
    if (
      p &&
      (['home', 'index', 'radar', 'sources'].includes(p.get('vista')) ||
        p.has('id') ||
        p.has('uso') ||
        p.has('corte'))
    ) {
      const page = ['index', 'radar', 'sources'].includes(p.get('vista'))
        ? p.get('vista')
        : p.has('q')
          ? 'index'
          : 'home';
      return section(page, p);
    }
    render(false);
    try {
      await ensure(net.plot ? 'm' : net.src);
      if (token !== pending || !active()) return;
      if (p) {
        if (data.towns.includes(p.get('mun')))
          net.town = String(data.towns.indexOf(p.get('mun')));
        if (/^(?:[0-9.]+|nd)$/.test(p.get('kv'))) net.kv = p.get('kv');
        if (p.has('box')) {
          const e = p.get('box').split(',').map(Number);
          if (
            e.length === 4 &&
            e[0] < e[2] &&
            e[1] < e[3] &&
            e[0] > -10 &&
            e[2] < 3 &&
            e[1] > 36 &&
            e[3] < 49
          )
            net.view = L.latLngBounds([e[1], e[0]], [e[3], e[2]]);
        }
        const key = p.get('elemento');
        if (key && !byId[key] && /^[fb]\d+$/.test(key))
          await ensure(key[0] === 'f' ? 'f' : 'm');
        if (token !== pending || !active()) return;
        sel = Object.hasOwn(byId, key) ? byId[key] : null;
        if (
          (net.cap === 'gen' && p.get('modo') !== 'load') ||
          p.get('modo') === 'gen'
        )
          mode = 'gen';
      }
      loading = false;
      filter();
      render(false);
      if (sel || net.plot || net.q || net.town || net.view || net.kv || net.cap)
        fit();
      else if (!p) cleanDeskURL();
      if (p?.get('vista') === '3d' && sel?.profile) await action('terrain');
    } catch (e) {
      console.error(e.stack);
      if (token === pending && active()) {
        loading = false;
        error = true;
        render(false);
      }
    }
  }
  function pointMatch(p) {
    if (net.kv && p.kv !== +net.kv) return false;
    return net.cap === 'zero'
      ? p.zeroStar
      : net.cap === 'gen'
        ? p.gen?.availableMW > 0
        : true;
  }
  function valid(a) {
    if (
      net.town !== '' &&
      !a.towns.includes(+net.town) &&
      !(a.ide && norm(a.ide.municipality) === norm(data.towns[+net.town]))
    )
      return false;
    if (net.kv === 'nd' ? a.kv.length : net.kv && !a.kv.includes(+net.kv))
      return false;
    if (
      net.q &&
      !norm(net.q)
        .split(' ')
        .every((k) => a.find.includes(k))
    )
      return false;
    if (net.cap && a.kind === 's') {
      const ps = a.ide?.points || [];
      if (net.cap === 'zero' || net.cap === 'gen') return ps.some(pointMatch);
      if (net.cap === 'cart') return !a.ide;
      return a.src.includes(net.cap);
    }
    return !net.cap;
  }
  function filter() {
    if (!data || loading) return;
    if (livePlot()) {
      let ids = Object.values(around.items[net.plot]).flatMap((col) =>
        col.map((k) => k[0]),
      );
      rows = [...new Set(ids)].map((id) => byId[id]).filter(Boolean);
      return;
    }
    const stations =
      net.kind === 'h'
        ? []
        : data.s
            .filter(valid)
            .sort(
              (a, b) =>
                Number(!!b.ide) - Number(!!a.ide) ||
                Number(!!b.name) - Number(!!a.name) ||
                title(a).localeCompare(title(b), 'es'),
            );
    const lines =
      net.kind === 's'
        ? []
        : (data[net.src] || [])
            .filter(valid)
            .sort((a, b) => (b.kv[0] || 0) - (a.kv[0] || 0) || b.len - a.len);
    rows =
      net.kind === 'all'
        ? [
            ...lines.slice(0, 3),
            ...stations.slice(0, 3),
            ...lines.slice(3),
            ...stations.slice(3),
          ]
        : [...stations, ...lines];
    if (net.view) rows = rows.filter((a) => a.bounds.intersects(net.view));
  }
  function mobile() {
    const mapOnly = document.body.classList.contains('onmap');
    $('#mobile').hidden = false;
    $('#mobile').innerHTML =
      icon(mapOnly ? 'list' : 'map', 17) +
      (mapOnly
        ? analytics
          ? t('Panel eléctrico', 'Panel elektrikoa')
          : sel || livePlot()
            ? t('Ver ficha', 'Fitxa ikusi')
            : t('Lista y filtros', 'Zerrenda eta iragazkiak') +
              ' · ' +
              rows.length
        : t('Ver mapa', 'Mapa ikusi'));
  }
  function fit() {
    if (!active() || loading || !data) return;
    if (showingDesk()) return desk.fit();
    const plot = livePlot();
    if (sel) {
      if (zoomTown !== '' && sel.zones?.[zoomTown])
        flyRows([{ bounds: L.geoJSON(sel.zones[zoomTown]).getBounds() }], 15);
      else if (sel.kind === 's')
        map.setView(xy(sel.xy), 15.5, { animate: false });
      else flyRows([sel], 16.5);
    } else if (plot) {
      const n = around.items[plot.code];
      const b = plot.bounds.pad(0.7);
      b.extend(xy(byId[n.i[0][0]].xy));
      flyRows([{ bounds: b.pad(0.22) }], 16);
    } else if (
      !rows.length ||
      (!net.q && !net.kv && !net.town && !net.cap && !net.view)
    )
      fitRegion();
    else if (net.view) map.fitBounds(net.view, { animate: false });
    else flyRows(rows, 16);
    showSearch = false;
    toggleSearch();
  }
  const dropdown = (k, n, pairs) =>
    `<label class="grSelect"><select aria-label="${esc(n)}" data-grid-input="${k}">${options(pairs, net[k])}</select>${icon('chevron-down', 15)}</label>`;
  function search() {
    let vs = new Set(
      [
        ...(net.kind === 's' ? [] : data[net.src] || []),
        ...(net.kind === 'h' ? [] : data.s),
      ].flatMap((a) => a.kv),
    );
    const s = net.kind === 's';
    const modes = s
      ? [
          ['', t('Todas las fichas', 'Fitxa guztiak')],
          ['bta', 'BTA5'],
          ['dfa', 'GeoAraba'],
          ['osm', 'OpenStreetMap'],
        ]
      : [
          ['h', 'BTA5 · AT / MAT'],
          ['m', t('BTA5 · Media', 'BTA5 · Ertaina')],
          ['o', 'OSM · ' + t('Contraste', 'Kontrastea')],
          ['f', 'GeoAraba · ALT'],
        ];
    return `${gridHeader('network')}${industrialLab.shortcuts()}<div class="grTabs">${['all', 'h', 's'].map((k) => `<button data-act="grid:kind:${k}" aria-pressed="${net.kind === k}">${k === 'all' ? t('Resumen', 'Laburpena') : kindText(k)}</button>`).join('')}</div>
 <label class="search">${icon('search')}<input type="search" autocomplete="off" id="gridSearch" value="${esc(net.q)}" placeholder="${t('Nombre, municipio o código', 'Izena, udalerria edo kodea')}" aria-label="${t('Buscar en la red', 'Bilatu sarean')}"></label>
 <div class="grFilters">${dropdown('town', t('Municipio', 'Udalerria'), [['', t('Municipios', 'Udalerriak')], ...data.towns.map((v, i) => [String(i), v])])}${dropdown('kv', t('Tensión', 'Tentsioa'), [['', t('Tensión', 'Tentsioa')], ...[...vs].sort((a, b) => b - a).map((v) => [String(v), fmt(v) + ' kV']), ['nd', t('Sin dato', 'Daturik gabe')]])}${dropdown(s ? 'cap' : 'src', s ? t('Datos', 'Datuak') : t('Capa de líneas', 'Linea-geruza'), modes)}</div>`;
  }
  function grRow(a, small = false, extra = '') {
    if (!a) return '';
    const stat = a.kind === 's',
      kv = displayKv(a),
      s = stat
        ? a.ide
          ? 'i-DE · ' + a.ide.id
          : tag(a)
        : a.len >= 1000
          ? fmt(a.len / 1000) + ' km'
          : distanceLabel(a.len);
    return `<button class="grRow ${small ? 'grSmall' : ''}" data-act="grid:open:${a.id}" style="--wire:${c(a)}"><span class="grIcon">${icon(stat ? 'zap' : 'utility-pole', 19)}</span><span class="grName"><b>${esc(codename(a))}</b><small>${esc([s, stat ? data.towns[a.towns[0]] : a.towns.length + ' ' + t(a.towns.length === 1 ? 'zona' : 'zonas', 'eremu')].join(' · '))}</small></span><span class="grMetric">${esc(extra || kv)}${extra ? `<small>${esc(kv)}</small>` : ''}</span>${icon('chevron-right', 15)}</button>`;
  }
  const actionFoot = () =>
    `${item('info', t('Fuentes', 'Iturriak'), 'info')}${item('share', t('Enlace', 'Esteka'), 'share-2')}${item('export', t('Descargar', 'Deskargatu'), 'download')}`;
  function listPanel(keep = false) {
    const s = rows.filter((x) => x.kind === 's'),
      l = rows.filter((x) => x.kind !== 's');
    let total = l.reduce((t, v) => t + v.len, 0) / 1000;
    const changed =
      net.q || net.cap || net.town || net.view || net.kv || net.src !== 'h';
    const context =
      net.src === 'f'
        ? t(
            'GeoAraba clasifica estos tramos como ALT sin precisar los kV. Contrasta con BTA5.',
            'GeoArabak ALT gisa sailkatzen ditu, kV zehaztu gabe. Alderatu BTA5ekin.',
          )
        : net.src === 'o'
          ? t(
              'Contraste colaborativo. Hay trazados parciales y segmentos sin tensión publicada.',
              'Elkarlaneko datuak. Ibilbide partzialak eta tentsio-daturik gabeko tarteak daude.',
            )
          : net.kind === 's'
            ? t(
                'Incluye recintos de distintas tensiones y usos. Consulta los puntos de acceso en la web de la distribuidora.',
                'Tentsio eta erabilera desberdinetako esparruak. Kontsultatu sarbide-puntuak banatzailearen webgunean.',
              )
            : t(
                'Longitud en Álava de los trazados seleccionados. Las fichas combinan fuentes públicas.',
                'Aukeratutako ibilbideek Araban duten luzera. Fitxek datu publikoak uztartzen dituzte.',
              );
    $('#sortbar').innerHTML =
      `<div class="grStats" aria-live="polite">${net.kind !== 's' ? `<span><b>${l.length}</b>${t('Trazados', 'Ibilbideak')}</span><span><b>${fmt(total)}</b>km</span>` : ''}${net.kind !== 'h' ? `<span><b>${s.length}</b>${t('Fichas', 'Fitxak')}</span>` : ''}${net.kind === 's' && s.some((x) => x.ide) ? `<span><b>${s.filter((x) => x.ide).length}</b>i-DE</span><span><b>${s.reduce((n, x) => n + (x.ide?.points.filter(pointMatch).length || 0), 0)}</b>${t('Puntos', 'Puntuak') + (net.cap === 'zero' ? ' 0*' : net.cap === 'gen' ? ' >0' : '')}</span>` : ''}</div>${changed ? mini('reset', t('Quitar filtros', 'Kendu iragazkiak'), 'list-restart') : ''}`;
    $('#results').innerHTML =
      `<p class="grHint">${net.view ? t('Zona visible · ', 'Eremu ikusgaia · ') : ''}${context}</p>` +
      rows
        .slice(0, limit)
        .map((a) => grRow(a))
        .join('') +
      (rows.length > limit
        ? item('more', t('Cargar más', 'Kargatu gehiago'), 'plus', 'more')
        : '') +
      (!rows.length
        ? `<div class="empty">${icon('list-filter', 32)}<h3>${t('Sin coincidencias', 'Bat-etortzerik gabe')}</h3>${item('reset', t('Quitar filtros', 'Kendu iragazkiak'), 'refresh-ccw', 'secondary')}</div>`
        : '');
    $('#results').scrollTop = keep ? scroll : 0;
    $('#bottom').innerHTML = actionFoot();
    mobile();
  }
  function renderPanel(refit = false) {
    visible = [];
    if (showingDesk()) {
      if (desk.eu !== eu) desk = makeDesk(desk.state());
      desk.render();
      return;
    }
    if (loading || error || !data) {
      $('#searchbar').innerHTML = analytics
        ? gridHeader(retryPage)
        : `<h1>${t('Red eléctrica', 'Sare elektrikoa')}</h1>`;
      $('#sortbar').innerHTML = $('#bottom').innerHTML = '';
      $('#results').innerHTML =
        `<div role="status" class="empty">${icon('utility-pole', 30)}<h3>${error ? t('Datos no disponibles', 'Datuak ez daude eskuragarri') : t('Cargando datos eléctricos…', 'Datu elektrikoak kargatzen…')}</h3>${error ? item('retry', t('Reintentar', 'Saiatu berriro'), 'refresh-ccw', 'secondary') : ''}</div>`;
    } else if (sel || livePlot()) {
      $('#searchbar').innerHTML =
        `<div class="row">${item('back', history.length ? t('Atrás', 'Atzera') : !sel ? t('Volver a la ficha', 'Itzuli fitxara') : t('Resultados', 'Emaitzak'), 'chevron-left', 'txt')}<div class="inline">${mini('fit', t('Centrar mapa', 'Erdiratu mapa'), 'scan')}${mini('resetAll', t('Toda la red', 'Sare osoa'), 'utility-pole')}</div></div>`;
      $('#sortbar').innerHTML = '';
      $('#bottom').innerHTML = actionFoot();
      $('#results').innerHTML = sel ? detail(sel) : plotPanel(livePlot());
      $('#results').scrollTop = 0;
      wireDetail();
    } else {
      filter();
      $('#searchbar').innerHTML = search();
      listPanel(true);
      wireFields();
    }
    if (refit) fit();
    drawMap();
    mobile();
  }
  function wireFields() {
    $('#gridSearch').oninput = (e) => {
      net.q = e.target.value;
      net.view = null;
      limit = 35;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!active() || sel || loading || !$('#gridSearch')) return;
        filter();
        listPanel();
        fit();
        drawMap();
      }, 150);
    };
    $$('[data-grid-input]').forEach(
      (x) =>
        (x.onchange = () => {
          net[x.dataset.gridInput] = x.value;
          if (x.dataset.gridInput === 'src') net.kv = '';
          net.view = null;
          refresh(false);
        }),
    );
  }
  async function refresh(recenter = true) {
    const token = ++pending;
    error = false;
    limit = 35;
    scroll = 0;
    if (!data?.[net.src]) {
      loading = true;
      renderPanel();
      try {
        await ensure(net.src);
      } catch (e) {
        console.error(e.stack);
        error = true;
      }
    }
    if (!active() || token !== pending) return;
    loading = false;
    filter();
    renderPanel(recenter);
    controls();
  }
  function plotPanel(a) {
    const info = around.items[a.code];
    const block = (k, n) =>
      title3(k === 'h' || k === 'm' ? 'utility-pole' : 'zap', n) +
      info[k]
        .map(([id, d]) => grRow(byId[id], true, distanceLabel(d)))
        .join('');
    return `<article class="grBody">${observatoryLink(a.code)}<span class="grOver">${t('Red próxima al inmueble', 'Higiezinaren inguruko sarea')}</span><h2>${parcelName(a)}</h2><p>${esc(town(a.city))} · ${area(a.area)}</p>
 <div class="grWarn">${t('Distancia mínima en planta desde el límite del inmueble a cada punto o trazado, sin estimar la acometida.', 'Higiezinaren ertzetik puntu edo linea bakoitzerako distantzia laburrena planoan, hargunea kalkulatu gabe.')} ${note()}</div>
 ${a.type === 0 ? energyDesk.launch(a.code) : ''}
 ${block('h', at())}${block('m', kindText('m'))}
 ${title3('map-pin', t('Recintos próximos', 'Inguruko esparruak'))}<p>${t('Distancia orientativa entre el inmueble y el punto de referencia cartográfico.', 'Higiezinetik mapako erreferentzia-punturainoko gutxi gorabeherako distantzia.')}</p>
 ${info.s.map(([id, d]) => grRow(byId[id], true, distanceLabel(d))).join('')}</article>`;
  }
  const yn = (v) => (v ? t('Sí', 'Bai') : t('No', 'Ez'));
  const mw = (v) => (v == null ? unknown() : fmt(v) + ' MW');
  function pointTable(s) {
    const points = s.ide.points,
      gen = mode === 'gen',
      star = points.some((p) => p.zeroStar);
    let explain = gen
      ? t(
          'Generación mide el acceso para inyectar energía. Las capacidades pueden compartirse entre puntos y no se suman.',
          'Sorkuntzak energia sarera sartzeko ahalmena neurtzen du. Puntu batzuek ahalmena parteka dezakete. Ez batu datuak.',
        )
      : t(
          'Demanda mide la capacidad firme de consumo en cada punto. No es una oferta para la parcela.',
          'Eskariak puntu bakoitzean kontsumitzeko ahalmen irmoa neurtzen du. Ez da lursailerako eskaintza.',
        );
    if (!gen && star)
      explain +=
        ' ' +
        t(
          '0* indica un posible refuerzo en el mismo nivel de tensión, sujeto a viabilidad y plazos.',
          '0* markak tentsio-maila berean sarea indartzeko aukera adierazten du, bideragarritasunaren eta epeen arabera.',
        );
    return `<div class="grSwitch">${item('mode:load', t('Demanda', 'Eskaria'), 'plug-zap', gen ? '' : 'chosen')}${item('mode:gen', t('Generación', 'Sorkuntza'), 'sun', gen ? 'chosen' : '')}</div>
 <div class="grWarn">${explain}</div>
 <p class="grHint">${t('Abre cada punto para consultar sus datos.', 'Ireki puntu bakoitza datuak ikusteko.')}</p>
 ${points
   .map((p, i) => {
     const r = gen ? p.gen : p;
     if (!r)
       return `<p class="grWarn">${esc(p.name)} · ${t('Sin dato de generación', 'Sorkuntza-daturik gabe')}</p>`;
     let facts =
       baseInfo(t('Identificador', 'Identifikatzailea'), r.id) +
       baseInfo(t('Tensión de barras', 'Barren tentsioa'), fmt(r.kv) + ' kV') +
       baseInfo(
         gen
           ? t('Disponible', 'Eskuragarri')
           : t('Firme disponible', 'Ahalmen irmo erabilgarria'),
         mw(r.availableMW),
       ) +
       baseInfo(t('Ocupada', 'Okupatuta'), mw(r.occupiedMW));
     if (gen) {
       facts +=
         baseInfo(
           t('Fotovoltaica pendiente', 'Eguzki-energia zain'),
           mw(r.pendingSolarMW),
         ) +
         baseInfo(t('Eólica pendiente', 'Eolikoa zain'), mw(r.pendingWindMW)) +
         baseInfo(t('Otras pendientes', 'Besteak zain'), mw(r.pendingOtherMW)) +
         baseInfo(t('Afección a transporte', 'Garraio-sareko eragina'), r.rdt) +
         baseInfo(
           t('Límite de cortocircuito', 'Zirkuitulaburraren muga'),
           yn(r.scc),
         );
     } else
       facts += baseInfo(
         t('Admitida sin evaluar', 'Onartuta, ebaluatu gabe'),
         mw(r.pendingMW),
       );
     facts +=
       baseInfo(t('Reserva regulatoria', 'Arauzko erreserba'), yn(r.reserved)) +
       baseInfo(t('Nudo 0*', '0* korapiloa'), yn(r.zeroStar));
     if (r.usedPositions != null)
       facts += baseInfo(
         t('Posiciones ocupadas / libres', 'Posizio okupatuak / libreak'),
         r.usedPositions + ' / ' + r.freePositions,
       );
     return `<details class="grPoint" ${i === 0 || ((net.cap === 'gen' || net.cap === 'zero') && pointMatch(p)) || (net.q && norm(r.id + ' ' + r.name).includes(norm(net.q))) ? 'open' : ''}><summary><span>${esc(r.name)}<small>${fmt(p.kv)} kV · ${p.id}</small></span><b>${mw(r.availableMW)}${r.zeroStar ? ' *' : ''}${r.reserved ? '<small>' + t('Reserva', 'Erreserba') + '</small>' : ''}</b>${icon('chevron-down', 16)}</summary>
 <dl>${facts}</dl>${r.comment === 2 ? '<p>' + t('Nudo de transporte en concurso de generación.', 'Sorkuntzako lehiaketako garraio-korapiloa.') + '</p>' : ''}${dsrc((gen ? data.gurl : deskData.demand?.url) + '#page=' + r.page, 'i-DE · ' + t('pág. ', 'or. ') + r.page)}</details>`;
   })
   .join('')}
 ${gen ? '<p>' + t('El nudo de afección no identifica una conexión física. Comprueba reservas y condiciones con el gestor.', 'Eragin-korapiloak ez du konexio fisikorik identifikatzen. Egiaztatu erreserbak eta baldintzak kudeatzailearekin.') + '</p>' : ''}`;
  }
  function osmCard(a) {
    const z = a.osm;
    if (!z || !Object.keys(z).length) return '';
    const oid =
      a.kind === 's'
        ? a.footprints.find((x) => x.src === 'osm').ref
        : a.id.slice(1);
    const keys = {
      name: t('Nombre', 'Izena'),
      'name:eu': t('Nombre en euskera', 'Euskarazko izena'),
      'name:es': t('Nombre en castellano', 'Gaztelaniazko izena'),
      ref: t('Referencia', 'Erreferentzia'),
      operator: t('Operador', 'Operadorea'),
      voltage: t('Tensión cartografiada', 'Tentsio kartografiatua'),
      frequency: t('Frecuencia', 'Maiztasuna'),
      circuits: t('Circuitos', 'Zirkuituak'),
      cables: t('Cables', 'Kableak'),
      wires: t('Conductores por fase', 'Faseko eroaleak'),
      location: t('Disposición', 'Kokapena'),
      substation: t('Uso', 'Erabilera'),
      start_date: t('Fecha', 'Data'),
    };
    const values = {
      underground: t('Subterránea', 'Lurpekoa'),
      indoor: t('Interior', 'Barrukoa'),
      outdoor: t('Exterior', 'Kanpokoa'),
      transmission: t('Transporte', 'Garraioa'),
      generation: t('Generación', 'Sorkuntza'),
      distribution: t('Distribución', 'Banaketa'),
      minor_distribution: t('Distribución local', 'Tokiko banaketa'),
      industrial: t('Industrial', 'Industriala'),
      traction: t('Tracción ferroviaria', 'Tren-trakzioa'),
      single: '1',
      double: '2',
      triple: '3',
      quad: '4',
      quadruple: '4',
    };
    return `${title3('layers', t('Contraste con OpenStreetMap', 'OpenStreetMapekin alderatzea'))}<dl>${Object.entries(
      keys,
    )
      .filter(([k]) => z[k] && z[k] !== 'yes')
      .map(([k, v]) =>
        baseInfo(
          v,
          k === 'voltage'
            ? asKv(z[k].split(';').map((v) => +v / 1000))
            : k === 'frequency'
              ? z[k] + ' Hz'
              : values[z[k]] || z[k],
        ),
      )
      .join('')}</dl>${dsrc(urlOSM + oid, 'OpenStreetMap · ' + oid)}`;
  }
  function assetsNearby(a) {
    const list = (a.assets || []).filter(([k]) => get(k)?.thumb);
    if (!list.length) return '';
    return (
      title3(
        'warehouse',
        t('Oferta industrial cercana', 'Inguruko industria-eskaintza'),
      ) +
      `<p>${t('Distancia al contorno de referencia. Comprueba la disponibilidad comercial.', 'Erreferentziazko ertzerainoko distantzia. Egiaztatu eskuragarritasun komertziala.')}</p>` +
      list
        .map(([key, n]) => {
          const v = get(key);
          return `<button class="grAsset" data-act="grid:asset:${esc(key)}">${thumbnail(v)}<span>${parcelName(v)}<small>${area(v.area)} · ${t('a', '')} ${distanceLabel(n)}${saleFlag(v) ? ' · ' + t('Revisar adjudicación', 'Begiratu esleipena') : ''}</small></span>${icon('chevron-right', 16)}</button>`;
        })
        .join('')
    );
  }
  function stationBody(a) {
    const s = a.ide,
      manual = a.footprints.length;
    return `${industrialLab.nearby(a, data.towns[a.towns[0]] || s?.municipality || '')}<dl>${baseInfo(t('Municipio cartográfico', 'Mapako udalerria'), data.towns[a.towns[0]])}${s ? baseInfo(t('Municipio i-DE', 'i-DEren udalerria'), s.municipality) : ''}${s ? baseInfo(t('Tensiones de acceso', 'Sarbide-tentsioak'), asKv(s.kv)) : ''}${baseInfo(t('Fuentes', 'Iturriak'), a.src.map(sourceName).join(' · '))}</dl>
 ${s && norm(data.towns[a.towns[0]]) !== norm(s.municipality) ? `<p class="grWarn">${t('El municipio indicado por i-DE difiere del que resulta al situar su coordenada en los límites de geoEuskadi.', 'i-DEk adierazitako udalerria eta geoEuskadiren mugen araberakoa ez datoz bat.')}</p>` : ''}
 ${s ? `${title3('plug-zap', 'i-DE · ' + s.id + ' · ' + deskData.demand.date)}<section id="grPower">${pointTable(a)}</section>` : `<p class="grWarn">${t('El recinto no tiene una asignación de acceso confirmada. Consulta la capacidad publicada en su entorno.', 'Esparruak ez du sarbide-esleipen berretsirik. Kontsultatu inguruan argitaratutako ahalmena.')}</p>`}
 ${observatoryLink('', a.id)}
 ${manual ? title3('layers', t('Recintos cartografiados', 'Mapako esparruak')) : ''}
 ${s?.offset > 0 ? `<p>${t('El punto de i-DE está fuera del recinto más cercano. Vinculación espacial orientativa.', 'i-DEren puntua hurbileneko esparrutik kanpo dago. Gutxi gorabeherako lotura espaziala.')} ${distanceLabel(s.offset)}.</p>` : ''}
 ${a.footprints.map((x) => `<dl>${baseInfo(sourceName(x.src) + ' · ' + x.ref, x.area > 0 ? area(x.area) : t('Contorno abierto', 'Irekia'))}${x.name ? baseInfo(t('Nombre', 'Izena'), x.name) : ''}${x.created ? baseInfo(t('Alta cartográfica', 'Mapan alta emanda'), x.created) : ''}${x.updated ? baseInfo(t('Edición', 'Edizioa'), x.updated) : ''}</dl>`).join('')}
 ${osmCard(a)}${title3('utility-pole', t('Líneas BTA5 cercanas', 'Inguruko BTA5 lineak'))}<p>${note()}</p>${a.related.map(([id, n]) => grRow(byId[id], true, distanceLabel(n))).join('')}`;
  }
  function profileCard(a) {
    if (!a.profile?.length) return '';
    const samples = a.profile.flatMap((x) => x[1]).filter((x) => x[2] != null);
    if (!samples.length) return '';
    const min = Math.min(...samples.map((x) => x[2])),
      max = Math.max(...samples.map((x) => x[2])),
      height = max - min || 1;
    let offset = 0;
    const pts = a.profile.map(([len, path]) => {
      const lines = path.map((pt, i) => [
        ((offset + (len * i) / (path.length - 1)) / a.len) * 320,
        pt[2] != null ? 78 - ((pt[2] - min) / height) * 68 : null,
      ]);
      offset += len;
      return lines.reduce(
        (s, [x, y], i) =>
          s +
          (y == null
            ? ''
            : (i === 0 || lines[i - 1][1] == null ? 'M' : 'L') +
              x.toFixed(2) +
              ' ' +
              y.toFixed(2) +
              ' '),
        '',
      );
    });
    return `${title3('mountain', t('Perfil del terreno', 'Lurraren profila'))}<div class="grGraph"><div class="row"><span>${fmt(min)}–${fmt(max)} m</span><strong id="curElev"></strong></div><svg viewBox="0 0 320 88" aria-hidden="true"><path d="M0 10h320M0 44h320M0 78h320" stroke="#d7e3de" stroke-dasharray="3 4"/><path d="${pts.join(' ')}" stroke="${c(a)}" stroke-width="2.1" fill="none" stroke-linejoin="round"/><line id="curLine" y1="0" y2="87" stroke="#18342a" stroke-dasharray="3 2"/></svg><input id="grMeter" aria-label="${t('Recorrer el trazado', 'Jarraitu ibilbideari')}" type="range" min="0" max="1000" value="500"></div><p>${t('Mueve el control para localizar el tramo. Cotas aproximadas del suelo según el MDT de 25 m. Se concatenan las piezas de cartografía sin rellenar los huecos.', 'Mugitu kontrola tartea kokatzeko. Lurraren gutxi gorabeherako kotak 25 m-ko ereduaren arabera. Mapako zatiak elkarren segidan daude, hutsuneak bete gabe.')}</p>`;
  }
  function traceAt(ratio, pan) {
    let v = ratio * sel.len,
      track = sel.profile.at(-1);
    for (const seg of sel.profile) {
      track = seg;
      if (v <= seg[0] || seg === sel.profile.at(-1)) break;
      v -= seg[0];
    }
    const p =
      track[1][
        Math.min(
          track[1].length - 1,
          Math.round((v / track[0]) * (track[1].length - 1)),
        )
      ];
    const ll = xy(p);
    if (!map.getPane('gridCursor')) {
      map.createPane('gridCursor').style.zIndex = 603;
      map.getPane('gridCursor').style.pointerEvents = 'none';
    }
    $('#curElev').textContent =
      distanceLabel(ratio * sel.len) +
      ' · ' +
      (p[2] == null ? '—' : fmt(p[2]) + ' m');
    $('#curLine').setAttribute('x1', ratio * 320);
    $('#curLine').setAttribute('x2', ratio * 320);
    if (cursor) cursor.remove();
    cursor = L.circleMarker(ll, {
      radius: 6,
      pane: 'gridCursor',
      color: '#fff',
      weight: 2,
      fillColor: '#142c26',
      fillOpacity: 1,
      interactive: false,
    }).addTo(map);
    if (pan && !map.getBounds().pad(-0.08).contains(ll))
      map.panTo(ll, { animate: false });
  }
  function wireDetail() {
    if ($('#grMeter')) {
      $('#grMeter').oninput = (e) => traceAt(+e.target.value / 1000, true);
      traceAt(0.5, false);
    }
  }
  function lineBody(a) {
    const high = a.kind === 'h',
      matched = a.links?.length || a.compare?.length;
    return `<dl>${baseInfo(t('Longitud en Álava', 'Luzera Araban'), distanceLabel(a.len))}${baseInfo(t('Tensión nominal', 'Tentsio izendatua'), displayKv(a))}${baseInfo(t('Clase de origen', 'Jatorrizko klasea'), a.cat || a.osm?.power)}${a.val ? baseInfo(t('Valor en GeoAraba', 'GeoArabako balioa'), a.val) : ''}${a.label ? baseInfo(t('Rótulo BTA5', 'BTA5 etiketa'), a.label) : ''}${a.created ? baseInfo(t('Alta cartográfica', 'Mapan alta emanda'), a.created) : ''}${a.updated ? baseInfo(t('Edición', 'Edizioa'), a.updated) : ''}${baseInfo(t('Piezas del trazado', 'Ibilbide-zatiak'), a.g.type === 'LineString' ? 1 : a.g.coordinates.length)}</dl>
 ${a.kind === 'o' ? osmCard(a) : ''}
 ${high ? item('terrain', t('Ver recorrido en 3D', 'Ikusi ibilbidea 3Dn'), 'mountain', 'secondary wideGrid') : ''}${profileCard(a)}${title3('route', t('Recorrido por municipio', 'Udalerriz udalerriko ibilbidea'))}
 <p>${t('Longitud dentro de cada término, de mayor a menor.', 'Udalerri bakoitzeko luzera, handienetik txikienera.')} ${high ? t('Pulsa para situarlo en el mapa.', 'Sakatu mapan kokatzeko.') : ''}</p>
 <div class="grPath">${a.via.map(([i, m]) => `<${high ? 'button' : 'div'} style="--pct:${Math.max(1, (m / a.len) * 100)}%;--wire:${c(a)}" ${high ? 'data-act="grid:part:' + i + '"' : ''}><span>${esc(data.towns[i])}</span><b>${distanceLabel(m)}</b></${high ? 'button' : 'div'}>`).join('')}</div>
 ${high ? item('fit', t('Ver trazado completo', 'Ikusi ibilbide osoa'), 'scan', 'secondary wideGrid') : ''}
 ${matched ? title3('layers', t('Comparar trazados', 'Alderatu ibilbideak')) + `<p>${t('Coincidencia parcial de recorrido y tensión con otra fuente. Verifica los datos antes de asignar operador o circuitos.', 'Beste iturri batekin ibilbidea eta tentsioa bat datoz zati batean. Egiaztatu datuak operadorea edo zirkuituak esleitu aurretik.')}</p>` + (a.links || a.compare.map((k) => [k])).map(([k]) => grRow(byId[k], true)).join('') : ''}
 ${high ? title3('zap', t('Subestaciones próximas', 'Inguruko azpiestazioak')) + `<p>${note()}</p>` + a.near.map(([id, d]) => grRow(byId[id], true, distanceLabel(d))).join('') : ''}`;
  }
  function detail(a) {
    return `<article class="grBody"><div class="row"><span class="grOver">${tag(a)}</span><strong class="grPill" style="--wire:${c(a)}">${esc(displayKv(a))}</strong></div><h2>${esc(codename(a))}</h2><p>${a.kind === 's' ? kindText('s') : kindText(a.kind)} · ${a.kind === 's' ? esc(data.towns[a.towns[0]]) : t('Álava', 'Araba')}</p>${a.kind === 's' ? stationBody(a) : lineBody(a)}${assetsNearby(a)}<div class="grWarn">${t('Información de planificación. Comprueba el trazado, la titularidad y las afecciones con la administración y el gestor.', 'Plangintzarako informazioa. Egiaztatu ibilbidea, titulartasuna eta eraginak administrazioarekin eta kudeatzailearekin.')}</div>${item('info', t('Fuentes y método', 'Iturriak eta metodoa'), 'info', 'txt')}</article>`;
  }
  function clear() {
    if (layer && tab !== 'grid') cleanDeskURL();
    if (layer) {
      layer.remove();
      layer = null;
    }
    if (cursor) {
      cursor.remove();
      cursor = null;
    }
  }
  function selectRecord(a) {
    if (!a) return;
    if (sel && a.id === sel.id) {
      fit();
      return;
    }
    clearTimeout(timer);
    if (!sel) scroll = $('#results').scrollTop;
    else history.push({ id: sel.id, top: $('#results').scrollTop, mode });
    resetSpot();
    closePop();
    zoomTown = '';
    sel = a;
    mode = net.cap === 'gen' ? 'gen' : 'load';
    if (cursor) {
      cursor.remove();
      cursor = null;
    }
    document.body.classList.remove('full');
    mapMode(false);
    controls();
    renderPanel(true);
  }
  function legend() {
    const el = $('#controls .legend');
    if (!el) return;
    if (showingDesk()) return desk.legend(el);
    if (analytics && (loading || error)) {
      el.hidden = true;
      return;
    }
    el.classList.add('gridLegend');
    const vs =
      net.src === 'm'
        ? [['other', t('Media tensión', 'Erdi-tentsioa')]]
        : net.src === 'f'
          ? [['unknown', 'GeoAraba · ALT']]
          : [
              [400, '400'],
              [220, '220'],
              [132, '132'],
              [66, '66'],
              ['unknown', t('Sin kV', 'kV gabe')],
            ];
    if (net.src === 'o') vs.splice(4, 0, ['other', t('Otros', 'Besteak')]);
    el.innerHTML =
      vs
        .map(
          ([k, label]) =>
            `<button data-act="grid:legend:${k}" title="${label}${typeof k === 'number' ? ' kV' : ''}" aria-pressed="${net.kv === String(k) || (net.kv === 'nd' && k === 'unknown')}"><i style="--wire:${colors[k]}"></i>${label}</button>`,
        )
        .join('') +
      `<span>kV</span><button data-act="grid:kind:s">${icon('zap', 14)}${t('Subestación', 'Azpiestazioa')}</button>`;
    $('#mapfooter').innerHTML =
      `<button data-act="grid:info">${t('Fuentes', 'Iturriak')}</button> · Eusko Jaurlaritza / Gobierno Vasco · DFA / AFA · i-DE · © <a href="https://www.openstreetmap.org/copyright"${newWindow}>OpenStreetMap</a> · IGN / PNOA`;
  }
  function draw() {
    if (layer) layer.remove();
    layer = L.layerGroup().addTo(map);
    if (!active() || !data || (!analytics && (loading || error))) {
      drawNames([]);
      return;
    }
    const thematic = showingDesk();
    const focus = !thematic && sel?.id,
      z = map.getZoom(),
      windowBox = map.getBounds().pad(0.1),
      large = z >= 12;
    if (!map.getPane('gridLines')) {
      map.createPane('gridLines').style.zIndex = 407;
    }
    const canClick = !ruler && !picking && !loading && !error;
    const plot = !thematic && livePlot();
    const shown = thematic
      ? desk.lines
        ? data[net.src]
        : []
      : sel
        ? [
            ...new Set([
              ...(sel.kind === 's' ? data.h : []),
              ...rows.filter((x) => ['s', 'h', sel.kind].includes(x.kind)),
              ...(sel.near?.map(([id]) => byId[id]).filter(Boolean) || []),
              sel,
            ]),
          ]
        : rows;
    const taken = [];
    const wires = shown
      .filter((a) => a.kind !== 's' && a.bounds.intersects(windowBox))
      .sort(
        (a, b) =>
          (a.id === focus) - (b.id === focus) ||
          (a.kv[0] || 0) - (b.kv[0] || 0),
      );
    function route(a) {
      const high = a.kind === 'h',
        on = a.id === focus,
        dim = focus && !on;
      const width = on
        ? 5.5
        : dim
          ? 1.8
          : high
            ? a.kv[0] === 400
              ? 3.5
              : 2.6
            : large
              ? 2.45
              : 1.55;
      const pane = 'gridLines';
      if (on || (!dim && high) || (base === 'ortho' && large))
        L.geoJSON(a.g, {
          pane,
          interactive: false,
          style: { weight: width + 2.7, color: '#fff', opacity: on ? 1 : 0.86 },
        }).addTo(layer);
      const line = L.geoJSON(a.g, {
        pane,
        interactive: canClick,
        bubblingMouseEvents: false,
        style: {
          weight: width,
          color: c(a),
          opacity: dim ? 0.4 : on && zoomTown !== '' ? 0.38 : 0.98,
          dashArray: a.osm?.power === 'cable' ? '7 5' : null,
        },
      }).addTo(layer);
      if (canClick) {
        line.bindTooltip(esc(codename(a)) + ' · ' + esc(displayKv(a)), {
          sticky: true,
          direction: 'top',
        });
        line.on('click', () => (thematic ? desk.open(a.id) : selectRecord(a)));
        line
          .on('mouseover', () =>
            line.setStyle({ weight: width + 3, opacity: 1 }),
          )
          .on('mouseout', () =>
            line.setStyle({
              weight: width,
              opacity: dim ? 0.4 : on && zoomTown !== '' ? 0.38 : 0.98,
            }),
          );
      }
      if (on && zoomTown !== '' && a.zones?.[zoomTown])
        L.geoJSON(a.zones[zoomTown], {
          interactive: false,
          pane,
          style: { color: c(a), weight: 6, opacity: 1 },
        }).addTo(layer);
    }
    for (const a of wires) route(a);
    const sub = shown
      .filter((a) => a.kind === 's' && windowBox.contains(xy(a.xy)))
      .sort(
        (a, b) =>
          Number(b.id === focus) - Number(a.id === focus) ||
          Number(!!b.ide) - Number(!!a.ide) ||
          b.src.length - a.src.length,
      );
    const points = [];
    for (const a of sub) {
      const here = xy(a.xy),
        pt = map.latLngToContainerPoint(here);
      const highlight = a.id === focus,
        struct = !!a.ide;
      if ((highlight || z > 15) && a.footprints.length)
        for (const v of a.footprints)
          L.geoJSON(v.g, {
            pane: 'gridLines',
            style: {
              color:
                v.src === 'osm'
                  ? '#524392'
                  : v.src === 'dfa'
                    ? '#b66a03'
                    : '#0a5147',
              weight: 2,
              fillOpacity: 0.11,
              dashArray: v.src === 'osm' ? '6 4' : null,
            },
            interactive: canClick,
            bubblingMouseEvents: false,
          })
            .on('click', () => selectRecord(a))
            .addTo(layer);
      const size = highlight
        ? 32
        : struct
          ? large
            ? 25
            : 20
          : large
            ? 19
            : 12;
      const near = points.find(
        (p) => pt.distanceTo(p.pt) < (p.size + size) * 0.46,
      );
      if (near && z < 15 && !highlight) {
        near.more.push(a);
        continue;
      }
      points.push({ a, pt, size, more: [] });
    }
    for (const { a, pt, size, more } of points) {
      const on = a.id === focus,
        moreCount = more.length;
      const label = codename(a) + (moreCount ? ' · +' + moreCount : '');
      const pin = marker(
        xy(a.xy),
        `${a.ide || on ? icon('zap', on ? 17 : 13) : '<i></i>'}${moreCount ? '<b>+' + moreCount + '</b>' : ''}`,
        size,
        'grMark' + (a.ide ? ' ide' : '') + (on ? ' selected' : ''),
        {
          title: label,
          alt: label,
          keyboard: canClick,
          interactive: canClick,
          zIndexOffset: on ? 600 : a.ide ? 180 : 60,
        },
      ).addTo(layer);
      pin.getElement()?.setAttribute('aria-label', label);
      if (canClick)
        pin
          .on('click', () => {
            if (!moreCount || on) selectRecord(a);
            else flyRows([a, ...more], 16);
          })
          .bindTooltip(esc(label) + ' · ' + esc(displayKv(a)), {
            direction: 'top',
            offset: [0, -size / 2],
          });
      taken.push([pt.x, pt.y, size / 2 + 4, size / 2 + 4]);
    }
    if (plot) {
      L.geoJSON(plot.geom, {
        pane: 'gridLines',
        interactive: false,
        style: {
          color: '#07342c',
          weight: 3,
          fillColor: '#31e48a',
          fillOpacity: 0.58,
        },
      }).addTo(layer);
      const pin = marker(plot.center, icon('warehouse', 16), 31, 'grPlot', {
        interactive: false,
        zIndexOffset: 300,
      }).addTo(layer);
      pin.bindTooltip(esc(plot.ref), {
        permanent: true,
        direction: 'bottom',
        offset: [0, 14],
      });
    }
    if (thematic) desk.draw(map, layer, canClick, taken);
    else industrialLab.overlay(layer, canClick);
    drawNames(taken);
    drawViewpoint();
  }
  function info() {
    modal(
      t('Red eléctrica de Álava', 'Arabako sare elektrikoa'),
      `<div class="grBody">
 ${title3('utility-pole', t('Cómo leer los trazados', 'Nola irakurri ibilbideak'))}
 <p>${t('BTA5 recoge 35 registros de alta y muy alta tensión con longitud en Álava. Un registro puede tener varias piezas y una línea puede aparecer en varios registros. Las longitudes se han recortado al territorio en ETRS89 / UTM 30N. La tensión sin clasificar se mantiene desconocida.', 'BTA5ek goi-tentsioko eta oso goi-tentsioko 35 erregistro jasotzen ditu Araban. Erregistro batek hainbat zati izan ditzake, eta linea bera hainbat erregistrotan ager daiteke. Luzerak Arabako mugen barruan kalkulatu dira ETRS89 / UTM 30N sisteman. Sailkatu gabeko tentsioa ez da ezagutzat hartu.')}</p>
 <p>${t('El selector permite contrastar BTA5, media tensión, GeoAraba y OpenStreetMap por separado. Sus clasificaciones y geometrías difieren. Evita sumar las capas. Los códigos B son internos y corresponden al orden del fichero BTA5 de 2025.', 'BTA5, erdi-tentsioa, GeoAraba eta OpenStreetMap bereiz ikus daitezke. Sailkapenak eta geometriak desberdinak dira. Ez batu geruzak. B kodeak barnekoak dira, 2025eko BTA5eko fitxategiaren ordenan.')}</p>
 ${title3('zap', t('Subestaciones y capacidad', 'Azpiestazioak eta ahalmena'))}
 <p>${t('71 fichas de ubicaciones, incluidas instalaciones locales, ferroviarias, industriales y referencias sin tensión verificada. Se agrupan recintos con solape superior al 40 % del menor. En Sobrón y Gamarra 2 se indica la separación entre el punto y el recinto. No es un censo certificado de instalaciones en servicio.', '71 kokapen-fitxa daude, tokiko, trenbideko eta industriako instalazioak eta egiaztatu gabeko tentsioak barne. Esparru txikienaren % 40 baino gehiago gainjartzen bada, elkartu egiten dira. Sobronen eta Gamarra 2n puntutik esparrura dagoen tartea adierazten da. Ez da martxan dauden instalazioen errolda ziurtatua.')}</p>
 <p>${t('Los datos de capacidad de demanda y generación se consultan en los enlaces oficiales. REE dejó sin vigencia las capacidades anteriores del horizonte 2026. Consulta al gestor para obtener las condiciones actuales.', '2026/12/03ko i-DEren puntuetan bereiz ageri dira kontsumoa eta sarerako sorkuntza. REEk indarrik gabe utzi zituen 2026ra arteko aurreko ahalmenak. Galdetu kudeatzaileari gaur egungo baldintzak.')}</p>
 ${ext(deskData.demand?.url, 'i-DE · ' + t('Demanda', 'Eskaria'))}${ext(data?.gurl, 'i-DE · ' + t('Generación', 'Sorkuntza'))}${ext(deskData.demand?.format, 'CNMC · BOE-A-2025-9913')}${ext(urlREE, 'Red Eléctrica · ' + t('Acceso y conexión', 'Sarbidea eta konexioa'))}
 ${title3('layers', t('Cartografía y licencias', 'Kartografia eta lizentziak'))}
 <p>${t('Recorte, reproyección y cruce de fuentes públicas. Perfiles de suelo aproximados, sin altura de conductores.', 'Datu publikoak moztu, birproiektatu eta gurutzatu dira. Lurraren profilak gutxi gorabeherakoak dira, eroaleen altuerarik gabe.')}</p>
 ${ext(urlBTA, 'Eusko Jaurlaritza / Gobierno Vasco · BTA5 2025 · CC BY 4.0', 'external-link')}${ext(urlTown, 'Eusko Jaurlaritza / Gobierno Vasco · ' + t('Municipios', 'Udalerriak'))}${ext(geoSource, 'geoEuskadi · MDT 25 m')}${ext(urlDFA + '45', 'Arabako Foru Aldundia / Diputación Foral de Álava · 45 · CC BY 4.0')}${ext(urlDFA + '46', 'GeoAraba · 46 · CC BY 4.0')}${ext('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}${ext('https://download.geofabrik.de/europe/spain/pais-vasco.html', '© OpenStreetMap contributors · Geofabrik 12/12/2026')}${ext('https://www.openstreetmap.org/copyright', 'Open Database License · ODbL 1.0')}
 </div>`,
      'gridInfo',
    );
  }
  function download(file, str, type) {
    const el = document.createElement('a');
    el.download = file;
    el.href = URL.createObjectURL(new Blob([str], { type }));
    el.click();
    setTimeout(() => URL.revokeObjectURL(el.href), 5000);
  }
  function exportGrid(fmt4) {
    const list = sel ? [sel] : rows;
    const name = 'ArabaLur-' + (sel?.id || 'red');
    const attribution =
      'BTA5 2025, MDT 25 m y municipios · Eusko Jaurlaritza / Gobierno Vasco · CC BY 4.0 | GeoAraba · Arabako Foru Aldundia / Diputación Foral de Álava · CC BY 4.0 | © OpenStreetMap contributors · ODbL 1.0 · 12/12/2026 | i-DE 03/12/2026 | ArabaLur · derivados, recorte y cruce territorial';
    if (!list.length) return;
    if (!fmt4) {
      const count = list.reduce(
        (n, a) =>
          n + (a.ide?.points.filter((p) => sel || pointMatch(p)).length || 0),
        0,
      );
      modal(
        t('Descargar selección', 'Deskargatu hautaketa'),
        `<div class="grBody"><p>${list.length} ${t(list.length === 1 ? 'ficha seleccionada.' : 'fichas seleccionadas.', 'fitxa aukeratuta.')} ${t('Consulta las condiciones de reutilización de cada fuente.', 'Egiaztatu iturri bakoitzaren berrerabilera-baldintzak.')}</p><div class="grDownloads">${item('export:geo', 'GeoJSON · ' + t('Geometrías y fichas', 'Geometriak eta fitxak'), 'map', 'secondary')}${item('export:csv', 'CSV · ' + t('Inventario', 'Inbentarioa'), 'file-spreadsheet', 'secondary')}${count ? item('export:points', 'CSV · i-DE · ' + count + ' ' + t(count === 1 ? 'punto' : 'puntos', 'puntu'), 'plug-zap', 'secondary') : ''}</div><p>${attribution}</p></div>`,
        'gridInfo',
      );
      return;
    }
    if (fmt4 === 'geo') {
      const features = [];
      for (const a of list) {
        const { g, bounds, find, zones, profile, footprints, ...props } = a;
        features.push({
          type: 'Feature',
          geometry: g || { type: 'Point', coordinates: a.xy },
          properties: {
            ...props,
            municipalities: a.towns.map((i) => data.towns[i]),
            townLengthsM: a.via?.map(([i, v]) => [data.towns[i], v]),
          },
        });
        if (footprints)
          for (const { g, ...p } of footprints)
            features.push({
              type: 'Feature',
              geometry: g,
              properties: { ...p, site: a.id, kind: 'outline' },
            });
      }
      download(
        name + '.geojson',
        JSON.stringify({
          type: 'FeatureCollection',
          attribution,
          sources: [
            urlBTA,
            urlTown,
            urlDFA + '45',
            urlDFA + '46',
            deskData.demand?.url,
            data.gurl,
            'https://www.openstreetmap.org/copyright',
          ],
          features,
        }),
        'application/geo+json',
      );
      return;
    }
    const pts = fmt4 === 'points';
    const head = pts
      ? [
          'Subestación',
          'Código i-DE',
          'Municipio i-DE',
          'Punto',
          'ID punto',
          'kV',
          'Demanda firme disponible MW',
          'Demanda ocupada MW',
          'Admitida pendiente MW',
          'Reserva demanda',
          'Demanda 0*',
          'Pos. ocupadas demanda',
          'Pos. libres demanda',
          'Generación disponible MW',
          'Generación ocupada MW',
          'Pendiente FV MW',
          'Pendiente eólica MW',
          'Pendiente otras MW',
          'Reserva generación',
          'Afección RdT',
          'SCC',
          'Generación 0*',
          'Pos. ocupadas generación',
          'Pos. libres generación',
          'Fecha',
          'Demanda URL',
          'Generación URL',
        ]
      : [
          'ID',
          'Clase',
          'Nombre',
          'Tensión kV',
          'Municipios',
          'Recorrido en Álava m',
          'Operador OSM',
          'Circuitos OSM',
          'Cables OSM',
          'Hz OSM',
          'Puntos i-DE',
          'Fuente',
          'Trazabilidad',
        ];
    const values = pts
      ? list.flatMap(
          (a) =>
            a.ide?.points
              .filter((p) => sel || pointMatch(p))
              .map((p) => {
                const g = p.gen;
                return [
                  a.name,
                  a.ide.id,
                  a.ide.municipality,
                  p.name,
                  p.id,
                  p.kv,
                  p.availableMW,
                  p.occupiedMW,
                  p.pendingMW,
                  p.reserved,
                  p.zeroStar,
                  p.usedPositions,
                  p.freePositions,
                  g?.availableMW,
                  g?.occupiedMW,
                  g?.pendingSolarMW,
                  g?.pendingWindMW,
                  g?.pendingOtherMW,
                  g?.reserved,
                  g?.rdt,
                  g?.scc,
                  g?.zeroStar,
                  g?.usedPositions,
                  g?.freePositions,
                  deskData.demand.date,
                  deskData.demand.url,
                  g ? data.gurl : '',
                ];
              }) || [],
        )
      : list.map((a) => [
          a.id,
          kindText(a.kind),
          title(a),
          a.kv.join(' / '),
          a.towns.map((i) => data.towns[i]).join(' | '),
          a.len,
          a.osm?.operator,
          a.osm?.circuits,
          a.osm?.cables,
          a.osm?.frequency,
          a.ide?.points.length,
          a.src?.map(sourceName).join(' · ') || sourceName(a.kind),
          attribution,
        ]);
    const str = [head, ...values]
      .map((line) =>
        line
          .map(
            (v) =>
              '"' +
              (typeof v === 'number'
                ? String(v).replace('.', ',')
                : String(v ?? '')
                    .replace(/^([=+@-])/, "'$1")
                    .replaceAll('"', '""')) +
              '"',
          )
          .join(';'),
      )
      .join('\r\n');
    download(
      name + (pts ? '-iDE' : '') + '.csv',
      '\uFEFF' + str,
      'text/csv;charset=utf-8',
    );
  }
  async function share() {
    const u = new URL(location.href);
    u.search = '';
    u.hash = '';
    const args = {
      red: 1,
      lang: eu ? 'eu' : 'es',
      elemento: sel?.id,
      modo: sel?.ide ? mode : undefined,
      kind: net.kind,
      src: net.src,
      busca: net.q,
      plot: livePlot()?.code,
      mun: data.towns[net.town],
      kv: net.kv,
      cap: net.cap,
      box: net.view?.toBBoxString(),
    };
    for (const [k, v] of Object.entries(args))
      if (v != null && v !== '') u.searchParams.set(k, v);
    try {
      await navigator.clipboard.writeText(u.href);
      notice(t('Enlace copiado', 'Esteka kopiatuta'));
    } catch {
      modal(
        t('Copiar enlace', 'Kopiatu esteka'),
        '<input readonly value="' + esc(u.href) + '">',
      );
    }
  }
  function back() {
    if (cursor) {
      cursor.remove();
      cursor = null;
    }
    zoomTown = '';
    if (history.length) {
      const prev = history.pop();
      sel = byId[prev.id];
      mode = prev.mode;
      renderPanel(true);
      $('#results').scrollTop = prev.top;
    } else if (sel) {
      sel = null;
      mode = 'load';
      renderPanel(true);
    } else if (livePlot()) {
      const a = livePlot();
      tab = 'all';
      render(false);
      openDetail(a.code);
      if (net.fromStudy) refresh3(a.code, 'nets');
    } else {
      tab = 'all';
      mapMode(false);
      render();
    }
  }
  async function action(op) {
    const [k, v] = op.split(':');
    if (!k) {
      if (active()) {
        document.body.classList.remove('full');
        mapMode(false);
        return;
      }
      return start();
    }
    if (k === 'section') {
      if (
        v === 'sources' &&
        (tight() || document.body.classList.contains('full'))
      ) {
        document.body.classList.remove('full');
        mapMode(false);
      }
      return section(v);
    }
    if (k === 'layer' && showingDesk()) {
      desk.toggle(v);
      layersPanel();
      return;
    }
    if (k === 'inspect') {
      if (!active())
        return start(new URLSearchParams({ vista: 'home', id: v }));
      await section('home');
      if (showingDesk()) desk.open(v);
      return;
    }
    if (k === 'around') return start(null, get(v), !!$('#modal').open);
    if (k === 'info') return info();
    if (k === 'asset') {
      openDetail(v);
      return;
    }
    if (k === 'back') return analytics ? section('network') : back();
    if (k === 'retry')
      return analytics ? section(retryPage, retryParams) : start();
    if (!active() || !data || loading) return;
    if (k === 'export') return exportGrid(v);
    if (k === 'terrain' && sel?.profile)
      return gridRelief(sel, c(sel), codename(sel), displayKv(sel));
    if (k === 'share') return share();
    if (k === 'mode') {
      mode = v;
      $('#grPower').innerHTML = pointTable(sel);
      return;
    }
    if (k === 'open') return selectRecord(byId[v]);
    if (k === 'fit' || k === 'part') {
      zoomTown = k === 'part' ? v : '';
      if (cursor && k === 'part') {
        cursor.remove();
        cursor = null;
      }
      mapMode(true);
      fit();
      drawMap();
      $$('.grPath button').forEach((el) =>
        el.classList.toggle(
          'chosen',
          el.dataset.act === 'grid:part:' + zoomTown,
        ),
      );
      return;
    }
    if (k === 'more') {
      scroll = $('#results').scrollTop;
      limit += 50;
      listPanel(true);
      return;
    }
    clearTimeout(timer);
    if (cursor) {
      cursor.remove();
      cursor = null;
    }
    zoomTown = '';
    sel = null;
    history = [];
    net.plot = null;
    net.view = null;
    if (k === 'kind') {
      net.kind = v;
      net.cap = '';
      net.kv = '';
      if (v === 's' || v === 'all') net.src = 'h';
    }
    if (k === 'reset' || k === 'resetAll')
      net = { ...fresh(), kind: k === 'resetAll' ? 'all' : net.kind };
    if (k === 'legend') {
      if (v === 'other' && net.src === 'o') {
        net.kind = 'h';
        net.kv = '';
        net.cap = '';
      } else {
        const kk = v === 'unknown' ? 'nd' : v === 'other' ? '' : v;
        net.kv = net.kv === kk ? '' : kk;
        net.kind = 'all';
        net.cap = '';
      }
    }
    if (k === 'viewport') {
      net.view = map.getBounds();
      showSearch = false;
      mapMode(false);
    }
    await refresh(k === 'reset' || k === 'resetAll');
  }
  return {
    active,
    mapLayers,
    async forEnergy() {
      await ensure('h');
      if (!around) await loadNear();
      return { around, byId };
    },
    pdf,
    render: renderPanel,
    loadNear,
    setListings: (raw) => {
      listings = raw;
    },
    near,
    start,
    draw,
    fit,
    legend,
    clear,
    mobile,
    focused: () => analytics || Boolean(sel || net.plot),
    action,
  };
})();

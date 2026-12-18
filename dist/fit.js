'use strict';
// Local WGS84 lengths (x east, y south). Track the PNOA image in Web Mercator.
const rad = Math.PI / 180;
function metricPlan(a) {
  const lat = a.center.lat * rad,
    cs = Math.cos(lat),
    e2 = 0.00669437999014,
    q = 1 - e2 * Math.sin(lat) ** 2,
    sx = cs / Math.sqrt(q),
    sy = (cs * (1 - e2)) / Math.pow(q, 1.5);
  const merc = (x, y) => [
    6378137 * x * rad,
    6378137 * Math.asinh(Math.tan(y * rad)),
  ];
  const [ox, oy] = merc(a.center.lng, a.center.lat);
  const polys = (
    a.geom.type === 'Polygon' ? [a.geom.coordinates] : a.geom.coordinates
  ).map((poly) =>
    poly.map((ring) =>
      ring.map(([x, y]) => {
        const [mx, my] = merc(x, y);
        return [(mx - ox) * sx, (oy - my) * sy];
      }),
    ),
  );
  const all = polys.flat(2);
  let lx = Infinity,
    ly = Infinity,
    hx = -Infinity,
    hy = -Infinity;
  for (const [x, y] of all) {
    lx = Math.min(x, lx);
    hx = Math.max(x, hx);
    ly = Math.min(y, ly);
    hy = Math.max(y, hy);
  }
  const size = Math.max(hx - lx, hy - ly) * 1.44;
  let photo = null;
  if (a.thumb) {
    const [id, cx, cy, side] = a.thumb;
    photo = {
      id,
      x: (cx - ox - side / 2) * sx,
      y: (oy - cy - side / 2) * sy,
      w: side * sx,
      h: side * sy,
    };
  }
  return { polys, size, photo, projection: { sx, sy, ox, oy } };
}
function rotatePoint([x, y], deg) {
  const t = deg * rad,
    c = Math.cos(t),
    s = Math.sin(t);
  return [x * c - y * s, y * c + x * s];
}
function inRing(x, y, r) {
  let hit = false;
  for (let i = 1; i < r.length; i++) {
    const [a, b] = r[i - 1],
      [c, d] = r[i];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}
// A polygon edge crossing the open rectangle disqualifies the placement.
// This also excludes concave intrusions and holes entirely within the footprint.
function edgeInRect(a, b, c, d, w, h) {
  if (
    Math.min(a, c) >= w ||
    Math.max(a, c) <= -w ||
    Math.min(b, d) >= h ||
    Math.max(b, d) <= -h
  )
    return false;
  const dx = c - a,
    dy = d - b;
  if (!dx || !dy) return true;
  const u = (-w - a) / dx,
    v = (w - a) / dx,
    p = (-h - b) / dy,
    q = (h - b) / dy;
  return (
    Math.max(0, Math.min(u, v), Math.min(p, q)) <
    Math.min(1, Math.max(u, v), Math.max(p, q))
  );
}
function containsFoot(poly, x, y, w, h) {
  if (!inRing(x, y, poly[0])) return false;
  for (const ring of poly) {
    if (ring !== poly[0] && inRing(x, y, ring)) return false;
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = ring[i - 1],
        [c, d] = ring[i];
      if (edgeInRect(a - x, b - y, c - x, d - y, w - 1e-6, h - 1e-6))
        return false;
    }
  }
  return true;
}
function geometryFits(plan, v, margin = v.m) {
  const [x, y] = rotatePoint([v.x, v.y], -v.angle);
  return plan.polys.some((poly) =>
    containsFoot(
      poly.map((r) => r.map((p) => rotatePoint(p, -v.angle))),
      x,
      y,
      v.w / 2 + margin,
      v.l / 2 + margin,
    ),
  );
}
function candidate(plan, v, quick = false) {
  const w = v.w / 2 + v.m,
    h = v.l / 2 + v.m;
  for (const poly of plan.polys) {
    const edges = poly[0]
      .slice(1)
      .map(([x, y], i) => {
        const [a, b] = poly[0][i];
        return [Math.hypot(x - a, y - b), Math.atan2(y - b, x - a) / rad];
      })
      .sort((a, b) => b[0] - a[0]);
    const mod = (t) => Math.round(((t + 360) % 180) * 10) / 10;
    const arr = edges
      .slice(0, quick ? 5 : 12)
      .flatMap(([, a]) => (v.w > v.l ? [a, a + 90] : [a + 90, a]));
    const angles = new Set(
      [
        ...arr,
        ...Array.from(
          { length: quick ? 12 : 36 },
          (_, i) => i * (quick ? 15 : 5),
        ),
      ].map(mod),
    );
    for (const angle of angles) {
      const rotated = poly.map((r) => r.map((p) => rotatePoint(p, -angle)));
      let xl = Infinity,
        xh = -Infinity,
        yl = Infinity,
        yh = -Infinity;
      for (const [x, y] of rotated[0]) {
        xl = Math.min(xl, x);
        xh = Math.max(xh, x);
        yl = Math.min(yl, y);
        yh = Math.max(yh, y);
      }
      const dw = (xh - xl) / 2 - w,
        dh = (yh - yl) / 2 - h;
      if (dw < 0 || dh < 0) continue;
      const steps = quick
        ? [0, -0.5, 0.5, -0.95, 0.95]
        : [0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75, -0.98, 0.98, -1, 1];
      for (const dy of steps)
        for (const dx of steps) {
          const xc = (xl + xh) / 2 + dw * dx,
            yc = (yl + yh) / 2 + dh * dy;
          if (containsFoot(rotated, xc, yc, w, h)) {
            const [x, y] = rotatePoint([xc, yc], angle);
            return { ...v, x, y, angle };
          }
        }
    }
  }
  return null;
}
function fitDrawing(plan, v, mode, ok) {
  const vol = mode === '3d',
    s = plan.size,
    ph = plan.photo,
    c = vol ? 0.66 : 1,
    d = vol ? Math.sqrt(1 - c * c) : 0;
  const units = s / 460;
  const ground = ([x, y], z = 0) => [x, y * c - z * d];
  const pt = (x, y, z = 0) => {
    const [u, w] = rotatePoint([x, y], v.angle);
    return ground([v.x + u, v.y + w], z);
  };
  const col = ok ? '#30e4ad' : '#ffaf56',
    outline = ok ? '#013c32' : '#692d08';
  const poly = (ps, fill, stroke = outline, sw = 1) =>
    `<polygon points="${ps.map((p) => p.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw * units}" stroke-linejoin="round"/>`;
  const path = plan.polys
    .map(
      (rings) =>
        `<path d="${rings.map((r) => 'M' + r.map((p) => p.join(',')).join(' L') + ' Z').join(' ')}" fill="#33dd9028" fill-rule="evenodd" stroke="white" stroke-width="${units * 2.7}"/>`,
    )
    .join('');
  const a = v.w / 2,
    b = v.l / 2,
    z = v.h;
  const base = [
    [-a, -b],
    [a, -b],
    [a, b],
    [-a, b],
  ];
  let model = '';
  if (vol) {
    model += poly(
      base.map(([x, y]) => {
        const [u, vv] = pt(x, y);
        return [u + z * 0.55, vv + z * 0.34];
      }),
      '#0a1d2680',
      'none',
    );
    for (let i = 0; i < 4; i++) {
      const [x, y] = base[i],
        [u, w] = base[(i + 1) % 4];
      if (pt(x, y)[0] <= pt(u, w)[0]) continue;
      const wall = (from, to, bottom, top, fill, stroke = 'none') => {
        const p = (r, h) => pt(x + (u - x) * r, y + (w - y) * r, h);
        return poly(
          [p(from, bottom), p(to, bottom), p(to, top), p(from, top)],
          fill,
          stroke,
          0.55,
        );
      };
      model += wall(0, 1, 0, z, i % 2 ? '#9caeae' : '#ced7d6', '#233c3f');
      const bays = Math.min(
        35,
        Math.max(1, Math.floor(Math.hypot(x - u, y - w) / 8)),
      );
      for (let j = 0; j < bays; j++) {
        model += wall(
          (j + 0.085) / bays,
          (j + 0.915) / bays,
          z * 0.67,
          z * 0.86,
          '#42606b',
        );
        model += wall(j / bays, (j + 0.035) / bays, 0, z, '#ffffff90');
        if (i % 2 === 0 && j % 2 === 0)
          model += wall(
            (j + 0.22) / bays,
            (j + 0.72) / bays,
            0,
            z * 0.54,
            '#48605f',
            '#e3efef',
          );
      }
    }
  }
  model += poly(
    base.map(([x, y]) => pt(x, y, z)),
    vol ? '#e1e9e9' : ok ? '#095f50e8' : '#883d12e8',
    col,
    2.4,
  );
  if (vol) {
    for (let i = 1; i <= 5; i++) {
      const x = -a + (i * 2 * a) / 6;
      model += poly(
        [
          pt(x - a / 25, -b * 0.92, z),
          pt(x + a / 25, -b * 0.92, z),
          pt(x + a / 25, b * 0.92, z),
          pt(x - a / 25, b * 0.92, z),
        ],
        '#acc1ca',
        '#f5fbfb',
        0.8,
      );
    }
  }
  const minor = `<rect x="${-a - v.m}" y="${-b - v.m}" width="${v.w + 2 * v.m}" height="${v.l + 2 * v.m}" transform="translate(${v.x} ${v.y}) rotate(${v.angle})" fill="none" stroke="${col}" stroke-dasharray="${units * 6} ${units * 4}" stroke-width="${units * 1.8}"/>`;

  const labelAngle = v.angle + (v.l > v.w ? 90 : 0);
  const cap = Math.min(s * 0.033, Math.min(a, b) * 0.65, Math.max(a, b) * 0.32);
  const text =
    vol || cap / units < 8
      ? ''
      : `<text transform="translate(${v.x} ${v.y}) rotate(${((labelAngle + 90) % 180) - 90})" text-anchor="middle" fill="white" font-size="${cap}" font-weight="680" dy=".35em">${fmt(v.w)} × ${fmt(v.l)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-s / 2} ${-s * 0.5} ${s} ${s}" aria-hidden="true">
 <g transform="scale(1 ${c})">${ph ? `<image href="thumb/${ph.id}.webp" x="${ph.x}" y="${ph.y}" width="${ph.w}" height="${ph.h}" preserveAspectRatio="none"/>` : ''}
 ${path}${v.m ? minor : ''}</g>${model}${text}</svg>`;
}

let trial = null;
function beginFit(placement = null) {
  const a = selected;
  if (a?.type !== 0 || !a.geom) return;
  const plan = metricPlan(a);
  const defaults = { w: 30, l: 50, h: 9, m: 3, angle: 0, x: 0, y: 0 };
  const init = placement || trial?.v || defaults;
  const proposed = placement || candidate(plan, init);
  trial = { a, plan, v: proposed || { ...init, x: 0, y: 0 }, mode: 'plan' };
  const v = trial.v;
  const input = (key, name, min, max) =>
    `<label>${name}<span><input id="ft-${key}" type="number" step="any" inputmode="decimal" min="${min}" max="${max}" required value="${v[key]}"/>m</span></label>`;
  modal(
    t('Simular una nave', 'Simulatu industria-nabea') + ' · ' + esc(a.ref),
    `<div class="fit-wrap"><div class="fit-picture">
 <div class="fit-switch"><button id="modePlan" aria-pressed="true">${t('Planta', 'Oinplanoa')}</button><button id="mode3d" aria-pressed="false">${icon('box', 16)}3D</button></div>
 <div id="floor" role="application" aria-label="${t('Plano de la nave. Usa las flechas para moverla.', 'Nabearen planoa. Erabili geziak mugitzeko.')}" tabindex="0"></div>
 <div class="north">↑ N</div>
 <span class="fit-credit">GeoAraba${plan.photo ? ' · IGN / PNOA' : ''}</span>
 <div id="fit-tip"></div></div>
 <div class="fit-form">
 <div class="fit-loc"><span>${esc(a.title)} · ${area(a.area)}</span><button class="txt" id="shareFit">${icon('share-2', 14)}${t('Compartir', 'Partekatu')}</button></div>
 <input id="fit-url" aria-label="${t('Enlace', 'Esteka')}" readonly hidden>
 <div id="fit-status" aria-live="polite"></div>
 <div class="fit-inputs">${input('w', t('Ancho', 'Zabalera'), 1, 1000)}${input('l', t('Largo', 'Luzera'), 1, 1000)}${input('h', t('Altura', 'Altuera'), 1, 100)}${input('m', t('Margen por lado', 'Tartea aldeko'), 0, 100)}</div>
 <label class="turn"><span>${t('Giro', 'Biraketa')} <strong id="degrees"></strong></span><input id="angle" aria-label="${t('Giro', 'Biraketa')}" type="range" min="0" max="180" step=".1" value="${v.angle}"></label>
 <button class="secondary" id="autoFit">${icon('scan', 16)}${t('Ajustar posición y giro', 'Doitu kokapena eta bira')}</button>
 <button class="primary" id="matchFit">${icon('search', 16)}${t('Buscar otras parcelas', 'Bilatu beste lursail batzuk')}</button>
 <button id="toStudy" type="button" class="txt" data-act="ds:fromFit">${icon('truck')} ${t('Usar en mi proyecto y probar acceso', 'Erabili nire proiektuan eta probatu sarbidea')}</button>
 <p class="fit-note">${t('Simulación geométrica. El margen lo eliges tú. Verifica retranqueos, alturas, usos y accesos con el ayuntamiento.', 'Simulazio geometrikoa. Zuk hautatzen duzu tartea. Egiaztatu atzeraemanguneak, altuerak, erabilerak eta sarbideak udalean.')}</p>
 </div></div>`,
    'fit',
  );
  const floor = $('#floor');
  const redraw = (message = '') => {
    $('#fit-url').hidden = true;
    $('#shareFit').innerHTML =
      icon('share-2', 14) + t('Compartir', 'Partekatu');
    const fit = geometryFits(plan, v),
      inside = fit || geometryFits(plan, v, 0);
    const state =
      message ||
      (fit
        ? t(
            'Encaja con el margen elegido',
            'Aukeratutako tartearekin sartzen da',
          )
        : inside
          ? t('Falta espacio para el margen', 'Ez dago tarterako lekurik')
          : t('La nave sale de la parcela', 'Nabea lursailetik ateratzen da'));
    $('#fit-status').className = fit ? 'yes' : 'no';
    $('#fit-status').innerHTML =
      `<strong>${icon(fit ? 'check' : 'info', 17)}${state}</strong><small>${area(v.w * v.l)}${a.area ? ' · ' + fmt(Math.round((1000 * v.w * v.l) / a.area) / 10) + ' % ' + t('de ocupación', 'okupazioa') : ''}</small>`;
    $('#degrees').textContent = fmt(v.angle) + '°';
    $('#angle').value = v.angle;
    $('#toStudy').disabled = !fit;
    floor.innerHTML = fitDrawing(plan, v, trial.mode, fit);
    $('#fit-tip').textContent =
      trial.mode === 'plan'
        ? t(
            'Toca o arrastra para mover la nave',
            'Sakatu edo arrastatu nabea mugitzeko',
          )
        : t(
            'Vista de volumen · vuelve a Planta para mover',
            'Bolumenaren ikuspegia · joan oinplanora mugitzeko',
          );
  };
  const toggle = (mode) => {
    trial.mode = mode;
    $('#mode3d').setAttribute('aria-pressed', mode === '3d');
    $('#modePlan').setAttribute('aria-pressed', mode === 'plan');
    floor.classList.toggle('volume', mode === '3d');
    redraw();
  };
  $('#mode3d').onclick = () => toggle('3d');
  $('#modePlan').onclick = () => toggle('plan');
  const inputs = $$('.fit-inputs input');
  const validate = () => {
    const valid = inputs.every((el) => el.validity.valid);
    $('#autoFit').disabled =
      $('#matchFit').disabled =
      $('#shareFit').disabled =
        !valid;
    if (!valid) {
      $('#toStudy').disabled = true;
      $('#fit-status').className = 'no';
      $('#fit-status').textContent = t(
        'Revisa las medidas en metros.',
        'Berrikusi neurriak metrotan.',
      );
      return false;
    }
    for (const key of ['w', 'l', 'm', 'h']) v[key] = +$('#ft-' + key).value;
    return true;
  };
  inputs.forEach(
    (el) =>
      (el.oninput = () => {
        if (validate()) redraw();
      }),
  );
  $('#angle').oninput = (e) => {
    if (validate()) {
      v.angle = +e.target.value;
      redraw();
    }
  };
  let drag = false;
  const moveTo = (e) => {
    if (trial.mode !== 'plan' || !validate()) return;
    const r = floor.getBoundingClientRect();
    v.x = ((e.clientX - r.left) / r.width - 0.5) * plan.size;
    v.y = ((e.clientY - r.top) / r.height - 0.5) * plan.size;
    redraw();
  };
  floor.onpointerdown = (e) => {
    if (trial.mode !== 'plan') return;
    drag = true;
    floor.setPointerCapture(e.pointerId);
    moveTo(e);
  };
  floor.onpointermove = (e) => {
    if (drag) moveTo(e);
  };
  floor.onpointercancel =
    floor.onlostpointercapture =
    floor.onpointerup =
      () => {
        drag = false;
      };
  floor.onkeydown = (e) => {
    const dir = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[e.key];
    if (!dir || trial.mode !== 'plan' || !validate()) return;
    e.preventDefault();
    const step = e.shiftKey ? 5 : 0.5;
    v.x += dir[0] * step;
    v.y += dir[1] * step;
    redraw();
  };
  $('#autoFit').onclick = () => {
    if (!validate()) return;
    const match = candidate(plan, v);
    if (match) {
      Object.assign(v, match);
      redraw();
    } else
      redraw(
        geometryFits(plan, v)
          ? ''
          : t(
              'No se encontró un ajuste automático',
              'Ez da doikuntza automatikorik aurkitu',
            ),
      );
  };
  $('#matchFit').onclick = () => {
    if (validate()) matchFit();
  };
  $('#shareFit').onclick = async () => {
    if (!validate()) return;
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('ref', a.code);
    url.searchParams.set('lang', eu ? 'eu' : 'es');
    url.searchParams.set(
      'fit',
      [v.w, v.l, v.h, v.m, v.angle, v.x, v.y, trial.mode === '3d' ? 1 : 0].join(
        ',',
      ),
    );
    const el = $('#shareFit'),
      field = $('#fit-url');
    try {
      await navigator.clipboard.writeText(url.href);
      el.innerHTML = icon('check', 14) + t('Copiado', 'Kopiatuta');
    } catch {
      field.hidden = false;
      field.value = url.href;
      field.focus();
      field.select();
    }
  };
  redraw();
}
function matchFit() {
  const { a, v } = trial;
  const rows = [];
  for (const b of assets) {
    if (b === a || b.type !== 0 || !b.geom || b.code === a.code) continue;
    const placement = candidate(metricPlan(b), v, true);
    if (placement) rows.push({ b, placement });
  }
  rows.sort((a, b) => (a.b.area || Infinity) - (b.b.area || Infinity));
  const html = `<p>${fmt(v.w)} × ${fmt(v.l)} m · ${area(v.w * v.l)} · ${t('Margen', 'Tartea')} ${fmt(v.m)} m</p>
 <p class="muted">${t('Encajes encontrados en todo el inventario, de menor a mayor superficie. La búsqueda prueba varias posiciones y giros y puede omitir soluciones. Confirma la normativa de cada parcela.', 'Inbentario osoan aurkitutako aukerak, txikienetik handienera. Bilaketak hainbat kokapen eta bira probatzen ditu eta baliteke aukera batzuk ez aurkitzea. Egiaztatu lursail bakoitzeko araudia.')}</p>
 ${rows.length ? `<div class="match-filter"><input type="search" id="matchQ" aria-label="${t('Filtrar parcelas', 'Iragazi lursailak')}" placeholder="${t('Municipio, polígono o referencia', 'Udalerria, industrialdea edo erreferentzia')}"><output id="matchCount">${rows.length}</output></div>` + rows.map(({ b }, i) => `<button class="nearest" data-match="${i}">${thumbnail(b)}<span>${esc(b.title)} · ${esc(b.ref)}<small>${esc(town(b.city))} · ${area(b.area)}</small></span>${icon('chevron-right', 17)}</button>`).join('') : `<div class="empty">${t('Prueba a reducir la planta o el margen.', 'Saiatu oinplanoa edo tartea txikitzen.')}</div>`}`;
  modal(
    t('Otras parcelas con encaje', 'Beste lursail egoki batzuk') +
      ' · ' +
      rows.length,
    html,
    'matches',
    `<button class="txt" id="returnFit">${icon('chevron-left', 16)}${t('Volver a la simulación', 'Itzuli simulaziora')}</button>`,
  );
  $('#returnFit').onclick = () => beginFit(v);
  if ($('#matchQ'))
    $('#matchQ').oninput = (e) => {
      const words = norm(e.target.value).split(' ');
      let count = 0;
      $$('[data-match]').forEach((el) => {
        el.hidden = !words.every((word) =>
          rows[+el.dataset.match].b.search.includes(word),
        );
        if (!el.hidden) count++;
      });
      $('#matchCount').textContent = count + ' / ' + rows.length;
    };
  $$('[data-match]').forEach(
    (el) =>
      (el.onclick = () => {
        const { b, placement } = rows[+el.dataset.match];
        openDetail(b.code);
        beginFit(placement);
      }),
  );
}

function readFit(raw) {
  const fields = raw.split(',');
  if (
    fields.length !== 8 ||
    fields.some((v) => !v.trim() || !Number.isFinite(Number(v)))
  )
    return;
  const [w, l, h, m, angle, x, y, volume] = fields.map(Number);
  const size = metricPlan(selected).size;
  if (
    w < 1 ||
    w > 1000 ||
    l < 1 ||
    l > 1000 ||
    h < 1 ||
    h > 100 ||
    m < 0 ||
    m > 100 ||
    angle < 0 ||
    angle > 180 ||
    Math.max(Math.abs(x), Math.abs(y)) > size * 2 ||
    ![0, 1].includes(volume)
  )
    return;
  beginFit({ w, l, h, m, angle, x, y });
  if (volume) $('#mode3d').click();
}

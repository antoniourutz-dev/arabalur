'use strict';
// A regional terrain model, derived from the same geoEuskadi coverage as the profiles.
// Orthographic projection and depth buffer run locally without a GPU, map API or token.
let terrainMesh;
async function gridRelief(a, color, name, kv) {
  const text = t('Recorrido en 3D', 'Ibilbidea 3Dn');
  const path = a.profile.flatMap(([l, p]) => p);
  const heights = path.map((p) => p[2]).filter((x) => x != null);
  const len = (m) =>
    m >= 1000 ? fmt(m / 1000) + ' km' : fmt(Math.round(m)) + ' m';
  modal(
    text,
    `<div class="meshHead"><b>${esc(name)}</b><span style="color:${color}">${esc(kv)}</span><span>${len(a.len)} · ${fmt(Math.min(...heights))}–${fmt(Math.max(...heights))} m</span></div>
 <div class="meshStage"><canvas id="mesh3" tabindex="0" role="img" aria-label="${esc(name)} · ${t('Gira e inclina el relieve con las flechas', 'Biratu eta makurtu erliebea geziekin')}"></canvas><div id="meshHint" role="status">${t('Cargando relieve…', 'Erliebea kargatzen…')}</div><output id="meshRead"></output></div>
 <div class="meshTrack"><label for="meshRange">${t('Recorrido', 'Ibilbidea')}</label><input id="meshRange" type="range" min="0" max="1000" value="500" step="1" style="accent-color:${color}"></div>
 <div class="meshButtons"><label>${t('Escala vertical', 'Eskala bertikala')} <select id="meshZ"><option>1</option><option>2</option><option>4</option><option>8</option></select> ×</label>
 <button type="button" class="secondary" id="meshReset">${icon('rotate-ccw', 16)}${t('Restablecer', 'Berrezarri')}</button></div>
 <p class="meshNote">${t('Arrastra o usa las flechas para girar e inclinar. La línea se superpone al suelo y permanece visible. No representa la altura de los cables. Solo se dibujan los tramos en Álava.', 'Arrastatu edo erabili geziak biratzeko eta makurtzeko. Linea lur gainean marraztu da, beti ikusgai. Ez du kableen altuera adierazten. Arabako zatiak baino ez dira ageri.')} geoEuskadi · MDT 25 m · ${t('malla de unos 160 m', '160 m inguruko sarea')}.</p>`,
    'gridTerrain',
  );
  const canvas = $('#mesh3'),
    ctx = canvas.getContext('2d'),
    dialog = $('#modal');
  const width = 584,
    height = 556;
  try {
    if (!terrainMesh) {
      const res = await fetch('geo/grid-dem.bin');
      if (!res.ok) throw Error(res.status);
      const mesh = new Int16Array(await res.arrayBuffer());
      if (mesh.length !== width * height) throw Error('MDT');
      terrainMesh = mesh;
    }
  } catch (e) {
    if (canvas.isConnected)
      $('#meshHint').textContent = t(
        'No se pudo cargar el relieve. Consulta el perfil en la ficha.',
        'Ezin izan da erliebea kargatu. Ikusi fitxako profila.',
      );
    return;
  }
  if (!canvas.isConnected || !dialog.open) return;
  $('#meshHint').hidden = true;
  const Z = terrainMesh,
    sl = $('#meshRange'),
    scaleZ = $('#meshZ'),
    out = $('#meshRead');
  const grid = ([lon, lat, z]) => [
    (lon + 3.34) / 0.002,
    (43.27 - lat) / 0.00146,
    z,
  ];
  const parts = a.profile.map(([l, p]) => [l, p.map(grid)]);
  const pts = parts.flatMap((p) => p[1]),
    xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  const size = Math.max(x1 - x0, y1 - y0),
    pad = Math.max(9, Math.ceil(size * 0.15));
  const loX = Math.max(0, Math.floor(x0) - pad),
    loY = Math.max(0, Math.floor(y0) - pad);
  const hiX = Math.min(width - 1, Math.ceil(x1) + pad),
    hiY = Math.min(height - 1, Math.ceil(y1) + pad);
  const w = hiX - loX + 1,
    h = hiY - loY + 1,
    n = w * h;
  const X = new Float32Array(n),
    Y = new Float32Array(n),
    D = new Float32Array(n),
    shade = new Uint32Array(n),
    z = new Float32Array(n);
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2;
  // Slope shading follows the real grid regardless of the exaggeration switch.
  for (let i = 0; i < n; i++) {
    const j = (loY + Math.floor(i / w)) * width + loX + (i % w),
      v = Z[j];
    if (!v) continue;
    z[i] = v;
    const dx = ((Z[j + 1] || v) - (Z[j - 1] || v)) / 324,
      dy = ((Z[j + width] || v) - (Z[j - width] || v)) / 324;
    const light = 0.88 + (0.45 * (dx + dy)) / Math.hypot(0.36, dx, dy);
    const f = Math.min(1, Math.max(0, (v - 350) / 780));
    const rgb = (k) => Math.min(255, Math.round(k * light));
    shade[i] =
      (255 << 24) |
      (rgb(145 + 32 * f) << 16) |
      (rgb(193 + 24 * f) << 8) |
      rgb(117 + 121 * f);
  }
  const vx = pts.at(-1)[0] - pts[0][0],
    vy = pts.at(-1)[1] - pts[0][1];
  const angle0 = -Math.atan2(vy, vx) - 0.18;
  const normal = size < 24 ? 1 : size < 65 ? 2 : size < 145 ? 4 : 8;
  let angle = angle0,
    tilt = 0.72,
    raf = 0,
    base,
    position,
    pixel,
    drag;
  scaleZ.value = String(normal);
  function update() {
    let dist = (sl.value * a.len) / 1000,
      current;
    for (const [l, p] of parts) {
      current =
        p[
          Math.max(
            0,
            Math.min(p.length - 1, Math.round((dist / l) * (p.length - 1))),
          )
        ];
      if (dist <= l) break;
      dist -= l;
    }
    const [px, py] = position(current);
    ctx.putImageData(base, 0, 0);
    const b = pixel;
    ctx.save();
    ctx.translate(px, py);
    ctx.beginPath();
    ctx.arc(0, 0, 6 * b, 0, Math.PI * 2);
    ctx.fillStyle = '#102e29';
    ctx.fill();
    ctx.lineWidth = 2 * b;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.restore();
    out.textContent =
      len((sl.value * a.len) / 1000) +
      '  ·  ' +
      (current[2] == null ? '—' : fmt(current[2]) + ' m');
  }
  function draw() {
    raf = 0;
    if (!canvas.isConnected || !dialog.open) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pixel = Math.min(devicePixelRatio || 1, drag ? 1 : 1.75);
    const W = (canvas.width = Math.round(rect.width * pixel)),
      H = (canvas.height = Math.round(rect.height * pixel));
    const ca = Math.cos(angle),
      sa = Math.sin(angle),
      ct = Math.cos(tilt),
      st = Math.sin(tilt),
      ez = +scaleZ.value / 162;
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity;
    function project(x, y, v) {
      x -= cx;
      y -= cy;
      const y2 = x * sa + y * ca;
      return [x * ca - y * sa, y2 * st - v * ez * ct, y2 * ct + v * ez * st];
    }
    function include(x, y) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
    for (let i = 0; i < n; i++)
      if (z[i]) {
        const [x, y, d] = project(loX + (i % w), loY + Math.floor(i / w), z[i]);
        X[i] = x;
        Y[i] = y;
        D[i] = d;
        include(x, y);
      }
    for (const p of pts) include(...project(...p));
    const unit = Math.min(
      (W * 0.93) / (right - left),
      (H * 0.84) / (bottom - top),
    );
    const ox = W / 2 - ((right + left) * unit) / 2,
      oy = H / 2 - ((bottom + top) * unit) / 2;
    position = (p) => {
      const [x, y] = project(...p);
      return [ox + x * unit, oy + y * unit];
    };
    for (let i = 0; i < n; i++) {
      X[i] = ox + X[i] * unit;
      Y[i] = oy + Y[i] * unit;
    }
    const image = ctx.createImageData(W, H),
      pix = new Uint32Array(image.data.buffer),
      depth = new Float32Array(W * H).fill(-Infinity);
    function triangle(i, j, k) {
      if (!z[i] || !z[j] || !z[k]) return;
      const x = X[i],
        y = Y[i],
        xj = X[j],
        yj = Y[j],
        xk = X[k],
        yk = Y[k];
      const ax = xj - x,
        ay = yj - y,
        bx = xk - x,
        by = yk - y,
        det = ax * by - bx * ay;
      if (Math.abs(det) < 0.00001) return;
      const minX = Math.ceil(Math.min(x, xj, xk)),
        maxX = Math.floor(Math.max(x, xj, xk)),
        minY = Math.ceil(Math.min(y, yj, yk)),
        maxY = Math.floor(Math.max(y, yj, yk));
      const paint = shade[i],
        di = D[i],
        dj = D[j] - di,
        dk = D[k] - di;
      for (let r = minY; r <= maxY; r++) {
        for (let q = minX; q <= maxX; q++) {
          const u = ((q - x) * by - (r - y) * bx) / det,
            v = ((r - y) * ax - (q - x) * ay) / det;
          if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
          const d = di + u * dj + v * dk,
            index = r * W + q;
          if (d > depth[index]) {
            depth[index] = d;
            pix[index] = paint;
          }
        }
      }
    }
    for (let r = 1; r < h; r++)
      for (let q = 1; q < w; q++) {
        const i = r * w + q;
        triangle(i - w - 1, i - 1, i - w);
        triangle(i, i - w, i - 1);
      }
    ctx.putImageData(image, 0, 0);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [stroke, weight] of [
      ['white', 6],
      [color, 3.3],
    ]) {
      ctx.beginPath();
      for (const [, p] of parts) {
        p.forEach((v, i) => {
          const [x, y] = position(v);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = weight * pixel;
      ctx.stroke();
    }
    ctx.save();
    ctx.scale(pixel, pixel);
    ctx.translate(32, 34);
    const az = Math.atan2(sa, ca * st);
    ctx.rotate(az);
    ctx.fillStyle = '#0c4637';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(6, 9);
    ctx.lineTo(0, 5);
    ctx.lineTo(-6, 9);
    ctx.closePath();
    ctx.fill();
    ctx.translate(0, -19);
    ctx.rotate(-az);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px Inter,sans-serif';
    ctx.fillText(eu ? 'I' : 'N', 0, 0);
    ctx.restore();
    base = ctx.getImageData(0, 0, W, H);
    update();
  }
  function request() {
    if (!raf) raf = requestAnimationFrame(draw);
  }
  function rotate(v, h) {
    angle = v;
    tilt = Math.max(0.31, Math.min(1.48, h));
    request();
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, angle, tilt];
  };
  canvas.onpointermove = (e) => {
    if (drag)
      rotate(
        drag[2] + (e.clientX - drag[0]) * 0.009,
        drag[3] + (e.clientY - drag[1]) * 0.006,
      );
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    request();
  };
  canvas.onkeydown = (e) => {
    const dir = {
      ArrowUp: [0, 0.09],
      ArrowDown: [0, -0.09],
      ArrowLeft: [-0.13, 0],
      ArrowRight: [0.13, 0],
    }[e.key];
    if (!dir) return;
    e.preventDefault();
    rotate(angle + dir[0], tilt + dir[1]);
  };
  sl.oninput = () => {
    if (base) update();
  };
  scaleZ.onchange = request;
  $('#meshReset').onclick = () => {
    scaleZ.value = String(normal);
    sl.value = 500;
    rotate(angle0, 0.72);
  };
  const observer = new ResizeObserver(request);
  observer.observe(canvas);
  dialog.addEventListener(
    'close',
    () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    },
    { once: true },
  );
  draw();
}

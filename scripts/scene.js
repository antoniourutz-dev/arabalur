// Bundle using three@0.180.0 and esbuild --bundle --format=esm --minify
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export function createScene(host, site) {
  const gl = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.18, site.span * 12);
  const canvas = gl.domElement;
  host.replaceChildren(canvas);
  gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  const controls = new OrbitControls(camera, canvas);
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 5;
  controls.maxDistance = site.span * 2.7;
  controls.enablePan = true;
  const s = site.span;
  const sun = new T.DirectionalLight('#fff0cf', 2.45);
  sun.position.set(-s * 0.45, s * 0.8, s * 0.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -s * 0.65,
    right: s * 0.65,
    top: s * 0.65,
    bottom: -s * 0.65,
    near: 0.1,
    far: s * 2.5,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.08;
  scene.add(sun, new T.HemisphereLight('#e5f4ff', '#e0e6dd', 1.8));
  const ground = new T.Group(),
    plan = new T.Group(),
    context = new T.Group();
  scene.add(ground, plan, context);
  let frame = 0,
    dead = false;
  function render() {
    if (!frame && !dead)
      frame = requestAnimationFrame(() => {
        frame = 0;
        gl.render(scene, camera);
      });
  }
  controls.addEventListener('change', render);
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    camera.aspect = w / h || 1;
    camera.updateProjectionMatrix();
    gl.setSize(w, h);
    render();
  }
  const obs = new ResizeObserver(resize);
  obs.observe(host);
  resize();
  const mat = (color, opacity = 1) =>
    new T.MeshStandardMaterial({
      color,
      roughness: 0.83,
      opacity,
      transparent: opacity < 1,
      side: T.DoubleSide,
    });
  function mesh(group, g, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.receiveShadow = true;
    o.castShadow = !m.transparent;
    group.add(o);
    return o;
  }
  function line(group, ps, h, col) {
    const g = new T.BufferGeometry().setFromPoints(ps.map(([x, z]) => new T.Vector3(x, h, z)));
    group.add(new T.Line(g, new T.LineBasicMaterial({ color: col })));
  }
  function solid(group, ps, height, level, color, alpha = 1) {
    const ring = (r) => r.map(([x, z]) => new T.Vector2(x, -z));
    const path = new T.Shape(ring(ps[0]));
    path.holes = ps.slice(1).map((r) => new T.Path(ring(r)));
    const g = height
      ? new T.ExtrudeGeometry(path, { depth: height, bevelEnabled: false })
      : new T.ShapeGeometry(path);
    g.rotateX(-Math.PI / 2);
    return mesh(group, g, mat(color, alpha), 0, level, 0);
  }
  function surveyGrid() {
    const board = document.createElement('canvas');
    board.width = board.height = 1024;
    const c = board.getContext('2d');
    c.fillStyle = '#e6ece9';
    c.fillRect(0, 0, 1024, 1024);
    const step = (1024 * (s > 600 ? 25 : 10)) / s;
    for (let i = 512 % step; i < 1024; i += step) {
      c.fillStyle = '#c9d6d2';
      c.fillRect(i, 0, 1.3, 1024);
      c.fillRect(0, i, 1024, 1.3);
    }
    return new T.CanvasTexture(board);
  }
  const img = site.photo
    ? new T.TextureLoader().load('thumb/' + site.photo + '.webp', render)
    : surveyGrid();
  img.colorSpace = T.SRGBColorSpace;
  img.anisotropy = 4;
  const terrain = mesh(
    ground,
    new T.PlaneGeometry(s, s).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map: img, color: 0xbfc6bf }),
    0,
    -0.08,
    0,
  );
  terrain.castShadow = false;
  mesh(ground, new T.BoxGeometry(s, 0.6, s), mat(0xb4c8be), 0, -0.4, 0).castShadow = false;
  for (const [code, h, ps] of site.existing) {
    solid(context, ps, h || 3, 0.05, 0xd1dad6);
    for (const ring of ps) line(context, ring, (h || 3) + 0.09, 0x899e98);
  }
  const lots = new T.Group();
  scene.add(lots);
  for (const [, p] of site.lots) for (const r of p) line(lots, r, 0.21, 0xffc258);
  solid(ground, site.poly, 0, 0.03, 0x8bc98a, 0.51);
  for (const r of site.poly) line(ground, r, 0.32, 0xc0ff63);
  // Batch repeated components into a single draw call per primitive.
  let batch = [];
  function part(x, y, z, w, h, d, color, yaw = 0, shape = 0) {
    batch.push([x, y, z, w, h, d, color, yaw, shape]);
  }
  function flush(group) {
    for (let i = 0; i < 3; i++) {
      const items = batch.filter((v) => v[8] === i);
      if (!items.length) continue;
      const g =
        i === 0
          ? new T.BoxGeometry()
          : i === 1
            ? new T.IcosahedronGeometry(0.54, 1)
            : new T.CylinderGeometry(0.45, 0.5, 1, 7);
      const m = new T.InstancedMesh(g, mat(0xffffff), items.length);
      const dummy = new T.Object3D();
      items.forEach(([x, y, z, w, h, d, color, a], ix) => {
        dummy.position.set(x, y, z);
        dummy.scale.set(w, h, d);
        dummy.rotation.y = a;
        dummy.updateMatrix();
        m.setMatrixAt(ix, dummy.matrix);
        m.setColorAt(ix, new T.Color(color));
      });
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
    batch = [];
  }
  for (const [width, ps] of site.roads) {
    for (let i = 1; i < ps.length; i++) {
      const [x, z] = ps[i - 1],
        [u, v] = ps[i],
        angle = Math.atan2(u - x, v - z),
        len = Math.hypot(u - x, v - z);
      part(
        (x + u) / 2,
        -0.038,
        (z + v) / 2,
        width,
        0.074,
        len + 0.2,
        width === 2 ? 0xb5775e : 0x838889,
        angle,
      );
      if (width >= 7)
        for (let k = 2; k < len; k += 6)
          part(
            x + ((u - x) * k) / len,
            0.011,
            z + ((v - z) * k) / len,
            0.14,
            0.02,
            2,
            0xf5eddc,
            angle,
          );
    }
  }
  flush(context);
  function clear(group) {
    group.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      o.geometry?.dispose();
      o.material?.dispose();
    });
    group.clear();
  }
  let v;
  function view(mode) {
    const a = mode === 'north' ? 0 : (v.angle * Math.PI) / 180;
    const focus = mode === 'entry' || mode === 'focus';
    const range =
      (focus ? Math.max(v.w, v.d + v.yard, v.h * 2) : s) *
      Math.max(1, (1 / camera.aspect) * 0.83);
    const target = new T.Vector3(focus ? v.x : 0, focus ? v.h * 0.32 : 0, focus ? v.y : 0);
    const dir =
      mode === 'north'
        ? [0, 1.63, 0.001]
        : mode === 'entry'
          ? [0.22, 0.42, 1.4]
          : [0.86, 1.32, 1.2];
    camera.position
      .set(...dir)
      .multiplyScalar(range)
      .applyAxisAngle(new T.Vector3(0, 1, 0), -a)
      .add(target);
    controls.target.copy(target);
    controls.update();
    render();
  }
  function update(values, status, opts, reset = false) {
    v = values;
    clear(plan);
    plan.visible = opts.after;
    context.visible = opts.neighbours;
    lots.visible = opts.cad;
    plan.rotation.y = (-v.angle * Math.PI) / 180;
    plan.position.set(v.x, 0.14, v.y);
    const { w, h, d, yard: y, margin: m } = v;
    const rear = -(y + d) / 2,
      front = rear + d,
      edge = front + y;
    const wall = status === 'ok' ? 0xe2e4df : 0xfd8871,
      trim = 0x284859,
      accent = 0x007462;
    const cube = part;
    const X = w / 2,
      Z = -y / 2;
    cube(0, h / 2, Z, w, h, d, wall);
    cube(0, h + 0.08, Z, w + 0.22, 0.22, d + 0.22, 0xc3cccd);
    for (const side of [-1, 1]) {
      cube(0, h - 0.3, Z + (side * d) / 2, w + 0.32, 0.94, 0.24, accent);
      cube(X * side, h - 0.3, Z, 0.24, 0.94, d, accent);
      cube(X * side, 0.61, Z, 0.18, 1.2, d, trim);
      for (let j = 2; j < d; j += 2)
        cube(side * (X + 0.04), h / 2, rear + j, 0.09, h, 0.075, 0xb0bec1);
      for (let j = 3; j < d - 2; j += 5)
        cube(side * (X + 0.1), h * 0.69, rear + j, 0.12, h * 0.14, 3.8, trim);
    }
    for (let i = 2; i < w - 1.8; i += 3.8) {
      if (opts.solar) {
        for (let j = 2; j < d - 1.83; j += 4.5)
          cube(i - X, h + 0.27, rear + j, 3.44, 0.14, 3.5, 0x23506a);
      } else cube(i - X, h + 0.27, Z, 0.95, 0.19, d * 0.73, 0xecfaff);
    }
    for (let i = 3; i <= Math.min(23, w * 0.55); i += 5) {
      const doorH = Math.min(4.5, h * 0.76);
      cube(i - X, doorH / 2, front, 4, doorH + 0.3, 0.23, trim);
      cube(i - X, doorH / 2, front + 0.15, 3.55, doorH, 0.14, 0x98a7ac);
      for (let j = 0.45; j < doorH; j += 0.55)
        cube(i - X, j, front + 0.23, 3.55, 0.055, 0.06, 0x69787f);
      cube(i - X, doorH + 0.22, front + 0.35, 4.2, 0.16, 1.2, 0xf1ad42);
    }
    const office = Math.min(28, w * 0.41);
    cube(X - office / 2, h * 0.45, front, office, h * 0.9, 0.38, trim);
    for (let i = 1.3; i < office - 1; i += 2.6)
      for (let j = 1.4; j < h * 0.86; j += 3.1)
        cube(X - i, j, front + 0.22, 2.38, 1.86, 0.13, 0x70a7ac);
    cube(X - office / 2, 2.8, front + 0.6, office, 0.24, 1.4, accent);
    cube(0, 0.02, front + y / 2, w, 0.15, y, 0x858e91);
    cube(0, 0.12, front + 0.73, w, 0.14, 1.4, 0xe3e0d6);
    const n = dimensionsLocal(w, y);
    for (let i = 0; i <= n && n; i++) {
      const x = X - 0.1 - 2.6 * i;
      cube(x, 0.12, edge - 2.53, 0.1, 0.036, 4.9, 0xfcf7ea);
      if (i < n && i % 4 !== 2) {
        cube(
          x - 1.3,
          0.57,
          edge - 2.52,
          1.75,
          0.9,
          4.1,
          [0xf7f5e9, 0x2d4759, 0x9ca6a8, 0xc75f41][i % 4],
        );
        cube(x - 1.3, 1.16, edge - 2.67, 1.55, 0.5, 2.33, 0x415761);
        cube(x - 1.3, 1.44, edge - 2.71, 1.54, 0.09, 1.65, 0xe0e1df);
      }
    }
    if (y >= 16 && w >= 18) {
      cube(3 - X, 1.9, front + 6, 2.55, 3.25, 10, 0xf8f5ed);
      cube(3 - X, 1.6, front + 12.4, 2.5, 2.8, 2.6, accent);
      cube(3 - X, 2.25, front + 13.75, 2.4, 0.85, 0.1, trim);
    }
    if (m > 0) {
      cube(0, 0.03, rear - m / 2, w, m > 0.5 ? 0.14 : 0.06, m, 0x7ca865);
      for (const side of [-1, 1]) {
        const x = side * (X + m / 2);
        cube(x, 0.03, 0, m, 0.14, d + y + 2 * m, 0x78a565);
        if (m >= 1.5)
          for (let i = 2; i < d + y; i += 9) {
            cube(x, 1.4, rear + i, 0.24, 2.7, 0.24, 0x766250, 0, 2);
            cube(
              x,
              3.3,
              rear + i,
              Math.min(m, 3.6),
              4.4,
              3.8,
              i % 2 ? 0x388557 : 0x5c944f,
              i,
              1,
            );
          }
        cube(x, 2.25, edge - 2, 0.14, 4.5, 0.14, trim);
        cube(x, 4.5, edge - 2, 0.84, 0.21, 0.33, 0xffe6a3);
      }
      cube(Math.min(4, w / 2) - X, 0.02, edge + m / 2, Math.min(8, w), 0.14, m, 0x858e91);
    }
    if (opts.access > 0) {
      const road = Math.min(w, 8),
        entry = road / 2 - X,
        mid = edge + m + opts.access / 2;
      cube(entry, 0.02, mid, road, 0.14, opts.access, 0x848887);
      for (const sign of [-1, 1])
        cube(entry + sign * (road / 2 - 0.23), 0.104, mid, 0.13, 0.025, opts.access, 0xf6efda);
      for (let j = 1; j < opts.access; j += 5)
        cube(entry, 0.11, edge + m + j, 0.1, 0.036, 1.8, 0xf8f2d4);
    }
    flush(plan);
    const u = X + m,
      l = edge + m;
    line(
      plan,
      [
        [-u, -l],
        [u, -l],
        [u, l],
        [-u, l],
        [-u, -l],
      ],
      0.25,
      status === 'ok' ? 0xffffff : 0xff3519,
    );
    if (reset) view('focus');
    render();
  }
  function dimensionsLocal(w, y) {
    return y >= 12 ? Math.max(0, Math.floor((w - 8) / 2.6)) : 0;
  }
  return {
    update,
    view,
    zoom(f) {
      camera.position.sub(controls.target).multiplyScalar(f).add(controls.target);
      controls.update();
      render();
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(frame);
      obs.disconnect();
      controls.dispose();
      clear(scene);
      img.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}

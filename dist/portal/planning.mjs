import { budget } from './model.mjs';

const healthKeys = [
  'funds',
  'existingService',
  'shortAssets',
  'shortLiabilities',
  'netAssets',
  'assets',
  'debt',
  'ebitda',
];
function health(p) {
  const b = budget(p),
    stressed = budget(p, p.location, 1);
  const incomplete = healthKeys.filter((k) => p[k] === '' || !Number.isFinite(+p[k]));
  const bad =
    +p.assets <= 0 ||
    +p.shortAssets > +p.assets ||
    +p.netAssets > +p.assets ||
    +p.shortLiabilities > +p.assets - +p.netAssets + 0.01 ||
    +p.debt > +p.assets - +p.netAssets + 0.01 ||
    (+p.debt > 0 && +p.existingService === 0);
  if (incomplete.length || bad || !(b.principal > 0) || !b.bank || !stressed.bank)
    return { incomplete, bad, b };
  const cash = +p.funds,
    service = b.service + +p.existingService,
    cover = cash / service,
    stress = (cash - Math.abs(cash) * 0.2) / (stressed.service + +p.existingService),
    liquid = +p.shortLiabilities > 0 ? p.shortAssets / p.shortLiabilities : null,
    net = p.netAssets / p.assets,
    leverage = +p.ebitda > 0 ? (+p.debt + b.principal) / p.ebitda : null;
  const reasons = [];
  if (cover < 1.25 || stress < 1) reasons.push('cash');
  if (liquid != null && liquid < 1) reasons.push('current');
  if (net < 0.2) reasons.push('capital');
  if (leverage === null || leverage > 4) reasons.push('debt');
  if (b.balance < -0.005) reasons.push('gap');
  return {
    b,
    cover,
    stress,
    liquid,
    net,
    leverage,
    service,
    reasons,
    level: cover < 1 || net <= 0 || b.balance < -0.005 ? 2 : reasons.length ? 1 : 0,
  };
}
const rotate = (pt, a) => [
  pt[0] * Math.cos(a) - pt[1] * Math.sin(a),
  pt[0] * Math.sin(a) + pt[1] * Math.cos(a),
];
function pointIn([x, y], ring) {
  let ok = false;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1],
      [c, d] = ring[i];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) ok = !ok;
  }
  return ok;
}
const inside = (pt, rings) =>
  pointIn(pt, rings[0]) && !rings.slice(1).some((r) => pointIn(pt, r));
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function touches(a, b, c, d) {
  return (
    Math.max(a[0], b[0]) >= Math.min(c[0], d[0]) &&
    Math.max(c[0], d[0]) >= Math.min(a[0], b[0]) &&
    Math.max(a[1], b[1]) >= Math.min(c[1], d[1]) &&
    Math.max(c[1], d[1]) >= Math.min(a[1], b[1]) &&
    cross(a, b, c) * cross(a, b, d) <= 0 &&
    cross(c, d, a) * cross(c, d, b) <= 0
  );
}
function boundary(box, rings) {
  return rings.some(
    (r) =>
      pointIn(r[0], box) ||
      r.some(
        (b, i) => i > 0 && box.some((d, j) => j > 0 && touches(r[i - 1], b, box[j - 1], d)),
      ),
  );
}
function dimensions(v) {
  const W = v.w + 2 * v.margin,
    D = v.d + v.yard + 2 * v.margin;
  const uv = (x, y) => {
    const [i, j] = rotate([x, y], (v.angle * Math.PI) / 180);
    return [i + v.x, j + v.y];
  };
  const box = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ].map(([x, y]) => uv((W * x) / 2, (D * y) / 2));
  const spaces = v.yard >= 12 ? Math.max(0, Math.floor((v.w - 8) / 2.6)) : 0;
  return { W, D, box, uv, spaces, area: v.w * v.d, paving: v.w * v.yard };
}
function testFit(site, v) {
  const { box } = dimensions(v);
  if (!inside(box[0], site.poly) || boundary(box, site.poly)) return 'outside';
  if (site.existing.some(([, h, r]) => inside(box[0], r) || boundary(box, r)))
    return 'collision';
  return 'ok';
}
function propose(site) {
  const ring = site.poly[0],
    aa = ring
      .slice(1)
      .map(([x, y], i) => [
        Math.hypot(x - ring[i][0], y - ring[i][1]),
        Math.atan2(y - ring[i][1], x - ring[i][0]),
      ])
      .sort((a, b) => b[0] - a[0]);
  let best = null,
    area = 0;
  for (let angle of new Set(
    aa
      .slice(0, 3)
      .flatMap(([, a]) =>
        [0, 90, 180, 270].map((n) => Math.round((a * 180) / Math.PI + n + 360) % 360),
      ),
  )) {
    const rad = (angle * Math.PI) / 180;
    const ps = ring.map((q) => rotate(q, -rad));
    const [ax, ay] = [0, 1].map((i) => Math.min(...ps.map((q) => q[i])));
    const [sx, sy] = [0, 1].map((i) => Math.max(...ps.map((q) => q[i])) - [ax, ay][i]);
    for (const f of [0.91, 0.78, 0.65, 0.52, 0.36, 0.25, 0.16, 0.09]) {
      const margin = Math.min(sx, sy) > 34 ? 3 : 1,
        yard = Math.min(32, Math.max(6, Math.floor((sy * f - 2 * margin) * 0.29))),
        w = Math.floor(sx * f - 2 * margin),
        d = Math.floor(sy * f - 2 * margin - yard);
      if (w < 5 || d < 5 || w * d <= area) continue;
      for (let i of [0, -0.24, 0.24, -0.47, 0.47])
        for (let j of [0, -0.24, 0.24, -0.47, 0.47]) {
          const [x, y] = rotate(
            [ax + sx * (0.5 + i * (1 - f)), ay + sy * (0.5 + j * (1 - f))],
            rad,
          );
          const v = {
            w,
            d,
            h: 9,
            yard,
            margin,
            x: Math.round(x * 10) / 10,
            y: Math.round(y * 10) / 10,
            angle,
          };
          if (testFit(site, v) === 'ok') {
            const port = dimensions(v).uv(-w / 2 + 4, (d + yard) / 2);
            const nearest = Math.min(
              site.span,
              ...site.roads
                .filter((r) => r[0] >= 4)
                .flatMap((r) => r[1].map(([x, y]) => Math.hypot(x - port[0], y - port[1]))),
            );
            const score = w * d * (1 - (0.05 * nearest) / site.span);
            if (score > area) {
              best = v;
              area = score;
            }
          }
        }
    }
  }
  return best || { w: 12, d: 10, h: 7, margin: 1, x: 0, y: 0, angle: 0, yard: 6 };
}

export { health, healthKeys, dimensions, testFit, propose, rotate };
// Follow the centre of the yard entrance to the first parcel boundary.
function approach(site, v) {
  const { uv } = dimensions(v);
  const gateX = Math.min(4, v.w / 2) - v.w / 2,
    z = (v.d + v.yard) / 2 + v.margin;
  const [x, y] = uv(gateX, z),
    [u, w] = uv(gateX, z + 1);
  const dx = u - x,
    dy = w - y;
  let reach = Infinity;
  for (const poly of [site.poly, ...site.existing.map((e) => e[2])]) {
    for (const ring of poly)
      for (let i = 1; i < ring.length; i++) {
        const [a, b] = ring[i - 1],
          [c, d] = ring[i],
          tx = c - a,
          ty = d - b;
        const det = dx * ty - dy * tx;
        if (Math.abs(det) < 1e-8) continue;
        const m = ((a - x) * ty - (b - y) * tx) / det,
          q = ((a - x) * dy - (b - y) * dx) / det;
        if (q >= 0 && q <= 1 && m > 0) reach = Math.min(reach, m);
      }
  }
  if (!Number.isFinite(reach)) return 0;
  // Stop short if either side of the drive crosses a boundary.
  const width = Math.min(v.w, 8);
  let lo = 0,
    hi = reach;
  for (let n = 0; n < 10; n++) {
    const m = (lo + hi) / 2;
    const p = uv(gateX, z + m / 2);
    if (
      testFit(site, {
        w: width,
        d: m,
        x: p[0],
        y: p[1],
        angle: v.angle,
        yard: 0,
        margin: 0,
      }) === 'ok'
    )
      lo = m;
    else hi = m;
  }
  return Math.floor(lo * 10) / 10;
}
export { approach };

'use strict';
const vehicles = () => ({
  none: t('Sin vehículo', 'Ibilgailurik gabe'),
  van: t('Furgón · 6 m', 'Furgoia · 6 m'),
  rigid: t('Rígido · 10 m', 'Zurruna · 10 m'),
  semi: t('Articulado · 16,5 m', 'Artikulatua · 16,5 m'),
});
const vehicleSize = {
  van: [4.5, 1.5, 2.1],
  rigid: [7.5, 2.5, 2.55],
  semi: [4.5, 1, 2.55],
};
// The rear axle (or hitch) follows a straight, a 90 degree arc and a final straight.
// For the trailer integrate d(theta)/ds = sin(tractor - trailer) / wheelbase.
function turnPath(p, side) {
  const [nose, tail, width] = vehicleSize[p.vehicle],
    semi = p.vehicle === 'semi',
    rad = p.radius;
  const lead = semi ? 14 : p.vehicle === 'van' ? 5 : 9,
    exit = semi ? 13 : p.vehicle === 'van' ? 5 : 9;
  const end = lead + (rad * Math.PI) / 2 + exit,
    steps = Math.ceil((end + nose) / 0.45),
    ds = (end + nose) / steps;
  let trailer = 0;
  const frames = [];
  for (let i = 0; i <= steps; i++) {
    const s = i * ds - nose,
      t = Math.max(0, Math.min(Math.PI / 2, (s - lead) / rad)),
      a = t * side;
    const x = Math.min(s, lead) + rad * Math.sin(t),
      y =
        side *
        (rad * (1 - Math.cos(t)) + Math.max(0, s - lead - (rad * Math.PI) / 2));
    if (semi && i) trailer += (Math.sin(a - trailer) / 8) * ds;
    const rect = (angle, front, rear) => {
      const c = Math.cos(angle),
        sn = Math.sin(angle),
        shift = (front - rear) / 2;
      return {
        cx: x + c * shift,
        cy: y + sn * shift,
        c,
        s: sn,
        hw: (front + rear) / 2,
        hh: width / 2,
        angle,
      };
    };
    const boxes = [rect(a, nose, tail)];
    if (semi) boxes.push(rect(trailer, 1.4, 12));
    frames.push({ x, y, a, boxes });
  }
  return frames;
}
const xyBox = (x, y, b) => [
  (x - b.cx) * b.c + (y - b.cy) * b.s,
  -(x - b.cx) * b.s + (y - b.cy) * b.c,
];
const corners = (b) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) => [
    b.cx + x * b.hw * b.c - y * b.hh * b.s,
    b.cy + x * b.hw * b.s + y * b.hh * b.c,
  ]);
function edgeHits(a, b, box) {
  const [x, y] = xyBox(...a, box),
    [u, v] = xyBox(...b, box);
  return edgeInRect(x, y, u, v, box.hw, box.hh);
}
function gateOptions(a, plan, p) {
  const v = streetRef(a),
    ref = v.road
      ? [
          (v.p.lng - a.center.lng) * 111320 * Math.cos(a.center.lat * rad),
          (a.center.lat - v.p.lat) * 111100,
        ]
      : [0, 0];
  const edges = [];
  for (const poly of plan.polys) {
    const ring = poly[0];
    for (let i = 1; i < ring.length; i++) {
      const [x, y] = ring[i - 1],
        [u, z] = ring[i],
        len = Math.hypot(u - x, z - y);
      if (len < p.gate) continue;
      const tx = (u - x) / len,
        ty = (z - y) / len;
      let c = -ty,
        s = tx;
      if (!inRing((x + u) / 2 + c * 0.02, (y + z) / 2 + s * 0.02, ring)) {
        c = -c;
        s = -s;
      }
      const loc = Math.max(
        p.gate / 2,
        Math.min(len - p.gate / 2, (ref[0] - x) * tx + (ref[1] - y) * ty),
      );
      const gap = Math.hypot(ref[0] - x - loc * tx, ref[1] - y - loc * ty);
      const outside = (ref[0] - x) * c + (ref[1] - y) * s < 0;
      edges.push({
        x,
        y,
        len,
        tx,
        ty,
        c,
        s,
        i,
        poly,
        loc,
        score: v.road ? gap + (outside ? 0 : 100) : -len,
      });
    }
  }
  return edges.sort((a, b) => a.score - b.score);
}
function testTurn(edge, along, side, p, v, frames, early = false) {
  const { x, y, c, s, tx, ty } = edge,
    gx = x + tx * along,
    gy = y + ty * along;
  const project = ([u, z]) => [
    (u - gx) * c + (z - gy) * s,
    -(u - gx) * s + (z - gy) * c,
  ];
  const hull = edge.poly.map((r) => r.map(project)),
    walls = [];
  const max = p.radius + 45;
  hull.forEach((ring, k) => {
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1],
        b = ring[i];
      if (!k && i === edge.i) {
        const lo = Math.min(a[1], b[1]),
          hi = Math.max(a[1], b[1]);
        walls.push(
          [
            [0, lo],
            [0, -p.gate / 2],
          ],
          [
            [0, p.gate / 2],
            [0, hi],
          ],
        );
      } else if (
        Math.min(a[0], b[0]) < max &&
        Math.max(a[0], b[0]) >= -0.01 &&
        Math.min(a[1], b[1]) < max &&
        Math.max(a[1], b[1]) > -max
      )
        walls.push([a, b]);
    }
  });
  const shed = corners({
    cx: v.x,
    cy: v.y,
    c: Math.cos(v.angle * rad),
    s: Math.sin(v.angle * rad),
    hw: v.w / 2,
    hh: v.l / 2,
  }).map(project);
  const shedEdges = shed.map((q, i) => [q, shed[(i + 1) % 4]]);
  const limits = [];
  let bad = '',
    first = -1;
  for (let i = 0; i < frames.length; i++) {
    let problem = '';
    for (const b of frames[i].boxes) {
      if (
        (b.cx >= 0 &&
          (!inRing(b.cx, b.cy, hull[0]) ||
            hull.slice(1).some((r) => inRing(b.cx, b.cy, r)))) ||
        walls.some(([a, e]) => edgeHits(a, e, b))
      )
        problem = 'wall';
      if (
        shedEdges.some(([a, e]) => edgeHits(a, e, b)) ||
        inRing(b.cx, b.cy, [...shed, shed[0]])
      )
        problem = 'shed';
      if (problem) break;
    }
    if (problem) {
      if (early) return null;
      if (!bad) {
        first = i;
        bad = problem;
      }
    }
    limits.push(problem);
  }
  return { gx, gy, c, s, side, along, first, bad, limits, frames, ok: !bad };
}
function autoTurn(a, plan, v, p, edit) {
  const edges = gateOptions(a, plan, p),
    paths = { 1: turnPath(p, 1), '-1': turnPath(p, -1) };
  if (!edges.length) return { ok: false, bad: 'gate' };
  const trial = (ix, d, side, quick = false) => {
    const e = edges[ix],
      along = Math.max(p.gate / 2, Math.min(e.len - p.gate / 2, d));
    const test = testTurn(e, along, side, p, v, paths[side], quick);
    return test && { ...test, ix, len: e.len };
  };
  if (edit && edges[edit.ix]) return trial(edit.ix, edit.along, edit.side);
  for (let ix = 0; ix < Math.min(edges.length, 3); ix++) {
    const e = edges[ix];
    for (const d of [
      e.loc,
      e.len / 2,
      e.len * 0.2,
      e.len * 0.8,
      p.gate / 2 + 1,
      e.len - p.gate / 2 - 1,
    ]) {
      for (const side of [1, -1]) {
        const found = trial(ix, d, side, true);
        if (found) return found;
      }
    }
  }
  return trial(0, edges[0].loc, 1);
}
function turnText(r) {
  if (!r.turn) return t('Sin ensayo', 'Probarik gabe');
  return (
    {
      gate: t(
        'Sin tramo recto para el portón',
        'Ez dago atarirako tarte zuzenik',
      ),
      wall: t('Cruce del lindero', 'Mugarekin gurutzatzea'),
      shed: t('Interferencia con la nave', 'Talka nabearekin'),
    }[r.turn.bad] ||
    t('Sin interferencias detectadas', 'Ez da talkarik aurkitu')
  );
}
function truckGraphic(r, progress = 1) {
  const turn = r.turn;
  if (!turn?.frames) return '';
  const { plan, v } = r,
    s = plan.size,
    base = fitDrawing(plan, v, 'plan', true);
  const { gx, gy, c, s: sn, frames, limits } = turn;
  const len = frames.length;
  const index = Math.max(
    0,
    Math.min(len - 1, Math.round(progress * (len - 1))),
  );
  const polys = (frame, color, opacity) =>
    frame.boxes
      .map(
        (box) =>
          `<polygon points="${corners(box)
            .map((q) => q.join(','))
            .join(
              ' ',
            )}" fill="${color}" fill-opacity="${opacity}" stroke="${color}" stroke-width="0.08"/>`,
      )
      .join('');
  const trail = frames
    .map((fr, i) => polys(fr, limits[i] ? '#ff602c' : '#41cafc', 0.09))
    .join('');
  const cab = frames[index],
    w = vehicleSize[project.vehicle][2];
  const veh = cab.boxes
    .map(
      (box, i) =>
        `<g transform="translate(${box.cx} ${box.cy}) rotate(${box.angle / rad})"><rect x="${-box.hw}" y="${-box.hh}" width="${box.hw * 2}" height="${box.hh * 2}" fill="${i ? '#d9e8e9' : '#f6b92b'}" stroke="#122d35" stroke-width=".28" rx=".35"/>${!i ? `<rect x="${box.hw - 1.42}" y="${-w / 2 + 0.18}" width=".66" height="${w - 0.36}" rx=".12" fill="#243b42"/>` : ''}</g>`,
    )
    .join('');
  const gate = project.gate / 2;
  const road = streetRef(r.a);
  const ref = road.road
    ? `<circle cx="${(road.p.lng - r.a.center.lng) * 111320 * Math.cos(r.a.center.lat * rad)}" cy="${(r.a.center.lat - road.p.lat) * 111100}" r="${s * 0.014}" stroke="white" fill="#ffc549" stroke-width="${s * 0.004}"/>`
    : '';
  return base.replace(
    '</svg>',
    `${ref}<g transform="matrix(${c} ${sn} ${-sn} ${c} ${gx} ${gy})">${trail}<polyline points="${frames.map((f) => [f.x, f.y].join(',')).join(' ')}" stroke="white" stroke-width=".28" fill="none" stroke-dasharray="1 1"/><path d="M0 -${gate}V${gate}" stroke="#ffca3b" stroke-width="${Math.max(0.7, s / 150)}"/>${[-gate, gate].map((y) => `<circle cx="0" cy="${y}" r="${Math.max(0.7, s / 130)}" fill="#192d30" stroke="#ffca3b" stroke-width=".45"/>`).join('')}${veh}</g></svg>`,
  );
}

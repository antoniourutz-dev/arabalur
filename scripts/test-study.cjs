const fs = require('node:fs'),
  assert = require('node:assert/strict');
const { context, run, geo, root, src } = require('./study-fixture.cjs');
let rows;
for (const veh of ['none', 'rigid', 'semi', 'van']) {
  const tm = Date.now();
  rows = run("project.vehicle='" + veh + "';studyRows=rankProject(project)");
  const ok = rows.filter((r) => !r.reasons.length);
  console.log(
    veh,
    rows.length,
    ok.length,
    ok.filter((r) => r.turn?.ok).length,
    Date.now() - tm,
    ok.slice(0, 3).map((r) => [r.a.code, r.score]),
  );
  assert(rows.length === 99 && ok.length > 10);
  assert(!ok.some((r) => r.warning));
  if (veh !== 'none') assert(ok.some((r) => r.turn.ok));
  for (const r of rows) {
    const d = r.d;
    const buf = fs.readFileSync(root + 'geo/elev/' + d.id + '.bin');
    const ar = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
    assert(ar.length === d.w * d.h);
    let n = 0,
      c = 0,
      f = 0;
    for (const z of ar)
      if (z !== -32768) {
        n++;
        if (z >= 0) c += z;
        else f -= z;
      }
    assert(
      n === d.n &&
        Math.abs(c / 100 - r.earth.cut) <= 0.51 &&
        Math.abs(f / 100 - r.earth.fill) <= 0.51,
    );
  }
}
console.log('M12', rows.find((r) => r.a.code === 'GILJ21M12').turn?.ok);
assert(
  run(
    'project.gas=1; rankProject(project).filter(r=>r.a.park==="CASABLANCA 2").every(r=>r.nets[2].blocked)',
  ),
);
assert(
  run('project.budget=1; rankProject(project).every(r=>r.reasons.length)'),
);
console.log('PASS');

Object.assign(context, {
  esc: String,
  sourceDate: '13/12/2026',
  town: (x) => x,
  km: (x) => x.toFixed(1) + ' km',
  landNames: () => 'Urbano consolidado',
  nodes: () => ['Test', 'Terminal de Júndiz'],
  screening: () => 'Sin cruce detectado',
});
run(src('study.js'));
run(src('report.js'));
context.geo = geo;
context.loadJSON = (v) => v;
run(src('grid.js'));
(async () => {
  await run('redIndustrial.loadNear()');
  assert.match(
    run("redIndustrial.pdf(assets.find(a => a.code === 'GILJ21M12'))"),
    /Subestación de Jundiz 864 m · BTA5 220 kV 663 m/,
  );
  assert.equal(run("redIndustrial.pdf({code:'GILJ21M12'})"), '');

  run('project=initialBrief();studyRows=rankProject(project)');
  const { jsPDF } = require('../dist/vendor/jspdf.umd.min.js');
  for (const eu of [false, true]) {
    context.eu = eu;
    run('studyRows=rankProject(project)');
    for (const code of ['GILJ21M12', 'GILJ21M10', 'AADCA218', 'AADTLL6']) {
      const item = run("studyRows.find(r=>r.a.code==='" + code + "')");
      if (!item) continue;
      const doc = context.buildReport(jsPDF, item);
      assert.equal(doc.getNumberOfPages(), 3);
      if (process.argv[2])
        fs.writeFileSync(
          process.argv[2] + '/' + code + (eu ? '-eu' : '') + '.pdf',
          new Uint8Array(doc.output('arraybuffer')),
        );
    }
  }
  console.log('report tests ok');
  context.eu = false;
  assert.equal(run('goodRows().length'), 78);
  assert.equal(
    run(
      'project.mustTurn=true;studyRows=rankProject(project);goodRows().length',
    ),
    44,
  );
  assert.equal(
    run(
      'project.mustTurn=false;project.confirmed=true;studyRows=rankProject(project);goodRows().length',
    ),
    0,
  );
  assert.equal(
    run(
      "project.gas=8;verifications.GILJ21M12=Object.fromEntries(keysNet.map(k=>[k,{qty:project[k],date:'2026-12-13',source:'W'.repeat(100)}]));studyRows=rankProject(project);goodRows()[0].a.code",
    ),
    'GILJ21M12',
  );
  assert.equal(
    run(
      'verifications.GILJ21M12.power.qty=249;studyRows=rankProject(project);goodRows().length',
    ),
    0,
  );
  assert(
    run(
      '(()=>{const d=data.terrain.GILJ21M12,a=workLevels(d),b=workLevels(d,.01);return a.cut>b.cut && a.fill<b.fill})()',
    ),
  );
  for (const eu of [false, true]) {
    context.eu = eu;
    const test = run(
      "project.min=999999;project.dist=0.1;project.grade=0.01;project.avoid=true;project.budget=10;project.city='Elburgo';project.mustTurn=true;verifications=Object.fromEntries(assets.map(a=>[a.code,verifications.GILJ21M12]));rankProject(project)",
    );
    for (const item of test)
      assert.equal(context.buildReport(jsPDF, item).getNumberOfPages(), 3);
  }
  console.log('PASS filters, terrain, capacity, bilingual report stress tests');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const root = __dirname + '/../dist/';
const src = (k) => fs.readFileSync(root + k, 'utf8'),
  geo = (k) => JSON.parse(src('geo/' + k + '.json'));
let assets = Object.values(
  Object.fromEntries(
    geo('listings').mapped.map((f) => [f.properties.CODIGO_INTERNO, f]),
  ),
)
  .filter((f) => f.properties.Tipo_de_Inmueble === 'Parcela')
  .map((f) => {
    const p = f.properties,
      code = p.CODIGO_INTERNO,
      coords = f.geometry.coordinates.flat();
    const mid = (arr) => (Math.min(...arr) + Math.max(...arr)) / 2,
      center = {
        lat: mid(coords.map((x) => x[1])),
        lng: mid(coords.map((x) => x[0])),
      };
    return {
      type: 0,
      park: p.Poligono_Industrial,
      ref: p.Referencia,
      code,
      geom: f.geometry,
      area: p.Superficie,
      dists: geo('poi')
        .filter((x) => x.xy[1] < 44)
        .map((x) =>
          Math.hypot((center.lat - x.xy[1]) * 111, (center.lng - x.xy[0]) * 82),
        ),
      check: geo('checks')[code],
      city: p.Municipio,
      thumb: geo('thumb')[code],
      center,
      title: p.Poligono_Industrial,
      seller: p.Vendedor,
    };
  });
const context = {
    console: { warn: (...msg) => assert.fail(msg.join(' ')) },
    assets,
    read: (k, d) => d,
    fmt: (x) => '' + x,
    area: (x) => x + ' m²',
    t: (x, y) => (context.eu ? y : x),
    eu: false,
    streetRef: (a) => {
      const x = views[a.code];
      return x ? { road: true, p: { lat: x[0], lng: x[1] } } : { p: a.center };
    },
  },
  views = geo('visits').views;
const data = Object.fromEntries(
  [
    'demand',
    'incidencias',
    'utilities',
    'terrain',
    'kan',
    'refs',
    'consulta',
    'construccion',
  ].map((k) => [k, geo(k)]),
);
vm.createContext(context);
const run = (x) => vm.runInContext(x, context);
for (const k of ['fit', 'decision', 'turn']) run(src(k + '.js'));
context.data = data;
run('deskData=data');
module.exports = { context, run, geo, root, src, assets, data };

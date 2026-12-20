// The first level of the map is administrative, not Udalmap's statistical regions.
export const districts = {
  ai: ['Aiaraldea', 'Aiaraldea', '#228a86', 43.083, -3.04],
  go: ['Gorbeialdea', 'Gorbeialdea', '#92ba55', 42.966, -2.765],
  ll: ['Llanada Alavesa', 'Arabako Lautada', '#da9a42', 42.892, -2.371],
  vg: ['Vitoria-Gasteiz', 'Vitoria-Gasteiz', '#15564c', 42.837, -2.692],
  an: ['Añana', 'Añana', '#4998bd', 42.795, -2.977],
  mo: ['Montaña Alavesa', 'Arabako Mendialdea', '#ad80b3', 42.686, -2.44],
  ri: ['Rioja Alavesa', 'Arabako Errioxa', '#d86753', 42.541, -2.573],
};
export const seriesInfo = {
  162: ['Población', 'Biztanleria', 'hab.'],
  industryGWh: ['Electricidad industrial', 'Industriako elektrizitatea', 'GWh'],
  19: ['Establecimientos industriales', 'Industria-establezimenduak', '%'],
  2: ['Industria en el VAB', 'Industria BEGan', '%'],
  gwh: ['Electricidad total', 'Elektrizitatea guztira', 'GWh'],
  industry: [
    'Electricidad industrial por habitante',
    'Industriako elektrizitatea biztanleko',
    'kWh/hab.',
  ],
  pv: ['Fotovoltaica por 10.000 hab.', 'Fotovoltaikoa 10.000 biztanleko', 'kW'],
  18: [
    'Plantilla media industrial',
    'Industriako batez besteko plantilla',
    'personas',
  ],
  3: ['Ocupados en la industria', 'Industrian dihardutenak', '%'],
  198: ['Afiliación industrial', 'Industriako afiliazioa', '%'],
  56: ['PIB por habitante', 'BPG biztanleko', '€'],
  153: ['PIB por persona ocupada', 'BPG landun bakoitzeko', '€'],
  61: ['Renta personal disponible', 'Errenta pertsonal erabilgarria', '€'],
  43: ['Población de 65 años o más', '65 urte edo gehiagokoak', '%'],
  27: ['Nuevos establecimientos', 'Establezimendu berriak', '‰'],
  26: ['Saldo de establecimientos', 'Establezimenduen saldoa', '‰'],
};
export const additive = ['162', 'gwh', 'industryGWh'];
export const fold = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
export const change = (x, y) =>
  !Number.isFinite(x) || !Number.isFinite(y) || y === 0
    ? null
    : ((x - y) / Math.abs(y)) * 100;
export function series(data, bal, territory, key, code) {
  const codes = data.districts[code] || [code];
  if (codes.length > 1 && !additive.includes(key)) return [];
  const item = data.indicators[key];
  const years = item?.years ?? (key === 'pv' ? territory.years : bal.years);
  const values = codes.map((c) =>
    item
      ? item.values[c]
      : key === 'pv'
        ? territory.pv[c]
        : bal.areas.find((a) => a.code === c)[key],
  );
  return years.map((year, i) => [
    year,
    values.every((v) => Number.isFinite(v[i]))
      ? values.reduce((sum, v) => sum + v[i], 0)
      : null,
  ]);
}
export function csv(rows) {
  const cell = (x) => {
    let s =
      typeof x === 'number' ? String(x).replace('.', ',') : String(x ?? '');
    if (typeof x === 'string' && /^[\s]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return '\uFEFF' + rows.map((row) => row.map(cell).join(';')).join('\r\n');
}

// Public observations only. Never infer an assignment to an electricity customer.
export const normalize = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const unique = (arr) => [...new Set(arr.filter((x) => x != null))];
export const levels = ['demand', 'generation', 'td', 'tg'];
export const criteria = {
  demand: ['available'],
  generation: ['available'],
  td: ['cad1', 'cad2', 'noCep', 'storageCep', 'storageNoCep'],
  tg: ['mpe', 'mges', 'storageMpe', 'storageMges'],
};

export function maximum(rows, field = 'available') {
  const values = rows.map((r) => r[field]).filter(Number.isFinite);
  // Missing rows must not create a false zero (or a false maximum).
  return values.length && values.length === rows.length
    ? Math.max(...values)
    : null;
}
export function status(mw) {
  return !Number.isFinite(mw)
    ? 'unknown'
    : mw === 0
      ? 'zero'
      : mw <= 20
        ? 'low'
        : 'high';
}
export function group(cut) {
  const stations = new Map();
  for (const kind of levels) {
    for (const row of cut[kind]) {
      const transport = kind === 'td' || kind === 'tg';
      const id = [transport ? 't' : 's', row.operator, row.name, row.town]
        .map(normalize)
        .join('-')
        .replaceAll(' ', '-');
      if (!stations.has(id))
        stations.set(id, {
          id,
          transport,
          name: row.name,
          operator: row.operator,
          company: row.company,
          town: row.town,
          xy: row.xy,
          demand: [],
          generation: [],
          td: [],
          tg: [],
        });
      stations.get(id)[kind].push(row);
    }
  }
  return stations;
}

// A repeated kV value may denote several different connections. Compare multisets
// within station and use, without pairing individual rows across publications.
function signature(rows) {
  return rows
    .map(({ id, company, xy, x, y, ...values }) =>
      JSON.stringify(
        Object.entries(values).sort(([a], [b]) => a.localeCompare(b)),
      ),
    )
    .sort()
    .join('|');
}
export function changes(cuts) {
  const result = [];
  let previous;
  for (const cut of cuts) {
    const current = group(cut);
    if (previous) {
      for (const id of unique([...previous.keys(), ...current.keys()])) {
        const station = current.get(id) || previous.get(id);
        for (const use of levels) {
          const a = previous.get(id)?.[use] || [],
            b = current.get(id)?.[use] || [];
          if (signature(a) === signature(b)) continue;
          const margins = criteria[use].map((key) => ({
            key,
            from: maximum(a, key),
            to: maximum(b, key),
          }));
          result.push({
            id,
            station,
            use,
            period: cut.period,
            date: cut.retrieved,
            margins,
            action: !a.length ? 'added' : !b.length ? 'removed' : 'changed',
            before: a,
            after: b,
          });
        }
      }
    }
    previous = current;
  }
  return result.reverse();
}

export function distance(a, b) {
  const radians = Math.PI / 180,
    sin2 = (d) => Math.sin((d * radians) / 2) ** 2;
  return (
    12742.018 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          sin2(b[1] - a[1]) +
            Math.cos(a[1] * radians) *
              Math.cos(b[1] * radians) *
              sin2(b[0] - a[0]),
        ),
      ),
    )
  );
}
export function nearby(xy, rows) {
  return !xy
    ? []
    : rows
        .filter((r) => r.xy)
        .map((r) => ({ item: r, km: distance(xy, r.xy) }))
        .sort((a, b) => a.km - b.km);
}
export function plots(listings) {
  return Array.from(
    new Map(
      [...listings.mapped, ...listings.other].map((f) => {
        const p = f.properties,
          id = p.CODIGO_INTERNO;
        let xy = null;
        if (f.geometry) {
          const coords = f.geometry.coordinates.flat(
            f.geometry.type === 'Polygon' ? 1 : 2,
          );
          xy = [0, 1].map((i) => {
            const values = coords.map((c) => c[i]);
            return (Math.min(...values) + Math.max(...values)) / 2;
          });
        }
        return [
          id,
          {
            id: 'plot-' + id,
            name: id,
            park: p.Poligono_Industrial,
            town: p.Municipio,
            type: p.Tipo_de_Inmueble,
            area: p.Superficie,
            xy,
          },
        ];
      }),
    ).values(),
  );
}

export function csv(rows) {
  const field = (v) => {
    let value = String(v ?? '');
    if (typeof v === 'number') value = value.replace('.', ',');
    else if (/^[\s]*[=+\-@]/.test(value)) value = "'" + value;
    return '"' + value.replaceAll('"', '""') + '"';
  };
  return (
    '\ufeff' + rows.map((r) => r.map(field).join(';')).join('\r\n') + '\r\n'
  );
}

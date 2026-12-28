import { councils } from '../dist/portal/towns.mjs';

const fold = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
const towns = new Set(
  Object.values(councils).flatMap(
    (x) =>
      fold(x.address)
        .match(/\b\d{5}\s+([^()]+)/)?.[1]
        ?.split('/')
        .map(fold) || [],
  ),
);
function fromRegistry(raw) {
  if (!Array.isArray(raw?.content)) throw Error('BDNS format');
  const index = new Map();
  for (const x of raw.content) {
    const id = String(x.numeroConvocatoria || '');
    if (!/^\d+$/.test(id)) continue;
    const area = fold(x.nivel2),
      name = String(x.descripcion || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 420),
      key = fold(name);
    if (!(
      x.nivel1 === 'ESTADO' ||
      area === 'pais vasco' ||
      area === 'euskadi' ||
      area === 'araba/alava' ||
      area === 'alava' ||
      area === 'araba' ||
      towns.has(area) ||
      area === 'vitoria-gasteiz'
    ))
      continue;
    if (
      /nominativ|se concede |queda desierta|^desierta|contribucion voluntaria|convocatoria instrumental|^a la federacion|de (ceuta|canarias|melilla)\b|concesion directa|subvencion directa|convenio |becas? de|entidades locales|ayuntamientos|entidades sin (?:animo|fines)|premios? |expropiaci/.test(
        key,
      )
    )
      continue;
    if (
      !/empres|pymes?|industria|comerci|comercio|autonomos?|emprend|digitaliz|innovaci|descarboniz|energetic|inversi[oó]n|contratacion|vitivin|agroaliment|i\+d|competitiv|tecnolog|eficiencia|exporta|empleo|investiga|negocios/.test(
        key,
      )
    )
      continue;
    const url = 'https://www.infosubvenciones.es/bdnstrans/GE/es/convocatoria/' + id;
    index.set(id, {
      url,
      name,
      reported: /^\d{4}-\d{2}-\d{2}$/.test(x.fechaRecepcion) ? x.fechaRecepcion : '',
      org: 'BDNS · ' + (x.nivel2 || x.nivel1),
      start: '',
      end: '',
      open: false,
    });
  }
  return [...index.values()];
}
async function registry() {
  async function request(size, ms) {
    const response = await fetch(
      'https://www.infosubvenciones.es/bdnstrans/api/convocatorias/busqueda?page=0&pageSize=' +
        size +
        '&order=fechaRecepcion&direccion=desc',
      { signal: AbortSignal.timeout(ms) },
    );
    if (!response.ok) throw Error('BDNS status');
    return fromRegistry(await response.json());
  }
  // Retry with a smaller window on slow connections.
  try {
    return { rows: await request(5000, 6900), limit: 5000 };
  } catch {
    return { rows: await request(500, 2100), limit: 500 };
  }
}

export { fromRegistry };

// Fixed public upstream. No project data or user-supplied URLs are sent upstream.
const origin = 'https://opendata.euskadi.eus/contenidos/ds_ayudas_subvenciones/';
const parseDay = (s) =>
  /^\d{2}\/\d{2}\/\d{4}$/.test(s) ? s.split('/').reverse().join('-') : '';
export function normalize(raw) {
  if (!Array.isArray(raw)) throw Error('catalog format');
  const index = new Map();
  for (const r of raw) {
    let url;
    try {
      url = new URL(r.friendlyUrl || r.physicalUrl);
    } catch {
      continue;
    }
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !(url.hostname.endsWith('.euskadi.eus') || url.hostname === 'euskadi.eus')
    )
      continue;
    url.protocol = 'https:';
    let title = String(r.documentName || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 320);
    if (!title) continue;
    index.set(url.href, {
      url: url.href,
      name: title,
      start: parseDay(r.procedureStartDate),
      end: parseDay(r.procedureEndDate),
      open: r.procedureStatus === 'Abierto el plazo de presentación',
      org: r.procedureCollection === 'Gobierno Vasco' ? 'Euskadi' : 'UE',
    });
  }
  return [...index.values()];
}
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const year = new Date().getUTCFullYear();
  const lists = await Promise.allSettled([
    registry(),
    ...['ayudas_subvencion_becas_' + year, 'ultimas_ayudas_subvencion_bec'].map(
      async (group) => {
        const r = await fetch(origin + group + '/opendata/ayudas.json', {
          signal: AbortSignal.timeout(6800),
        });
        if (!r.ok) throw Error('status');
        return normalize(await r.json());
      },
    ),
  ]);
  const index = new Map();
  const bdns = lists[0].value;
  const euskadi = lists.slice(1);
  for (const chunk of [bdns?.rows, ...euskadi.map((x) => x.value)])
    for (const item of chunk || []) index.set(item.url, item);
  if (!index.size) return res.status(503).json({ unavailable: true });
  const sources = {
    bdns: bdns?.limit || 0,
    euskadi: euskadi.filter((x) => x.value?.length).length,
  };
  const partial = sources.bdns < 5000 || sources.euskadi < 2;
  res.setHeader(
    'Cache-Control',
    partial
      ? 'public, max-age=0, s-maxage=60, must-revalidate'
      : 'public, max-age=900, s-maxage=21600, stale-while-revalidate=86400',
  );
  res
    .status(200)
    .json({
      date: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date()),
      partial,
      sources,
      items: [...index.values()],
    });
}

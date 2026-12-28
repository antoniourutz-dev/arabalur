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
  const lists = await Promise.allSettled(
    ['ayudas_subvencion_becas_' + year, 'ultimas_ayudas_subvencion_bec'].map(async (group) => {
      const r = await fetch(origin + group + '/opendata/ayudas.json', {
        signal: AbortSignal.timeout(6800),
      });
      if (!r.ok) throw Error('status');
      return normalize(await r.json());
    }),
  );
  const index = new Map();
  for (const chunk of lists) for (const obj of chunk.value || []) index.set(obj.url, obj);
  if (!index.size) return res.status(503).json({ unavailable: true });
  res.setHeader(
    'Cache-Control',
    'public, max-age=900, s-maxage=21600, stale-while-revalidate=86400',
  );
  res
    .status(200)
    .json({
      date: new Date().toISOString().slice(0, 10),
      partial: lists.some((r) => !r.value?.length),
      items: [...index.values()],
    });
}

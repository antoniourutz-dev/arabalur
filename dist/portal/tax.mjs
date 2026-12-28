const botha = (id) =>
  `https://www.araba.eus/botha/Boletines/${id.slice(0, 4)}/${id.slice(5, 8)}/${id}_C.pdf`;
// Year of the reference ordinance, percentage, official gazette, differentiated industrial percentage and threshold.
const propertyRates = {
  '01059': [[2026, 0.345, '2025_146_03826', 0.441, 128271.36]],
  '01058': [[2026, 0.28, '2025_147_03863', 0.5, 440000]],
  '01051': [[2026, 0.376, '2025_141_03598', 0.541, 219841.79]],
  '01053': [[2026, 0.177, '2025_147_03845', 0.307, 50000]],
  '01036': [[2026, 0.32165, '2025_147_03883']],
  '01002': [
    [2026, 0.339, '2025_147_03911'],
    [2027, 0.346, '2025_147_03911'],
  ],
  '01018': [[2026, 0.355, '2025_147_03865']],
  '01030': [
    [2026, 0.3789, '2025_145_03693'],
    [2027, 0.39, '2026_146_03562'],
  ],
  '01043': [
    [2026, 0.28, '2025_144_03637'],
    [2027, 0.3, '2026_146_03544'],
  ],
  '01052': [[2026, 0.2, '2025_143_03602']],
  '01063': [
    [2026, 0.28, '2025_143_03612'],
    [2027, 0.28, '2026_143_03489'],
  ],
  '01001': [
    [2026, 0.33, '2025_146_03784'],
    [2027, 0.33, '2026_142_03442'],
  ],
  '01027': [
    [2026, 0.26, '2025_141_03592'],
    [2027, 0.268, '2026_145_03523'],
  ],
  '01061': [[2027, 0.25, '2026_147_03580']],
  '01901': [[2027, 0.436, '2026_144_03464']],
};
const workRates = {
  '01059': [2026, 5, '2025_146_03826'],
  '01011': [2026, 2.5, '2025_145_03670'],
  '01052': [2026, 3, '2025_143_03602'],
  '01027': [2026, 4, '2025_142_03589'],
  '01004': [2027, 5, '2026_150_03494'],
  '01053': [2026, 5, '2025_147_03843'],
  '01063': [2027, 4, '2026_143_03488'],
};
const townKey = (p) => (p.location ? p.siteTown : p.town);
const filled = (v) => v !== '' && v != null && Number.isFinite(+v) && +v >= 0;
const rounding = (n) => Math.round(n * 100) / 100;
function taxState(p) {
  const key = townKey(p),
    year = p.levyYear === '2027' ? 2027 : 2026;
  const props = propertyRates[key]?.filter((x) => x[0] <= year).at(-1);
  const work = workRates[key]?.[0] <= year ? workRates[key] : null;
  const basis = +p.ibiBase,
    override = filled(p.ibiOverride);
  const special = props?.[3] && p.soilType === 'industrial' && basis >= props[4];
  const rate = override ? +p.ibiOverride : props?.[1];
  const ibi = basis > 0 && rate != null ? rounding((rate * basis) / 100) : null;
  const high = special && !override ? rounding((props[3] * basis) / 100) : null;
  let icio = work?.[1];
  if (key === '01053' && p.buildClass !== 'park') icio = null;
  if (key === '01063')
    icio =
      work && (p.workKind === 'minor' || p.buildClass === 'rehab')
        ? 3
        : work && p.workKind === 'major' && ['general', 'park'].includes(p.buildClass)
          ? 4
          : null;
  if (key === '01027' && ['rehab', 'special'].includes(p.buildClass)) icio = null;
  if (filled(p.icioRate)) icio = +p.icioRate;
  const businessRate = p.profile !== 'self' ? { general: 24, small: 20 }[p.taxGroup] : null;
  const corp =
    businessRate && filled(p.taxable) ? rounding((+p.taxable * businessRate) / 100) : null;
  return { year, key, props, work, icio, rate, high, ibi, corp, businessRate };
}

export { botha, townKey, taxState, propertyRates, workRates };

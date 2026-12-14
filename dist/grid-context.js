'use strict';
// Reference year in Europe/Madrid. The only intraday variation attributed to
// Álava here is an estimate, scaled from each month's Spain-wide hourly shape.
function gridContext(year, index, profiles, data, generation) {
  const { start, n } = index,
    q = profiles.generation[year],
    dem = profiles.demand[year];
  if (data.length !== n * (dem ? 4 : 3)) throw Error('hourly input');
  const locale = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    hourCycle: 'h23',
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  });
  const dates = [],
    sum = Array.from({ length: 12 }, () => [0, 0, 0, 0, 0]);
  for (let i = 0; i < n; i++) {
    const time = (start + i * 3600) * 1000,
      parts = Object.fromEntries(
        locale.formatToParts(time).map((x) => [x.type, x.value]),
      );
    const date = parts.year + '-' + parts.month + '-' + parts.day,
      m = +parts.month - 1,
      h = +parts.hour;
    const weekday = new Date(date + 'T12:00Z').getUTCDay();
    dates.push({ time, date, m, h, wd: weekday >= 1 && weekday <= 5 });
    for (let j = 0; j < (dem ? 4 : 3); j++) sum[m][j] += data[j * n + i];
    sum[m][4]++;
  }
  return dates.map((c, i) => {
    const m = c.m,
      scale = (j) => data[j * n + i] / sum[m][j];
    const wind = scale(0) * q.wind[m] * generation.wind * 1000;
    const solar = scale(1) * q.solar[m] * generation.solar * 1000;
    const hydro = scale(2) * q.hydro[m] * generation.hydro * 1000;
    const chp = (q.chp[m] / sum[m][4]) * generation.chp * 1000;
    const fuel = (generation.fuel * 1000) / n;
    return {
      ...c,
      wind,
      solar,
      hydro,
      chp,
      fuel,
      generation: wind + solar + hydro + chp + fuel,
      demand: dem ? dem.total[m] * scale(3) : null,
    };
  });
}

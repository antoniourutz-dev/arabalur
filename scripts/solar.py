"""Generate ArabaLur PVGIS files from industrial plots.

python scripts/solar.py dist/geo/listings.json /tmp/solar-cache dist/geo
Needs Python 3.10+ with time zone data (Europe/Madrid) and curl. Save the raw cache
outside the public directory. Use an empty cache when deliberately refreshing the cut.

PVGIS v5.3 JRC, c-Si, 1 kWp, fixed 15° south, ventilated (free-standing),
DEM horizon enabled, specified system losses 14 %. One representative lat/lon per
industrial park, mean of the unique parcels' bounding-box centres, not the
centroid of a roof. Does not resolve shades cast by buildings or local roof slope.

solar.json gives annual mean E_y and interannual SD_y (kWh/kWp, 2005–23).
monthlyRaw contains published E_m in Jan..Dec order. monthly rescales these by
E_y / sum(E_m) to reconcile differences from rounding to two decimal places.
hourly[m][h] gives kWh/kWp in an average hour h (local civil time) of a day
in month m (0=January), based on the 2023 shape and normalised monthly totals.
Summing across 24 h and multiplying by calendar days returns monthly[m].
This average shape can bias estimates of clipping. For an hourly load use
the binary below and normalise each calendar month BEFORE taking min(PV, load).

solar-hourly.bin contains sequential 8760-sample blocks ordered as the parks
object keys in solar.json. Each sample is unsigned uint16 little-endian W/kWp,
unscaled hourly PVGIS P rounded to nearest W. Block timestamps are in UTC,
from 2023-01-01 00:10 through 2023-12-31 23:10, at one-hour intervals. Solar
output is zero for the hour pushed beyond the calendar by Europe/Madrid.
PVGIS SARAH-3 timestamps reflect acquisition time, not interval start.
Use as representative power for each hour, not a measured plant time series.
"""
from pathlib import Path
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from calendar import monthrange
import json
import struct
import subprocess
import sys

MADRID = ZoneInfo('Europe/Madrid')
FIRST = datetime(2023, 1, 1, 0, 10, tzinfo=timezone.utc)
TIMES = [FIRST + timedelta(hours=i) for i in range(8760)]
STAMP = [t.strftime('%Y%m%d:%H%M') for t in TIMES]
LOCAL = [t.astimezone(MADRID) for t in TIMES]


def points(coords):
    if isinstance(coords[0], list):
        for part in coords:
            yield from points(part)
    else:
        yield coords[:2]


def locations(features):
    unique = {f['properties']['CODIGO_INTERNO']: f for f in features
              if f['properties']['Tipo_de_Inmueble'] == 'Parcela'}
    groups = defaultdict(list)
    for f in unique.values():
        xy = points(f['geometry']['coordinates'])
        lon, lat = [round((min(a) + max(a)) / 2, 5) for a in zip(*xy)]
        groups[f['properties']['Poligono_Industrial']].append((lat, lon))
    assert len(unique) == 99 and len(groups) == 16
    return {name: [round(sum(v) / len(v), 5) for v in zip(*coords)]
            for name, coords in groups.items()}


def get(cache, lat, lon, hourly):
    method = 'seriescalc' if hourly else 'PVcalc'
    pars = '&startyear=2023&endyear=2023&pvcalculation=1' if hourly else ''
    url = (f'https://re.jrc.ec.europa.eu/api/v5_3/{method}?lat={lat}&lon={lon}'
           f'{pars}&peakpower=1&loss=14&angle=15&aspect=0&outputformat=json')
    filename = cache / f'{lat}_{lon}_{int(hourly)}.json'
    if not filename.exists():
        body = subprocess.check_output(['curl', '-fsSL', '--max-time', '90',
                                        '--retry', '2', url])
    else:
        body = filename.read_bytes()
    response = json.loads(body)
    inputs = response['inputs']
    assert [inputs['location'][k] for k in ('latitude', 'longitude')] == [lat, lon]
    met = inputs['meteo_data']
    assert met['radiation_db'] == 'PVGIS-SARAH3' and met['use_horizon']
    assert met['year_min'] == (2023 if hourly else 2005) and met['year_max'] == 2023
    assert inputs['pv_module'] == dict(technology='c-Si', peak_power=1, system_loss=14)
    mount = inputs['mounting_system']['fixed']
    assert mount['azimuth']['value'] == 0 and mount['slope']['value'] == 15
    assert mount['type'] == 'free-standing'
    if not filename.exists():
        filename.write_bytes(body)
    return response['outputs'], url


def process(cache, coords):
    lat, lon = coords
    long_term, url = get(cache, lat, lon, False)
    last_year, profile_url = get(cache, lat, lon, True)
    totals = long_term['totals']['fixed']
    annual, sd = totals['E_y'], totals['SD_y']
    months = long_term['monthly']['fixed']
    assert [m['month'] for m in months] == list(range(1, 13))
    original = [m['E_m'] for m in months]
    assert 900 < annual < 1600 and 0 < sd < 150 and abs(sum(original)-annual) < 0.07
    monthly = [round(v*annual/sum(original), 6) for v in original]
    monthly[-1] = round(annual-sum(monthly[:-1]), 6)
    series = last_year['hourly']
    assert [v['time'] for v in series] == STAMP
    power = [round(v['P']) for v in series]
    assert min(power) == 0 and 500 < max(power) < 1300
    hour = [[0] * 24 for _ in range(12)]
    for t, watts in zip(LOCAL, power):
        assert t.year == 2023 or watts == 0
        hour[t.month-1][t.hour] += watts
    avg = []
    for m, row in enumerate(hour):
        days = monthrange(2023, m+1)[1]
        norm = monthly[m] / sum(row) / days
        values = [round(x*norm, 8) for x in row]
        assert abs(sum(values)*days-monthly[m]) < 0.0001
        avg.append(values)
    result = dict(lat=lat, lon=lon, annual=annual, sd=sd, monthly=monthly,
                  hourly=avg, monthlyRaw=original, url=url, profileUrl=profile_url)
    return result, struct.pack('<8760H', *power)


def main(src, cache, out):
    cache.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    parks = locations(json.loads(src.read_text())['mapped'])
    data = dict(source='JRC PVGIS 5.3 · SARAH-3', period='2005–2023',
                settings='1 kWp c-Si · 15° S · free-standing · 14% · DEM',
                profilePeriod='2023',
                manual='https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/using-pvgis-5/pvgis-5-user-manual_en',
                parks={})
    binary = bytearray()
    with ThreadPoolExecutor(3) as executor:
        results = executor.map(lambda p: process(cache, p), parks.values())
        for name, (entry, block) in zip(parks, results):
            data['parks'][name] = entry
            binary.extend(block)
            print(name, entry['annual'], entry['sd'], len(block))
    assert len(binary) == 16*8760*2
    (out/'solar-hourly.bin').write_bytes(binary)
    (out/'solar.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))

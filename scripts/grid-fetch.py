"""Download public GIS inputs into an empty working directory. Static cut, December 2026."""
from pathlib import Path
import requests,sys,concurrent.futures as cf,json
root=Path(sys.argv[1])
root.mkdir(parents=True,exist_ok=True)
geo="https://www.geo.euskadi.eus/cartografia/DatosDescarga/"
dfa='https://geo.araba.eus/geoaraba/rest/services/OGC_ARABA/WMS_Lurraldea/MapServer/'
def fetch(f,url,params=None):
 path=root/f
 if path.exists():return
 r=requests.get(url,params=params,timeout=140)
 if not r.ok: raise RuntimeError([r.status_code,f,r.content[:460]])
 if f.endswith('.tif'):assert r.content[:2] in [b'II',b'MM'],r.content[:400]
 if f.startswith('a4'):assert r.json()['features']
 path.write_bytes(r.content)
 print(f,len(r.content),flush=True)
def dem(i):
 x,y=i
 n=1000
 f=f'dem-{x}-{y}.tif'
 fetch(f,'https://www.geo.euskadi.eus/WCS_KARTOGRAFIA',dict(SERVICE='WCS',VERSION='1.0.0',REQUEST='GetCoverage',COVERAGE='MDT_LIDAR_25M_EGUNERATUENA_MAS_ACTUALIZADA',CRS='EPSG:25830',BBOX=f'{x},{y},{x+n*25},{y+n*25}',WIDTH=n,HEIGHT=n,FORMAT='GeoTIFF'))
if __name__=='__main__':
 with cf.ThreadPoolExecutor(3) as ex: list(ex.map(dem,[(x,y) for x in range(475000,563000,25000) for y in range(4700000,4785000,25000)]))
 fetch('mun.zip',geo+'Limites/MUNICIPIOS_5000_ETRS89.zip')
 for k in 'LA':
  fetch('btas'+k+'.zip',geo+'Cartografia_Basica/BTA/SERVICIOS_E_INSTALACIONES/BTA_SER_INSTALACIONES_'+k+'_5000_DICIEMBRE_2025.zip')
 fetch('a46x',dfa+'46/query',dict(where="ID_TIPO=112 AND TIPO_VALO='SUB'",outFields='OBJECTID,TIPO_VALO,ELEM_ALTA,ELEM_MODI,NOMBRE',outSR=25830,f='json'))
 for name,offset in [('a45x',0),('a45y',2000)]:
  fetch(name,dfa+'45/query',dict(where="ID_TIPO=116 AND TENSI_0116='ALT'",outFields='OBJECTID,TENSI_0116,VALOR_0116,ELEM_ALTA,ELEM_MODI,NOMBRE',outSR=25830,resultOffset=offset,f='json'))
 fetch('pv.osm.pbf','https://download.geofabrik.de/europe/spain/pais-vasco/pais-vasco-261212.osm.pbf')

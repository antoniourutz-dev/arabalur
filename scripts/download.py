"""Populate a working directory for prepare.py from the published GIS services."""
import requests, json, pathlib
def get(path,url,params=None):
    resp=requests.get(url,params=params,timeout=100)
    resp.raise_for_status()
    obj=resp.json()
    if 'error' in obj: raise RuntimeError(obj['error'])
    pathlib.Path(path).write_bytes(resp.content)
    return obj
base="https://services3.arcgis.com/FfONGJKatjGGrJ92/arcgis/rest/services/"
layers=get('map.json','https://geoaraba.maps.arcgis.com/sharing/rest/content/items/429fe47626e049e8b739b7bebdd6c40b/data?f=json')['operationalLayers']
for k in [4,5,6,7,8,9,12,13]:
    url=layers[k]['url']+'/query'
    count=get('count'+str(k),url,{'where':'1=1','returnCountOnly':'true','f':'json'})['count']
    for off in range(0,count,1000):
        name='cat'+str(off) if k==7 else 'dataset' if k==12 else 'data'+str(k)
        assert k==7 or count<=1000
        data=get(name,url,dict(where='1=1',outFields='OBJECTID,REF_CATASTRAL,MUNICIPIO' if k==7 else '*',outSR=4326,orderByFields='OBJECTID',resultOffset=off,resultRecordCount=1000,f='geojson'))
        assert len(data['features'])==min(1000,count-off)
for k,n,fields in [(0,98,'CODIGO,DESCRIP'),(1,352,''),(2,505,'SUELO,SUELO_EUSK,TIPO_DE_SU')]:
    url=layers[k]['url']+'/'+str(n)+'/query'
    params=dict(geometry='-3.2,42.4,-2.16,43.2',geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects')
    count=get('zone'+str(n),url,dict(**params,returnCountOnly='true',f='json'))['count']
    if fields:
        a=get('att'+str(n),url,dict(**params,outFields='OBJECTID,'+fields,returnGeometry='false',f='json'))
        assert len(a['features'])==count
    for off in range(0,count,500):
        get('z'+str(n)+'_'+str(off),url,dict(**params,outFields='OBJECTID',geometryPrecision=6,outSR=4326,orderByFields='OBJECTID',resultOffset=off,resultRecordCount=500,f='geojson'))
get('ofm','https://tiles.openfreemap.org/planet')

"""Reversible project coordinates. All offsets are in metres above the local lake.
This is an affine neighbourhood grid matching R2, not an EPSG projected CRS.
Never interpret output Z as geoid height, ellipsoidal height or water depth.
"""
import argparse
import json
import math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
CONTRACT=json.loads((ROOT/'assets/slots.json').read_text(encoding='utf-8-sig'))
LON,LAT=CONTRACT['originLL']
EAST_SCALE,NORTH_SCALE=CONTRACT['metresPerDegree']

def geographic(lon,lat,z=0):
    return ((lon-LON)*EAST_SCALE,(lat-LAT)*NORTH_SCALE,z)

def lonlat(east,north,z=0):
    return (LON+east/EAST_SCALE,LAT+north/NORTH_SCALE,z)

def from_local(x,y,z,key):
    a=CONTRACT['slots'][key]['anchor']
    return tuple(i+j for i,j in zip((x,y,z),a))

def to_local(east,north,z,key):
    a=CONTRACT['slots'][key]['anchor']
    return tuple(i-j for i,j in zip((east,north,z),a))

def web(east,north,z):
    return (east,z,-north)

def from_web(x,y,z):
    return (x,-z,y)

def features():
    rows=[]
    for name,slot in CONTRACT['slots'].items():
        pt=slot['anchor']
        ll=lonlat(*pt)[:2]
        # The local lake reference is a property. GeoJSON's optional coordinate
        # 3 is intentionally not used, as it would imply ellipsoidal height.
        attrs=dict(slot=name,title=slot['label'],layer=slot['layer'],east_m=pt[0],
                   north_m=pt[1],up_from_lake_m=pt[2],radius_m=slot['radius'])
        rows.append(dict(type='Feature',id=name,properties=attrs,geometry=dict(type='Point',coordinates=ll)))
    return dict(type='FeatureCollection',name=CONTRACT['world'],features=rows)

def test():
    for key,t in CONTRACT['slots'].items():
        point=t['anchor']
        assert math.dist(point,geographic(*lonlat(*point)))<1e-7
        assert math.dist(point,from_web(*web(*point)))<1e-12
        sample=(.321312,-.717085,.007821)
        assert math.dist(sample,to_local(*from_local(*sample,key),key))<1e-9
    assert geographic(LON,LAT)==(0,0,0)
    assert geographic(LON,LAT+.01)[1]>0 and web(*geographic(LON,LAT+.01))[2]<0
    print('PASS coordinate arithmetic and north direction',len(CONTRACT['slots']),'anchors')

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('space',choices=['anchors','test','wgs84','blender','web','local'])
    ap.add_argument('point',type=float,nargs='*')
    ap.add_argument('--part',choices=CONTRACT['slots'])
    ap.add_argument('--out',type=Path)
    opt=ap.parse_args()
    if opt.space=='test':
        test()
        return
    if opt.space=='anchors':
        output=features()
    else:
        if len(opt.point)!=3 or not all(math.isfinite(q) for q in opt.point):
            ap.error('Provide three finite numbers, e.g. wgs84 120.142 30.245 0')
        if opt.space=='local' and not opt.part:ap.error('Local coordinates require --part')
        enu=opt.point
        if opt.space=='wgs84':enu=geographic(*opt.point)
        if opt.space=='web':enu=from_web(*opt.point)
        if opt.space=='local':enu=from_local(*opt.point,opt.part)
        output=dict(world=CONTRACT['world'],blenderENU=enu,web=web(*enu),
                    lonLatAndLakeOffset=lonlat(*enu))
        if opt.part:output.update(part=opt.part,localENU=to_local(*enu,opt.part))
    text=json.dumps(output,ensure_ascii=False,indent=2,allow_nan=False)
    if opt.out:
        with opt.out.open('x',encoding='utf-8',newline='\n') as f:f.write(text+'\n')
    else:print(text)
if __name__=='__main__':main()

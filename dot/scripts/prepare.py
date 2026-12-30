"""Project a local OSM extract and Copernicus GLO-30 onto the playable X(east), Z(south) plane.
All geometry in metres. Only geometry and selected nonpersonal feature classes are included.
"""
from pathlib import Path
from coordinates import lonlat
import re, sys, pickle, gzip, json, time, base64
import rasterio as rio
from rasterio.features import rasterize
from affine import Affine
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt, maximum_filter
import numpy as np
import shapely as S
from shapely.geometry import box, Polygon, Point
import shapely.ops as ops
from math import sin,cos,pi,floor,hypot,atan2,ceil
root=Path(__file__).resolve().parent.parent
data=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'scratch/gis'
def load(name): return pickle.load(open(data/(name+'.pkl'),'rb'))
lines,polys=load('lines'),load('polys')
rng=np.random.default_rng(366)
def rnd(a=0,b=1):return rng.uniform(a,b)
def polygons(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    if g.geom_type in ('MultiPolygon','GeometryCollection'):return [p for q in g.geoms for p in polygons(q)]
    return []
def flat(r,scl=100):
    pts=np.asarray(r.coords)
    if len(pts)>1 and np.array_equal(pts[0],pts[-1]):pts=pts[:-1]
    return np.rint(pts*scl).astype(int).ravel().tolist()
def rings(p):return [flat(p.exterior)]+[flat(r) for r in p.interiors if Polygon(r).area>.025]
def clip(g):return S.set_precision(g,.01)
def number(s,default=0):
    v=re.search(r'^[\d\.]+',str(s))
    if not v:return default
    try:return float(v.group())
    except ValueError:return default
def bounds(x,z):return -2770<x<2080 and -2410<z<2240
def mainlake(x,z):return -2270<x<1590 and -2000<z<1750
# OSM relation 2308774 includes the outer lake and the lake within Xiaoyingzhou.
base=next(p for i,t,p in polys if i==2308774 and p.area>1000000)
pools=[]
for i,t,p in polys+lines:
    if t.get('natural')!='water' or t.get('water') in ['wastewater','river','canal']:continue
    if p.geom_type=='LineString':
        if not p.is_ring:continue
        p=Polygon(p)
    if p.area<20 or not bounds(*p.centroid.coords[0]):continue
    pools+=polygons(S.make_valid(p))
water=clip(S.union_all(pools).simplify(.21,preserve_topology=True))
pools=sorted(polygons(water),key=lambda p:-p.area)
shore=water.boundary
S.prepare(water)
print('Water',len(pools),'outer',base.area,'area with nearby ponds',round(water.area),flush=True)
info={'water':[rings(p) for p in pools]}
# Regular ground grid. All partially submerged cells meet the stone quay at the same elevation.
step=24
half=320
origin=-step*half
axis=np.arange(-half,half+1)*step
length=len(axis)
X,Z=np.meshgrid(axis,axis)
trans=Affine.translation(origin,origin)*Affine.scale(step,step)
any_water=rasterize([(water,1)],out_shape=(length-1,length-1),transform=trans,all_touched=True)
edges=rasterize([(shore,1)],out_shape=any_water.shape,transform=trans,all_touched=True)
cut=[]
for j,i in zip(*np.where(edges)):
    x,z=int(axis[i]),int(axis[j])
    land=clip(box(x,z,x+step,z+step).difference(water))
    cut.extend(rings(p) for p in polygons(land) if p.area>.008)
info['cut']=cut
info['blocked']=np.where(any_water.ravel())[0].tolist()
with rio.open(data/'dem.tif') as f:
    col,row=(~f.transform)*lonlat(X,-Z)[:2]
    h=map_coordinates(f.read(1),[row-.5,col-.5],order=2,mode='nearest').astype(float)
def smooth(e0,e1,v):
    q=np.clip((v-e0)/(e1-e0),0,1)
    return q*q*(3-2*q)
# DSM contains roofs and canopy. Suppress urban noise and blend the littoral zone down to lake level.
flat_city=np.maximum(smooth(1150,2100,X)*(1-smooth(100,1400,Z)),smooth(2330,2680,-Z)*smooth(-2700,-1900,X))
shore_grid=maximum_filter(np.pad(any_water,((0,1),(0,1))),size=2)
distance=distance_transform_edt(1-shore_grid)*step
dsm=gaussian_filter(h,.81)
H=1.12+np.maximum(0,dsm-15.6)*smooth(0,75,distance)*(1-flat_city*.975)
def terrace(x,z,r,y,f):
    global H
    b=1-smooth(r,r+f,np.hypot(X-x,Z-z))
    H=H*(1-b)+y*b
terrace(290,1232,47,28.6,62)
terrace(132,-2033,13,63.4,48)
terrace(187,1502,51,4.35,54)
terrace(1440,-902,35,1.12,46)
terrace(-224,-394,40,1.12,10)
H[shore_grid==1]=1.12
# Extra precision near sea level keeps surfaces flush at path junctions.
H=np.round(H*100)/100
info.update({'step':step,'half':half,'height':base64.b64encode(np.rint(H*100).astype('<u2').tobytes()).decode()})
def ground(x,z):
    a,b=x/step+half,z/step+half;i,j=floor(a),floor(b);u,v=a-i,b-j
    a,b,c,d=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]
    return a+(b-a)*u+(c-a)*v if u+v<=1 else d+(c-d)*(1-u)+(b-d)*(1-v)
print('Grid',len(cut),len(info['blocked']),H.max(),flush=True)
# Road class codes. 0 walking path, 1 public road, 2 tree-lined causeway, 3 bridge, 4 jetty, 5 elevated lake walkway.
paths=[];reservations=[];aligned=[]
special={'断桥':(13.0,3.65),'锦带桥':(11,3.6),'西泠桥':(9,2.3),'压堤桥':(8.6,1.9),'跨虹桥':(8.3,2.4),'望山桥':(8.6,2.1),'映波桥':(8.5,1.85),'锁澜桥':(8.2,2.4),'东浦桥':(8.6,2.2),'双投桥':(3.4,.48)}
near=box(-2960,-2650,2380,2580)
far=box(-4190,-3250,3650,3400)
for i,t,p in lines:
    if not ('highway' in t or t.get('man_made')=='pier'):continue
    if 'tunnel' in t or 'area' in t or not p.is_valid or p.length<.4 or not near.intersects(p):continue
    name=t.get('name','')
    hw=t.get('highway')
    w=2.1;ty=0;rise=0
    if t.get('man_made')=='pier':
        if p.is_ring:
            if Polygon(p).area>40:
                # closed jetties, handled by the quay code
                info.setdefault('jetties',[]).append(flat(p))
            continue
        ty=4;w=2.5
    elif not hw or hw in ('proposed','motorway','trunk','elevator','construction','raceway','platform'):continue
    elif name in special:
        w,rise=special[name]
        ty=5 if name=='双投桥' else 3
    elif name in ('白堤','苏堤'):
        w=9.6 if name=='白堤' else 7.9;ty=2
    elif hw in ('footway','path','steps','cycleway','pedestrian','bridleway','track'):
        w={'footway':2.55,'path':1.7,'steps':1.8,'cycleway':2.3,'pedestrian':4.4}.get(hw,2.2)
        if i in (62124940,161451427):w=4.3
        if i==109882459:w=3.8
    else:
        w={'primary':13,'secondary':10,'tertiary':7.5,'residential':6,'service':4,'unclassified':6.8}.get(hw,5)
        ty=1
    if ty<2:
        w=min(18,max(1.4,number(t.get('width'),w)))
        if 'bridge' in t:
            ty=5 if p.length>56 or p.length<13 else 3
            rise=round(min(1.5,p.length*.048),2) if ty==3 else .21
    if not near.contains(p) and p.distance(Point(0,0))>3000:continue
    line=p.simplify(.24)
    if len(line.coords)<2 or max(abs(v) for v in line.bounds)>5900:continue
    if ty<2 and S.intersects(water,line) and line.intersection(water).length>.25:
        # Only the small intersecting spans become boardwalks. A path can be 1 km long.
        paths.append([ty,round(w,2),rise,flat(line)+(flat(line)[:2] if line.is_closed else []),''])
        for span in S.get_parts(line.intersection(water)):
            if span.geom_type!='LineString' or span.length<.25:continue
            lo,hi=sorted([line.project(Point(span.coords[i])) for i in (0,-1)])
            pad=1.1
            frag=ops.substring(line,max(0,lo-pad),min(line.length,hi+pad))
            if frag.length>.1:
                paths.append([5,round(w,2),0,flat(frag),'临水栈道'])
        reservations.append(line.buffer(w/2+.66,quad_segs=2))
        continue
    # Keep closed footpaths closed.
    pts=flat(line)
    if line.is_closed:pts+=pts[:2]
    paths.append([ty,round(w,2),rise,pts,name if ty in [2,3,5] else ''])
    reservations.append(line.buffer(w/2+.66,quad_segs=2))
    if ty==2:aligned.append((name,line,w))
# Additional scenic footpaths in sparsely mapped areas. Keep elevations and exact shoreline test shared.
def addwalk(coords,w=3,ty=0,rise=0,name=''):
    l=S.LineString(coords)
    paths.append([ty,w,rise,flat(l),name])
    reservations.append(l.buffer(w/2+.6))
info['paths']=paths
print('Paths',len(paths))
# Buildings are OSM footprints, inferred height only when absent. Keep select sights for individually built models.
houses=[]
skip=[817478210,1470146566,229726934,30086285,891802456,676314612,975870002,675828181,109882463,1466919304,548331848,676314605,676022006]
for i,t,p in lines+polys:
    if not 'building' in t or i in skip or not far.intersects(p):continue
    if p.geom_type=='LineString':
        if not p.is_ring:continue
        p=Polygon(p)
    if not p.is_valid:continue
    x,z=p.centroid.coords[0]
    if abs(x)>4700 or abs(z)>3600:continue
    area=p.area
    if area<12 or area>100000:continue
    close=mainlake(x,z)
    if not close and area<68:continue
    if not bounds(x,z) and area<135:continue
    dist=shore.distance(p.centroid) if close else 900
    if S.contains(water,p.centroid) and dist>10:continue
    if (x-290)**2+(z-1232)**2 <42**2:continue
    # 0 urban, 1 Jiangnan house, 2 temple, 3 hotel/low modern.
    temple=t['building']=='temple' or '寺' in t.get('name','') or '阁' in t.get('name','')
    traditional=temple or x<1020 and z>-1960 and (area<860 or dist<145) or dist<60 and x<1210
    role=2 if temple else 1 if traditional and area<2350 else 3 if close and (x<1150 or dist<180) else 0
    if role>0:
        floors=1 if role in (1,2) and area<340 else 2 if role in (1,2) or area<280 else int(rnd(2,5))
        y=rnd(5.8,9) if role==2 else 3.15*floors+.4
        if area>1750:y+=2
    else:
        floors=int(rnd(3,7)) if x<1900 and z>-2070 or area<350 else int(rnd(4,11))
        if area>540 and (x>2310 or z<-2310) and rnd()<.24:floors=int(rnd(11,23))
        y=floors*3.15
    y=min(180,max(2.4,number(t.get('height'),number(t.get('building:levels'),0)*3.2 or y)))
    poly=p.simplify(.48 if close else 1.4)
    if not poly.is_valid or poly.area<6:continue
    houses.append([role,round(y,1),flat(poly.exterior),t.get('name','') if role and close else ''])
    if bounds(x,z):reservations.append(poly.buffer(1.1,quad_segs=2))
info['houses']=houses
print('Buildings',len(houses),flush=True)
# Sample trees outside water, structures and paths. In the distance the mountain material supplies the forest floor.
special_clear=[(290,1232,44),(132,-2033,12),(-224,-397,17),(-1001,-958,10),(1450,-902,23),(-37,-1020,16),(-797,-1018,6),(187,1504,12),(793,1020,7),(810,1014,7),(-1452,-732,11),(-443,1176,8),(873,343,9),(-2300,-545,11),(-101,565,10)]
for x,z,r in special_clear:reservations.append(Point(x,z).buffer(r))
# A 1 m raster is used only to accelerate tree placement. Walking and sailing use vector boundaries.
originx,originz=-4200,-3210
sz=(6440,8000)
tr=Affine.translation(originx,originz)
occ=rasterize([(p,1) for p in reservations]+[(water.buffer(1.45),2)],out_shape=sz,transform=tr)
littoral=rasterize([(shore.buffer(18),1)],out_shape=sz,transform=tr)
trees=[];used={}
def plant(x,z,h,k,margin=3):
    if not -4140<x<3750 or not -3110<z<3200:return
    iz,ix=int(z-originz),int(x-originx)
    if occ[iz,ix]:return
    gx,gz=floor(x/7),floor(z/7)
    for vx in range(gx-1,gx+2):
        for vz in range(gz-1,gz+2):
            for a,b in used.get((vx,vz),[]):
                if (x-a)**2+(z-b)**2<margin*margin:return
    used.setdefault((gx,gz),[]).append((x,z))
    trees.extend([round(x*10),round(z*10),round(h*10),k])
for name,line,w in aligned:
    for side in [-1,1]:
        for j,d in enumerate(np.arange(3.4,line.length-2,8.6)):
            a=line.interpolate(d);b=line.interpolate(d+.6)
            vx,vz=b.x-a.x,b.y-a.y;length=hypot(vx,vz)
            if length<.001:continue
            off=side*(w/2+rnd(1.35,2.7))
            plant(a.x-vz*off/length,a.y+vx*off/length,rnd(7.5,11.3) if j%3!=1 else rnd(4.9,6.8),1 if j%3!=1 else 3,5)
for p in pools:
    if p.area<90:continue
    for r in [p.exterior]+list(p.interiors):
        for d in np.arange(rnd(.3,8),r.length,9.1):
            a=r.interpolate(d);b=r.interpolate(d+.6)
            vx,vz=b.x-a.x,b.y-a.y
            for side in [-1,1]:
                x=a.x+vz*side*5.3;z=a.y-vx*side*5.3
                if (x-797)**2+(z-1024)**2<20**2:continue
                if not S.contains_xy(water,x,z):
                    plant(x,z,rnd(6,11),1 if rnd()<.62 else 0,6.8)
# 0 camphor, 1 willow, 2 conifer, 3 ornamental deciduous.
N=232000
xs=rng.uniform(-4140,3730,N);zs=rng.uniform(-3100,3190,N)
for x,z in zip(xs,zs):
    ix=int(x-originx);iz=int(z-originz)
    if occ[iz,ix]:continue
    h=ground(x,z)
    if not bounds(x,z):
        if h<13 and rnd()<.97 or rnd()<.78:continue
    elif (x>1220 and z<450 or z<-2020) and rnd()<.79:continue
    if h<7 and rnd()<.36:continue
    if h>25:
        v=rnd(7.2,14.4);kind=2 if rnd()<.25 else 0
    elif littoral[iz,ix]:
        v=rnd(6,10.6);kind=1 if rnd()<.38 else 0
    else:
        v=rnd(6.6,13);kind=0 if rnd()<.73 else 2 if rnd()<.6 else 3
    plant(x,z,v,kind,6.1 if h>9 else 7.2)
info['trees']=trees
info['wet']=[flat(p) for i,t,p in lines if p.is_ring and (t.get('natural')=='wetland' or i==975870009) and mainlake(*p.centroid.coords[0])]
print('Trees',len(trees)//4,'lotus beds',len(info['wet']),flush=True)
buf=json.dumps(info,ensure_ascii=False,separators=(',',':')).encode()
out=root/'public/lake.bin'
out.write_bytes(gzip.compress(buf,compresslevel=8,mtime=0))
print('Data:',len(buf),'bytes →',out.stat().st_size)
(data/'scene.json').write_bytes(buf)

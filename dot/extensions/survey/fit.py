"""Fit local 3-D survey geometry to an R2 part *before* importing into Blender.

Use a right-handed XYZ frame. Targets can be local metre offsets, world ENU
metres above the virtual lake, or WGS84 longitude, latitude, height above the
same lake. This is a project alignment utility, not a geodetic datum solver.
The original CSV and optional OBJ are copied byte-for-byte to a new directory.
"""
from __future__ import annotations
import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import sys
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from coordinates import CONTRACT,geographic,to_local

UNIT={'m':1.,'cm':.01,'mm':.001}
KEYS=['sx','sy','sz','tx','ty','tz']
def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()

def archive(src,target):
    initial=digest(src)
    with src.open('rb') as incoming,target.open('xb') as out:shutil.copyfileobj(incoming,out,1024*1024)
    if initial!=digest(target) or initial!=digest(src):raise IOError('Changed during copy '+str(src))
    return {'originalName':src.name,'bytes':target.stat().st_size,'sha256':initial}

def load_marks(path,targets,key):
    seen=set()
    rows=[]
    with path.open('r',encoding='utf-8-sig',newline='') as f:
        for i,r in enumerate(csv.DictReader(f),2):
            name=r['id'].strip()
            if not name or name in seen or len(name)>80:raise ValueError('Expected a unique id at row '+str(i))
            seen.add(name)
            kind=r['role'].strip().lower()
            numbers=[float(r[k]) for k in KEYS]
            weight=float((r.get('weight') or '1').strip())
            if kind not in {'control','check'} or weight<=0 or not np.isfinite([*numbers,weight]).all():
                raise ValueError('Check control/check, weight and finite numbers at row '+str(i))
            source=numbers[:3]
            goal=numbers[3:]
            if targets=='wgs84':
                if not (-180<=goal[0]<=180 and -90<=goal[1]<=90):raise ValueError('Use longitude, latitude and relative height')
                goal=geographic(*goal)
            if targets!='local':goal=to_local(*goal,key)
            rows.append({'id':name,'role':kind,'source':source,'targetLocalM':list(goal),'weight':weight})
    return rows

def transform(points,f):
    # Center first. Large absolute coordinates stay in float64 until the final
    # near-origin result is available. Preserve all registration math in JSON.
    xyz=np.asarray(points,dtype=np.float64)-np.asarray(f['sourceOrigin'])
    return xyz @ np.asarray(f['rotation']).T*f['metresPerSourceUnit']+np.asarray(f['targetOriginM'])

def inverse(points,f):
    local=np.asarray(points,dtype=np.float64)-np.asarray(f['targetOriginM'])
    return local@np.asarray(f['rotation'])/f['metresPerSourceUnit']+np.asarray(f['sourceOrigin'])

def solve(rows,unit='m',free_scale=False):
    controls=[r for r in rows if r['role']=='control']
    if len(controls)<3:raise ValueError('At least 3 non-collinear controls are needed')
    weights=np.array([r['weight'] for r in controls],np.float64)
    weights/=weights.sum()
    x=np.asarray([r['source'] for r in controls],np.float64)
    y=np.asarray([r['targetLocalM'] for r in controls],np.float64)
    # Average the offsets to retain sub-millimetre precision in absolute scans.
    a=x[0]+weights@(x-x[0])
    b=y[0]+weights@(y-y[0])
    left=(x-a)*UNIT[unit]
    right=y-b
    shapes=[]
    for sample in (left,right):
        sv=np.linalg.svd(sample*np.sqrt(weights[:,None]),compute_uv=False)
        if sv[0]<1e-9 or sv[1]<1.e-7*sv[0]:
            raise ValueError('Collinear or coincident controls. Select well-spaced corners.')
        shapes.append(sv)
    cross=left.T@(weights[:,None]*right)
    u,d,vt=np.linalg.svd(cross)
    sign=-1 if np.linalg.det(vt.T@u.T)<0 else 1
    if sign==-1 and min(q[2]/q[0] for q in shapes)>1e-5:
        raise ValueError('Reflection detected. Check handedness, axes and point correspondences.')
    diagonal=np.array([1.,1.,float(sign)])
    rotation=(vt.T*diagonal)@u.T
    if not math.isclose(np.linalg.det(rotation),1.,abs_tol=1e-10):raise ValueError('Invalid rotation')
    estimated=float(d@diagonal)/float(weights@np.square(left).sum(axis=1))
    scale=estimated if free_scale else 1.
    if not np.isfinite(scale) or scale<=0:raise ValueError('Invalid scale')
    factor=UNIT[unit]*scale
    matrix=np.eye(4)
    matrix[:3,:3]=rotation*factor
    matrix[:3,3]=b-rotation@a*factor
    fit={'sourceOrigin':a.tolist(),'targetOriginM':b.tolist(),'rotation':rotation.tolist(),
         'metresPerSourceUnit':factor,'scaleCorrection':scale,'suggestedScaleCorrection':estimated,
         'freeScale':bool(free_scale),'sourceUnit':unit,'matrix4x4':matrix.tolist(),
         'inverse4x4':np.linalg.inv(matrix).tolist(),'matrixConvention':'row-major, left-multiply a homogeneous column vector',
         'shapeSingularValuesM':[v.tolist() for v in shapes]}
    for row in rows:
        point=transform(row['source'],fit)
        delta=(point-np.array(row['targetLocalM']))*1000.
        row.update(fittedLocalM=point.tolist(),residualMm=delta.tolist(),distanceMm=float(np.linalg.norm(delta)))
    def summary(role):
        sel=[r for r in rows if r['role']==role]
        if not sel:return {'n':0}
        err=np.asarray([r['distanceMm'] for r in sel])
        wt=np.asarray([r['weight'] for r in sel])
        return dict(n=len(sel),rmsMm=float(np.sqrt(np.mean(err**2))),maxMm=float(err.max()),
                    weightedRmsMm=float(np.sqrt(np.average(err**2,weights=wt))),worst=sel[int(err.argmax())]['id'])
    results={'control':summary('control'),'check':summary('check')}
    warnings=[]
    if abs(estimated-1)>.02:warnings.append('Scale estimate differs from nominal by over 2%. Check source units.')
    if min(q[2]/q[0] for q in shapes)<1e-5:warnings.append('Controls are coplanar. Check the off-plane direction independently.')
    if not results['check']['n']:warnings.append('No independent check points were supplied.')
    return fit,results,warnings

def aligned_obj(src,dest,fit):
    """Make a plain OBJ geometry derivative. Stream large files without loading the mesh.
    Preserve topology, face order, texture coordinates, normal directions and
    vertex colour suffixes. Do not load material libraries during registration.
    """
    count=faces=0
    low=np.full(3,np.inf);high=-low
    rot=np.asarray(fit['rotation'])
    with src.open('rb') as inp,dest.open('xb') as output:
        output.write(b'# WestLake local ENU XYZ, metres. Geometry reference only.\n')
        for i,raw in enumerate(inp,1):
            if i==1:raw=raw.removeprefix(b'\xef\xbb\xbf')
            p=raw.split(None,4)
            if not p:continue
            token=p[0]
            if token in (b'v',b'vn'):
                if len(p)<4:raise ValueError('Bad OBJ row '+str(i))
                xyz=np.asarray([float(v) for v in p[1:4]],np.float64)
                if not np.isfinite(xyz).all():raise ValueError('OBJ requires finite positions and normals')
                if token==b'v':
                    xyz=transform(xyz,fit)
                    low=np.minimum(xyz,low);high=np.maximum(xyz,high)
                    count+=1
                else:xyz=rot@xyz
                suffix=b' '+p[4].rstrip() if len(p)>4 else b''
                output.write(token+b' '+b' '.join(format(v,'.17g').encode('ascii') for v in xyz)+suffix+b'\n')
            elif token in (b'vt',b'f',b'l',b'p',b'o',b'g',b's'):
                if token==b'f':faces+=1
                output.write(raw if raw.endswith(b'\n') else raw+b'\n')
            elif token in (b'usemtl',b'mtllib') or token.startswith(b'#'):continue
            else:raise ValueError('Unsupported record in this geometry-only OBJ at line '+str(i)+': '+repr(token))
    if not count:raise ValueError('Empty OBJ')
    return dict(points=count,faces=faces,minM=low.tolist(),maxM=high.tolist(),sha256=digest(dest),file=dest.name)

def write_json(p,data):
    with p.open('x',encoding='utf8',newline='\n') as out:
        json.dump(data,out,ensure_ascii=False,indent=2,allow_nan=False)
        out.write('\n')

def run(args):
    key=args.slot
    if not re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}',args.new) or re.fullmatch('(?i:con|prn|aux|nul|com[0-9]|lpt[0-9])',args.new):
        raise ValueError('Choose a portable new name')
    if args.max_mm is not None and (not math.isfinite(args.max_mm) or args.max_mm<=0):
        raise ValueError('Choose a positive threshold in mm')
    if args.obj and args.obj.suffix.lower()!='.obj':raise ValueError('Expected a .obj file')
    d=ROOT/'authoring/survey'/args.new
    d.mkdir(parents=True,exist_ok=False)
    data=d/'input'
    data.mkdir()
    marks=data/'control.csv'
    inputs={'control.csv':archive(args.csv,marks)}
    if args.obj:inputs['source.obj']=archive(args.obj,data/'source.obj')
    rows=load_marks(marks,args.target,key)
    fit,results,notes=solve(rows,args.unit,args.free_scale)
    max_error=max(r['distanceMm'] for r in rows)
    passed=args.max_mm is None or max_error<=args.max_mm
    doc=dict(schema=CONTRACT['schema'],world=CONTRACT['world'],slot=key,anchor=CONTRACT['slots'][key]['anchor'],
           sources=inputs,targets=args.target,transform=fit,statistics=results,warnings=notes,rows=rows,
           accepted=passed,limitMm=args.max_mm,dataset=args.new,description=args.description)
    if passed and args.obj:
        doc['obj']=aligned_obj(data/'source.obj',d/'local.obj',fit)
        if max(map(abs,doc['obj']['minM']+doc['obj']['maxM']))>CONTRACT['slots'][key]['radius']*1.8:
            notes.append('Data exceeds the current web extent. Review the alignment or the part boundary.')
    write_json(d/'alignment.json',doc)
    print('Control and independent check',json.dumps(results,ensure_ascii=False))
    for w in notes:print('NOTE',w)
    if not passed:raise SystemExit('Exceeded chosen tolerance. Retained the report and originals. No reference mesh was produced.')
    print('New alignment',d)
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('new',help='New immutable dataset label')
    cli.add_argument('slot',choices=CONTRACT['slots'].keys())
    cli.add_argument('csv',type=Path)
    cli.add_argument('--obj',type=Path)
    cli.add_argument('--target',choices=('local','world','wgs84'),default='local')
    cli.add_argument('--unit',choices=UNIT,default='m')
    cli.add_argument('--free-scale',action='store_true')
    cli.add_argument('--max-mm',type=float)
    cli.add_argument('--description',default='')
    run(cli.parse_args())
if __name__=='__main__':main()

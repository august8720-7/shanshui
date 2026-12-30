# SPDX-License-Identifier: GPL-3.0-or-later
"""Choose unbroken stone within the existing source and soften exposed edges.

Use only on fresh independent demonstration versions. All three disciplines
have distinct data. The former UV layer is retained, select it to compare.
Leave every walkway, inscription, measured contact and original file alone.
"""
import sys,math,random,hashlib
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pipeline'))
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'variants'))
from xihu_core import *
from separate import overview,digest_model
from collections import defaultdict

# Intervals measured in concrete_tiles_02. These coordinates are valid for
# the HD EXR, low web derivative and both large web packs. Blender UV is from
# the bottom. A margin also avoids dark seams entering at lower mip levels.
REGIONS=[]
for col,cx in enumerate((.167,.336,.501,.667,.837)):
    for row in (0,1):
        mid=1-(.398 if col%2 else .2317)-row/3
        REGIONS.append((cx,mid))

def stone_patch(obj,level):
    mesh=obj.data
    stones={i for i,m in enumerate(mesh.materials) if m and m.get('xh.material')=='marble'}
    if not stones or '铺面' in obj.name:return None
    if not mesh.uv_layers.get('UVMap') or mesh.uv_layers.get('XH_R2_SOURCE'):
        raise ValueError('A fresh asset with its own original UV map is needed')
    if len(obj.modifiers) or mesh.users>1:raise ValueError('Keep user-edited meshes in an independent asset')
    original=mesh.uv_layers['UVMap']
    mesh.uv_layers.active=original
    mesh.uv_layers.new(name='XH_R2_SOURCE',do_init=True)
    # Adding a data layer can invalidate previous RNA handles.
    mesh.uv_layers.active=mesh.uv_layers['UVMap']
    mesh.uv_layers['UVMap'].active_render=True
    uv=mesh.uv_layers['UVMap'].data
    saved=mesh.uv_layers['XH_R2_SOURCE'].data
    if any((a.uv-b.uv).length>1.e-6 for a,b in zip(uv,saved)):raise ValueError('Missing original UV')
    edges=defaultdict(list)
    adjusted=set()
    for p in mesh.polygons:
        for edge in p.edge_keys:edges[edge].append(p.index)
        if p.material_index not in stones:continue
        # A large laid horizontal surface is paving, not a single block.
        if p.normal.z>.90 and p.area>4.8:continue
        points=[mesh.vertices[i].co.copy() for i in p.vertices]
        axis=max((b-a for a,b in zip(points,points[1:]+points[:1])),key=lambda v:v.length_squared)
        if axis.length<1e-8:continue
        axis.normalize()
        cross=axis.cross(p.normal).normalized()
        # Each face uses one solid stone area. V follows the long direction.
        u=[v.dot(cross) for v in points];v=[w.dot(axis) for w in points]
        x,y=(max(u)+min(u))/2,(max(v)+min(v))/2
        w,h=max(u)-min(u),max(v)-min(v)
        if min(w,h)<1e-7:continue
        rng=random.Random(4283+p.index*31+len(points))
        cu,cv=rng.choice(REGIONS)
        cu+=rng.uniform(-.0026,.0026)
        cv+=rng.uniform(-.007,.007)
        scale=min(.128/w,.271/h,rng.uniform(.192,.312))
        # Keep some variation across the width of narrow milled strips.
        sx=max(scale,min(.046/w,.46))
        sign=1. if rng.randrange(2) else -1.
        for loop,du,dv in zip(p.loop_indices,u,v):
            a,b=(du-x)*sx,(dv-y)*scale
            if abs(a)>.065 or abs(b)>.136:raise ValueError('Texture patch exceeds one block')
            uv[loop].uv=(cu+sign*a,cv+sign*b)
        adjusted.add(p.index)
    if not adjusted:raise ValueError('Could not locate dressed stone')
    selected=0
    if level!='XH_WEB_FAR':
        if mesh.attributes.get('bevel_weight_edge'):raise ValueError('Existing bevel weights require manual review')
        weight=mesh.attributes.new('bevel_weight_edge','FLOAT','EDGE')
        for e in mesh.edges:
            ids=edges[e.key]
            if len(ids)!=2 or not all(i in adjusted for i in ids):continue
            a,b=[mesh.polygons[i] for i in ids]
            if a.normal.dot(b.normal)>.763 or min(a.area,b.area)<.0016:continue
            if (mesh.vertices[e.vertices[0]].co-mesh.vertices[e.vertices[1]].co).length<.021:continue
            weight.data[e.index].value=1.
            selected+=1
        if selected:
            m=obj.modifiers.new('石作 · 选边倒角','BEVEL')
            m.limit_method='WEIGHT'
            m.width=.0045 if level=='XH_MODEL' else .0032
            m.segments=3 if level=='XH_MODEL' else 1
            m.use_clamp_overlap=True
            m.harden_normals=True
            m.affect='EDGES'
    mesh.update()
    obj['xh.cutFaces']=len(adjusted)
    obj['xh.cutEdges']=selected
    return dict(object=obj.name,stoneFaces=len(adjusted),weightedEdges=selected,triangles=sum(len(f.vertices)-2 for f in mesh.polygons))

def main():
    current_role('ART');check_external()
    dst=destination()
    if not overview()['independent'] or scene.get('xh.webBasis')!=digest_model():
        raise ValueError('Only pass in unedited, independent demo files')
    if scene['xh.slot']!=job['id'] or scene.get('xh.cut'):raise ValueError('This study requires a fresh matching asset')
    if dst.parent!=Path(bpy.data.filepath).resolve().parent:raise ValueError('Keep the new version beside its starter')
    for name in ('XH_MODEL','XH_WEB','XH_WEB_FAR'):
        info=[stone_patch(o,name) for o in bpy.data.collections[name].all_objects if o.type=='MESH']
        info=[v for v in info if v]
        if not info:raise ValueError('Missing matching stone in '+name)
        print('Dressed',name,json.dumps(info,ensure_ascii=False),flush=True)
    bpy.context.view_layer.update()
    scene['xh.webBasis']=digest_model()
    scene['xh.webParent']=job['parent']
    scene['xh.webParentHash']=job['parentHash']
    scene['xh.webVersion']=dst.stem
    scene['xh.cut']='stone-v1'
    document('04 石作与表面','''双份 UV。UVMap 对齐原始石材的无接缝区间。XH_R2_SOURCE 保存这一步之前的 UV。
栏柱、拱石和题名石选用单块石料的表面。铺面保留原纹理。母版与近景的倒角均为可调修改器。
三层网格与材质独立。原始 EXR 和贴图仍是共享源，重绘贴图之前请先复制。
换用其他图集时，应重新展开受影响网格的 UV 或调整脚本中的区域。''')
    save_new(dst,False)
main()

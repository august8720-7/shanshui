# SPDX-License-Identifier: GPL-3.0-or-later
"""Reference import in a fresh, independent asset. Never merges or publishes."""
import math,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pipeline'))
from xihu_core import *

def guide_obj(path,metadata,limit,group):
    # Topology is carried only when all vertices fit. On very large inputs the
    # preview becomes an explicitly marked point subset, with source untouched.
    total=int(metadata['points'])
    stride=max(1,math.ceil(total/limit))
    faces_ok=stride==1 and int(metadata['faces'])<=limit*5
    vertices=[];indices=[];count=0
    with path.open('rb') as f:
        for line in f:
            word=line.split()
            if not word:continue
            if word[0]==b'v':
                if not count%stride:vertices.append(tuple(float(v) for v in word[1:4]))
                count+=1
            elif word[0]==b'f' and faces_ok:
                face=[]
                for s in word[1:]:
                    if s.startswith(b'#'):break
                    n=int(s.split(b'/')[0])
                    if n==0:raise ValueError('OBJ indices must not be zero')
                    pos=n-1 if n>0 else count+n
                    if pos<0 or pos>=total:raise ValueError('Bad face index')
                    face.append(pos)
                if len(face)<3:raise ValueError('Face needs at least 3 vertices')
                indices.append(tuple(face))
    if count!=total or len(vertices)!=math.ceil(total/stride):raise ValueError('Unexpected point count')
    title='配准参考 · '+('局部网格' if indices else '点位参考')
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(vertices,[],indices)
    if mesh.validate(verbose=False):raise ValueError('Invalid reference faces. Use --points-only for control marks.')
    mesh.update()
    obj=bpy.data.objects.new(title,mesh)
    obj.display_type='WIRE'
    obj.color=(.043,.59,.77,1.)
    obj.show_in_front=True
    obj.hide_render=True
    obj['xh.reference']='mesh'
    obj['原始点数']=total
    obj['显示步长']=stride
    group.objects.link(obj)
    print('Reference points',len(vertices),'stride',stride,'faces',len(indices))

def markers(group,data):
    radius=max(.018,min(.175,slots[data['slot']]['radius']*.0035))
    vertices=[];edges=[]
    for row in data['rows']:
        check=row['role']=='check'
        diff=row['distanceMm']
        tag='检查点' if check else '控制点'
        title=tag+' · '+row['id']+'   '+format(diff,'.3f')+' mm'
        for goal in (True,False):
            obj=bpy.data.objects.new(title if goal else '拟合 · '+row['id'],None)
            obj.empty_display_type='SPHERE' if goal else 'PLAIN_AXES'
            obj.empty_display_size=radius*(1 if goal else 1.3)
            obj.show_in_front=True
            obj.show_name=goal
            obj.hide_render=True
            obj.location=row['targetLocalM'] if goal else row['fittedLocalM']
            obj['xh.id']=row['id']
            obj['xh.reference']='target' if goal else 'estimate'
            obj['xh.errorMm']=float(diff)
            group.objects.link(obj)
        if diff>.0001:
            index=len(vertices)
            vertices.extend((tuple(row['targetLocalM']),tuple(row['fittedLocalM'])))
            edges.append((index,index+1))
    if edges:
        mesh=bpy.data.meshes.new('残差原长')
        mesh.from_pydata(vertices,edges,[])
        obj=bpy.data.objects.new('拟合残差 · 原长',mesh)
        obj.hide_render=True;obj.show_in_front=True;obj['xh.reference']='residuals'
        group.objects.link(obj)

def main():
    current_role('ART')
    check_external()
    file=Path(job['alignment'])
    data=read(file)
    if not data['accepted'] or data['slot']!=scene['xh.slot'] or data['world']!=scene['xh.world'] or tuple(data['anchor'])!=tuple(scene['xh.anchor']):
        raise ValueError('Mismatched asset or project')
    if scene.unit_settings.scale_length!=1:raise ValueError('Metres required')
    marker=data['dataset']
    guides=bpy.data.collections['XH_GUIDES']
    prev=next((c for c in guides.children if c.get('xh.survey')==marker),None)
    if job['mode']=='check':
        assert prev and prev.hide_render
        items=set(prev.all_objects)
        for name in ('XH_MODEL','XH_WEB','XH_WEB_FAR','XH_WALK','XH_BLOCK'):
            group=bpy.data.collections.get(name)
            if group:assert not items.intersection(group.all_objects)
        assert all(o.hide_render for o in items)
        targets={o['xh.id']:o for o in items if o.get('xh.reference')=='target'}
        assert len(targets)==len(data['rows'])
        for row in data['rows']:
            assert (targets[row['id']].location-Vector(row['targetLocalM'])).length<.00001
        meshes=[o for o in items if o.get('xh.reference')=='mesh']
        if data.get('obj') and not job['only']:
            assert len(meshes)==1 and len(meshes[0].data.vertices)<=job['points']
        else:assert not meshes
        print('PASS reference is separate, non-rendering, local and excluded from all visual and collision groups',len(targets))
        return
    if job['mode']!='create' or prev:raise ValueError('Use a fresh survey and name')
    dest=destination()
    group=add_collection(guides,'测量参考 · '+marker,'REFERENCE')
    group['xh.survey']=marker
    group['xh.description']=data['description']
    group.hide_render=True
    group.color_tag='COLOR_05'
    markers(group,data)
    if data.get('obj') and not job['only']:
        guide_obj(file.parent/'local.obj',data['obj'],job['points'],group)
    document('测量参考 · '+marker,'标记与线框位于 XH_GUIDES 下，只用于比对。\n'+data['description']+
           '\n球形为目标位置，十字为拟合位置。误差为毫米。残差线段按原长度显示。\n'+
           '请结合原始资料与独立检查点判断可靠性。文件在 authoring/survey/'+marker+'/alignment.json。')
    save_new(dest,False)
main()

# SPDX-License-Identifier: GPL-3.0-or-later
"""Evaluate tagged collections under the scene's LOCAL layer in a separate process.
No save_mainfile. Each temporary scene is evaluated and exported to two isolated GLBs in memory.
Local coordinates are computed before evaluating web decimation.
"""
import json,math,re,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'pipeline'))
from xihu_core import *
sys.path.insert(0,str(Path(__file__).resolve().parent))
from export_local import emit
from mathutils import Vector

def validate_float(value,minimum,maximum):
    n=float(value)
    if not (math.isfinite(n) and minimum<=n<=maximum):raise ValueError('Expected finite number in '+str((minimum,maximum)))
    return n

def check_label(value):
    if (not isinstance(value,str) or not value.strip() or len(value)>60 or
        re.search(r'[<>&"\\\x00-\x1f]',value)):
        raise ValueError('Choose plain text for the label, without markup.')
    return value.strip()

def local_mesh(source,deps,anchor):
    evaluated=source.evaluated_get(deps)
    mesh=bpy.data.meshes.new_from_object(evaluated,preserve_all_data_layers=True,depsgraph=deps)
    if not mesh or len(mesh.polygons)==0:
        raise ValueError('Missing geometry. Realize instances in a web copy or use SKIP on '+source.name)
    for i,material in enumerate(list(mesh.materials)):
        if i<len(evaluated.material_slots):
            active=evaluated.material_slots[i].material
            mesh.materials[i]=active.original if active else None
    if source.type=='MESH' and any(q.type=='NODES' for q in source.modifiers):
        print('Check Geometry Nodes instances on',source.name)
    matrix=evaluated.matrix_world.copy()
    matrix.translation-=anchor
    if abs(matrix.determinant())<1e-10:raise ValueError('Invalid transform '+source.name)
    mesh.transform(matrix)
    if matrix.determinant()<0:mesh.flip_normals()
    mesh.update()
    return mesh

def make_part(c,spec,folder):
    tree=bpy.data.scenes.new('Field · '+spec['id'])
    tree.unit_settings.system='METRIC'
    tree.unit_settings.scale_length=1.
    for k,v in [('role','ART'),('schema',contract['schema']),('world',contract['world']),
                ('slot',spec['id']),('anchor',spec['anchor'])]:
        tree['xh.'+k]=v
    groups={k:add_collection(tree.collection,k) for k in ('XH_WEB','XH_WEB_FAR','XH_WALK','XH_BLOCK')}
    if any(g.name!=name for name,g in groups.items()):
        raise ValueError('Avoid local collections named XH_WEB, XH_WEB_FAR, XH_WALK or XH_BLOCK in the assembly')
    anchor=Vector(spec['anchor'])
    roles={k:[] for k in ('AUTO','DETAIL','NEAR','FAR','BLOCK','WALK','SKIP')}
    for ob in sorted(c.all_objects,key=lambda ob:ob.name):
        flag=ob.get('xh.fieldRole','AUTO')
        if flag not in roles:raise ValueError('Unknown field role '+str(flag))
        if flag=='SKIP' or (flag=='AUTO' and ob.hide_render):continue
        if ob.instance_collection or ob.instance_type!='NONE':
            raise ValueError('Please realize collection instances on a web copy and mark the original SKIP. '+ob.name)
        if ob.type in {'LIGHT','CAMERA','SPEAKER'} or ob.type=='EMPTY' and flag=='AUTO':continue
        if flag=='BLOCK':
            if ob.type!='EMPTY':raise ValueError('Use empty objects as blockers')
        elif flag=='WALK':
            if ob.type!='MESH':raise ValueError('Use thin mesh footprints for walk surfaces')
        elif ob.type not in {'MESH','FONT','CURVE','SURFACE'}:
            raise ValueError('Mark unsupported objects as SKIP or use a static mesh. '+ob.name)
        if ob.hide_viewport or not bpy.context.view_layer.objects.get(ob.name):
            raise ValueError('Enable this object or mark SKIP in the scene before export. '+ob.name)
        roles[flag].append(ob)
    near=roles['NEAR'] or roles['AUTO']+roles['DETAIL']
    far=roles['FAR'] or (roles['NEAR'] if roles['NEAR'] else roles['AUTO']) or near
    # Explicit opt-in for demo lettering. This is the disposable export process.
    for ob in near+far:
        if ob.type=='FONT' and ob.get('xh.webResolution'):
            ob.data.resolution_u=int(validate_float(ob['xh.webResolution'],1,20))
            ob.data.extrude=0
            ob.data.bevel_depth=0
    bpy.context.view_layer.update()
    if not near:raise ValueError('No visual meshes in '+c.name)
    deps=bpy.context.evaluated_depsgraph_get()
    cache={}
    materials={}
    def get(ob):
        if ob not in cache:
            cache[ob]=local_mesh(ob,deps,anchor)
            mesh=cache[ob]
            for i,material in enumerate(list(mesh.materials)):
                if material:
                    if material not in materials:materials[material]=material.copy()
                    mesh.materials[i]=materials[material]
        return cache[ob]
    for name,objects in (('XH_WEB',near),('XH_WEB_FAR',far),('XH_WALK',roles['WALK'])):
        for source in objects:
            data=get(source)
            item=bpy.data.objects.new('WL · '+source.name,data)
            item['xh.fieldSource']=source.name
            groups[name].objects.link(item)
            if name=='XH_WEB_FAR' and not roles['FAR'] and spec['ratio']<1 and len(data.polygons)>=spec['limit'] and not source.get('xh.keep_web'):
                mod=item.modifiers.new('Web · Far','DECIMATE')
                mod.ratio=spec['ratio']
                mod.use_collapse_triangulate=True
    for ob in roles['BLOCK']:
        ev=ob.evaluated_get(deps)
        item=bpy.data.objects.new('Block · '+ob.name,None)
        item.location=ev.matrix_world.translation-anchor
        r=ob.empty_display_size*max(abs(v) for v in ev.matrix_world.to_scale()[:2])
        item['xh.radius']=validate_float(ob.get('xh.radius',r),.001,spec['radius'])
        groups['XH_BLOCK'].objects.link(item)
    # Do not serialize a partial .blend library or operate on the artist's
    # scene. Reuse the core glTF exporter on a private scene in this process.
    key=spec['id']
    window=bpy.context.window
    original=window.scene
    try:
        window.scene=tree
        bpy.context.view_layer.update()
        for level in ('near','far'):
            target=folder/(key+'-'+level+'.glb')
            if target.exists():raise FileExistsError(target)
            emit(tree,key,level,target)
            if not target.is_file():raise RuntimeError('Missing GLB '+str(target))
    finally:
        window.scene=original
        bpy.context.view_layer.update()
    info={k:len(g.all_objects) for k,g in groups.items()}
    # Free the staging scene and bookkeeping names only. Leave every source object alone.
    for group in groups.values():
        for obj in list(group.objects):bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.collections.remove(group)
    bpy.data.scenes.remove(tree)
    for mesh in cache.values():
        if not mesh.users:bpy.data.meshes.remove(mesh)
    for material in materials.values():
        if not material.users:bpy.data.materials.remove(material)
    return info

def setting(c):
    key=c['xh.field']
    if not isinstance(key,str) or not re.fullmatch('field-[a-z0-9][a-z0-9-]{0,42}',key) or key in slots:
        raise ValueError('Use a unique id starting with field- in '+c.name)
    a=list(c['xh.pivot'])
    if len(a)!=3:raise ValueError('Expected 3D anchor')
    a=[validate_float(v,-16000,16000) for v in a]
    radius=validate_float(c.get('xh.radius',25),.1,500)
    near=validate_float(c.get('xh.near',90),radius,14999)
    far=validate_float(c.get('xh.far',350),near+.01,15000)
    result=dict(id=key,label=check_label(c.get('xh.title',c.name)),anchor=a,radius=radius,near=near,far=far,
             ratio=validate_float(c.get('xh.ratio',.32),.02,1),limit=int(validate_float(c.get('xh.limit',180),4,1e8)))
    if c.get('xh.visit'):
        watch=list(c['xh.visit'])
        if len(watch)!=5:raise ValueError('Expected X,Y,yaw,pitch,fov')
        x,y,yaw,pitch,fov=map(float,watch)
        if not all(math.isfinite(v) for v in watch) or not (-2780<=x<=2010 and -2190<=y<=2310 and
              -360<=yaw<=360 and -80<=pitch<=80 and 22<=fov<=90):
            raise ValueError('Check viewpoint '+key)
        result['place']=dict(id=key,title=result['label'],detail=check_label(c.get('xh.about','走近观看 '+result['label'])),
          x=x,z=-y,yaw=yaw,pitch=pitch,fov=fov,marker=[a[0],a[2]+2.75,-a[1]])
        parent=c.get('xh.local')
        if parent:result['place']['local']=check_label(parent)
    return result

def main():
    current_role('ASSEMBLY')
    if scene.get('xh.world')!=contract['world'] or scene.unit_settings.scale_length!=1.:
        raise ValueError('Keep the same world frame and scale')
    check_external()
    overlay=child_role(scene.collection,'LOCAL')
    path=Path(job['dir'])
    patches={}
    seen=set()
    bpy.context.view_layer.update()
    for group in sorted(overlay.children_recursive,key=lambda g:g.name):
        if not group.get('xh.field'):continue
        spec=setting(group)
        key=spec['id']
        if group.library or key in patches or any(ob in seen for ob in group.all_objects):
            raise ValueError('Overlapping layers or IDs. Each field collection must be local and independent. '+key)
        if any(c.get('xh.field') for c in group.children_recursive):raise ValueError('Field layers cannot contain another field layer')
        seen.update(group.all_objects)
        spec['objects']=make_part(group,spec,path)
        patches[key]=spec
        print('Field',key,spec['objects'],flush=True)
    external=[]
    manual=[]
    for kind,group in [('image',bpy.data.images),('font',bpy.data.fonts),('blend',bpy.data.libraries)]:
        for item in group:
            text=getattr(item,'filepath','')
            if not text or text=='<builtin>' or getattr(item,'packed_file',None):continue
            if kind=='image' and item.source in {'VIEWER','GENERATED'}:continue
            if kind=='image' and item.source in {'SEQUENCE','TILED'}:
                manual.append(item.name)
                continue
            f=linked_file(item) if kind=='blend' else Path(bpy.path.abspath(text,library=item.library)).resolve()
            if not f.is_file():raise FileNotFoundError(f)
            if f.is_relative_to(root) and text.startswith('//'):external.append(f.relative_to(root).as_posix())
            else:manual.append(item.name)
    data=dict(schema=contract['schema'],world=contract['world'],base=scene['xh.version'],parts=patches,dependencies=sorted(set(external)),manual=sorted(set(manual)),
             sourceFrame=scene.frame_current,blender=bpy.app.version_string)
    with (path/'input.json').open('x',encoding='utf8') as f:json.dump(data,f,indent=2,ensure_ascii=False,allow_nan=False)
main()

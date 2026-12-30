# SPDX-License-Identifier: GPL-3.0-or-later
"""Static web snapshots. Run by make.mjs in a clean Blender process.
The source asset is opened for reading. Only a *new* version may be saved.
"""
import array,hashlib,json,sys,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pipeline'))
from xihu_core import *

MODEL,NEAR,FAR='XH_MODEL','XH_WEB','XH_WEB_FAR'
VISUAL={'MESH','CURVE','SURFACE','FONT'}
def root_collection(name):
    c=bpy.data.collections.get(name)
    if c is None or c.library or scene.collection.children.get(name)!=c:
        raise ValueError('Expected a local top-level collection '+name)
    return c

def geometry(group):
    return [x for x in group.all_objects if x.type in VISUAL]

def resources(group):
    objects=geometry(group)
    return (set(objects),set(o.data for o in objects),
            {s.material for o in objects for s in o.material_slots if s.material})

def overview():
    groups=[root_collection(n) for n in (MODEL,NEAR,FAR)]
    data=[resources(c) for c in groups]
    counts={c.name:len(d[0]) for c,d in zip(groups,data)}
    overlap={}
    for i,j in [(0,1),(0,2),(1,2)]:
        overlap[groups[i].name+' + '+groups[j].name]=dict(zip(
            ['objects','geometry','materials'],[len(a.intersection(b)) for a,b in zip(data[i],data[j])]))
    return dict(objects=counts,overlap=overlap,independent=all(counts.values())
                and not any(any(entry.values()) for entry in overlap.values()))

def digest_model():
    """A repeatable edit indicator for primary geometry, not a material hash."""
    hasher=hashlib.sha256()
    def add(value):hasher.update(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode('utf-8')+b'\0')
    def numbers(items,field,n,code='f'):
        buf=array.array(code,[0])*(len(items)*n)
        if len(items):items.foreach_get(field,buf)
        hasher.update(buf.tobytes())
    for obj in sorted(root_collection(MODEL).all_objects,key=lambda x:x.name):
        add([obj.name,obj.type,[round(n,5) for row in obj.matrix_world for n in row],
             [m.name for m in obj.modifiers],[s.material.name if s.material else None for s in obj.material_slots],
             obj.get('xh.skip_web',False),obj.get('xh.keep_web',False)])
        d=obj.data
        if obj.type=='MESH':
            add([len(d.vertices),len(d.edges),len(d.polygons),len(d.loops)])
            numbers(d.vertices,'co',3)
            numbers(d.loops,'vertex_index',1,'i')
            numbers(d.polygons,'loop_start',1,'i')
            numbers(d.polygons,'material_index',1,'i')
            for uv in d.uv_layers:numbers(uv.data,'uv',2)
        elif obj.type in {'CURVE','SURFACE'}:
            add([d.bevel_depth,d.bevel_resolution,d.extrude,d.resolution_u])
            for s in d.splines:
                add([s.type,s.use_cyclic_u,s.resolution_u])
                for pt in s.bezier_points:add([list(pt.co),list(pt.handle_left),list(pt.handle_right),pt.radius,pt.tilt])
                for pt in s.points:add([list(pt.co),pt.radius,pt.tilt])
        elif obj.type=='FONT':add([d.body,d.size,d.extrude,d.bevel_depth])
    return hasher.hexdigest()

def put_report(data):
    with open(job['report'],'x',encoding='utf-8') as f:json.dump(data,f,ensure_ascii=False,indent=2)

def report():
    record=overview()
    previous=scene.get('xh.webBasis')
    record['modelDigest']=digest_model()
    record['modelChanged']=previous!=record['modelDigest'] if previous else None
    record['basis']=previous
    return record

def copy_groups(tree,groups):
    # A material copy already owns its top-level node tree. Nested shader
    # groups normally stay linked, so isolate their editable graphs as well.
    if not tree:return
    for node in tree.nodes:
        child=getattr(node,'node_tree',None)
        if not child or node.type!='GROUP':continue
        if child not in groups:
            groups[child]=child.copy()
            copy_groups(groups[child],groups)
        node.node_tree=groups[child]

def material_copy(mat,cache,groups):
    if not mat:return None
    if mat not in cache:
        local=mat.copy()
        cache[mat]=local
        copy_groups(local.node_tree,groups)
    return cache[mat]

def snapshot(group,name,ratio,threshold,view,deps):
    """Use evaluated current-frame geometry. The primary datablocks are never edited."""
    is_far=name==FAR
    output=bpy.data.collections.new('WEB SNAPSHOT')
    output.color_tag='COLOR_02' if is_far else 'COLOR_03'
    output.hide_render=True
    output['xh.role']='WEB_FAR' if is_far else 'WEB'
    cache={}
    groups={}
    # Blender 4.3 also advertises an ordinary bevelled curve's own evaluated
    # mesh as a self-instance. new_from_object already includes that surface.
    instancers=set()
    for x in deps.object_instances:
        if not x.is_instance or not x.parent:continue
        parent=x.parent.original
        if parent==x.object.original and parent.type in {'CURVE','FONT','SURFACE'} and x.object.type=='MESH':
            continue
        instancers.add(parent)
    n=tri=dropped=modified=0
    for orig in sorted(group.all_objects,key=lambda x:x.name):
        if orig.get('xh.skip_web',False):dropped+=1;continue
        if orig in instancers or orig.instance_type!='NONE' or orig.type in {'ARMATURE','META','VOLUME','POINTCLOUD','CURVES','GREASEPENCIL'}:
            raise ValueError('Realize or omit this object in a separate authoring version first: '+orig.name)
        if orig.type not in VISUAL:continue
        if orig.hide_viewport or not view.objects.get(orig.name):
            raise ValueError('Enable viewport evaluation for '+orig.name+' or mark xh.skip_web')
        ev=orig.evaluated_get(deps)
        mesh=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=deps)
        if not mesh or not len(mesh.polygons):
            raise ValueError('No faces in '+orig.name+'. Convert lines to surfaces or mark xh.skip_web.')
        mesh.name=('F. ' if is_far else 'N. ')+orig.data.name
        for i,m in enumerate(list(mesh.materials)):
            if i<len(ev.material_slots):m=ev.material_slots[i].material
            if m:mesh.materials[i]=material_copy(m,cache,groups)
        item=bpy.data.objects.new(('F. ' if is_far else 'N. ')+orig.name,mesh)
        item.matrix_world=ev.matrix_world.copy()
        if abs(ev.matrix_world.determinant())<1e-12:raise ValueError('Zero scale on '+orig.name)
        item['xh.copyOf']=orig.name
        for key in ('xh.study','xh.proof','层级'):
            if key in orig:item[key]=orig[key]
        if mesh.color_attributes.get('Color'):mesh.color_attributes.active_color=mesh.color_attributes['Color']
        count=sum(len(p.vertices)-2 for p in mesh.polygons)
        if ratio<.999999 and count>=threshold and not orig.get('xh.keep_web',False):
            mod=item.modifiers.new('网页副本 · 可调减面','DECIMATE')
            mod.decimate_type='COLLAPSE'
            mod.ratio=ratio
            mod.use_collapse_triangulate=True
            modified+=1
        output.objects.link(item)
        n+=1
        tri+=count
    if not n:raise ValueError('No web meshes for '+name)
    print('Copied',name,n,'objects',tri,'triangles,',modified,'editable decimation modifiers',flush=True)
    return output,dict(source=group.name,objects=n,trianglesBeforeModifiers=tri,
                       keepRatio=ratio,modifiers=modified,excluded=dropped,materials=len(cache))

def main():
    current_role('ART')
    check_external()
    if scene['xh.slot']!=job['id'] or scene['xh.world']!=contract['world']:raise ValueError('World/part mismatch')
    if list(scene['xh.anchor'])!=slots[job['id']]['anchor'] or scene.unit_settings.scale_length!=1.0:raise ValueError('Keep the asset anchor and metre scale.')
    bpy.context.view_layer.update()
    if job['mode'] in {'review','assert'}:
        value=report()
        if job['mode']=='assert' and (not value['independent'] or value['modelChanged'] is not False):
            raise ValueError('Independent web mesh audit failed '+str(value))
        put_report(value)
        return
    if job['mode']!='build':raise ValueError('Unknown mode')
    dst=destination()
    if dst.parent!=Path(bpy.data.filepath).resolve().parent:raise ValueError('Create the new version next to its parent')
    opts=job['options']
    model,near,far=[root_collection(n) for n in (MODEL,NEAR,FAR)]
    if not geometry(model):raise ValueError('No visual XH_MODEL')
    initial=overview()
    key=digest_model()
    # The original WEB collections always remain in the source .blend. In the
    # new version only their scene-root links are replaced, without deleting
    # any objects, meshes, or materials shared by the master or other layers.
    for col in (near,far):
        if col.users>1:raise ValueError('WEB root has other users. Unlink extra references to '+col.name+' in a working copy first.')
    source_near=model if opts['sync'] or not geometry(near) else near
    source_far=model if opts['sync'] else far if geometry(far) else source_near
    far_ratio=opts['far'] if opts['far'] is not None else (1.0 if source_far==far else .35)
    # A throwaway view layer exposes the previous WEB groups, whose regular
    # exclusion state and the artist's other view layer settings are preserved.
    tmp=scene.view_layers.new('WEB · 取样')
    try:
        with bpy.context.temp_override(view_layer=tmp):
            tmp.update()
            deps=bpy.context.evaluated_depsgraph_get()
            a,ainfo=snapshot(source_near,NEAR,opts['near'],opts['threshold'],tmp,deps)
            b,binfo=snapshot(source_far,FAR,far_ratio,opts['threshold'],tmp,deps)
    finally:
        scene.view_layers.remove(tmp)
    for old,fresh,title in [(near,a,NEAR),(far,b,FAR)]:
        old.name='Previous '+title
        scene.collection.children.unlink(old)
        fresh.name=title
        scene.collection.children.link(fresh)
    bpy.context.view_layer.update()
    # Parent shear cannot be retained by an unparented TRS object. Refuse to
    # publish a drifting duplicate instead of silently changing the shape.
    for fresh in (a,b):
        for copy in fresh.objects:
            orig=bpy.data.objects[copy['xh.copyOf']]
            delta=max(abs(x-y) for row1,row2 in zip(orig.matrix_world,copy.matrix_world) for x,y in zip(row1,row2))
            if not math.isfinite(delta) or delta>2.e-5:
                raise ValueError('Transform with shear or constraint changed on '+orig.name+'. Bake the transform in a separate copy.')
    for view in scene.view_layers:
        for item in layers(view.layer_collection):
            if item.collection in {a,b}:item.exclude=True
    bpy.context.view_layer.update()
    if digest_model()!=key:raise RuntimeError('XH_MODEL changed in memory, refusing to save.')
    scene['xh.webBasis']=key
    scene['xh.webParent']=job['source']
    scene['xh.webParentHash']=job['sourceSha256']
    scene['xh.webProfile']='sync' if opts['sync'] else 'separate'
    scene['xh.webVersion']=dst.stem
    name='03 独立网页副本'
    if name not in bpy.data.texts:
        document(name,'''本文件的 XH_WEB 和 XH_WEB_FAR 已从主模型独立出来。
原有示例说明中的共享结构只适用于历史版本。两级网页模型是静态网格快照，
均可单独编辑。主模型保留原始曲线和修改器。近远景不自动跟随主模型变化。
图像资源可能仍与母版共用，重绘纹理请先建立图像副本并用新文件名。
来源与版本见场景自定义属性及 authoring/versions。请先另存工作副本。''')
    after=report()
    if not after['independent']:raise ValueError('A shared resource remains')
    put_report(dict(modelDigest=key,initial=initial,near=ainfo,far=binfo,frame=scene.frame_current,
                    profile=scene['xh.webProfile'],blender=bpy.app.version_string))
    save_new(dst,False)
if __name__=='__main__':main()

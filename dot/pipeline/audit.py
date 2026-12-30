"""Reopen a published assembly or local part and assert portable links and masking."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from xihu_core import *
from mathutils import Vector
check_external()
for lib in bpy.data.libraries:
    if not lib.filepath.startswith('//'):raise ValueError('Library path is not portable: '+lib.filepath)
role=scene['xh.role']
if role=='ART':
    key=scene['xh.slot']
    assert key==job['id']
    group=bpy.data.collections['XH_MODEL']
    assert group.library is None and group['xh.slot']==key
    assert tuple(scene['xh.anchor'])==tuple(slots[key]['anchor'])
    assert all(o.library is None for o in group.all_objects)
    assert all(o.matrix_world.translation.length<slots[key]['radius']*2 for o in group.all_objects)
    print('Local metric art file OK',key,len(group.all_objects))
elif role=='ASSEMBLY':
    base,meta=base_meta()
    assert scene['xh.version']==meta['base']
    refs=child_role(scene.collection,'BASE_LINKS')
    block=child_role(scene.collection,'ART_LINKS')
    local=child_role(scene.collection,'LOCAL')
    assert refs and block and local and scene.camera
    assert {c.name for c in refs.children if c.library and linked_file(c.library)==base}==set(meta['layers'])
    assert all(linked_file(c.library)==base for c in refs.children if c.library and Path(c.library.filepath).name=='World.blend')
    asserts={}
    for o in block.objects:
        if o.get('xh.role')!='ART_INSTANCE':continue
        key=o['xh.slot'];lib=o.instance_collection.library
        assert key==o.instance_collection['xh.slot']
        assert tuple(o.instance_collection['xh.anchor'])==tuple(meta['slots'][key]['anchor'])
        assert (o.location-Vector(o['xh.anchor'])).length<.001 or job.get('allow_transforms',False)
        if key in job['links'] and not job.get('allow_variants'):assert linked_file(lib)==Path(job['links'][key]).resolve()
        asserts[key]=len(o.instance_collection.all_objects)
    assert set(job['links']).issubset(asserts)
    for view in scene.view_layers:
        main=next(node for node in layers(view.layer_collection) if node.collection==refs)
        masked=set();visible=set()
        for layer in layers(main):
            sid=layer.collection.get('xh.slot')
            if sid:(masked if layer.exclude else visible).add(sid)
        assert masked==set(asserts),(masked,asserts)
        assert visible|masked==set(meta['slots'])
    assert len(tuple(refs.all_objects))>=300
    count=sum(t.is_instance for t in bpy.context.evaluated_depsgraph_get().object_instances)
    assert count>=50000, count
    print('Visible instances',count)
    print('Assembly OK',meta['base'],'refined',asserts,'local objects',len(local.all_objects),'libraries',[(l.name,l.filepath) for l in bpy.data.libraries])
else:raise ValueError(role)

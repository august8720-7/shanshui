"""Round-trip test fixture. Run only on a disposable copy of the assembly."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'pipeline'))
from xihu_core import *
current_role('ASSEMBLY')
local=child_role(scene.collection,'LOCAL')
instances=child_role(scene.collection,'ART_LINKS')
part=next(o for o in instances.objects if o.get('xh.slot')=='su-stele')
token='手作-0983'
if job['test']=='edit':
    mesh=bpy.data.meshes.new(token)
    mesh.from_pydata([(0.,0.,0.),(1.,0.,0.),(0.,1.,0.)],[],[(0,1,2)])
    ob=bpy.data.objects.new(token,mesh)
    local.objects.link(ob)
    ob.location=(31.125,-203.5,.6875)
    ob.hide_render=True;ob['author']='user'
    ob.keyframe_insert(data_path='location',frame=1)
    scene.camera['artist']=token
    scene.camera.data.lens=47.73
    scene['extra.note']=token
    part.rotation_euler.z=.125
    document('my notes',token)
    save_new(destination())
else:
    check_external()
    ob=local.objects[token]
    assert ob['author']=='user' and tuple(ob.location)==(31.125,-203.5,.6875)
    assert ob.animation_data and ob.animation_data.action and len(ob.data.vertices)==3
    assert scene.camera['artist']==token and abs(scene.camera.data.lens-47.73)<1e-4
    assert scene['extra.note']==token and bpy.data.texts['my notes'].as_string()==token
    assert part.rotation_euler.z==.125 and part.instance_collection['xh.study']=='stone-scroll-01'
    assert len([o for o in part.instance_collection.all_objects if o.get('xh.proof')=='stone-scroll-01'])==4
    assert scene['xh.version']=='next'
    print('PASS local mesh, keyframe, camera, user properties, notes, placed rotation and linked carving')

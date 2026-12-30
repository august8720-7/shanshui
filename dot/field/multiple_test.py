"""Add seven independent contact circles and a sloped walk mesh to a new QA copy."""
import bpy
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'pipeline'))
from xihu_core import current_role,scene,add_collection,destination,save_new
current_role('ART')
assert scene['xh.slot']=='su-stele'
a = scene.collection
walk = bpy.data.collections.get('XH_WALK') or add_collection(a,'XH_WALK')
block = bpy.data.collections.get('XH_BLOCK') or add_collection(a,'XH_BLOCK')
for c in [walk,block]:
    c.hide_render=True
    c.hide_viewport=True
    bpy.context.view_layer.layer_collection.children[c.name].exclude=True
m=bpy.data.meshes.new('Incline')
m.from_pydata([(x,y,0.25*x) for x,y in ((0,0),(2,0),(2,2),(0,2))],[],[(0,1,2,3)])
ob=bpy.data.objects.new('Surface',m)
walk.objects.link(ob)
for n in range(7):
    post=bpy.data.objects.new('Column '+str(n),None)
    post.empty_display_type='CIRCLE'
    post['xh.radius']=.25
    post.location=(n-2.,3.,1.)
    block.objects.link(post)
save_new(destination())

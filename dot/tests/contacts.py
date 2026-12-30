"""Place an inclined, asymmetric walk proxy and a post in a disposable authoring file."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'pipeline'))
from xihu_core import *
current_role('ART')
assert scene['xh.slot']=='su-stele'
walk=bpy.data.collections.get('XH_WALK') or add_collection(scene.collection,'XH_WALK')
block=bpy.data.collections.get('XH_BLOCK') or add_collection(scene.collection,'XH_BLOCK')
for c in (walk,block):
    c.hide_render=True
    c.hide_viewport=True
    bpy.context.view_layer.layer_collection.children[c.name].exclude=True
m=bpy.data.meshes.new('Tilt')
m.from_pydata([(x,y,.125*x+.25*y) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))],[],[(0,1,2,3)])
ob=bpy.data.objects.new('Tilt',m)
ob.location.z=.25
walk.objects.link(ob)
post=bpy.data.objects.new('Post',None)
post.empty_display_type='CIRCLE'
post['xh.radius']=.375
post.location=(2,2,1)
block.objects.link(post)
save_new(destination())

"""Open the packaged Blender file, check its contents, and optionally render a small CPU proof."""
import bpy,sys,os
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
scene=bpy.context.scene
cams=sorted((o for o in scene.objects if o.type=='CAMERA'),key=lambda a:a.name)
missing=[a.name for a in bpy.data.images if a.source=='FILE' and not a.packed_file and not(a.get('xh.hd') and Path(bpy.path.abspath(a.filepath,library=a.library)).exists())]
print('CAMERAS:',len(cams),'IMAGES:',len(bpy.data.images),'EXTERNAL:',missing,flush=True)
assert not missing
assert len(cams)>=33
if scene.get('xh.role')=='GENERATED':
 assert len([c for c in bpy.data.collections if c.get('xh.slot')])>=28
assert len(bpy.data.collections['13  自动游览路线 · 曲线'].objects)==7
assert sum(len(o.data.splines) for o in bpy.data.collections['14  湖滨音乐喷泉 · 定格'].objects)==150
for name in ['霁虹桥','映波桥','锁澜桥','望山桥','压堤桥','东浦桥','跨虹桥','断桥']:
 assert any(o.name.startswith(name+' · 铺面') for o in bpy.data.objects),name
for_check=[ob for ob in scene.objects if "株数" in ob]
assert all(ob.modifiers and ob.modifiers[0].node_group for ob in for_check)
print("INSTANCED POINTS:",sum(ob["株数"] for ob in for_check),flush=True)
count=0
for ob in bpy.context.evaluated_depsgraph_get().object_instances:
 if ob.is_instance:count+=1
print('INSTANCES:',count,flush=True)
assert count>=50000
if args:
 scene.render.resolution_x=int(args[2]) if len(args)>2 else 768
 scene.render.resolution_y=round(scene.render.resolution_x*.625)
 scene.cycles.samples=int(args[3]) if len(args)>3 else 3
 scene.cycles.use_denoising=os.environ.get('DENOISE')=='1'
 scene.render.engine='CYCLES'
 scene.cycles.device='CPU'
 for i in args[0].split(','):
  scene.camera=cams[int(i)-1]
  print('DRAW:',scene.camera.name,flush=True)
  scene.render.filepath=str(Path(args[1]).resolve())+'/'+i+'.png'
  bpy.ops.render.render(write_still=True)

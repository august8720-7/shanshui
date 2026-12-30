"""Test geometry nodes on loaded, moved and absent footprints. Never save the open file."""
import bpy,sys,hashlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import xihu_field as field
ctx=bpy.context
p=Path(bpy.data.filepath)
sha=lambda:hashlib.sha256(p.read_bytes()).hexdigest()
before=sha()
preview=next(o for o in ctx.scene.objects if o.get('xh.role')=='GROUND_MASK')
graph=preview.modifiers[0].node_group
source=graph.nodes['XH_UNDERSTORY_SOURCE'].inputs[0].default_value
assert field.layer(ctx.view_layer.layer_collection,source).exclude
assert source.library and Path(bpy.path.abspath(source.library.filepath)).parent.name==ctx.scene['xh.version']
count=sum(len(o.data.polygons) for o in source.all_objects if o.type=='MESH')
mats={s.material for o in source.all_objects if o.type=='MESH' for s in o.material_slots}
def measure(name):
    ctx.view_layer.update()
    dg=ctx.evaluated_depsgraph_get()
    eval=preview.evaluated_get(dg)
    m=eval.data
    print('COVER',name,'faces',len(m.polygons),'source',count,'removed',count-len(m.polygons),
          'materials',len(m.materials),'original',len(mats),'error',eval.modifiers[0].get('error',''),flush=True)
    assert len(m.polygons)>count*.98 and {v.original for v in m.materials if v}==mats
    return len(m.polygons)
start=measure('active')
assert start<count
ob=field.ground_sources(ctx)
assert len(ob)==2
for s in ob:s.location.z+=260.
assert measure('move')==count
for s in ob:s.location.z-=260.
assert measure('return')==start
for s in ob:s['xh.fieldRole']='SKIP'
field.refresh_cover(ctx)
assert measure('empty')==count
for s in ob:s['xh.fieldRole']='WALK'
field.refresh_cover(ctx)
assert measure('new')==start
assert sha()==before
print('PASS dynamic ground masking, material links, empty surface fallback and source SHA-256')

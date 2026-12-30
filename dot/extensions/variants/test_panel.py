# SPDX-License-Identifier: GPL-3.0-or-later
"""Window-test fixture. Use only inside a marked, disposable copy of the project."""
from pathlib import Path
import bpy,sys,time,traceback,hashlib,json
root=Path(__file__).resolve().parents[2]
assert '.build' in root.parts and (root/'TEST-SANDBOX').is_file()
sys.path.insert(0,str(root/'extensions/variants'))
sys.path.insert(0,str(root/'blender_addon'))
import xihu_variants as app
import xihu_studio as studio
app.register()
studio.register()
src=root/'authoring/assets/yuhu-jihong/craft.blend'
out=src.with_name('VariantQA.blend')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
before=sha(src)
start=time.monotonic()
stage=0

def run():
    global stage
    try:
        if time.monotonic()-start>350:raise TimeoutError('XH UI job')
        if app._JOB:return .6
        print('UI stage',stage,bpy.data.filepath,'dirty',bpy.data.is_dirty,flush=True)
        if stage==0:
            assert not bpy.data.is_dirty and Path(bpy.data.filepath)==src and not out.exists()
            opt=bpy.context.window_manager.xh_variants
            opt.name_new=out.stem
            assert not bpy.data.is_dirty
            assert app.plan(bpy.context)[2]==out
            assert bpy.ops.xh_variants.command(action='CREATE')=={'FINISHED'}
            stage=1
            return .8
        if stage==1:
            print(app._RESULT,flush=True)
            assert sha(src)==before and out.exists() and app._RESULT['out']==out
            report=json.loads((root/'authoring/versions/yuhu-jihong-VariantQA.web.json').read_text('utf-8'))
            assert report['check']['independent'] and report['check']['modelChanged']==False
            assert report['preview']['near']['triangles']==82170 and report['preview']['far']['triangles']==29166
            assert not bpy.data.is_dirty
            stage=2
            bpy.ops.xh_variants.command(action='OPEN')
            return 1.
        if stage==2:
            assert Path(bpy.data.filepath)==out
            assert not bpy.data.is_dirty
            assert bpy.ops.xh_variants.command(action='REVIEW')=={'FINISHED'}
            stage=3
            return .8
        if stage==3:
            print(app._RESULT,flush=True)
            assert '通过' in app._RESULT['message']
            assert not bpy.data.is_dirty
            bpy.ops.ed.undo_push(message="Test before switching")
            for k in (1,2,0):
                assert bpy.ops.xh_variants.view(level=k)=={'FINISHED'}
                for i,n in enumerate(app._GROUPS):
                    layer=bpy.context.view_layer.layer_collection.children[n]
                    assert (not layer.exclude and not layer.hide_viewport)==(i==k)
                    assert not layer.exclude if i==0 else layer.collection.hide_render
                assert bpy.context.view_layer.active_layer_collection.name==app._GROUPS[k]
            assert bpy.data.is_dirty
            try:
                assert bpy.ops.xh_variants.command(action='CREATE')=={'CANCELLED'}
            except RuntimeError as e:assert '未保存' in str(e)
            assert sha(src)==before
            (root/'PASS-VARIANTS.txt').write_text('Blender UI create, preview GLBs, review, independent layers, dirty guard and original hash verified',encoding='utf8')
            print('PASS isolated variants in real Blender window',flush=True)
    except Exception:
        traceback.print_exc()
    app.unregister()
    studio.unregister()
    bpy.ops.wm.quit_blender()
    return None
bpy.app.timers.register(run,first_interval=1.5,persistent=True)

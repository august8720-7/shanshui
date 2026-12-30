"""Optional integration test for a fresh disposable copy of the project.
On Linux run this via xvfb-run with Blender in windowed mode.
Refuses to edit the user's copy. See docs/精修与升级.md.
"""
import bpy
import sys, time, hashlib, traceback
from pathlib import Path
root=Path(__file__).resolve().parents[1]
assert '.build' in root.parts and (root/'TEST-SANDBOX').is_file(), 'Needs a designated sandbox'
sys.path.insert(0,str(root/'blender_addon'))
import xihu_studio as ui
ui.register()
start=time.monotonic()
phase=0
def mark():
    global phase
    phase+=1
    print('UI phase',phase,'dirty',bpy.data.is_dirty,flush=True)
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
src=root/'authoring/assets/yuhu-jihong/craft.blend'
dest=src.with_name('Testing-UI.blend')
before=sha(src)
def check():
    try:
        if time.monotonic()-start>150:
            raise RuntimeError("Background task timed out")
        if ui._JOB:
            return .4
        if phase==0:
            assert not bpy.data.is_dirty and Path(bpy.data.filepath)==src
            opt=bpy.context.window_manager.xh_studio
            opt.part='yuhu-jihong'
            opt.new_name='Testing-UI'
            assert not bpy.data.is_dirty
            assert bpy.ops.xh_studio.action(action='COPY')=={'FINISHED'}
            mark()
            return .8
        if phase==1:
            assert sha(src)==before==sha(dest)
            assert ui._LAST['path']==dest and not bpy.data.is_dirty
            assert bpy.ops.xh_studio.action(action='CHECK')=={'FINISHED'}
            mark()
            return .8
        if phase==2:
            assert '校验或导出完成' in ui._LAST['status']
            # Confirm the operator will not change contexts when a file has edits.
            bpy.ops.ed.undo_push(message="Temporary test")
            assert bpy.ops.xh_studio.contacts()=={'FINISHED'}
            assert all(bpy.data.collections[k].hide_render for k in ('XH_WALK','XH_BLOCK'))
            assert bpy.data.is_dirty
            try:
                result=bpy.ops.xh_studio.action(action='OPEN')
                assert result=={'CANCELLED'}
            except RuntimeError as e:
                assert '未保存' in str(e)
            assert sha(src)==before==sha(dest)
            assert Path(bpy.data.filepath)==src
            (root/'PASS-UI.txt').write_text("PASS real Blender window, variant, subprocess, inspection and dirty guard",encoding='utf-8')
            print('PASS real Blender window',flush=True)
    except Exception:
        traceback.print_exc()
    ui.unregister()
    bpy.ops.wm.quit_blender()
    return None
bpy.app.timers.register(check,first_interval=1.5,persistent=True)

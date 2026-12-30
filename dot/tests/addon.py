"""blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tests/addon.py"""
from pathlib import Path
import sys
import bpy
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'blender_addon'))
import xihu_studio as ui

def test():
    ui.register()
    try:
        for role,path in [('ART','assets/yuhu-jihong/craft'),('ART','assets/su-stele/main'),('ASSEMBLY','scenes/Walk-02')]:
            bpy.ops.wm.open_mainfile(filepath=str(root/'authoring'/(path+'.blend')),use_scripts=False)
            # In background mode Blender may report dirty even immediately after opening.
            initial_dirty=bpy.data.is_dirty
            opt=bpy.context.window_manager.xh_studio
            sc=bpy.context.scene
            assert sc['xh.role']==role and ui.project()==root
            opt.new_name='QA-NotSaved'
            opt.part='yuhu-jihong'
            def plan(action):
                p,cmd,out=ui.plan(action,sc,opt)
                print(role,action,cmd)
                return cmd,out
            assert len(ui.entries(opt,None))==28
            assert plan('COPY')[1].name=='QA-NotSaved.blend'
            plan('CHECK')
            assert plan('OFFLINE')[0][-1]=='hi2k'
            if role=='ASSEMBLY':
                cmd,out=plan('COMPOSE')
                assert '--from' in cmd and 'Walk-02' in cmd
                assert {'su-stele=main','yuhu-jihong=craft'}.issubset(cmd)
                opt.link=True
                opt.version='main'
                cmd,out=plan('COMPOSE')
                assert 'yuhu-jihong=main' in cmd and 'yuhu-jihong=craft' not in cmd
                assert plan('BUILD')[1].name=='World.blend'
                assert 'yuhu-jihong' in plan('EXTRACT')[0]
                assert '--sync' in plan('RENDER')[0]
            else:
                cmd,out=plan('EXPORT')
                assert '--far' in cmd and sc['xh.slot'] in cmd
            opt.new_name=Path(path).name
            try:plan('COPY')
            except ValueError:pass
            else:raise AssertionError('overwrite allowed')
            assert bpy.data.is_dirty==initial_dirty, 'panel dirtied the open project'
    finally:
        ui.unregister()
    assert not hasattr(bpy.types.WindowManager,'xh_studio')
    print('PASS registration, unchanged dirty flag, copy, assembly, GLB, render and offline plans',bpy.app.version_string)
test()

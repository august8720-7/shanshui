"""Alternative render runner for Blender's official Python module with OIDN."""
import bpy,sys,runpy,os
from pathlib import Path
source=Path(sys.argv[1]).resolve()
bpy.ops.wm.open_mainfile(filepath=str(source))
scene=bpy.context.scene
scene.render.threads_mode='FIXED'
scene.render.threads=int(os.environ.get('THREADS','3'))
os.environ['DENOISE']='1'
sys.argv=['render.py','--']+sys.argv[2:]
runpy.run_path(str(Path(__file__).with_name('render.py')))

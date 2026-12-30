"""Small Blender-only API for the Xihu assembly. All authoring writes are new files."""
from pathlib import Path
import bpy
import json
import os
import sys
from mathutils import Vector

def read(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))

job=read(sys.argv[sys.argv.index('--')+1])
root=Path(job['root']).resolve()
contract=read(root/'assets/slots.json')
slots=contract['slots']
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0

def current_role(role):
    if scene.get('xh.role')!=role:
        raise ValueError('Expected '+role+', got '+str(scene.get('xh.role')))

def destination():
    path=Path(job['out']).resolve()
    if path.exists():raise FileExistsError('Will not overwrite '+str(path))
    path.parent.mkdir(exist_ok=True,parents=True)
    return path

def save_new(dst,remap=True):
    # Re-check just before serialization. Saving first in a private directory
    # prevents Blender from opening any existing source file for writing.
    import tempfile
    dst=Path(dst)
    if dst.exists():raise FileExistsError(dst)
    fd,tmp=tempfile.mkstemp(prefix='.xihu-',suffix='.blend',dir=dst.parent)
    os.close(fd)
    try:
        bpy.ops.wm.save_as_mainfile(filepath=tmp,compress=True,check_existing=False,relative_remap=remap)
        if Path(tmp).stat().st_size<128:raise IOError('Blender did not produce a complete file')
        # Publish atomically without replacing a file that appeared during save.
        try:os.link(tmp,dst)
        except FileExistsError:raise
        except OSError:
            import shutil
            with open(tmp,'rb') as f,open(dst,'xb') as g:shutil.copyfileobj(f,g)
    finally:
        Path(tmp).unlink(missing_ok=True)
    print('Created',dst,flush=True)

def verify_contract(meta):
    for k in ('schema','world','originLL','metresPerDegree'):
        if meta.get(k)!=contract[k]:raise ValueError('World contract mismatch: '+k)

def base_meta():
    p=Path(job['base']).resolve()
    meta=read(p.parent/'base.json')
    verify_contract(meta)
    for key,m in meta['slots'].items():
        if key not in slots or m['anchor']!=slots[key]['anchor']:
            raise ValueError('Anchor migration required: '+key)
    return p,meta

def add_collection(parent,name,role=None):
    c=bpy.data.collections.new(name)
    parent.children.link(c)
    if role:c['xh.role']=role
    return c

def child_role(parent,role):
    return next((c for c in parent.children if not c.library and c.get('xh.role')==role),None)

def collection(parent,label,role):
    found=child_role(parent,role)
    return found if found is not None else add_collection(parent,label,role)

def layers(node):
    yield node
    for sub in node.children:yield from layers(sub)

def linked_file(lib):
    return Path(bpy.path.abspath(lib.filepath)).resolve()

def load_groups(src,names,link):
    filename=str(Path(src).resolve())
    with bpy.data.libraries.load(filename,link=link,relative=False) as (frm,to):
        missing=set(names)-set(frm.collections)
        if missing:raise ValueError('Missing collections '+str(missing)+' in '+filename)
        to.collections=names.copy()
    if any(c is None for c in to.collections):raise ValueError('Incomplete library '+filename)
    return list(to.collections)

def style(area,center,radius):
    if area.type!='VIEW_3D':return
    space=area.spaces.active
    space.clip_start=.016;space.clip_end=max(900.,radius*30)
    space.overlay.show_floor=True
    space.shading.type='SOLID';space.shading.color_type='VERTEX'
    view=space.region_3d
    view.view_distance=radius*1.95
    view.view_location=Vector(center)

def document(name,text):
    a=bpy.data.texts.get(name)
    if a and a.library:a=None
    if a is None:a=bpy.data.texts.new(name)
    a.clear()
    a.write(text)

def check_external():
    missing=[]
    for lib in bpy.data.libraries:
        if lib.is_missing or not linked_file(lib).is_file():missing.append(lib.name)
    for im in bpy.data.images:
        if im.source!='FILE' or im.packed_file:continue
        path=Path(bpy.path.abspath(im.filepath,library=im.library))
        if not path.is_file():missing.append(str(path))
    if missing:raise ValueError('Unresolved links: '+str(missing))

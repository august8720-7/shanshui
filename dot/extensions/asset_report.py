# SPDX-License-Identifier: GPL-3.0-or-later
"""Read-only handoff diagnostic, run inside the exact version about to export.
A layer status is a prompt for review. Hand-built web geometry is supported.
Blender addresses a relative path from its owning library, not from the cwd.
"""
import sys
from pathlib import Path
BASE=Path(__file__).resolve().parent
sys.path.insert(0,str(BASE.parent/'pipeline'))
sys.path.insert(0,str(BASE/'variants'))
import audit
from xihu_core import *
from separate import report as geometry_report
current_role('ART')

def references():
    found=[]
    dynamic=[]
    for kind,blocks in [('blend',bpy.data.libraries),('image',bpy.data.images),('font',bpy.data.fonts),
                         ('sound',bpy.data.sounds),('volume',bpy.data.volumes),('movie',bpy.data.movieclips),
                         ('cache',bpy.data.cache_files)]:
        for item in blocks:
            raw=getattr(item,'filepath','')
            if not raw or raw=='<builtin>' or getattr(item,'packed_file',None):continue
            if kind=='image' and item.source in {'GENERATED','VIEWER'}:continue
            if kind=='image' and item.source in {'TILED','SEQUENCE'}:
                dynamic.append([kind,item.name,raw])
                continue
            if kind=='blend':resolved=linked_file(item)
            else:resolved=Path(bpy.path.abspath(raw,library=item.library)).resolve()
            if not resolved.is_file():raise ValueError('Missing external file '+str(resolved))
            outside=not resolved.is_relative_to(root)
            entry={'kind':kind,'file':str(resolved.absolute()) if outside else resolved.relative_to(root).as_posix(),
                   'outside':outside,'relative':raw.startswith('//')}
            if entry not in found:found.append(entry)
    return found,dynamic

def main():
    record=dict(geometry=None,id=scene['xh.slot'],basis=None,blender=bpy.app.version_string,frame=scene.frame_current)
    if scene.get('xh.webBasis'):
        record['geometry']=geometry_report()
        record['basis']=scene.get('xh.webProfile','separate')
    record['references'],record['sequences']=references()
    with open(job['report'],'x',encoding='utf-8') as f:json.dump(record,f,ensure_ascii=False,indent=2)

main()

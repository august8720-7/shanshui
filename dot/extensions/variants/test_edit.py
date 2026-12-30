# SPDX-License-Identifier: GPL-3.0-or-later
"""Nonpersistent edit and a deliberate master change in an isolated test copy."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pipeline'))
from xihu_core import *
if not (root/'TEST-SANDBOX').is_file() or '.build' not in root.parts:
    raise ValueError('Only for scratch projects')
current_role('ART')
primary,near,far=[bpy.data.collections[n] for n in ('XH_MODEL','XH_WEB','XH_WEB_FAR')]
peers=lambda group:{o.get('xh.copyOf'):o for o in group.all_objects}
n,f=peers(near),peers(far)
src=next(o for o in primary.all_objects if o.name in n and o.name in f and len(o.data.materials) and o.data.materials[0])
a,b=n[src.name],f[src.name]
assert a.data!=b.data and a.data!=src.data and b.data!=src.data
def state(o):return (tuple(o.data.vertices[0].co),o.data.materials[0].diffuse_color[:])
old=[state(q) for q in (src,a,b)]
a.data.vertices[0].co.x+=.004
a.data.materials[0].diffuse_color=(.117,.36,.251,1.)
assert old[0]==state(src) and old[2]==state(b) and state(a)!=old[1]
assert any(o.type=='CURVE' for o in primary.all_objects)
assert all(o.type=='MESH' for o in near.all_objects)
print('PASS isolated geometry and material edit without changes to the other levels')
src.data.vertices[0].co.z+=.004
save_new(destination(),False)

# SPDX-License-Identifier: GPL-3.0-or-later
"""Read actual library connections, not merely the default links.json."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'pipeline'))
from xihu_core import *
current_role('ASSEMBLY')
check_external()
if scene['xh.world']!=contract['world']:raise ValueError('Assembly basis mismatch')
items=child_role(scene.collection,'ART_LINKS')
if not items:raise ValueError('Missing ART_LINKS')
result={}
for ob in items.objects:
    if ob.get('xh.role')!='ART_INSTANCE':continue
    key=ob['xh.slot']
    if key not in slots or key in result:raise ValueError('Duplicate or unknown part '+key)
    group=ob.instance_collection
    if not group or not group.library or group.get('xh.slot')!=key or list(group['xh.anchor'])!=slots[key]['anchor']:
        raise ValueError('Expected a spatially matching linked art library '+key)
    part=linked_file(group.library)
    if part.parent!=(root/'authoring/assets'/key).resolve():raise ValueError('Keep edited assets under their own part directory '+key)
    result[key]={'variant':part.stem,'matrix':[list(r) for r in ob.matrix_world]}
data={'schema':contract['schema'],'world':scene['xh.world'],'base':scene['xh.version'],'links':result,
      'localObjects':len(child_role(scene.collection,'LOCAL').all_objects),
      'cutMarkers':len(scene.timeline_markers),'frameRange':[scene.frame_start,scene.frame_end],
      'primaryCamera':scene.camera.name if scene.camera else None}
with open(job['report'],'x',encoding='utf-8') as f:json.dump(data,f,ensure_ascii=False,indent=2)
print('Actual art libraries',len(result),'cut markers',data['cutMarkers'])

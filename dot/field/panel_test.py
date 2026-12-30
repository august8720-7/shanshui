# SPDX-License-Identifier: GPL-3.0-or-later
"""In-memory smoke test. Run on a workset via field/tests.mjs."""
import bpy
import hashlib
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).parent))
import xihu_field as panel
path = Path(bpy.data.filepath)
digest = lambda: hashlib.sha256(path.read_bytes()).hexdigest()
before = digest()
panel.register()
try:
    ctx = bpy.context
    original = set(panel.groups(ctx))
    assert panel.local(ctx) and panel.allow(ctx)
    loc = ctx.scene.cursor
    loc.location = (-845., 134., 2.)
    ops = bpy.ops.xh_field
    assert ops.new(key='field-q01', title='游览测试') == {'FINISHED'}
    c = panel.active_field(ctx)
    assert c and c['xh.field'] == 'field-q01'
    assert list(c['xh.pivot']) == [-845., 134., 2.]
    assert ops.cursor(op='BLOCK', radius=0.5) == {'FINISHED'}
    ob = ctx.active_object
    assert ob.name in c.objects and ob['xh.radius'] == 0.5
    assert panel.active_field(ctx) == c
    assert ops.role(role='SKIP') == {'FINISHED'}
    assert ob['xh.fieldRole'] == 'SKIP'
    assert ops.role(role='BLOCK') == {'FINISHED'}
    assert ob['xh.fieldRole'] == 'BLOCK'
    loc.location.x -= 5.
    assert ops.cursor(op='VISIT') == {'FINISHED'}
    assert abs(c['xh.visit'][2]-90) < 1.e-6
    assert ops.cursor(op='CLEAR') == {'FINISHED'}
    assert 'xh.visit' not in c
    assert ops.cursor(op='PIVOT') == {'FINISHED'}
    assert c['xh.pivot'][0] == -850.
    bpy.ops.mesh.primitive_plane_add(size=2, location=loc.location)
    plane = ctx.active_object
    assert plane.name in c.objects
    assert ops.role(role='WALK') == {'FINISHED'} and plane.hide_render
    assert panel.active_field(ctx) == c
    new = bpy.data.collections.new('测试第二层')
    panel.local(ctx).children.link(new)
    panel.focus(ctx, new)
    assert ops.new(key='field-q02', title='识别本地层', adopt=True) == {'FINISHED'}
    assert panel.active_field(ctx) == new
    assert set(panel.groups(ctx)) - original == {new,c}
    assert digest() == before
    print('PASS panel controls, layer selection, contact shapes, markers, rotation and source integrity')
finally:
    panel.unregister()

# SPDX-License-Identifier: GPL-3.0-or-later
"""Install this single file in Blender 4.3–4.5. No network, no export, no file writes.
Sets plain ID properties in the local assembly. Existing files require no add-on.
"""
bl_info = {
    "name": "西湖 · 自由布景",
    "description": "在西湖总装的本地层添加可独立导出的布景、通行层和游览点",
    "author": "West Lake project",
    "version": (1, 0, 0),
    "blender": (4, 3, 0),
    "location": "3D View > N > 西湖 > 自由布景",
    "category": "3D View",
}

import bpy
import math
import re
from pathlib import Path
from bpy.props import BoolProperty, EnumProperty, FloatProperty, StringProperty

def local(context):
    s = context.scene
    if not s or s.get("xh.role") != "ASSEMBLY":
        return None
    return next((c for c in s.collection.children
                 if not c.library and c.get("xh.role") == "LOCAL"), None)

def allow(context):
    if not local(context) or context.mode != 'OBJECT' or not bpy.data.filepath:
        return False
    # Frozen distributed assemblies are never operator targets.
    return not Path(bpy.data.filepath).stem.lower().startswith(("studio-", "tour-", "westlake", "walk-", "walktour-", "westgallery", "yuhudemo"))

def groups(context):
    parent = local(context)
    return [] if not parent else [c for c in parent.children_recursive
                                  if not c.library and c.get("xh.field")]

def active_field(context):
    selected = context.active_object
    items = groups(context)
    if selected and selected.select_get():
        for c in items:
            if c.all_objects.get(selected.name) == selected:
                return c
    for c in items:
        if context.collection == c or context.collection in list(c.children_recursive):
            return c
    return None

def layer(root, target):
    if root.collection == target:
        return root
    for child in root.children:
        found = layer(child, target)
        if found:
            return found
    return None

def focus(context, target):
    node = layer(context.view_layer.layer_collection, target)
    if node:
        context.view_layer.active_layer_collection = node

def select(context, ob):
    for item in list(context.selected_objects):
        item.select_set(False)
    context.view_layer.objects.active = ob
    if ob:
        ob.select_set(True)

def cursor(context):
    return [float(x) for x in context.scene.cursor.location]

def number(c, key, value, a, b, info):
    c[key] = value
    c.id_properties_ui(key).update(min=a, max=b, description=info)

class XH_FIELD_OT_new(bpy.types.Operator):
    bl_idname = 'xh_field.new'
    bl_label = '创建独立布景'
    bl_options = {'REGISTER', 'UNDO'}
    bl_description = '在本地层新建布景，或把已有的本地子集合标为布景。锚点取自 3D 游标'
    key: StringProperty(name="编号", default="field-mylake", maxlen=49)
    title: StringProperty(name="名称", default="湖畔小景", maxlen=48)
    adopt: BoolProperty(name="标记当前集合，不新建", default=False)

    @classmethod
    def poll(cls, context):
        return allow(context)

    def invoke(self, context, event):
        return context.window_manager.invoke_props_dialog(self, width=380)

    def draw(self, context):
        self.layout.prop(self, 'key')
        self.layout.label(text='以 field- 开头，使用小写字母、短横线或数字')
        self.layout.prop(self, 'title')
        self.layout.prop(self, 'adopt')
        if self.adopt:
            self.layout.label(text='当前集合  ' + context.collection.name)
        self.layout.label(text='游标  %.2f, %.2f, %.2f m' % tuple(cursor(context)))

    def execute(self, context):
        root = local(context)
        key = self.key.strip()
        name = self.title.strip()
        if not re.fullmatch(r'field-[a-z0-9][a-z0-9-]{0,42}', key) or any(c.get('xh.field') == key for c in groups(context)):
            self.report({'ERROR'}, '请使用未占用的 field- 编号')
            return {'CANCELLED'}
        if not name or re.search(r'[<>&"\\\x00-\x1f]', name):
            self.report({'ERROR'}, '请使用简短的纯文本名称')
            return {'CANCELLED'}
        if self.adopt:
            c = context.collection
            items = groups(context)
            if (c not in list(root.children_recursive) or c.library or c.override_library or c.get('xh.role') or
                c in items or any(a in list(c.children_recursive) or c in list(a.children_recursive)
                                  for a in items) or any(a.all_objects.get(o.name)
                                  for a in items for o in c.all_objects)):
                self.report({'ERROR'}, '请选择本地层内的独立、未标记的子集合。布景不能嵌套或共用物体')
                return {'CANCELLED'}
        else:
            c = bpy.data.collections.new(name + ' · ' + key)
            c.color_tag = 'COLOR_04'
            root.children.link(c)
        c['xh.field'] = key
        c['xh.title'] = name
        c['xh.pivot'] = cursor(context)
        number(c, 'xh.radius', 25., 0.1, 500., '包住本组模型和通行层的半径，单位米')
        number(c, 'xh.near', 90., 0.1, 14999., '近景模型显示到此距离，不能小于范围半径')
        number(c, 'xh.far', 350., 0.1, 15000., '远景模型显示到此距离，必须大于近景距离')
        number(c, 'xh.ratio', 0.32, 0.02, 1., '未指定远景模型时，自动简化的目标保留比例')
        number(c, 'xh.limit', 180, 4, 100000000, '少于该面数的单个物体不自动简化')
        select(context, None)
        focus(context, c)
        self.report({'INFO'}, '已激活布景集合，可用 Shift A 添加物体')
        return {'FINISHED'}

roles = [
    ('AUTO', '常规物体', '用于母版和自动远近景，隐藏渲染的常规物体自动跳过'),
    ('DETAIL', '近处细节', '自动分层时只在近景保留，如牌匾文字'),
    ('NEAR', '专用近景', '同组全部 NEAR 代替所有常规物体和细节'),
    ('FAR', '专用远景', '同组全部 FAR 代替自动简化的远景'),
    ('WALK', '可走表面', '用于行走高度的单面网格，已有步行区内有效'),
    ('BLOCK', '圆形占地', '空物体的世界坐标为中心，半径以米计'),
    ('SKIP', '只留母版', '不进入网页'),
]

class XH_FIELD_OT_role(bpy.types.Operator):
    bl_idname = 'xh_field.role'
    bl_label = '设置所选物体用途'
    bl_options = {'REGISTER', 'UNDO'}
    role: EnumProperty(name='网页用途', items=roles, default='AUTO')
    hide: BoolProperty(name='在母版渲染中隐藏专用层', default=True)

    @classmethod
    def poll(cls, context):
        return allow(context) and active_field(context) is not None and bool(context.selected_objects)

    def invoke(self, context, event):
        return context.window_manager.invoke_props_dialog(self)

    def draw(self, context):
        self.layout.prop(self, 'role')
        if self.role in ('NEAR', 'FAR', 'WALK'):
            self.layout.prop(self, 'hide')
        if self.role in ('NEAR','FAR'):
            self.layout.label(text='该用途的全部物体会替代这一档的常规模型')
        self.layout.label(text='可用相机图标单独调整母版渲染可见性')

    def execute(self, context):
        c = active_field(context)
        targets = list(context.selected_objects)
        for ob in targets:
            if (ob.library or ob.override_library or c.all_objects.get(ob.name) != ob or
                    any(k != c and k not in list(c.children_recursive) for k in ob.users_collection)):
                self.report({'ERROR'}, '请只选择同一布景内的独立本地物体')
                return {'CANCELLED'}
            if ((self.role == 'BLOCK' and (ob.type != 'EMPTY' or ob.instance_collection))
                or (self.role == 'WALK' and ob.type != 'MESH')):
                self.report({'ERROR'}, '占地需要空物体，可走表面需要单面网格')
                return {'CANCELLED'}
        for ob in targets:
            ob['xh.fieldRole'] = self.role
            if self.role == 'BLOCK' and 'xh.radius' not in ob:
                ob['xh.radius'] = float(max(0.001, ob.empty_display_size))
            if self.hide and self.role in ('WALK','NEAR','FAR'):
                ob.hide_render = True
        return {'FINISHED'}

class XH_FIELD_OT_cursor(bpy.types.Operator):
    bl_idname = 'xh_field.cursor'
    bl_label = '从游标操作布景'
    bl_options = {'REGISTER', 'UNDO'}
    op: EnumProperty(name='功能', items=[
        ('PIVOT', '设锚点', '更新加载中心，保持世界中的物体位置不变'),
        ('BLOCK', '加占地', '新建圆形占地，实际半径使用 xh.radius'),
        ('VISIT', '设景点', '以游标为落脚点，自动朝向锚点上方 1.5 米'),
        ('CLEAR', '取消景点', '保留布景，只取消其在地图中的到达位置'),
        ('ACTIVATE', '激活', '将当前布景设为接收新增物体的活动集合')])
    radius: FloatProperty(name='半径（米）', default=0.32, min=0.001, max=500.)

    @classmethod
    def poll(cls, context):
        return allow(context) and active_field(context) is not None

    def execute(self, context):
        c = active_field(context)
        x, y, z = cursor(context)
        if self.op == 'PIVOT':
            c['xh.pivot'] = [x, y, z]
        if self.op == 'BLOCK':
            if self.radius > c['xh.radius']:
                self.report({'ERROR'}, '请增大布景范围或减小占地半径')
                return {'CANCELLED'}
            ob = bpy.data.objects.new(c['xh.title'] + ' · 占地', None)
            ob.location = (x, y, z)
            ob.empty_display_type = 'CIRCLE'
            ob.empty_display_size = self.radius
            ob.rotation_euler.x = math.pi/2
            ob['xh.fieldRole'] = 'BLOCK'
            number(ob, 'xh.radius', float(self.radius), .001, 500., '占地半径，独立于物体缩放和显示大小')
            c.objects.link(ob)
            focus(context, c)
            select(context, ob)
        if self.op == 'ACTIVATE':
            focus(context, c)
        if self.op == 'VISIT':
            px, py, pz = c['xh.pivot']
            dx, dy, dz = px-x, py-y, pz+1.5-z-1.64
            dist = math.hypot(dx, dy)
            if not (-2780 <= x <= 2010 and -2190 <= y <= 2310 and 0.8 <= dist < c['xh.near']):
                self.report({'ERROR'}, '请把游标放在游览区内的步道上，与锚点水平相距至少 0.8 米且在近景距离内')
                return {'CANCELLED'}
            c['xh.visit'] = [x, y, math.degrees(math.atan2(dx, dy)),
                             max(-75., min(75., math.degrees(math.atan2(dz,dist)))), 49.]
            if 'xh.about' not in c:
                c['xh.about'] = '走近观看 ' + c['xh.title']
            if 'xh.local' not in c:
                c['xh.local'] = 'lake'
        if self.op == 'CLEAR' and 'xh.visit' in c:
            del c['xh.visit']
        return {'FINISHED'}

def ground_sources(context):
    return [o for c in groups(context) for o in c.all_objects if o.type == 'MESH'
            and o.get('xh.fieldRole') == 'WALK' and o.get('xh.trim', True)]

def refresh_cover(context):
    """Rewire only generated footprint inputs. Do not copy or edit any linked grass mesh.
    The local modifier contains geometry nodes only. It works without this add-on.
    """
    scene = context.scene
    linked = next(c for c in scene.collection.children if c.get('xh.role') == 'BASE_LINKS')
    original = next(c for c in linked.children_recursive if c.library and c.name == '近景草木与湖石')
    surfaces = ground_sources(context)
    applied = [g for g in scene.objects if not g.library and g.get('xh.role') == 'GROUND_MASK']
    if len(applied) > 1:
        raise ValueError('总装存在多个草地预览，请只保留一份')
    if len(applied):
        target = applied[0]
        md = next(m for m in target.modifiers if m.type == 'NODES' and m.node_group.get('xh.ground') == 1)
        graph = md.node_group
    else:
        mesh = bpy.data.meshes.new('地被预览 · 空白载体')
        target = bpy.data.objects.new('草地 · 保留原始地被', mesh)
        target['xh.role'] = 'GROUND_MASK'
        folder = bpy.data.collections.new('18  铺装 · 地被预览')
        folder['xh.role'] = 'GROUND_PREVIEW'
        scene.collection.children.link(folder)
        folder.objects.link(target)
        target.hide_select = True
        target.lock_location = target.lock_scale = target.lock_rotation = (True, True, True)
        graph = bpy.data.node_groups.new('西湖 · 地被留空', 'GeometryNodeTree')
        graph['xh.ground'] = 1
        md = target.modifiers.new('铺装周边草木', 'NODES')
        md.node_group = graph
        graph.interface.new_socket(name='Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
        def node(kind, name, title, x, y):
            n = graph.nodes.new(kind)
            n.name = name
            n.label = title
            n.location = (x, y)
            return n
        src = node('GeometryNodeCollectionInfo', 'XH_UNDERSTORY_SOURCE', '只读 · 沿岸地被', -720, 360)
        src.transform_space = 'RELATIVE'
        src.inputs['Separate Children'].default_value = True
        real = node('GeometryNodeRealizeInstances', 'XH_REAL', '展开用于本次显示', -480, 360)
        join = node('GeometryNodeJoinGeometry', 'XH_FOOTPRINTS', '局部铺装表面', -720, -20)
        near = node('GeometryNodeProximity', 'XH_DISTANCE', '距离铺装', -480, -20)
        near.target_element = 'FACES'
        cmp = node('ShaderNodeMath', 'XH_CLEARANCE', '草木退让距离 · 米', -255, -75)
        cmp.operation = 'LESS_THAN'
        cmp.inputs[1].default_value = 0.68
        valid = node('FunctionNodeBooleanMath', 'XH_VALID', '有效表面', -42, -25)
        valid.operation = 'AND'
        mask = node('GeometryNodeDeleteGeometry', 'XH_MASK', '预览时遮住相交的面', 158, 345)
        mask.domain = 'FACE'
        mask.mode = 'ALL'
        end = node('NodeGroupOutput', 'XH_OUTPUT', '地被预览', 380, 345)
        link = graph.links.new
        link(src.outputs[0], real.inputs[0])
        link(real.outputs[0], mask.inputs['Geometry'])
        link(join.outputs[0], near.inputs[0])
        link(near.outputs['Distance'], cmp.inputs[0])
        link(cmp.outputs[0], valid.inputs[0])
        # A deleted or empty footprint must never suppress every blade.
        if near.outputs.get('Is Valid'):
            link(near.outputs['Is Valid'], valid.inputs[1])
        else:
            size = node('GeometryNodeAttributeDomainSize', 'XH_SIZE', '存在有效面', -452, -251)
            link(join.outputs[0], size.inputs[0])
            link(size.outputs['Face Count'], valid.inputs[1])
        link(valid.outputs[0], mask.inputs['Selection'])
        link(mask.outputs[0], end.inputs[0])
    graph.nodes['XH_UNDERSTORY_SOURCE'].inputs[0].default_value = original
    # Rebuild generated inputs only. Custom modifiers and materials are untouched.
    join = graph.nodes['XH_FOOTPRINTS']
    for n in list(graph.nodes):
        if n.get('xh.generatedSurface') == 1:
            graph.nodes.remove(n)
    for i, o in enumerate(surfaces):
        n = graph.nodes.new('GeometryNodeObjectInfo')
        n['xh.generatedSurface'] = 1
        n.label = '通行面 · ' + o.name
        n.location = (-954, -40 - 276*i)
        n.transform_space = 'RELATIVE'
        n.inputs['Object'].default_value = o
        n.inputs['As Instance'].default_value = False
        graph.links.new(n.outputs['Geometry'], join.inputs['Geometry'])
    for view in scene.view_layers:
        branch = layer(view.layer_collection, original)
        if branch:
            branch.exclude = True
    target.update_tag()
    context.view_layer.update()
    return target, len(surfaces)

class XH_FIELD_OT_cover(bpy.types.Operator):
    bl_idname = 'xh_field.cover'
    bl_label = '按通行面更新近景草木'
    bl_options = {'REGISTER', 'UNDO'}
    bl_description = '使用几何节点临时遮住铺装附近的地被。移动现有通行面会实时更新，新加或取消面后再点击一次'
    @classmethod
    def poll(cls, context):
        return allow(context)
    def execute(self, context):
        try:
            obj, count = refresh_cover(context)
        except (StopIteration, KeyError, ValueError) as e:
            self.report({'ERROR'}, '请核对底模与地被预览节点。' + str(e))
            return {'CANCELLED'}
        self.report({'INFO'}, '通行面 %d 个，底模保留原样' % count)
        return {'FINISHED'}


class XH_FIELD_PT_tools(bpy.types.Panel):
    bl_idname = 'XH_FIELD_PT_tools'
    bl_label = '自由布景'
    bl_category = '西湖'
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'

    def draw(self, context):
        ui = self.layout
        if not allow(context):
            ui.label(text='请打开自己的西湖总装副本')
            ui.label(text='切到物体模式后使用')
            return
        ui.operator('xh_field.new', icon='OUTLINER_COLLECTION')
        ui.operator('xh_field.cover')
        c = active_field(context)
        if not c:
            ui.label(text='选择布景内物体或集合')
            ui.label(text='现有布景  %d 组' % len(groups(context)))
            return
        ui.label(text=c['xh.field'], icon='GROUP')
        ui.operator('xh_field.cursor', text='激活此集合用于新增物体').op = 'ACTIVATE'
        box = ui.box()
        for k, name in [('title','名称'),('radius','范围 / m'),('near','近景 / m'),
                        ('far','远景 / m'),('ratio','保留比例'),('limit','简化起点')]:
            if 'xh.'+k in c:
                box.prop(c, '["xh.'+k+'"]', text=name)
        if c.get('xh.near',90) < c.get('xh.radius',25) or c.get('xh.near',90) >= c.get('xh.far',350):
            box.label(text='请检查  范围 ≤ 近景 < 远景', icon='ERROR')
        ui.label(text='锚点  %.2f, %.2f, %.2f' % tuple(c['xh.pivot']))
        row = ui.row(align=True)
        row.operator('xh_field.cursor', text='游标设锚点').op = 'PIVOT'
        row.operator('xh_field.cursor', text='游标加占地').op = 'BLOCK'
        ui.operator('xh_field.role')
        ob = context.active_object
        if ob and c.all_objects.get(ob.name) == ob:
            role = ob.get('xh.fieldRole', 'AUTO')
            ui.label(text='当前物体  ' + next((label for r,label,_ in roles if r == role),role))
            if role == 'BLOCK' and 'xh.radius' in ob:
                ui.prop(ob, '["xh.radius"]', text='半径 / m')
            if role == 'AUTO' and ob.hide_render:
                ui.label(text='相机已关闭，将跳过此物体', icon='INFO')
        ui.separator()
        ui.operator('xh_field.cursor', text='游标设游览点并朝向锚点').op = 'VISIT'
        if 'xh.visit' in c:
            if 'xh.about' in c:
                ui.prop(c, '["xh.about"]', text='说明')
            ui.prop(c, '["xh.visit"]', text='站位与朝向')
            ui.label(text='东、北、方位角、俯仰角、视场')
            ui.operator('xh_field.cursor', text='取消地图入口').op = 'CLEAR'
        ui.label(text='保存副本后从 Windows 布景菜单导出')

classes = [XH_FIELD_OT_new, XH_FIELD_OT_role, XH_FIELD_OT_cursor, XH_FIELD_OT_cover, XH_FIELD_PT_tools]
def register():
    for cls in classes:
        bpy.utils.register_class(cls)
def unregister():
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)
if __name__ == '__main__':
    register()

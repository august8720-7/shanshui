"""Append a selected generated module at a local ENU origin for free editing."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from xihu_core import *
from mathutils import Matrix

def main():
    out=destination()
    base,meta=base_meta()
    key=job['id']
    spec=meta['slots'][key]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    group=load_groups(base,['XH.'+key],False)[0]
    if group.get('xh.slot')!=key:raise ValueError(key)
    sc.collection.children.link(group)
    group.name='XH_MODEL'
    group.color_tag='COLOR_04'
    group['xh.role']='MODEL'
    # A local metric origin avoids losing sub-millimetre detail in high-poly assets.
    bpy.context.view_layer.update()
    T=Matrix.Translation(-Vector(spec['anchor']))
    for ob in group.all_objects:
        if not ob.parent:ob.matrix_world=T@ob.matrix_world
        ob['xh.origin']='starter'
    bpy.context.view_layer.update()
    for image in bpy.data.images:
        if image.source!='FILE' or image.packed_file:continue
        if not image.get('xh.hd'):raise RuntimeError('Missing '+image.name)
        hd=root/'masters/studio'/Path(image.filepath).name
        if not hd.is_file():raise FileNotFoundError(hd)
        image.filepath=bpy.path.relpath(str(hd),start=str(out.parent))
    web=add_collection(sc.collection,'XH_WEB','WEB')
    web.color_tag='COLOR_03';web.hide_render=True
    far=add_collection(sc.collection,'XH_WEB_FAR','WEB_FAR')
    far.color_tag='COLOR_02';far.hide_render=True
    for k in ('XH_WALK','XH_BLOCK'):
        helper=add_collection(sc.collection,k,'CONTACTS')
        helper.color_tag='COLOR_07';helper.hide_render=True
    guides=add_collection(sc.collection,'XH_GUIDES','GUIDES')
    guides.color_tag='COLOR_06';guides.hide_render=True
    anchor=bpy.data.objects.new('原点 · '+spec['label'],None)
    anchor.empty_display_type='ARROWS';anchor.empty_display_size=.65
    guides.objects.link(anchor)
    sc.name=spec['label']+' · 独立精修'
    sc['xh.role']='ART'
    sc['xh.world']=contract['world'];sc['xh.slot']=key;sc['xh.anchor']=spec['anchor']
    sc['xh.seed']=meta['base'];sc['xh.schema']=contract['schema']
    sc['xh.source']=job.get('variant','main')
    sc.unit_settings.system='METRIC';sc.unit_settings.length_unit='METERS'
    sc.render.engine='CYCLES'
    sc.cycles.samples=192
    sc.cycles.use_denoising=False
    sc.world=bpy.data.worlds.new('精修用环境')
    sc.world.color=(.54,.58,.62)
    for layer in sc.view_layers:
        for node in layers(layer.layer_collection):
            if node.collection in (web,far):node.exclude=True
    for screen in bpy.data.screens:
        for area in screen.areas:style(area,[0.,0.,min(18.,spec['radius']*.18)],spec['radius']*.7)
    for obj in bpy.context.selected_objects:obj.select_set(False)
    active=next((obj for obj in group.objects if obj.type=='MESH'),None)
    if active:
        active.select_set(True)
        bpy.context.view_layer.objects.active=active
    document('00 精修说明',f"""杭州西湖  ·  {spec['label']}   /   {key}
独立手工精修文件，初始几何来自底模 {meta['base']}。此文件交给美术人员长期维护。
局部原点对应总装的东、北、高坐标 {spec['anchor']} 米。保持原点不动，X 向东，Y 向北，Z 向上。
XH_MODEL 存放主模型。允许在此集合内任意拆件和增补。总装引用这个集合。
XH_WEB 可单独制作网页近景版，XH_WEB_FAR 为可选远景版。默认在视图层中排除以免重叠。
近景集合为空时，导出器使用主模型。若需控制面数，请在 WEB 副本中添加减面修改器。
XH_GUIDES 存放锚点、参考照片与辅助线，不导出。保持这些集合的名称不变。
XH_WALK 可放置独立的单层行走面，用于覆盖现有可走区域的高度。请避免封闭实体和竖直面。
XH_BLOCK 可用空物体表示柱子等圆形阻挡。可设置空物体的 xh.radius 属性指定半径（米）。
这些辅助几何与网页模型一起导出，独立于视觉细节。不要将辅助物体链接进视觉集合。
复制到本地的底模材质带有 xh.web=auto 属性，导出时会转换为简化的实时材质。
自行制作的 Principled 材质可直接使用，修改已有材质时删除 xh.web 属性可保留自定义节点。
复杂节点、程序纹理和雕刻位移应先烘焙到网页副本的 UV 贴图上。始终保留原始工程。
""")
    document('01 来源与许可',(root/'public/NOTICE.txt').read_text(encoding='utf-8'))
    save_new(out,False)

main()

"""Detach all library IDs for a single-file review copy. Preserve the modular assembly."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'pipeline'))
from xihu_core import *

def check():
    current_role('DETACHED')
    missing=[im.name for im in bpy.data.images if im.source=='FILE' and not im.packed_file]
    assert not missing,missing
    assert not bpy.data.libraries.keys(),[(l.name,l.filepath) for l in bpy.data.libraries]
    assert scene.camera is not None
    assert len([c for c in scene.objects if c.type=='CAMERA'])>=33
    refs=child_role(scene.collection,'BASE_LINKS')
    art=child_role(scene.collection,'ART_LINKS')
    ids=set()
    for o in art.objects:
        if o.get('xh.role')=='ART_INSTANCE':
            group=o.instance_collection
            assert group and len(group.all_objects)>0 and not group.library
            assert o['xh.slot']==group['xh.slot']
            ids.add(o['xh.slot'])
            print(o['xh.slot'],group.get('xh.study'),len(group.all_objects))
    for view in scene.view_layers:
        base=next(l for l in layers(view.layer_collection) if l.collection==refs)
        masked={l.collection.get('xh.slot') for l in layers(base) if l.exclude and l.collection.get('xh.slot')}
        assert masked==ids,(masked,ids)
    assert len([o for o in scene.objects if o.type=='MESH'])>260
    assert sum(ob.get('株数',0) for ob in scene.objects)>50000
    n=sum(t.is_instance for t in bpy.context.evaluated_depsgraph_get().object_instances)
    assert n>50000
    print('PASS standalone review with no linked libraries,',n,'instances,',len(ids),'refined sites,',len(scene.timeline_markers),'markers')
def create():
    current_role('ASSEMBLY')
    check_external()
    dst=destination()
    if scene['xh.profile']!='portable':
        raise ValueError('Select a portable assembly. The high-resolution libraries are deliberately shared externally.')
    if 'FINISHED' not in bpy.ops.object.make_local(type='ALL'):raise RuntimeError('Cannot detach the libraries')
    for image in bpy.data.images:
        if image.source=='FILE':
            if not image.packed_file:image.pack()
            image.filepath='//Resources/'+Path(image.filepath).name
    scene['xh.role']='DETACHED'
    scene['模型说明']='独立浏览副本，已嵌入资产。后续精修请打开模块化工程中的 Walk-02.blend 或 Studio-02.blend。'
    scene.render.filepath='//renders/tour/frame-'
    document('00 使用说明',"""西湖漫游 · 独立副本
此文件可单独打开，使用内嵌材质，包含霁虹桥和苏堤御碑亭的精修实例。
数字键盘 0 切换到相机，空格预览已添加的运镜。模型以米为单位，X 东，Y 北，Z 上。
这是已本地化的浏览副本。若在这里继续编辑，请自行另存和备份。
需要把精修件保留到下一版底模及网页时，请使用工程包和独立资产目录。
""")
    bpy.context.view_layer.update()
    save_new(dst,False)
if job.get('verify'):check()
else:create()

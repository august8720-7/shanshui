"""Attach immutable generated libraries and human-authored local-origin assets.
Only owned linked base collections are exchanged. Artist layers, cameras,
animation, annotations, object overrides and previous files are retained.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from xihu_core import *

def main():
    out=destination()
    base,meta=base_meta()
    if scene.get('xh.role') not in {'CAMERA_RIG','ASSEMBLY'}:raise ValueError('Choose Cameras.blend or a previous assembly')
    if scene.get('xh.world')!=contract['world']:raise ValueError('Datum mismatch')
    was=scene.get('xh.role')=='ASSEMBLY'
    base_wrapper=collection(scene.collection,'15  自动底模 · 链接','BASE_LINKS')
    instances=collection(scene.collection,'16  精修资产 · 链接','ART_LINKS')
    overlay=collection(scene.collection,'17  手工增补 · 本地保留','LOCAL')
    base_wrapper.color_tag='COLOR_05';instances.color_tag='COLOR_04';overlay.color_tag='COLOR_02'
    previous=[]
    if was:
        for c in base_wrapper.children:
            if c.library and c.library.get('xh.generated',False):previous.append(c)
        if not previous:
            previous=[c for c in base_wrapper.children if c.library and Path(c.library.filepath).name=='World.blend']
        if not previous:raise RuntimeError('Original generated library unavailable. No files changed.')
    old_layers={}
    tree_states={}
    if previous:
        for view in scene.view_layers:
            for ob in view.objects:
                if ob.library==previous[0].library and '株数' in ob:
                    tree_states[(view.name,ob.name)]=ob.hide_get(view_layer=view)
    # Remember visible/hidden state of user-controlled top-level layers.
    for view in scene.view_layers:
        for item in layers(view.layer_collection):
            if item.collection in previous:
                old_layers[(view.name,item.collection.name)]=(item.exclude,item.hide_viewport)
    current_source=previous[0].library if previous else None
    if not current_source or linked_file(current_source)!=base:
        new=load_groups(base,meta['layers'],True)
        for c in previous:base_wrapper.children.unlink(c)
        for c in new:base_wrapper.children.link(c)
    # Library path must become relative to the working file, including after a move to Windows.
    for c in base_wrapper.children:
        if c.library and linked_file(c.library)==base:
            c.library['xh.generated']=True
            c.library.filepath=bpy.path.relpath(str(base))
    # Local, non-destructive grass preview in assemblies that include paving.
    # Migration must not leave an evaluation node pointing at an older World.
    covers=[m.node_group for ob in scene.objects if not ob.library and ob.get('xh.role')=='GROUND_MASK'
            for m in ob.modifiers if m.type=='NODES' and m.node_group and m.node_group.get('xh.ground')==1]
    if covers:
        target=next((c for c in base_wrapper.children_recursive
                     if c.library and c.name=='近景草木与湖石' and linked_file(c.library)==base),None)
        if target is None:raise ValueError('Ground layer missing in the new base. Keep the previous assembly.')
        for graph in covers:
            graph.nodes['XH_UNDERSTORY_SOURCE'].inputs[0].default_value=target
    linked={}
    for ob in instances.objects:
        if ob.get('xh.role')!='ART_INSTANCE':continue
        sid=ob['xh.slot']
        if sid in linked:raise ValueError('Duplicate replacement: '+sid)
        if sid not in slots:raise ValueError('Orphaned user asset: '+sid)
        linked[sid]=ob
    for sid,source in job['links'].items():
        record=meta['slots'][sid]
        path=Path(source).resolve()
        ob=linked.get(sid)
        if ob is not None and ob.instance_collection and linked_file(ob.instance_collection.library)!=path and sid not in job['explicit']:
            raise ValueError('Saved assembly has another variant of '+sid+'. Choose --use '+sid+'=VARIANT explicitly.')
        if ob is None or not ob.instance_collection or linked_file(ob.instance_collection.library)!=path:
            group=load_groups(path,['XH_MODEL'],True)[0]
            if ob is None:
                ob=bpy.data.objects.new('精修 · '+record['label'],None)
                ob.instance_type='COLLECTION'
                ob.empty_display_size=.5
                ob.location=record['anchor']
                ob['xh.slot']=sid
                ob['xh.role']='ART_INSTANCE'
                ob['xh.anchor']=record['anchor']
                instances.objects.link(ob)
                linked[sid]=ob
            ob.instance_collection=group
            group.library.filepath=bpy.path.relpath(str(path))
        group=ob.instance_collection
        if group.get('xh.slot')!=sid or tuple(group['xh.anchor'])!=tuple(record['anchor']):
            raise ValueError('Asset/anchor conflict: '+sid)
        if not any(o.type in {'MESH','CURVE','SURFACE','FONT'} or o.instance_collection for o in group.all_objects):
            raise ValueError('Replacement collection is empty: '+sid)
    bpy.context.view_layer.update()
    for view in scene.view_layers:
        slots_seen=set()
        layer_root=next(l for l in layers(view.layer_collection) if l.collection==base_wrapper)
        for item in layers(layer_root):
            c=item.collection
            if not c.library:continue
            key=c.get('xh.slot')
            if key:
                if key in slots_seen:raise ValueError('Ambiguous base part '+key)
                slots_seen.add(key)
                item.exclude=key in linked
            elif (view.name,c.name) in old_layers:
                exclusion,hidden=old_layers[(view.name,c.name)]
                item.exclude=exclusion;item.hide_viewport=hidden
            if covers and c==target:item.exclude=True
            if c.name.startswith(('12  ','13  ')):item.exclude=True
        if slots_seen!=set(meta['slots']):raise RuntimeError('Incomplete base library: '+str(set(meta['slots'])-slots_seen))
    bpy.context.view_layer.update()
    # hide_set belongs to the view layer, so the source's viewport-only forest
    # setting is otherwise lost on a new library link. All trees render.
    for view in scene.view_layers:
        for ob in list(view.objects):
            if ob.library and '株数' in ob and linked_file(ob.library)==base:
                hidden=tree_states.get((view.name,ob.name),ob.get('用途')=='远山林冠，仅在渲染时显示')
                ob.hide_set(hidden,view_layer=view)
    scene['xh.role']='ASSEMBLY';scene['xh.version']=meta['base']
    scene['xh.profile']=meta['profile']
    scene['xh.assets']=json.dumps(sorted(linked))
    if not was:scene.name='杭州西湖 · 精修总装'
    scene['模型说明']='总装引用外部底模和手工部件。请将新增内容放入集合 17 或自建的本地集合中。'
    if not was:
        document('00 使用说明',"""西湖 · 精修总装
此文件包含本地相机、太阳、世界、合成器和本地场景。集合 15 链接版本化底模。
集合 16 中的实例引用 authoring/assets/<编号> 下的精修文件。双击该文件修改 XH_MODEL。
编辑后保存，在这里重新加载相应库或重新打开此总装。集合 17 用于本地手工增补。
底模和手工资产使用相对路径。搬动工程时保持 authoring、masters 及其内部目录的相对位置。
不要直接修改引用的底模。切换版本时运行 compose 并传入 --from 原总装名，生成为一个新文件。
新版本保留总装的本地手工内容及已链接的精修件。不要删除旧底模，旧总装可能还会引用它。
世界坐标采用米制，X 东、Y 北、Z 高，湖面高程为 0。机位在集合 00，数字键盘 0 进入当前机位。
""")
    # Camera transforms and any user text/animations are deliberately not rebuilt here.
    print('Linked modules',len(meta['slots']),'refined',sorted(linked),flush=True)
    save_new(out,True)
main()

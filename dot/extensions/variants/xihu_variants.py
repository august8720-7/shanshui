# SPDX-License-Identifier: GPL-3.0-or-later
"""Optional Blender panel for WestLake. Background commands run only on request."""
bl_info = {
    "name": "西湖 · 独立网页副本", "author": "West Lake Studio",
    "version": (1, 0, 0), "blender": (4, 3, 0), "category": "Scene",
    "location": "3D 视图 > N > 西湖",
    "description": "保留精修原件，在新版本中分离网页近远景，导出检查并切换显示",
}
import bpy
from bpy.props import StringProperty, BoolProperty, FloatProperty, IntProperty, PointerProperty
from bpy.types import Panel, Operator, PropertyGroup
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time

_JOB={}
_RESULT={}
_GROUPS=('XH_MODEL','XH_WEB','XH_WEB_FAR')
_VIEWS=('母版','近景','远景')

def location(context):
    sc=context.scene
    f=Path(bpy.data.filepath).resolve()
    if sc.get('xh.role')!='ART' or not bpy.data.filepath:
        raise ValueError('请打开独立精修文件')
    key=sc.get('xh.slot')
    if f.parent.name!=key or f.parent.parent.name!='assets' or f.parent.parent.parent.name!='authoring':
        raise ValueError('文件应在 authoring/assets/对应编号 下')
    root=f.parents[3]
    if not (root/'extensions/variants/make.mjs').is_file():
        raise FileNotFoundError('请将精修补充包解压到工程所在的父目录')
    return root,key,f

def label(text):
    if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}',text) or re.fullmatch(r'(?i:con|prn|nul|aux|com[0-9]|lpt[0-9])',text):
        raise ValueError('名称请使用字母、数字、短横线和下划线，不带扩展名')
    return text

def plan(context,review=False):
    root,key,f=location(context)
    prop=context.window_manager.xh_variants
    args=['extensions/variants/make.mjs',label(key),label(f.stem)]
    if review:return root,args+['--review'],None
    new=label(prop.name_new.strip() or time.strftime('Web-%Y%m%d-%H%M%S'))
    target=f.with_name(new+'.blend')
    if target.exists():raise FileExistsError('已有同名版本，请更改新名称')
    args.extend([new,'--near',format(prop.near_keep,'.5g'),'--threshold',str(prop.minimum)])
    if prop.sync:args.append('--sync')
    if prop.custom_far:args.extend(['--far',format(prop.far_keep,'.5g')])
    if not prop.preview:args.append('--skip-glb')
    return root,args,target

def tick():
    if not _JOB:return None
    result=_JOB['process'].poll()
    if result is None:return .6
    out=_JOB['output']
    ok=result==0 and (not out or out.exists())
    if ok:msg='已完成　'+out.name if out else '检查通过，副本独立'
    elif result==2 and not out:msg='存在共享、缺少副本或母版有修改'
    else:msg='未完成，请检查日志'
    _RESULT.update(message=msg,out=out if ok else None,log=_JOB['log'])
    _JOB.clear()
    for w in bpy.context.window_manager.windows:
        for a in w.screen.areas:
            if a.type=='VIEW_3D':a.tag_redraw()
    return None

def launch(root,args,target):
    exe=shutil.which('node')
    if not exe:raise FileNotFoundError('需要 Node.js 24 LTS 及工程依赖')
    if not bpy.app.binary_path:raise ValueError('请在 Blender 桌面版中运行')
    folder=root/'.build/variants'
    folder.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile('wb',dir=folder,prefix='web-',suffix='.log',delete=False) as log:
        child=subprocess.Popen([exe,*args],cwd=root,env=dict(os.environ,BLENDER=bpy.app.binary_path,PYTHONUTF8='1'),
                               stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,shell=False,
                               creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    _JOB.update(process=child,log=Path(log.name),output=target)
    _RESULT.clear()
    bpy.app.timers.register(tick,first_interval=.6,persistent=True)

class XHVariantsOptions(PropertyGroup):
    name_new:StringProperty(name='新版本',description='留空生成时间戳。始终保存到新文件')
    sync:BoolProperty(name='从母版重建两级',default=False,
        description='勾选后从当前帧 XH_MODEL 重新制作两级网页几何。原文件中的旧网页件保持原状')
    near_keep:FloatProperty(name='近景保留',min=.02,max=1,default=1,subtype='FACTOR')
    custom_far:BoolProperty(name='自定远景比例',default=False,
        description='关闭时保留已有远景。没有远景或选择从母版重建时，默认保留约 35%')
    far_keep:FloatProperty(name='远景保留',min=.02,max=1,default=.35,subtype='FACTOR')
    minimum:IntProperty(name='减面起点',min=4,default=256,description='低于该三角面数的小物体不添加减面修改器')
    preview:BoolProperty(name='试导两级 GLB',default=True,description='在临时目录导出并验收，不切换网页清单')

class XHVAR_OT_command(Operator):
    bl_idname='xh_variants.command'
    bl_label='处理独立网页副本'
    bl_description='只读取已保存的精修件，在后台创建新版本或仅检查。不会保存当前文件'
    action:StringProperty(options={'SKIP_SAVE'})
    def execute(self,context):
        try:
            if _JOB:raise RuntimeError('后台正在处理')
            if self.action=='LOG':
                bpy.ops.wm.path_open(filepath=str(_RESULT['log']))
                return {'FINISHED'}
            if bpy.data.is_dirty:raise RuntimeError('有未保存的编辑。请先保存或另存工作副本')
            if self.action=='OPEN':
                dest=_RESULT.get('out')
                if not dest or not dest.is_file():raise FileNotFoundError('请先生成新版本')
                bpy.ops.wm.open_mainfile(filepath=str(dest),use_scripts=False)
            elif self.action in {'CREATE','REVIEW'}:launch(*plan(context,self.action=='REVIEW'))
            else:raise ValueError(self.action)
            return {'FINISHED'}
        except Exception as e:
            self.report({'ERROR'},str(e))
            return {'CANCELLED'}

class XHVAR_OT_view(Operator):
    bl_idname='xh_variants.view'
    bl_label='查看精修层级'
    bl_description='仅切换当前视图层中的可见性，不修改模型和渲染设置。可撤销'
    bl_options={'REGISTER','UNDO'}
    level:IntProperty(min=0,max=2)
    def execute(self,context):
        if context.scene.get('xh.role')!='ART' or not context.scene.get('xh.webBasis'):
            self.report({'ERROR'},'请打开已分离的副本')
            return {'CANCELLED'}
        if context.mode!='OBJECT':
            self.report({'ERROR'},'请先切换到物体模式')
            return {'CANCELLED'}
        layers=context.view_layer.layer_collection.children
        if any(not layers.get(name) for name in _GROUPS):
            self.report({'ERROR'},'缺少网页集合')
            return {'CANCELLED'}
        # The primary model stays renderable. WEB groups never render.
        for k,n in enumerate(_GROUPS):
            item=layers[n]
            item.exclude=bool(k and k!=self.level)
            item.hide_viewport=(k!=self.level)
        context.view_layer.update()
        context.view_layer.active_layer_collection=layers[_GROUPS[self.level]]
        return {'FINISHED'}

class XHVAR_PT_panel(Panel):
    bl_label='独立网页副本'
    bl_idname='XHVAR_PT_panel'
    bl_space_type='VIEW_3D'
    bl_region_type='UI'
    bl_category='西湖'
    @classmethod
    def poll(cls,context):return context.scene.get('xh.role')=='ART'
    def draw(self,context):
        layout=self.layout
        p=context.window_manager.xh_variants
        if context.scene.get('xh.webBasis'):
            layout.label(text='三层选择　·　切换显示可撤销',icon='OUTLINER_COLLECTION')
            row=layout.row(align=True)
            for i,n in enumerate(_VIEWS):row.operator('xh_variants.view',text=n).level=i
        else:
            layout.label(text='先分离，再单独减面',icon='INFO')
        layout.label(text='图像仍可能共用，重绘前请另存')
        if _JOB:
            layout.label(text='正在后台生成或检查',icon='TIME')
            return
        layout.prop(p,'name_new')
        layout.prop(p,'sync')
        if p.sync:
            layout.label(text='新版本采用母版当前帧')
            layout.label(text='原先的网页件保留在源文件内')
        layout.prop(p,'near_keep')
        layout.prop(p,'custom_far')
        if p.custom_far:layout.prop(p,'far_keep')
        else:layout.label(text='已有远景原样分离，新建默认 35%')
        layout.prop(p,'minimum')
        layout.prop(p,'preview')
        row=layout.column()
        row.enabled=not bpy.data.is_dirty
        row.operator('xh_variants.command',text='创建独立新版本',icon='DUPLICATE').action='CREATE'
        row.operator('xh_variants.command',text='检查共享与母版变动',icon='CHECKMARK').action='REVIEW'
        if bpy.data.is_dirty:layout.label(text='请先保存或另存编辑',icon='INFO')
        if _RESULT:
            layout.label(text=_RESULT['message'])
            row=layout.row()
            if _RESULT.get('out'):row.operator('xh_variants.command',text='打开结果').action='OPEN'
            row.operator('xh_variants.command',text='查看日志').action='LOG'

CLASSES=(XHVariantsOptions,XHVAR_OT_command,XHVAR_OT_view,XHVAR_PT_panel)
def register():
    for c in CLASSES:bpy.utils.register_class(c)
    bpy.types.WindowManager.xh_variants=PointerProperty(type=XHVariantsOptions)

def unregister():
    if bpy.app.timers.is_registered(tick):bpy.app.timers.unregister(tick)
    del bpy.types.WindowManager.xh_variants
    for c in reversed(CLASSES):bpy.utils.unregister_class(c)
if __name__=='__main__':register()

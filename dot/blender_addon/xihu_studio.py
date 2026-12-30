# SPDX-License-Identifier: GPL-3.0-or-later
"""西湖制作助手 · Blender 4.3 / 4.5
Install this single file from disk. Opening a .blend never launches a job.
All commands are explicit, use the installed Blender, read the last saved file
and run in another process. No handler modifies the user's scene or preferences.
"""
bl_info = {
    "name": "西湖制作助手 · West Lake Studio", "author": "West Lake Studio",
    "version": (1, 0, 0), "blender": (4, 3, 0),
    "location": "3D 视图 > N > 西湖",
    "description": "建立独立工作副本，拆分、总装、检验和导出本地西湖项目",
    "category": "Scene",
}

import bpy
import json
from pathlib import Path
import os
import re
import shutil
import subprocess
import time
import tempfile

from bpy.props import BoolProperty, EnumProperty, IntProperty, PointerProperty, StringProperty
from bpy.types import Operator, Panel, PropertyGroup

_JOB = {}
_ENUM = {}
_LAST = {"status": "", "path": None, "log": None}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def label(value):
    if (not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", value)
            or re.fullmatch(r"(?i:con|prn|aux|nul|com[0-9]|lpt[0-9])", value)):
        raise ValueError("请填写新名称，仅用英文、数字、短横线和下划线，不加扩展名")
    return value


def project():
    if not bpy.data.filepath:
        return None
    for p in Path(bpy.data.filepath).resolve().parents:
        if all((p / f).is_file() for f in ["package.json", "pipeline/cli.mjs", "assets/slots.json"]):
            return p
    return None


def entries(self, context):
    # Keep strings alive: Blender holds direct references returned by this callback.
    root = project()
    if not root:
        return []
    p = root / "assets" / "slots.json"
    key = (str(p), p.stat().st_mtime_ns)
    if key not in _ENUM:
        data = read_json(p)["slots"]
        order = sorted(data, key=lambda k: (k != "yuhu-jihong", k != "su-stele", k))
        _ENUM[key] = [(k, data[k]["label"] + "  ·  " + k, k) for k in order]
    return _ENUM[key]


def linked_versions(scene):
    result = {}
    for obj in scene.objects:
        if obj.get("xh.role") == "ART_INSTANCE" and obj.instance_collection:
            lib = obj.instance_collection.library
            if lib:
                result[obj["xh.slot"]] = Path(bpy.path.abspath(lib.filepath)).stem
    return result


def state(scene, props):
    root = project()
    if not root:
        raise ValueError("请先打开 WestLake/authoring 下的文件")
    d = root / "authoring"
    role = scene.get("xh.role")
    active = Path(bpy.data.filepath).resolve()
    base = props.base.strip() or scene.get("xh.version") or scene.get("xh.seed") or "R2"
    slots = read_json(root / "assets" / "slots.json")["slots"]
    key = scene.get("xh.slot") if role == "ART" else props.part
    if key not in slots:
        raise ValueError("先选择要处理的部件")
    assigned = read_json(d / "links.json")["assets"]
    bound = linked_versions(scene) if role == "ASSEMBLY" else {}
    current = label(active.stem) if role in {"ART", "ASSEMBLY"} else ""
    if role == "ART":
        if active.parent != (d / "assets" / key).resolve():
            raise ValueError("请在对应资产目录中保存文件")
        version = current
    else:
        if role == "ASSEMBLY" and active.parent != (d / "scenes").resolve():
            raise ValueError("请在 authoring/scenes 中保存总装")
        version = props.version.strip() or bound.get(key) or assigned.get(key, "main")
    art = d / "assets" / key / (label(version) + ".blend")
    return root, d, role, label(base), key, version, current, art, bound


def plan(action, scene, props, instant=None):
    """Return just the arguments and output, making the workflow independently testable."""
    root, d, role, base, key, version, current, art, bound = state(scene, props)
    now = instant or time.strftime("%Y%m%d-%H%M%S")
    new = label(props.new_name.strip() or "Work-" + now)
    cmd = ["pipeline/cli.mjs"]
    target = None
    if action == "COPY":
        if role == "ART":
            cmd = ["scripts/revision.mjs", "asset", key, current, new]
            target = art.parent / (new + ".blend")
        elif role == "ASSEMBLY":
            cmd = ["scripts/revision.mjs", "scene", current, new]
            target = d / "scenes" / (new + ".blend")
        else:
            raise ValueError("请先打开精修文件或总装")
    elif action == "EXTRACT":
        cmd += ["extract", base, key, new]
        target = art.parent / (new + ".blend")
    elif action == "BUILD":
        cmd += ["build", new, props.profile]
        target = d / "base" / new / "World.blend"
        if target.parent.exists():
            raise ValueError("底模版本已存在，请修改新名称")
    elif action == "COMPOSE":
        cmd += ["compose", base, new]
        if role == "ASSEMBLY":
            cmd += ["--from", current]
        if props.link:
            bound[key] = version
        for k, v in sorted(bound.items()):
            cmd += ["--use", label(k) + "=" + label(v)]
        target = d / "scenes" / (new + ".blend")
    elif action == "CHECK":
        if role == "ART":
            cmd += ["inspect", key, version]
        else:
            cmd += ["verify", base]
            if role == "ASSEMBLY":
                cmd += ["--scene", current]
    elif action == "EXPORT":
        if role != "ART":
            raise ValueError("请在独立精修文件中导出")
        cmd += ["export", key, version]
        far = bpy.data.collections.get("XH_WEB_FAR")
        if props.far and far and any(o.type in {"MESH", "FONT", "SURFACE", "CURVE", "META"} for o in far.all_objects):
            cmd.append("--far")
        prev = read_json(root / "public" / "models" / "active.json")["assets"].get(key, {})
        near_m = props.near_m or prev.get("near", {}).get("range")
        far_m = props.far_m or prev.get("far", {}).get("range")
        if near_m:
            cmd += ["--near", str(near_m)]
        if far_m and "--far" in cmd:
            cmd += ["--distance", str(far_m)]
    elif action == "OFFLINE":
        target = root / "exports" / (new + ".html")
        cmd = ["scripts/portable.mjs", str(target), "--fresh"]
        if props.hd:
            cmd += ["--pack", "hi2k"]
    elif action == "RENDER":
        if role != "ASSEMBLY":
            raise ValueError("请先打开总装文件")
        target = root / "renders" / new / "shot.png"
        if target.parent.exists():
            raise ValueError("渲染目录已存在，请修改新名称")
        cmd += ["render", current, "--name", new, "--size", props.size, "--samples", str(props.samples),
                "--device", props.device, "--format", "both", "--sync"]
        if props.camera:
            cmd += ["--camera", str(props.camera)]
        if props.sky != "original":
            cmd += ["--sky", props.sky]
    else:
        raise ValueError("未知操作")
    if target and target.exists():
        raise ValueError("保留现有文件，请使用新名称")
    return root, cmd, target


def redraw():
    for win in bpy.context.window_manager.windows:
        for area in win.screen.areas:
            if area.type == "VIEW_3D":
                area.tag_redraw()


def tick():
    if not _JOB:
        return None
    result = _JOB["process"].poll()
    if result is None:
        return 0.8
    out = _JOB["target"]
    ok = result == 0 and (not out or out.is_file())
    _LAST.update(status=("完成 · " + out.name if out else "校验或导出完成") if ok else "操作未完成，请查看日志",
                 path=out if ok else None, log=_JOB["log"])
    _JOB.clear()
    redraw()
    return None


def launch(root, cmd, target):
    if _JOB:
        raise RuntimeError("请等待当前任务结束")
    node = shutil.which("node")
    if not node:
        raise FileNotFoundError("需要 Node.js 24 LTS。安装后请重新启动 Blender")
    if not bpy.app.binary_path:
        raise RuntimeError("当前会话没有 Blender 可执行文件")
    folder = root / ".build" / "panel"
    folder.mkdir(exist_ok=True, parents=True)
    env = dict(os.environ, BLENDER=bpy.app.binary_path, PYTHONUTF8="1")
    with tempfile.NamedTemporaryFile(dir=folder, prefix="studio-", suffix=".log", delete=False) as log:
        log.write((json.dumps(cmd, ensure_ascii=False) + "\n").encode("utf-8"))
        log.flush()
        proc = subprocess.Popen([node, *cmd], cwd=str(root), env=env, stdin=subprocess.DEVNULL,
                                stdout=log, stderr=subprocess.STDOUT, shell=False,
                                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    _JOB.update(process=proc, target=target, log=Path(log.name))
    _LAST.update(status="后台处理中 · " + cmd[1], path=None, log=Path(log.name))
    if not bpy.app.timers.is_registered(tick):
        bpy.app.timers.register(tick, first_interval=0.8, persistent=True)
    redraw()


class XHStudioOptions(PropertyGroup):
    part: EnumProperty(name="部件", items=entries)
    base: StringProperty(name="底模版本", description="留空使用当前总装的版本")
    version: StringProperty(name="精修版本", description="留空使用本总装当前链接，其次为 links.json")
    new_name: StringProperty(name="新名称", description="用英文与数字，留空自动使用时间戳")
    profile: EnumProperty(name="材质", items=[("portable", "便携", "嵌入贴图"), ("studio", "原图", "引用 4K 贴图")])
    link: BoolProperty(name="用所选版本替换该部件", default=False)
    far: BoolProperty(name="同时导出远景集合（如有）", default=True)
    hd: BoolProperty(name="使用高清网页材质", default=True)
    near_m: IntProperty(name="近景距离", description="米，0 为沿用或自动", min=0, max=15000, default=0)
    far_m: IntProperty(name="远景距离", description="米，0 为沿用或自动", min=0, max=15000, default=0)
    size: EnumProperty(name="画幅", items=[(a,a,"") for a in ("1280x720","1920x1080","2560x1440","3840x2160","7680x4320")])
    device: EnumProperty(name="设备", items=[(a,a,"") for a in ("AUTO","OPTIX","CUDA","CPU")])
    camera: IntProperty(name="相机", description="编号 1 至 33。0 为当前场景相机", min=0, max=33, default=0)
    samples: IntProperty(name="采样", default=32, min=1, max=65536)
    sky: EnumProperty(name="天空", items=[("original","原场景",""),("day","日间",""),("afternoon","午后",""),
                                       ("sunset","日落",""),("night","夜间","")])


class XHSTUDIO_OT_contacts(Operator):
    bl_idname = "xh_studio.contacts"
    bl_label = "建立行走面与阻挡集合"
    bl_description = "仅添加空的 XH_WALK 和 XH_BLOCK，不修改原件、不自动保存。可撤销"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        if context.scene.get("xh.role") != "ART":
            return {"CANCELLED"}
        for name in ("XH_WALK","XH_BLOCK"):
            if bpy.data.collections.get(name):
                continue
            layer = bpy.data.collections.new(name)
            context.scene.collection.children.link(layer)
            layer.hide_render = True
            layer.color_tag = "COLOR_07"
        return {"FINISHED"}


class XHSTUDIO_OT_action(Operator):
    bl_idname = "xh_studio.action"
    bl_label = "执行西湖工程操作"
    bl_description = "对磁盘上已保存的版本执行操作。编辑中的文件不会自动保存或切换"
    action: StringProperty(options={"SKIP_SAVE"})

    def execute(self, context):
        try:
            options = context.window_manager.xh_studio
            if self.action == "LOG":
                bpy.ops.wm.path_open(filepath=str(_LAST["log"]))
                return {"FINISHED"}
            if self.action == "PICK":
                ob = context.active_object
                value = ob and (ob.get("xh.slot") or (ob.instance_collection and ob.instance_collection.get("xh.slot")))
                if not value:
                    raise ValueError("请先选中带部件编号的物体或精修实例")
                options.part = value
                options.version = ""
                return {"FINISHED"}
            if bpy.data.is_dirty:
                raise RuntimeError("有未保存的编辑，请先保存或另存工作副本")
            if _JOB:
                raise RuntimeError("已有后台任务在进行")
            if self.action in {"OPEN", "OPEN_LAST"}:
                dest = _LAST["path"] if self.action == "OPEN_LAST" else state(context.scene, options)[7]
                if not dest or not dest.is_file():
                    raise FileNotFoundError("该文件尚未建立。可从底模拆出新版本")
                if dest.suffix == ".blend":
                    bpy.ops.wm.open_mainfile(filepath=str(dest), use_scripts=False)
                else:
                    bpy.ops.wm.path_open(filepath=str(dest.parent))
                return {"FINISHED"}
            launch(*plan(self.action, context.scene, options))
            self.report({"INFO"}, "已启动，请在西湖面板查看状态")
            return {"FINISHED"}
        except Exception as error:
            self.report({"ERROR"}, str(error))
            return {"CANCELLED"}


def button(panel, code, text, icon='NONE'):
    panel.operator("xh_studio.action", text=text, icon=icon).action = code


class XHSTUDIO_PT_main(Panel):
    bl_label = "西湖 · 制作与总装"
    bl_idname = "XHSTUDIO_PT_main"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "西湖"

    def draw(self, context):
        panel = self.layout
        opt = context.window_manager.xh_studio
        if not project():
            panel.label(text="请打开 WestLake/authoring 内的工程")
            return
        role = context.scene.get("xh.role")
        if _LAST["status"]:
            msg = panel.box()
            msg.label(text=_LAST["status"], icon='TIME' if _JOB else 'INFO')
            row = msg.row(align=True)
            if _LAST["log"]:
                button(row,"LOG","查看日志","TEXT")
            if _LAST["path"]:
                button(row,"OPEN_LAST","打开结果","FILE_FOLDER")
        body = panel.column()
        body.enabled = not _JOB
        top = body.box()
        top.label(text=Path(bpy.data.filepath).name, icon='FILE_BLEND')
        if bpy.data.is_dirty:
            top.label(text="有未保存的编辑", icon='ERROR')
        top.prop(opt,"new_name")
        top.label(text="留空使用时间戳，已有文件保留")
        if role in {"ART","ASSEMBLY"}:
            button(top,"COPY","建立工作副本","DUPLICATE")
        button(top,"CHECK","检查已保存的版本","CHECKMARK")
        if role == "ART":
            box = body.box()
            box.label(text="精修 · " + context.scene["xh.slot"])
            box.label(text="XH_MODEL 用于总装")
            box.label(text="XH_WEB 为空时导出主模型")
            if any(not bpy.data.collections.get(k) for k in ("XH_BLOCK","XH_WALK")):
                box.operator("xh_studio.contacts", icon='ADD')
            else:
                box.label(text="XH_WALK 单层面  ·  XH_BLOCK 空物体")
            box.prop(opt,"far")
            row = box.row(align=True)
            row.prop(opt,"near_m")
            row.prop(opt,"far_m")
            box.label(text="单位为米，0 沿用或自动")
            box.label(text="导出后切换本地网页清单")
            button(box,"EXPORT","导出 GLB 并接入网页","EXPORT")
        else:
            box = body.box()
            box.label(text="底模 · " + str(context.scene.get("xh.version","R2")))
            box.prop(opt,"base")
            box.prop(opt,"part")
            button(box,"PICK","识别所选实例")
            box.prop(opt,"version")
            button(box,"OPEN","打开精修文件","FILEBROWSER")
            button(box,"EXTRACT","从底模拆出新件","MESH_CUBE")
            box.prop(opt,"link")
            button(box,"COMPOSE","保留本地编辑并新建总装" if role=="ASSEMBLY" else "创建新总装","OUTLINER_COLLECTION")
            build = body.box()
            build.prop(opt,"profile")
            button(build,"BUILD","按新名称生成底模","MOD_BUILD")
        page = body.box()
        page.prop(opt,"hd")
        button(page,"OFFLINE","打包新的离线网页","WORLD")


class XHSTUDIO_PT_render(Panel):
    bl_label = "西湖 · 独立渲染"
    bl_idname = "XHSTUDIO_PT_render"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "西湖"
    bl_options = {"DEFAULT_CLOSED"}

    @classmethod
    def poll(cls, context):
        return bool(project() and context.scene.get("xh.role") == "ASSEMBLY")

    def draw(self, context):
        s = context.window_manager.xh_studio
        col = self.layout.column()
        col.enabled = not _JOB
        for key in ["size","device","samples","camera","sky"]:
            col.prop(s,key)
        col.label(text="0 使用总装当前相机")
        col.label(text="输出 PNG 与线性 EXR 至 renders")
        button(col,"RENDER","渲染已保存的场景","RENDER_STILL")


_CLASSES = (XHStudioOptions, XHSTUDIO_OT_contacts, XHSTUDIO_OT_action, XHSTUDIO_PT_main, XHSTUDIO_PT_render)


def register():
    for cls in _CLASSES:
        bpy.utils.register_class(cls)
    bpy.types.WindowManager.xh_studio = PointerProperty(type=XHStudioOptions, options={"SKIP_SAVE"})


def unregister():
    if bpy.app.timers.is_registered(tick):
        bpy.app.timers.unregister(tick)
    del bpy.types.WindowManager.xh_studio
    for cls in reversed(_CLASSES):
        bpy.utils.unregister_class(cls)


if __name__ == "__main__":
    register()

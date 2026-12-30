"""Build a portable .blend in the background. All distances are in metres.
Usage: blender -b --factory-startup --python-exit-code 1 -P scripts/blend.py -- [input-dir] [output.blend]
"""
import sys
import math
import json
import time
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector,Quaternion,Euler
from math import pi,cos,sin
root=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root/'scripts'))
from blender_materials import material,world_material,LABELS
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
source=Path(argv[0]).resolve() if len(argv) else root.parent/'scratch/bake'
dest=Path(argv[1]).resolve() if len(argv)>1 else root/'authoring/base'/time.strftime('%Y%m%d-%H%M%S')/'World.blend'
profile=argv[2] if len(argv)>2 else 'portable'
mesh_style=argv[3] if len(argv)>3 else 'editable'
if mesh_style not in ('editable','triangles'):raise ValueError(mesh_style)
if profile not in ('portable','studio'):raise ValueError('Unknown profile '+profile)
template=dest.parent/'Cameras.blend'
sidecar=dest.parent/'base.json'
for output in (dest,template,sidecar):
    if output.exists():raise FileExistsError('Will not replace '+str(output))
if (root/'authoring/assets') in dest.parents or (root/'authoring/scenes') in dest.parents:
    raise PermissionError('Select a new generated base folder, outside hand-authored files.')
dest.parent.mkdir(parents=True,exist_ok=True)
start=time.monotonic()
def log(*s):print(round(time.monotonic()-start,1),*s,flush=True)
doc=json.loads((source/'scene.json').read_text(encoding='utf-8'))
if doc.get('format')==2:
    def resolve_map(name):
        if name.startswith('cache/'):return str(source/Path(name).name)
        if name.startswith('public/materials/'):return str(root/'public/materials'/Path(name).name)
        raise ValueError('Unsupported map path '+name)
    doc['textures']={k:resolve_map(v) for k,v in doc['textures'].items()}
raw=np.memmap(source/'geo.raw',dtype=np.uint8,mode='r')
layers=doc['layers']
contract=doc['contract']
meta={**contract,'base':dest.parent.name,'profile':profile,'mesh':mesh_style,'layers':[],'blender':bpy.app.version_string}
if profile=='studio':
    from highres import master_sources
    master_sources(doc['textures'],root)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.edit.use_global_undo=False
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='杭州西湖 · 湖山漫游'
scene['xh.role']='GENERATED'
scene['xh.world']=contract['world']
scene['xh.version']=dest.parent.name
scene['xh.profile']=profile
scene['xh.mesh']=mesh_style
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='METERS'
scene.unit_settings.scale_length=1.
scene['地理原点']='WGS84 120.142°E, 30.245°N'
scene['方向说明']='X 正向为东，Y 正向为北，Z 向上。西湖水面为 0 米。'
scene['数据来源']='© OpenStreetMap contributors • ODbL 1.0 • Copernicus GLO-30 • Sentinel-2 (2026)'
scene['模型说明']='拍照游览与可编辑近似外景。详情见文本编辑器中的“00 使用说明”。'
COLS={}
def col(path):
    if path in COLS:return COLS[path]
    a=path.rsplit('/',1)
    parent=col(a[0]) if len(a)>1 else scene.collection
    c=bpy.data.collections.new(a[-1])
    parent.children.link(c)
    if len(a)==1:c.color_tag='COLOR_0'+str(1+int(path[:2])%8)
    COLS[path]=c
    return c
shoot='00  机位 · 太阳与环境'
for a in [shoot,*layers.values(),'13  自动游览路线 · 曲线']:col(a)

def obj(layer,name,data):
    o=bpy.data.objects.new(name,data)
    col(layer).objects.link(o)
    return o
def arr(offset,dtype,n,channels):
    return np.frombuffer(raw,dtype=dtype,count=n*channels,offset=offset).reshape((n,channels))
def packed(a,dt='f4'):
    return np.ascontiguousarray(a,dtype=dt).reshape(-1)
world_material(scene,doc['textures'])
mats={k:material(k,v,doc['textures']) for k,v in doc['materials'].items() if k!='sprites'}
geos=doc['geometry']
C=np.asarray([[1,0,0],[0,0,-1],[0,1,0]],'f4')
log('Materials',len(mats))
# Bring back quads where the source emitted two adjacent triangles.
def topology(tri,slot,p,normal):
    # Remove collapsed polar triangles and orient faces to match the source normals.
    a,b,c=tri.T
    n=np.cross(p[b]-p[a],p[c]-p[a])
    valid=np.einsum('ij,ij->i',n,n)>0.
    flip=np.einsum('ij,ij->i',n,normal[a])<0
    pair=(tri[:-1,0]==tri[1:,0])&(tri[:-1,2]==tri[1:,1])&(slot[:-1]==slot[1:])&valid[:-1]&valid[1:]&(flip[:-1]==flip[1:])&(tri[:-1,1]!=tri[1:,2])
    if mesh_style=='triangles':pair[:]=False
    pair=np.r_[pair,False]
    pair[1:]&=~pair[:-1].copy()
    use=valid.copy()
    use[1:]&=~pair[:-1]
    idx=np.flatnonzero(use)
    isquad=pair[idx]
    counts=3+isquad.astype('i4')
    starts=counts.cumsum(dtype='i4')-counts
    corners=np.empty(int(counts.sum()),dtype='i4')
    corners[starts]=tri[idx,0]
    corners[starts+1]=np.where(flip[idx],np.where(isquad,tri[np.minimum(idx+1,len(tri)-1),2],tri[idx,2]),tri[idx,1])
    corners[starts+2]=np.where(flip[idx]&~isquad,tri[idx,1],tri[idx,2])
    q=idx[isquad]
    corners[starts[isquad]+3]=np.where(flip[q],tri[q,1],tri[q+1,2])
    return corners,starts,slot[idx]

def build_group(group):
    layer=group['layer']
    name=group['name']
    if ' · ' in name:
        first,last=name.rsplit(' · ',1)
        if last in LABELS:name=first+' · '+LABELS[last]
    library=layer==layers['library']
    positions=[];normals=[];tex=[];paint=[];tri=[];slots=[];keys=[]
    terrain=False;idx=0
    for it in group['items']:
        key=it['material']
        if key not in keys:keys.append(key)
        geo=geos[it['geo']]
        n=geo['size']
        mx=np.asarray(it['mx'],dtype='f4').reshape(4,4,order='F')
        rot=C@mx[:3,:3]
        pos=arr(geo['offset'],'<f4',n,3)@rot.T+C@mx[:3,3]
        normal=arr(geo['normal'],'<f4',n,3)@rot.T
        uv=arr(geo['uv'],'<f4',n,2)
        colors=arr(geo['color'],'u1',n,3)
        if key=='land':
            terrain=True
            t=np.clip((pos[:,2]-2.)/12,0,1).reshape(-1,1)
            low=np.array([190,213,164],'f4')
            high=np.array([88,151,114],'f4')
            colors=np.rint(low+(high-low)*t).astype('u1')
        indices=arr(geo['indices'],'<u4' if geo['wide'] else '<u2',geo['len']//3,3).astype('i4')
        tri.append(indices+idx)
        normals.append(normal)
        positions.append(pos);tex.append(uv);paint.append(colors)
        slots.append(np.full(len(indices),keys.index(key),'i4'))
        idx+=n
    p=np.concatenate(positions)
    nor=np.concatenate(normals)
    uv=np.concatenate(tex);colors=np.concatenate(paint)
    tri=np.concatenate(tri);slot=np.concatenate(slots)
    # Never quantize or apply tolerance-based welding. Editable mode merges
    # only exactly equal coordinates. Triangle mode preserves separate corners.
    if mesh_style=='triangles':
        vindex=vinverse=np.arange(len(p),dtype='i4')
    else:
        _,vindex,vinverse=np.unique(p,axis=0,return_index=True,return_inverse=True)
        vinverse=vinverse.reshape(-1).astype('i4')
    ip=vinverse[tri]
    ok=(ip[:,0]!=ip[:,1])&(ip[:,1]!=ip[:,2])&(ip[:,0]!=ip[:,2])
    if not ok.any():return
    corner,starts,slot=topology(tri[ok],slot[ok],p,nor)
    if not len(starts):return
    verts=p[vindex]
    center=np.zeros(3,'f4') if library or 'water' in keys else np.rint(np.mean(verts,axis=0)*1000)/1000
    verts=verts-center
    mesh=bpy.data.meshes.new(name)
    for k in keys:mesh.materials.append(mats[k])
    mesh.vertices.add(len(verts));mesh.vertices.foreach_set('co',packed(verts))
    mesh.loops.add(len(corner));mesh.loops.foreach_set('vertex_index',packed(vinverse[corner],'i4'))
    mesh.polygons.add(len(starts))
    mesh.polygons.foreach_set('loop_start',packed(starts,'i4'))
    mesh.polygons.foreach_set('material_index',packed(slot,'i4'))
    mesh.update(calc_edges=True)
    uvmap=mesh.uv_layers.new(name='UVMap',do_init=False)
    uvmap.data.foreach_set('uv',packed(uv[corner]))
    if terrain:
        sat=mesh.uv_layers.new(name='Sentinel',do_init=False)
        sat.data.foreach_set('uv',packed(p[corner,:2]/15360+.5))
        mesh.uv_layers.active_index=0
        mesh.uv_layers[0].active_render=True
    attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    rgba=np.ones((len(corner),4),dtype='f4')
    rgba[:,:3]=colors[corner]/255.
    attr.data.foreach_set('color_srgb',rgba.reshape(-1))
    if terrain or any(k in keys for k in ['bark','koi','plume']):
        smooth=np.isin(slot,[i for i,k in enumerate(keys) if k in ['land','bark','koi','plume']])
        mesh.polygons.foreach_set('use_smooth',np.ascontiguousarray(smooth,dtype=bool))
    mesh.validate(verbose=False,clean_customdata=False)
    mesh.update()
    if not mesh.polygons:
        bpy.data.meshes.remove(mesh);return
    actor=obj(layer,name,mesh)
    actor.location=list(center)
    actor['游览分区']=layer.split('/')[0]
    if group.get('slot'):
        sid=group['slot']
        anchor=contract['slots'][sid]['anchor']
        actor['xh.slot']=sid
        target=COLS[layer]
        target['xh.slot']=sid
        target['xh.anchor']=anchor
        target['名称']=contract['slots'][sid]['label']
    if library:
        actor.hide_render=True
        actor.hide_set(True)
    return actor
built={}
for j,g in enumerate(doc['groups']):
    actor=build_group(g)
    if actor:built[g['name']]=actor
    if j%70==0:log(j,g['layer'],g['name'])
log('Meshes complete',len(bpy.data.meshes))
# Use geometry nodes so every tree remains editable as a point, without expanding 50k trees into meshes.
def tree_group(tree_template,high_detail):
    tag=tree_template['tag']
    group=bpy.data.node_groups.new('林木分布 · '+tag+(' · 近景' if high_detail else ' · 远景'),'GeometryNodeTree')
    group.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    group.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    link=group.links.new
    def node(type,x,y):
        a=group.nodes.new(type)
        a.location=(x,y)
        return a
    inp=node('NodeGroupInput',-780,226)
    out=node('NodeGroupOutput',498,160)
    inst=node('GeometryNodeInstanceOnPoints',196,164)
    link(inp.outputs[0],inst.inputs['Points'])
    def prototype(kind,y):
        t=node('GeometryNodeObjectInfo',-753,y)
        t.inputs['Object'].default_value=built[tag+' · '+kind]
        t.inputs['As Instance'].default_value=True
        return t.outputs['Geometry']
    proxy=prototype('简模',-15)
    if high_detail:
        full=prototype('细节',-300)
        view=node('GeometryNodeIsViewport',-554,205)
        switch=node('GeometryNodeSwitch',-309,140)
        switch.input_type='GEOMETRY'
        link(view.outputs[0],switch.inputs['Switch'])
        link(full,switch.inputs['False']);link(proxy,switch.inputs['True'])
        link(switch.outputs[0],inst.inputs['Instance'])
    else:link(proxy,inst.inputs['Instance'])
    for name,key,y in [('Scale','tree_scale',-148),('Rotation','tree_rotation',-340)]:
        source=node('GeometryNodeInputNamedAttribute',-47,y)
        source.data_type='FLOAT_VECTOR'
        source.inputs['Name'].default_value=key
        link(source.outputs['Attribute'],inst.inputs[name])
    link(inst.outputs[0],out.inputs[0])
    return group
for info in doc['trees']:
    for primary in [True,False]:
        n=info['first' if primary else 'count']
        if not n:continue
        chunks=arr(info['primary' if primary else 'other'],'<f4',n,7)
        name=info['tag']+(' · 沿堤近景' if primary else ' · 林地')
        lay=layers['trees']+('/重点沿岸' if primary else '/外围山林')
        points=bpy.data.meshes.new(name)
        points.vertices.add(n)
        points.vertices.foreach_set('co',packed(chunks[:,:3]))
        s=points.attributes.new('tree_scale','FLOAT_VECTOR','POINT')
        s.data.foreach_set('vector',packed(chunks[:,3:6]))
        angles=np.zeros((n,3),dtype='f4')
        angles[:,2]=chunks[:,6]
        a=points.attributes.new('tree_rotation','FLOAT_VECTOR','POINT')
        a.data.foreach_set('vector',angles.ravel())
        points.update()
        ob=obj(lay,name,points)
        ob['株数']=n
        ob['xh.species']=info['tag']
        ob['xh.foliage']='shore' if primary else 'mountain' if info['kind']==4 else 'park'
        if info['kind']==4:
            ob['用途']='远山林冠，仅在渲染时显示'
            ob.hide_set(True)
        ob['编辑方法']='进入编辑模式移动点。树种库中的同名模型为原型。'
        mod=ob.modifiers.new('乔木实例','NODES')
        mod.node_group=tree_group(info,primary)
log('Trees complete',sum(t['first']+t['count'] for t in doc['trees']))
# Editable paths use exactly the spline samples from the walking controller.
for route in doc['trails']:
    points=np.asarray(route['points'],'f4')
    curve=bpy.data.curves.new(route['title'],'CURVE')
    curve.dimensions='3D';curve.use_path=True
    curve.path_duration=max(200,round(route['length']*3.8))
    spline=curve.splines.new('POLY')
    spline.points.add(len(points)-1)
    homogeneous=np.column_stack([points,np.ones(len(points),'f4')])
    spline.points.foreach_set('co',packed(homogeneous))
    actor=obj('13  自动游览路线 · 曲线',route['title'],curve)
    actor['全长（米）']=round(route['length'],2)
    actor.hide_render=True
    actor.hide_set(True)
# Ballistic jets share the positions, speed, phase and pressure law of the WebGL performance.
# One collection, one object per row, and one tapered editable spline per nozzle.
def build_fountain(layout,t=16.73):
    layer='14  湖滨音乐喷泉 · 定格'
    rows=[]
    water=bpy.data.materials.new('喷泉 · 珠白水花')
    water.diffuse_color=(.82,.938,1.,1.)
    water.use_nodes=True
    bs=water.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(.789,.946,1.,1.)
    bs.inputs['Emission Color'].default_value=(.41,.776,1.,1.)
    bs.inputs['Emission Strength'].default_value=.32
    bs.inputs['Roughness'].default_value=.27
    bs.inputs['Transmission Weight'].default_value=.23
    bs.inputs['IOR'].default_value=1.33
    for index,name in enumerate(['前排水帘','交错拱门','五组主喷']):
        curve=bpy.data.curves.new(name,'CURVE')
        curve.dimensions='3D'
        curve.bevel_depth=[.063,.058,.107][index]
        curve.bevel_resolution=1
        curve.resolution_u=2
        curve.materials.append(water)
        jets=obj(layer,name,curve)
        jets.location=(layout['x'],-layout['z'],.02)
        jets.rotation_euler.z=-layout['angle']
        jets['编辑方法']='一个喷嘴对应一条样条曲线。编辑模式下用 Alt + S 调整水束粗细。'
        rows.append(curve)
    for x,z,h,slope,phase,k,_ in layout['jets']:
        ratio=x/49.
        # A single coherent pulse for each stream, as seen in a long exposure.
        then=t-(h*2./9.81)**.5*.7
        s=sin(then*1.25*pi/2.-ratio*6.24+phase)
        swell=.5+.5*cos(then*1.25*pi/8.-abs(ratio)*3.14)
        level=(.48+.5*swell) if k==2 else (.52+.35*swell+.125*s)
        speed=(19.62*h*level)**.5
        tilt=(.5+.46*sin(then*.39+phase)) if k==1 else 0.
        spline=rows[k].splines.new('POLY')
        spline.points.add(36)
        for i,point in enumerate(spline.points):
            f=i/36.
            age=speed*2./9.81*f
            east=x+age*(slope+cos(then*.84+ratio*3.3)*.58+slope*.33*tilt)
            south=z+age*(sin(then*.59+ratio*3.5)*.594+2.41*(k==1))+.216*age*age
            height=age*(speed-4.905*age)
            point.co=(east,-south,height,1.)
            point.radius=(.8+1.23*sin(pi*f)**2)*(.34 if i==36 else 1.)
        spline.use_smooth=True
    log('Fountain splines',sum(len(row.splines) for row in rows))
build_fountain(doc['fountain'])
# A shot library for quick navigation. All camera rotations match the web camera.
shots=[]
for i,c in enumerate(doc['cams']):
    name='%02d  %s'%(i+1,c['name'])
    lens=bpy.data.cameras.new(name)
    lens.clip_start=.14 if c['y']<400 else 3.5
    lens.clip_end=25000
    lens.sensor_fit='VERTICAL'
    lens.sensor_height=24
    lens.lens=12/math.tan(c['fov']*pi/360)
    lens.display_size=.42
    cam=obj(shoot+'/游览机位',name,lens)
    cam.location=(c['x'],-c['z'],c['y'])
    yaw=c['yaw'];pitch=c['pitch']
    view=Vector([sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch)])
    cam.rotation_euler=view.to_track_quat('-Z','Y').to_euler()
    shots.append(cam)
scene.camera=shots[0]
lamp=bpy.data.lights.new('西湖 · 午后日光',type='SUN')
lamp.energy=3.32
lamp.color=(1.,.92,.824)
lamp.angle=math.radians(5.4)
sun=obj(shoot,'斜阳',lamp)
sun.location=(1510,-1110,1570)
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=80
scene.cycles.use_denoising=False
scene.cycles.preview_samples=8
scene.cycles.max_bounces=6
scene.cycles.diffuse_bounces=3
scene.cycles.glossy_bounces=2
scene.cycles.transmission_bounces=2
scene.cycles.transparent_max_bounces=10
scene.cycles.caustics_reflective=False
scene.cycles.caustics_refractive=False
scene.cycles.sample_clamp_indirect=4.7
scene.render.resolution_x=1920;scene.render.resolution_y=1200;scene.render.resolution_percentage=100
scene.render.film_transparent=False
scene.render.image_settings.file_format='PNG'
scene.render.filepath='//西湖渲染/'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='None'
scene.view_settings.exposure=.48
scene.frame_end=240
scene.render.fps=24
# Depth haze uses the distance to the camera, so the scene stays navigable at human scale.
def atmosphere():
    scene.view_layers[0].use_pass_mist=True
    scene.world.mist_settings.start=73
    scene.world.mist_settings.depth=4400
    scene.world.mist_settings.falloff='LINEAR'
    scene.use_nodes=True
    tree=scene.node_tree
    tree.nodes.clear()
    source=tree.nodes.new('CompositorNodeRLayers')
    source.location=(-660,70)
    fog=tree.nodes.new('CompositorNodeMath');fog.operation='POWER'
    fog.inputs[1].default_value=.88;fog.location=(-392,-132)
    density=tree.nodes.new('CompositorNodeMath');density.operation='MULTIPLY'
    density.inputs[1].default_value=.291;density.location=(-165,-95)
    # Provide a lighter atmospheric veil at altitude. A simple property driver tracks the active camera.
    driver=density.inputs[1].driver_add('default_value').driver
    par=driver.variables.new();par.name='altitude';par.type='SINGLE_PROP'
    par.targets[0].id_type='SCENE';par.targets[0].id=scene;par.targets[0].data_path='camera.location.z'
    driver.expression='0.022+0.274/(1+(altitude/138.0)**2)'
    mix=tree.nodes.new('CompositorNodeMixRGB');mix.blend_type='MIX'
    mix.inputs[2].default_value=(.57,.714,.825,1)
    mix.location=(52,37)
    target=tree.nodes.new('CompositorNodeComposite');target.location=(316,37)
    for a,b in [(source.outputs['Mist'],fog.inputs[0]),(fog.outputs[0],density.inputs[0]),(density.outputs[0],mix.inputs[0]),(source.outputs['Image'],mix.inputs[1]),(mix.outputs[0],target.inputs['Image'])]:
        tree.links.new(a,b)
atmosphere()
# Give a clear over-lake starting view even in untextured Workbench mode.
focuspoint=Vector((-326,-82,0))
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            space=a.spaces.active
            space.clip_start=.35
            space.clip_end=26500
            space.overlay.show_floor=False
            space.overlay.show_axis_x=False
            space.overlay.show_axis_y=False
            space.overlay.show_extras=False
            space.overlay.show_relationship_lines=False
            space.shading.type='SOLID'
            space.shading.color_type='VERTEX'
            space.shading.light='STUDIO'
            space.shading.show_cavity=False
            r=space.region_3d
            r.view_location=focuspoint
            r.view_distance=7580
            r.view_rotation=Euler((math.radians(29),0,math.radians(13)),'XYZ').to_quaternion()
            r.view_perspective='PERSP'
# Distinct water and terrain colours in solid view. Material mode uses the nodes above.
for o in col(layers['water']).objects:
    if o.type=='MESH':
        attr=o.data.color_attributes.get('Color')
        val=np.tile(np.array((.24,.574,.567,1.),'f4'),(len(attr.data),1))
        attr.data.foreach_set('color_srgb',val.ravel())
# Files have embedded image bytes. Their path metadata stays portable as well.
for im in bpy.data.images:
    if im.source!='FILE':continue
    if im.packed_file:im.filepath='//Resources/'+Path(im.filepath).name
    elif im.get('xh.hd'):
        im.filepath=bpy.path.relpath(im.filepath,start=str(dest.parent))
    else:raise RuntimeError('Unresolved image '+im.name)
readme=bpy.data.texts.new('00 使用说明')
readme.write('''西湖漫游    杭州 · 当代
─────────────────────────
本工程是网页版漫游的静态可编辑场景。交互游玩请打开配套 HTML 文件。
此文件为自动生成的独立底模，建议保留原件。长期精修请打开 authoring/scenes 下的总装文件。
部件集合以 XH. 开头。用配套的 extract 命令将部件提取到独立文件后再修改，方法见工程手册。
建议使用 Blender 4.5 LTS。模型采用米制。X 向东，Y 向北，西湖水面为 Z = 0。
经纬原点为 WGS84 120.142°E，30.245°N。地形对城区噪声及湖滨平地做过修整。

游览
打开后用鼠标滚轮缩放，中键旋转，Shift 加中键平移。按数字键盘 0 进入长桥机位。
在集合 00 中选中其他机位，再按 Ctrl 加数字键盘 0 切为活动相机，F12 渲染。
建议先在实体模式下选取对象，按数字键盘的小数点可将选中物体置于视图中心。
实体模式只显示基础顶点色。贴图、水波与天空请在渲染模式或用 F12 查看。

编辑
集合 02 为浴鹄湾，03 为苏堤六桥，04 为白堤。六桥自南向北编号，铺面与桥体独立。
集合 10 为林木点位，在编辑模式下可移动或删除单个树点。集合 12 为树种实例源。
为节省显存，视口中的树木会显示简模。近景树木在最终渲染时采用带纹理的树叶和枝干。
集合 13 存有七条游线，默认隐藏，可从大纲视图中打开并用作相机约束路径。
集合 14 为湖滨音乐喷泉，三排水束由 150 条可编辑曲线构成。网页版夜景另有配乐与动态灯光。
游客、画舫和飞鸟保留游览中的一个瞬间。材质与摄影设置可在 Blender 内单独编辑。

范围与来源
重点还原湖体、堤桥、岛屿与主要室外景点。建筑细节、植被、地面高程和道路局部为近似。
非测绘、航行或施工数据。数据来源、许可、作者与衍生数据说明详见 01 数据与许可。
''')
bpy.data.texts.new('01 数据与许可').write((root/'public/NOTICE.txt').read_text(encoding='utf-8'))
bpy.context.view_layer.update()
for ob in bpy.context.selected_objects:ob.select_set(False)
scene.camera.select_set(True)
bpy.context.view_layer.objects.active=scene.camera
dest.parent.mkdir(parents=True,exist_ok=True)
log('Cameras',len(shots),'objects',len(bpy.data.objects),'meshes',len(bpy.data.meshes),'saving to',dest)
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True,relative_remap=False)
log('Saved',round(dest.stat().st_size/1048576,1),'MiB')
# Store the camera rig, local sun, compositor and world as a separate starting point.
# Work on the in-memory generated scene only. The just-written base remains untouched.
for sid in contract['slots']:
    collection=bpy.data.collections['XH.'+sid]
    assert collection['xh.slot']==sid and len(collection.objects)
for c in list(scene.collection.children):
    if c!=COLS[shoot]:
        meta['layers'].append(c.name)
        scene.collection.children.unlink(c)
scene['xh.role']='CAMERA_RIG'
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(template),compress=True,relative_remap=False)
sidecar.write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf-8')
log('Camera rig and metadata saved',len(meta['slots']),'slots')

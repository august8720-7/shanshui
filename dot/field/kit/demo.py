# SPDX-License-Identifier: GPL-3.0-or-later
"""Illustrative, contemporary outdoor furniture placed using registered OSM points.
Neither text nor colour is presented as a measured copy. All source lettering is
editable. No project model, web manifest, supplied master or imagery is modified.
"""
import math,sys,bmesh
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pipeline'))
from xihu_core import *
from math import radians,pi
from mathutils import Color
sys.path.insert(0,str(Path(__file__).resolve().parent))
from waiting import platform
sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from xihu_field import refresh_cover
DATA=root/'field/data'
PIGMENTS={
 'oak':('9a6543',.06,.47),'amber':('e6b568',.10,.58),'edgeStone':('777774',.04,.81),
 'paveA':('b7b4a8',.02,.79),'paveB':('a8a89e',.03,.81),'paveC':('dad8cb',.06,.76),
 'ink':('123c38',.17,.39),'edge':('266154',.24,.32),'iron':('233533',.6,.46),
 'gold':('c3a16b',.53,.32),'light':('f5e9c6',.04,.5),'white':('f6f4e7',.08,.42),
 'vermilion':('ab472e',.14,.38),'base':('8d8a80',.03,.73),'teak':('6c412d',.04,.49),
 'tan':('b78a59',.08,.55),'tile':('404c48',.28,.56),'rivet':('736042',.62,.29)
}
def material(label,code,metal,r):
    mat=bpy.data.materials.new('公园 · '+label)
    mat.use_nodes=True
    rgb=Color(tuple(v/255 for v in bytes.fromhex(code))).from_srgb_to_scene_linear()
    mat.diffuse_color=(*rgb,1)
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=mat.diffuse_color
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=r
    return mat
def map_material(n):
    mat=material('导览图 '+str(n),'ffffff',.0,.58)
    im=bpy.data.images.load(str(DATA/('map'+str(n))/'guide.png'))
    im.filepath=bpy.path.relpath(str(DATA/('map'+str(n))/'guide.png'))
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image=im
    tex.location=(-630,340)
    mat.node_tree.links.new(tex.outputs[0],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    return mat

def plain_mesh(name):
    return bpy.data.meshes.new(name)
def finish(bm,name):
    mesh=plain_mesh(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    return mesh
def text_font(p):
    f=bpy.data.fonts.load(str(p),check_existing=False)
    if f.library:raise ValueError('Need a local lettering font')
    f.filepath=bpy.path.relpath(str(p))
    return f
def prepare():
    global materials,brush,sans,bold
    materials={k:material(k,*args) for k,args in PIGMENTS.items()}
    for n in [8192,2048]:materials[n]=map_material(n)
    brush=text_font(root/'masters/font/MaShanZheng-Regular.ttf')
    sans=text_font(DATA/'fonts/LiberationSans-Regular.ttf')
    bold=text_font(DATA/'fonts/LiberationSans-Bold.ttf')

class Maker:
    def __init__(self,container,entry):
        self.entry=entry
        c=self.group=add_collection(container,entry['title']+' · '+entry['id'])
        c.color_tag='COLOR_04'
        for key,value in [('field',entry['id']),('title',entry['title']),('pivot',entry['anchor']),
                        ('radius',6.),('near',36.),('far',175.),('ratio',.26),('limit',110),
                        ('osmNode',str(entry['node'])),('design','illustrative / non-survey')]:
            c['xh.'+key]=value
        # Only two extra stops go into the sightseeing list. The others can
        # still be found in place, by their saved Blender cameras and in QA.
        if entry['id'] in {'field-map','field-gate'}:
            for key in ['about','local','visit']:c['xh.'+key]=entry[key]
        self.origin=bpy.data.objects.new(entry['title']+' · 整体定位',None)
        self.origin.empty_display_size=.085
        self.origin.location=entry['anchor']
        self.origin.rotation_euler.z=radians(180-entry['degrees'])
        c.objects.link(self.origin)
    def add(self,name,data,pos,tint,rotation=(0,0,0),bevel=0,role='AUTO'):
        ob=bpy.data.objects.new(self.entry['title']+' · '+name,data)
        self.group.objects.link(ob)
        ob.parent=self.origin
        ob.location=pos
        ob.rotation_euler=rotation
        if role!='AUTO':ob['xh.fieldRole']=role
        if data and tint is not None:data.materials.append(materials[tint])
        if bevel:
            edge=ob.modifiers.new('边缘倒角','BEVEL')
            edge.segments=3;edge.width=bevel;edge.harden_normals=True;edge.limit_method='ANGLE'
            edge.angle_limit=.68
        return ob
    def box(self,name,pos,whd,tint,bevel=.002,role='AUTO',rotation=(0,0,0)):
        bm=bmesh.new()
        bmesh.ops.create_cube(bm,size=1.)
        bmesh.ops.scale(bm,vec=whd,verts=list(bm.verts))
        return self.add(name,finish(bm,name),pos,tint,rotation,bevel,role)
    def pin(self,name,pos,r,h,tint,vertical=False,role='DETAIL',r2=None,n=20):
        bm=bmesh.new()
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r2 if r2 is not None else r,depth=h)
        return self.add(name,finish(bm,name),pos,tint,(0 if vertical else pi/2,0,0),min(.001,r*.12,h*.19),role)
    def label(self,content,x,z,front,size,pigment='light',face=None,spacing=1,align='CENTER',detail=False):
        data=bpy.data.curves.new('可编辑 · '+content,'FONT')
        data.body=content
        data.align_x=align
        data.align_y='CENTER'
        data.font=face or brush
        data.space_character=spacing
        data.size=size
        data.extrude=.00038 if detail else 0
        data.bevel_depth=.000085 if detail else 0
        data.bevel_resolution=1
        data.resolution_u=8;data.render_resolution_u=12
        ob=self.add(content,data,(x,-front,z),pigment,(pi/2,0,0),role='DETAIL')
        ob['xh.webResolution']=2
        ob['xh.keep_web']=True
        return ob
    def block(self,x,r,y=0):
        item=self.add('占地',None,(x,y,.11),None,role='BLOCK')
        item.empty_display_type='CIRCLE';item.empty_display_size=r
        item['xh.radius']=r
        item.hide_render=True
    def trim(self,w,h,front,mid,t=.01,shade='gold'):
        for i in [-1,1]:
            self.box('金边',(0,-front,mid+i*(h-t)/2),(w,.003,t),shade,.00065,'DETAIL')
            self.box('金边',(i*(w-t)/2,-front,mid),(t,.003,h-t*2),shade,.00065,'DETAIL')
    def panel(self,num,role):
        width=2.08;height=width*5/8
        mesh=plain_mesh('可换画面')
        mesh.from_pydata([(-width/2,0,-height/2),(width/2,0,-height/2),
                          (width/2,0,height/2),(-width/2,0,height/2)],[],[(0,1,2,3)])
        uv=mesh.uv_layers.new(name='UVMap')
        for k,xy in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[k].uv=xy
        ob=self.add('游览图 '+str(num),mesh,(0,-.080,1.5),num,role=role)
        if role=='DETAIL':
            ob.hide_render=True
            for layer in scene.view_layers:ob.hide_set(True,view_layer=layer)
    def build_map(self):
        for i in [-1,1]:
            x=i*1.202
            self.box('素石柱础',(x,0,.065),(.328,.39,.442),'base',.022)
            self.box('石础压顶',(x,0,.292),(.344,.42,.074),'base',.013)
            self.box('深色木柱',(x,0,1.324),(.168,.18,2.014),'teak',.009)
            self.box('铜件',(x,0,.414),(.18,.192,.169),'iron',.004)
            for z in [.499,.54,2.157,2.193]:self.box('铜箍',(x,0,z),(.179,.191,.018),'gold',.003)
            for z in [.38,.452,2.122]:
                self.pin('铜钉',(x,-.098,z),.015,.009,'gold')
        self.box('底衬',(0,0,1.5),(2.271,.136,1.487),'ink',.024)
        self.box('框面',(0,-.071,1.5),(2.19,.01,1.402),'iron',.005)
        self.trim(2.126,1.346,.08,1.5,.012)
        self.panel(8192,'SKIP')
        self.panel(2048,'DETAIL')
        for i in [-1,1]:
            self.box('上下压框',(0,-.054,1.5+i*.723),(2.274,.085,.047),'teak',.005)
            self.box('包角',(i*1.06,-.081,1.5),(.03,.022,1.368),'tan',.003)
        self.box('挑檐',(0,0,2.317),(2.73,.38,.097),'teak',.014)
        self.box('深色椽木',(0,0,2.372),(2.824,.396,.04),'tile',.008)
        for s in [-1,1]:
            angle=-s*.406
            self.box('覆瓦',(0,s*.147,2.446),(2.92,.335,.036),'tile',.007,rotation=(angle,0,0))
            for j in range(-13,14):
                self.box('筒瓦',(j*.1094,s*.147,2.467),(.043,.341,.021),'tile',.009,'DETAIL',(angle,0,0))
                self.pin('瓦当',(j*.1094,s*.302,2.398),.021,.012,'tile')
        self.box('压脊',(0,0,2.533),(2.934,.102,.087),'tile',.017)
        for x in [-1.2,-.8,-.4,0,.4,.8,1.2]:self.block(x,.215)
    def build_board(self):
        label=self.entry['name']
        title,notes={
            '苏堤六桥修缮记':('SIX BRIDGES OF SU CAUSEWAY',['从映波桥向北，沿堤依次经过锁澜桥、望山桥，','再过压堤桥、东浦桥，到达跨虹桥。']),
            '苏堤春晓':('SPRING DAWN AT SU CAUSEWAY',['一堤相连，六桥相望。清晨沿着柳荫北行，','在压堤桥上看两侧湖水。']),
            '曲院风荷':('LOTUS IN THE BREEZE',['循岸向西，水榭掩映在荷塘之间。','夏日风起，荷叶与水面一起摇动。'])
        }[label]
        for s in [-1,1]:
            x=.578*s
            self.box('柱脚',(x,0,.004),(.237,.269,.38),'base',.018)
            self.box('立柱',(x,0,.79),(.085,.075,1.35),'iron',.005)
            self.box('柱箍',(x,0,.327),(.096,.086,.071),'gold',.005)
        self.box('金属背板',(0,0,1.18),(1.518,.125,.886),'ink',.025)
        self.box('楣板',(0,0,1.645),(1.576,.197,.055),'iron',.01)
        self.box('铜质边饰',(0,-.082,1.636),(1.568,.043,.014),'gold',.003)
        self.trim(1.445,.809,.065,1.18,.005)
        for s in [-1,1]:
            for d in [-1,1]:self.pin('铜钉',(.686*s,-.068,1.18+.374*d),.009,.01,'gold')
        self.label(label,0,1.427,.068,.127,'light',spacing=1.12,detail=True)
        self.label(title,0,1.309,.068,.045,'gold',sans,1.28)
        self.box('分隔',(0,-.066,1.242),(1.254,.003,.003),'gold',.0005,'DETAIL')
        for j,text in enumerate(notes):self.label(text,0,1.149-j*.092,.068,.054,'white')
        self.label('杭 州 西 湖',0,.887,.068,.041,'gold')
        for x in [-.58,-.29,0,.29,.58]:self.block(x,.172)
    def build_stop(self):
        self.box('石基',(0,0,.016),(.655,.445,.492),'base',.024)
        self.box('立柱',(0,0,1.203),(.351,.17,2.047),'iron',.014)
        self.box('柱箍',(0,0,.309),(.375,.187,.09),'gold',.007)
        self.box('边框',(0,0,1.54),(.842,.177,2.082),'edge',.022)
        self.box('站牌',(0,-.087,1.53),(.772,.018,1.997),'white',.009)
        self.box('站名区',(0,-.103,2.129),(.761,.019,.732),'ink',.007)
        self.box('顶条',(0,0,2.61),(.91,.23,.067),'iron',.01)
        self.box('底条',(0,-.099,.565),(.765,.016,.052),'ink',.002)
        # A small bus pictogram made of relief solids.
        self.box('公共汽车',(0,-.117,2.344),(.193,.014,.139),'light',.006,'DETAIL')
        self.box('车窗',(0,-.126,2.36),(.153,.006,.072),'edge',.002,'DETAIL')
        for s in [-1,1]:
            self.pin('车灯',(s*.058,-.128,2.3),.012,.007,'edge')
            self.box('车轮',(s*.058,-.116,2.255),(.032,.016,.045),'light',.003,'DETAIL')
        self.label('武状元坊',0,2.087,.119,.149,'white',spacing=1.05,detail=True)
        self.label('WUZHUANGYUANFANG',0,1.927,.12,.039,'light',bold,1.22)
        self.label('杭州西湖',0,1.605,.104,.059,'ink',spacing=1.18)
        self.label('WEST LAKE',0,1.53,.104,.033,'edge',sans,1.43)
        self.box('分带',(0,-.101,1.42),(.66,.005,.006),'gold',.001,'DETAIL')
        self.label('浴鹄湾',0,1.253,.104,.14,'ink',spacing=1.1)
        self.label('YUHU BAY',0,1.117,.104,.045,'edge',bold,1.26)
        self.box('分带',(0,-.101,1.01),(.66,.005,.006),'gold',.001,'DETAIL')
        self.label('武状元坊    霁虹桥',0,.84,.104,.052,'ink')
        self.pin('记号',(0,-.105,.82),.014,.008,'vermilion')
        self.label('附近景点',0,.696,.104,.033,'edge',spacing=1.33)
        for x in [-.241,.241]:self.block(x,.247)
        platform(self)
    def build(self):
        getattr(self,'build_'+self.entry['kind'])()

def shoot(folder,number,title,where,at,lens):
    mark=str(number).zfill(2)+'  '+title
    if bpy.data.objects.get(mark) or any(ob.type=='CAMERA' and ob.name.startswith(mark[:4]) for ob in scene.objects):raise ValueError('Camera number already used '+mark)
    cam=bpy.data.cameras.new(mark)
    cam.lens=lens;cam.clip_start=.035;cam.clip_end=30000
    ob=bpy.data.objects.new(mark,cam)
    ob.location=where
    ob.rotation_euler=(Vector(at)-Vector(where)).to_track_quat('-Z','Y').to_euler()
    folder.objects.link(ob)
    return ob

def main():
    current_role('ASSEMBLY');check_external()
    dst=destination()
    local=child_role(scene.collection,'LOCAL')
    if any(g.get('xh.field') for g in local.children_recursive):raise ValueError('Choose a starter without demo furniture')
    data=read(DATA/'locations.json')
    if data['world']!=scene.get('xh.world'):raise ValueError('World mismatch')
    prepare()
    pieces=add_collection(local,'临湖 · 路标与导览')
    views=add_collection(local,'湖山 · 新增机位')
    for i,entry in enumerate(data['positions']):
        Maker(pieces,entry).build()
        x,y=entry['visit'][:2]
        eye=(x,y,entry['eye'])
        target=(*entry['anchor'][:2],entry['top'])
        if entry['kind']=='stop':
            az=radians(entry['visit'][2])
            target=(x+3.8*math.sin(az),y+3.8*math.cos(az),entry['eye']+3.8*math.tan(radians(entry['visit'][3])))
        shoot(views,i+40,entry['title'],eye,target,23 if entry['kind'] in {'map','stop'} else 27)
    shoot(views,34,'苏堤 · 压堤桥东孔',(-804.47,160.47,1.42),(-831.79,152.58,2.65),31.5)
    shoot(views,35,'苏堤 · 桥名石刻',(-820.82,153.31,1.41),(-831.79,152.58,2.71),39.7)
    shoot(views,36,'湖山 · 自东向西',(4450,-770,3450),(-50,0,10),29.)
    shoot(views,37,'湖山 · 自南向北',(1070,-4990,3720),(-126,180,20),34.)
    shoot(views,38,'浴鹄湾 · 西亭与水院',(-1002,-1798,7.5),(-1029,-1766,2.97),28.)
    shoot(views,39,'苏堤 · 春晓与碑亭',(-815.3,114.81,4.161),(-844.15,129.55,3.321),41.)
    bpy.context.view_layer.update()
    preview,count=refresh_cover(bpy.context)
    assert count==2
    document('05 布景与注记','''户外设施位置来自 OSM 节点，校对编号见 field/data/osm.json。
造型、朝向和解说文字均为本场景设计，不代表现场实物照片、实际碑文或公交运营信息。
集合 18 从原始草木生成留空预览。新增通行面后在布景面板更新。\n六处示例在集合 17 内，近景和远景可单独更新。导览牌保留 8K 母图和 2K 网页副本。
34 至 39 为附加观景镜头，40 至 45 为六处近景。精修前请从当前总装创建工作副本。''')
    check_external()
    save_new(dst,False)
main()

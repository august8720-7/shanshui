"""Material translation for the editable West Lake study (Blender 4.3 and newer)."""
import bpy
import math
from math import pi

LABELS={
 'plain':'素色 · 构架与彩绘','gold':'铜饰与鎏金','glass':'城区外墙与窗','window':'江南窗棂','lantern':'宫灯','stone':'石板路','marble':'青白石','slab':'堤上铺装',
 'wood':'木甲板','beam':'木梁','bark':'树皮','road':'沥青','cobble':'石子路','tile':'灰瓦','rock':'太湖石','wall':'青砖','land':'山地与卫星底色','grass':'草地',
 'foliage':'树冠叶簇','spray':'柳条','blades':'岸草','leaves':'荷叶','petals':'花瓣','plaque':'匾额','koi':'锦鲤','plume':'白鹭','water':'西湖 · 水色与微波'
}

def image_for(filename):
    image=bpy.data.images.load(filename,check_existing=True)
    # External masters remain lossless and shareable. Runtime maps are embedded.
    if filename.endswith(('.exr','.hdr')):
        image['xh.hd']=True
    elif not image.packed_file:image.pack()
    return image

class Graph:
    def __init__(self,owner):
        owner.use_nodes=True
        self.nodes=owner.node_tree.nodes
        self.link=owner.node_tree.links.new
        self.nodes.clear()
    def node(self,name,x,y,label=''):
        a=self.nodes.new('ShaderNode'+name)
        a.location=(x,y)
        if label:a.label=label
        return a
    def image(self,url,x,y,coord=None):
        a=self.node('TexImage',x,y)
        a.image=image_for(url)
        if coord is not None:self.link(coord,a.inputs['Vector'])
        return a
    def math(self,op,a,b,x,y,clamp=False):
        m=self.node('Math',x,y)
        m.operation=op
        m.use_clamp=clamp
        for i,k in enumerate([a,b]):
            if isinstance(k,(float,int)):m.inputs[i].default_value=k
            elif k is not None:self.link(k,m.inputs[i])
        return m.outputs[0]
    def mix(self,op,a,b,f,x,y):
        m=self.node('MixRGB',x,y)
        m.blend_type=op
        for i,k in enumerate((f,a,b)):
            if isinstance(k,(float,int,tuple)):m.inputs[i].default_value=k
            else:self.link(k,m.inputs[i])
        return m.outputs[0]
    def scale(self,a,f,x,y):
        m=self.node('VectorMath',x,y)
        m.operation='SCALE'
        self.link(a,m.inputs[0])
        m.inputs['Scale'].default_value=f
        return m.outputs[0]

def world_material(scene,files):
    world=bpy.data.worlds.new('杭州 · 午后薄云')
    scene.world=world
    world.color=(.43,.59,.74)
    g=Graph(world)
    out=g.node('OutputWorld',700,0)
    bg=g.node('Background',465,0)
    bg.inputs['Strength'].default_value=1.14
    g.link(bg.outputs[0],out.inputs['Surface'])
    if files.get('sky_hdr'):
        env=g.node('TexEnvironment',-68,140,'8K · 线性 HDR')
        env.image=image_for(files['sky_hdr'])
        g.link(env.outputs['Color'],bg.inputs['Color'])
        bg.inputs['Strength'].default_value=.68
        return
    v=g.node('TexCoord',-1420,20)
    s=g.node('SeparateXYZ',-1210,20)
    g.link(v.outputs['Generated'],s.inputs[0])
    a=g.math('ARCTAN2',s.outputs[0],s.outputs[1],-1040,200)
    u=g.math('MULTIPLY',a,1/(2*pi),-844,200)
    u=g.math('ADD',u,.13,-641,200)
    u=g.math('FRACT',u,None,-435,200)
    h=g.math('ARCSINE',s.outputs[2],None,-842,-149)
    h=g.math('MULTIPLY',h,2/pi,-638,-149,True)
    h=g.math('MAXIMUM',h,.015,-433,-149)
    uv=g.node('CombineXYZ',-231,32)
    g.link(u,uv.inputs[0])
    g.link(h,uv.inputs[1])
    sky=g.image(files['day'],0,120,uv.outputs[0])
    sky.extension='EXTEND'
    blue=g.math('MULTIPLY',h,2.15,47,-201,True)
    tint=g.mix('MIX',(.721,.851,1.08,1.),(.14,.424,.95,1.),blue,267,-215)
    daylight=g.mix('MIX',sky.outputs[0],tint,.51,468,231)
    out.location=(931,171);bg.location=(687,188)
    g.link(daylight,bg.inputs[0])

def water_material(g,shader,mat):
    mat.diffuse_color=(.08,.36,.34,1)
    s=shader.inputs
    s['Base Color'].default_value=(.018,.153,.16,1)
    s['Metallic'].default_value=.32
    s['Roughness'].default_value=.107
    s['IOR'].default_value=1.333
    if s.get('Coat Weight'):s['Coat Weight'].default_value=.32
    if s.get('Transmission Weight'):s['Transmission Weight'].default_value=.067
    v=g.node('TexCoord',-1290,90)
    slope=g.node('VectorMath',-1040,-60)
    slope.operation='MULTIPLY'
    slope.inputs[1].default_value=(1,1.7,.65)
    g.link(v.outputs['Object'],slope.inputs[0])
    wave=g.node('TexNoise',-840,-90,'细波')
    wave.inputs['Scale'].default_value=2.72
    wave.inputs['Detail'].default_value=3.1
    wave.inputs['Roughness'].default_value=.54
    g.link(slope.outputs[0],wave.inputs[0])
    swell=g.node('TexNoise',-840,260,'涌动')
    swell.inputs['Scale'].default_value=.065
    swell.inputs['Detail'].default_value=2.35
    g.link(slope.outputs[0],swell.inputs[0])
    colors=g.mix('MIX',(.026,.156,.172,1),(.052,.291,.303,1),swell.outputs[0],-250,360)
    g.link(colors,s['Base Color'])
    bump1=g.node('Bump',-490,-90)
    bump1.inputs['Strength'].default_value=.38
    bump1.inputs['Distance'].default_value=.102
    g.link(swell.outputs[0],bump1.inputs['Height'])
    bump2=g.node('Bump',-215,-90)
    bump2.inputs['Strength'].default_value=.41
    bump2.inputs['Distance'].default_value=.012
    g.link(wave.outputs[0],bump2.inputs['Height'])
    g.link(bump1.outputs['Normal'],bump2.inputs['Normal'])
    g.link(bump2.outputs[0],s['Normal'])

def material(key,params,files):
    mat=bpy.data.materials.new(LABELS.get(key,key))
    mat['XihuMaterial']=key
    mat['xh.material']=key
    mat['xh.web']='auto'
    g=Graph(mat)
    shader=g.node('BsdfPrincipled',175,35)
    s=shader.inputs
    s['Roughness'].default_value=.78
    target=g.node('OutputMaterial',506,35)
    g.link(shader.outputs[0],target.inputs['Surface'])
    if key=='water':
        water_material(g,shader,mat)
        return mat
    attr=g.node('VertexColor',-1135,405,'绘制色')
    attr.layer_name='Color'
    rgb=attr.outputs[0]
    source,gain,cut=(params+[None,1,0])[:3]
    gain=gain or 1.
    if source:
        albedo=g.image(files[source],-1135,80)
        albedo.label='XH_ALBEDO'
        # These Poly Haven EXRs store sRGB-encoded diffuse values. This was
        # checked against all 22 paired resolutions. Scalar/vector data maps
        # remain non-colour, and HDR environments remain scene-linear.
        if albedo.image.get('xh.hd') and '_diff_' in albedo.image.filepath:
            albedo.image.colorspace_settings.name='sRGB'
        mat['xh.gain']=float(gain)
        pattern=albedo.outputs[0]
        if gain!=1:pattern=g.scale(pattern,gain**2.09,-770,62)
        rgb=g.mix('MULTIPLY',rgb,pattern,1,-540,270)
        if cut:
            threshold=g.math('GREATER_THAN',albedo.outputs['Alpha'],cut,-461,-126)
            g.link(threshold,s['Alpha'])
            s['Roughness'].default_value=.93
            if hasattr(mat,'surface_render_method'):mat.surface_render_method='DITHERED'
        if source+'_n' in files:
            detail=g.image(files[source+'_n'],-1090,-394 if key!='land' else -966)
            detail.label='XH_NORMAL'
            detail.image.colorspace_settings.name='Non-Color'
            normal=g.node('NormalMap',-325,-247 if key!='land' else -957,'表面起伏')
            normal.space='TANGENT'
            normal.uv_map='UVMap'
            normal.inputs['Strength'].default_value={'slab':.45,'marble':.41,'bark':.71,'land':.25,'wood':.51,'wall':.57}.get(key,.56)
            g.link(detail.outputs[0],normal.inputs['Color'])
            g.link(normal.outputs[0],s['Normal'])
    if source and source+'_rough' in files:
        # Roughness and occlusion maps are connected. Keep true displacement
        # opt-in, so the height field cannot silently change the walkable deck.
        rough=g.image(files[source+'_rough'],-826,-1410)
        rough.label='XH_ROUGHNESS'
        rough.image.colorspace_settings.name='Non-Color'
        g.link(rough.outputs['Color'],s['Roughness'])
        if source+'_ao' in files:
            occ=g.image(files[source+'_ao'],-1089,-1770)
            occ.label='XH_AO'
            occ.image.colorspace_settings.name='Non-Color'
            rgb=g.mix('MULTIPLY',rgb,occ.outputs['Color'],.42,-163,503)
        if source+'_disp' in files:
            disp=g.image(files[source+'_disp'],-734,-1780)
            disp.label='XH_HEIGHT'
            disp.image.colorspace_settings.name='Non-Color'
            height=g.node('Displacement',12,-1130,'按需连接至材质输出')
            g.link(disp.outputs['Color'],height.inputs['Height'])
            height.inputs['Scale'].default_value=.014
    if key=='land':
        uv=g.node('UVMap',-1396,-360)
        uv.uv_map='Sentinel'
        sat=g.image(files['catchment'],-1118,-395,uv.outputs['UV'])
        sat.extension='EXTEND'
        satcolor=g.scale(sat.outputs[0],2.16,-802,-369)
        satcolor=g.mix('ADD',satcolor,(.006,.024,.017,1.),1,-549,-382)
        camera=g.node('CameraData',-808,-637)
        f=g.math('MULTIPLY',camera.outputs['View Distance'],1/1580,-544,-656,True)
        rgb=g.scale(rgb,1.21,-293,315)
        # Cover is a 6144 m map centred on the same origin as the 15360 m Sentinel texture.
        vec=g.node('VectorMath',-1342,-1300);vec.operation='MULTIPLY_ADD'
        g.link(uv.outputs['UV'],vec.inputs[0])
        vec.inputs[1].default_value=(2.5,2.5,1)
        vec.inputs[2].default_value=(-.75,-.75,0)
        cover=g.image(files['cover'],-1114,-1256,vec.outputs[0])
        cover.extension='CLIP'
        cover.image.colorspace_settings.name='Non-Color'
        level=g.math('SUBTRACT',cover.outputs[0],.534,-826,-1214)
        amount=g.math('MULTIPLY',level,3.1,-636,-1204,True)
        pavers=g.image(files['slab'],-824,-1544)
        rgb=g.mix('MIX',rgb,pavers.outputs[0],amount,-41,-616)
        rgb=g.mix('MIX',rgb,satcolor,f,-49,277)
    if key in ('glass','window'):
        local=key=='window'
        uv=g.node('TexCoord',-1336,10)
        brick=g.node('TexBrick',-897,55,'木格窗' if local else '楼层')
        g.link(uv.outputs['UV'],brick.inputs[0])
        brick.offset=0
        brick.inputs['Scale'].default_value=1.
        brick.inputs['Brick Width'].default_value=.25 if local else .5
        brick.inputs['Row Height'].default_value=.16667 if local else 1.
        brick.inputs['Mortar Size'].default_value=.016 if local else .063
        brick.inputs['Color1'].default_value=(.041,.055,.047,1) if local else (.134,.211,.25,1)
        brick.inputs['Color2'].default_value=(.051,.092,.079,1) if local else (.051,.079,.096,1)
        g.link(rgb,brick.inputs['Mortar'])
        rgb=g.mix('MIX',rgb,brick.outputs[0],.91 if local else .832,-435,200)
        s['Roughness'].default_value=.33
    if key=='gold':
        s['Metallic'].default_value=.64
        s['Roughness'].default_value=.28
    if key in ('plaque','tile','beam','window','plain'):
        g.link(rgb,s['Emission Color'])
        s['Emission Strength'].default_value={'plaque':.183,'tile':.065,'plain':.037,'window':.057,'beam':.078}[key]
    if key=='lantern':
        g.link(rgb,s['Emission Color'])
        s['Emission Strength'].default_value=.73
    g.link(rgb,s['Base Color'])
    return mat

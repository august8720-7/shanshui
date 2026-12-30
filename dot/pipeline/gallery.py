"""Art-direction example for the Jihong bridge. Added roofing and carved rails
are interpretive, NOT a measured survey. Both editable master and independent
web versions are made once in a new asset. Never run this as part of a rebuild.
"""
import sys
from pathlib import Path
from math import pi,sin,cos
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from xihu_core import *

Z=Vector((0,0,1))
def material(name,col,rough,metal=0,texture=False):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=(*col,1.)
    bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if texture:
        path=root/'masters/art/rough_wood_diff_1k.jpg'
        if not path.is_file():path=root/'public/materials/beam.jpg'
        im=bpy.data.images.load(str(path))
        im.pack()
        im.filepath='//packed/'+path.name
        tex=m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.location=(-590,310)
        tex.image=im
        mix=m.node_tree.nodes.new('ShaderNodeMixRGB')
        mix.location=(-310,310);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
        mix.inputs[2].default_value=(*col,1.)
        m.node_tree.links.new(tex.outputs[0],mix.inputs[1])
        m.node_tree.links.new(mix.outputs[0],bs.inputs['Base Color'])
    return m

class Batch:
    def __init__(self):
        self.v=[];self.f=[];self.uv=[];self.slot=[];self.smooth=[]
    def pt(self,p):
        self.v.append(tuple(p))
        return len(self.v)-1
    def quad(self,a,b,c,d,slot,uv=None,soft=False):
        self.f.append((a,b,c,d))
        self.slot.append(slot)
        self.smooth.append(soft)
        self.uv.extend(uv if uv else [(0,0),(.1,0),(.1,.1),(0,.1)])
    def beam(self,a,b,t,h,mat):
        u=b-a
        if u.length<.001:return
        if abs(u.z)>u.length*.97:
            u=Vector((1,0,0))*t/2;v=Vector((0,1,0))*h/2
        else:
            u=Z.cross(u).normalized()*t/2;v=Z*h/2
        p=[]
        for end in (a,b):
            p.append([self.pt(end+u*x+v*y) for x,y in [(1,-1),(1,1),(-1,1),(-1,-1)]])
        d=(a-b).length*.77
        for i in range(4):
            j=(i+1)%4
            self.quad(p[0][i],p[0][j],p[1][j],p[1][i],mat,[(0,.2),(0,.25),(d,.25),(d,.2)])
        self.quad(*reversed(p[0]),mat)
        self.quad(*p[1],mat)
    def band(self,o,x,y,r,h,mat,count=16):
        # Hollow wrapped collar sits just proud of the post.
        lower=[];upper=[]
        for n in range(count):
            t=2*pi*n/count
            a=o+r*(x*cos(t)+y*sin(t))
            lower.append(self.pt(a))
            upper.append(self.pt(a+Z*h))
        for i in range(count):
            j=(i+1)%count
            self.quad(lower[i],lower[j],upper[j],upper[i],mat,None,True)
    def finish(self,name,col,materials,detail):
        if not self.f:return
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.v,[],self.f)
        for m in materials:mesh.materials.append(m)
        uv=mesh.uv_layers.new(name='UVMap')
        for poly,idx,soft in zip(mesh.polygons,self.slot,self.smooth):
            poly.material_index=idx;poly.use_smooth=soft
        for item,q in zip(uv.data,self.uv):item.uv=q
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        obj['xh.study']='jihong-roof-01'
        obj['层级']=detail
        col.objects.link(obj)
        return obj

def roof(span,high,col,mats):
    axis=Vector(span['axis']);cross=Z.cross(axis)
    center=Vector(span['center'])+Z*3.26
    width=span['length']
    detail='原稿' if high else '网页副本'
    batch=Batch()
    # Follow the eight panels in gable() exactly so the cap follows the pitched
    # roof instead of floating above the corners.
    def p(u,v):
        w=(u+1.)*4
        j=min(int(w),7);t=w-j
        a=j/4-1;b=a+.25
        lift=.19*((1-t)*abs(a)**5+t*abs(b)**5)
        return center+axis*(u*width*(.94+.06*abs(v))*.5)+cross*(v*2.405)+Z*(1.04*(1-abs(v))*(1-.235*abs(v))+lift)
    count=max(12,round(width/.211))
    sides=9 if high else 4
    for side in (-1,1):
        for j in range(1,count):
            u=2*j/count-1
            # All mouldings are modelled as open half-round tiles. Their underside
            # is hidden by the pre-existing slate. Individual terminal caps close the ends.
            lines=[]
            for t in [.055,.25,.5,.75,1,1.018]:
                line=[]
                for i in range(sides+1):
                    ang=pi*i/sides
                    r=.054 if t<=1 else .059
                    line.append(batch.pt(p(u,t*side)+axis*(r*cos(ang))+Z*(r*sin(ang)-.004)))
                lines.append(line)
            for a,b in zip(lines[:-1],lines[1:]):
                for i in range(sides):
                    verts=(a[i],a[i+1],b[i+1],b[i])
                    batch.quad(*(verts if side==-1 else reversed(verts)),0,None,True)
            last=lines[-1]
            low=[]
            for i in range(sides+1):
                ang=i*pi/sides
                low.append(batch.pt(p(u,1.018*side)+axis*(.059*cos(ang))-Z*(.04+.05*sin(ang))))
            for i in range(sides):
                verts=(last[i],last[i+1],low[i+1],low[i])
                batch.quad(*(verts if side==-1 else reversed(verts)),1)
            if high:
                # A shallow boss on each terminal. The distant web mesh omits this.
                o=p(u,1.019*side)-Z*.02
                pts=[]
                for k in range(12):
                    t=pi*k/6;d=axis*cos(t)+Z*sin(t)
                    pts.append([batch.pt(o+d*.039),batch.pt(o+cross*(.009*side)+d*.024)])
                for k in range(12):
                    a,b=pts[k],pts[(k+1)%12]
                    batch.quad(a[0],b[0],b[1],a[1],0,None,True)
    batch.finish('瓦垄与滴水 · '+detail,col,mats,detail)

def bracket(span,high,col,mats):
    batch=Batch()
    for side,pts in zip((-1,1),span['sides']):
        pts=[Vector(p) for p in pts]
        for post in pts:
            for z,r,h,m in [(.229,.148,.044,3),(2.584,.142,.041,3)]:
                batch.band(post+Z*z,Vector((1,0,0)),Vector((0,1,0)),r,h,m,24 if high else 12)
        for a,b in zip(pts[:-1],pts[1:]):
            d=(a-b).length
            if d<1.48:continue
            axis=(b-a).normalized()
            def pos(u,z):
                return a+axis*u+Z*z
            def rod(x,y,u,v,size=.033,thick=.056):
                batch.beam(pos(x,y),pos(u,v),thick,size,2)
            margin=.415
            n=max(2,round((d-2*margin)/.329))
            step=(d-2*margin)/n
            rod(margin,2.469,d-margin,2.469,.041,.078)
            for j in range(n):
                left=margin+step*j
                mid=left+step*.5
                rod(left,2.466,left,2.8,.034,.037)
                a0=step*.287
                rod(mid-a0,2.648,mid-a0,2.544,.025,.029)
                rod(mid+a0,2.648,mid+a0,2.544,.025,.029)
                rod(mid-a0,2.544,mid+a0,2.544,.024,.043)
                rod(mid,2.479,mid,2.544,.025,.032)
                if high:
                    rod(mid,2.622,mid,2.7,.024,.032)
                    rod(mid-.04,2.618,mid+.04,2.618,.019,.031)
            rod(d-margin,2.466,d-margin,2.8,.034,.037)
    detail='原稿' if high else '网页副本'
    obj=batch.finish('檐下挂落与柱箍 · '+detail,col,mats,detail)
    if high and obj:
        bevel=obj.modifiers.new('微倒角 · 2 mm','BEVEL')
        bevel.width=.002;bevel.segments=2;bevel.limit_method='ANGLE'

def main():
    current_role('ART')
    if scene['xh.slot']!='yuhu-jihong':raise ValueError('This study only fits Jihong bridge')
    dst=destination()
    base,web,far=[bpy.data.collections[k] for k in ('XH_MODEL','XH_WEB','XH_WEB_FAR')]
    if base.get('xh.study') or len(web.all_objects) or len(far.all_objects):raise ValueError('Choose a fresh starter file')
    for o in list(base.all_objects):
        web.objects.link(o);far.objects.link(o)
    base['xh.study']='jihong-roof-01'
    mats=[material('青灰 · 筒瓦',(.073,.086,.093),.62),material('陶灰 · 滴水',(.109,.124,.13),.69),
          material('木作 · 透雕挂落',(.51,.246,.116),.63,texture=True),material('铜作 · 箍',(.144,.086,.045),.32,.76)]
    for high,group in [(True,base),(False,web)]:
        for span in job['spans']:
            index=span['index']
            sub=add_collection(group,'东廊' if index==5 else '西廊 · 第'+str(index+1)+'折')
            sub.color_tag='COLOR_03'
            roof(span,high,sub,mats)
            bracket(span,high,sub,mats)
    scene['xh.source']=job['variant']
    document('02 独立精修示例','霁虹桥廊架 · 瓦垄、滴水、挂落、抱箍为独立的工艺推演，非测绘复刻。主模型与网页近景分别有可修改的细部。主结构为共享对象，远景只保留主结构。')
    save_new(dst)
main()

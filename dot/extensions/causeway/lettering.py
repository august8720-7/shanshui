# SPDX-License-Identifier: GPL-3.0-or-later
"""A contemporary lettering study for the six Su Causeway bridges.
Positions derive from the actual generated plate faces in the chosen revision.
All typography stays editable in XH_MODEL. This creates a *new* art asset.
"""
from pathlib import Path
import math,sys
import bpy
from mathutils import Vector,Matrix
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pipeline'))
from xihu_core import *

def surface(title,color,roughness,metal=0.):
    mat=bpy.data.materials.new(title)
    mat.diffuse_color=(*color,1.)
    mat.use_nodes=True
    shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value=mat.diffuse_color
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=roughness
    return mat

def plates(master):
    found=[]
    for obj in master.all_objects:
        if obj.type!='MESH':continue
        ids=[i for i,m in enumerate(obj.data.materials) if m and m.get('xh.material')=='plaque']
        if not ids:continue
        mesh=obj.data
        mat=obj.matrix_world
        for face in mesh.polygons:
            if face.material_index not in ids:continue
            if len(face.vertices)!=4:
                raise ValueError('This study expects the editable welded base. Triangles are not sufficient.')
            centre=mat@face.center
            outward=(mat.to_3x3().inverted().transposed()@face.normal).normalized()
            up=Vector((0.,0.,1.))
            right=up.cross(outward).normalized()
            pts=[mat@mesh.vertices[v].co for v in face.vertices]
            width=max((v-centre).dot(right) for v in pts)*2
            h=max((v-centre).z for v in pts)*2
            if abs(width/h-4)>.01 or abs(outward.z)>.001:raise ValueError('Sign proportions changed')
            # On the arch use the faces toward the lake. On the two approaches
            # use the ones facing the footpath, not the stone behind the sign.
            end=width<1.65
            if (centre.dot(outward)<0)!=end:continue
            if right.cross(up).dot(outward)<.999:raise ValueError('Mirrored characters')
            found.append((centre,right,up,outward,width,h,end))
    if len(found)!=4 or sum(f[-1] for f in found)!=2:raise ValueError('Check the plate anchors before going further')
    return found

class Frame:
    def __init__(self):
        self.vertices=[]
        self.faces=[]
        self.slots=[]
    def box(self,pos,size,material):
        base=len(self.vertices)
        for a,b,c in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
            self.vertices.append((pos[0]+a*size[0]*.5,pos[1]+b*size[1]*.5,pos[2]+c*size[2]*.5))
        for indices in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            self.faces.append(tuple(base+k for k in indices))
            self.slots.append(material)
    def stud(self,x,y,base,r):
        n=12
        start=len(self.vertices)
        for a,b in ((1.,0.),(.95,.32),(.6,.55)):
            for k in range(n):
                t=2.*math.pi*k/n
                self.vertices.append((x+r*a*math.cos(t),y+r*a*math.sin(t),base+r*b))
        for layer in range(2):
            for i in range(n):
                j=(i+1)%n
                o=start+n*layer
                self.faces.append((o+i,o+j,o+j+n,o+i+n))
                self.slots.append(1)
        self.faces.append(tuple(range(start+n*2,start+n*3)))
        self.slots.append(1)
    def finish(self,name,mat,placement,group,model):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices,[],self.faces)
        for m in mat:mesh.materials.append(m)
        for poly,i in zip(mesh.polygons,self.slots):poly.material_index=i
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        group.objects.link(obj)
        obj.matrix_world=placement
        obj['xh.plate']='frame'
        if model:
            bevel=obj.modifiers.new('框线 · 铜边圆角','BEVEL')
            bevel.width=.00086
            bevel.segments=3
            bevel.harden_normals=True
        return obj

def board(info,letters,index,group,hi,font,mats):
    centre,right,up,outward,w,h,end=info
    tr=Matrix((right,up,outward)).transposed().to_4x4()
    tr.translation=centre
    title=('堤面' if end else '水面')+' · '+str(index+1)+(' · 原稿' if hi else ' · 网页')
    holder=Frame()
    # The existing atlas remains underneath the new enamel. All additions
    # sit on its actual plane, independent of the bridge angle and elevation.
    holder.box((0.,0.,.0025),(w+.001,h+.001,.008),0)
    for sep,thickness,depth in [(.059,.022,.008),(.115,.007,.008)]:
        inset=h*sep
        if not hi and sep>.1:continue
        for sign in (-1,1):
            holder.box((0.,sign*(h*.5-inset),depth),(w-2*inset+thickness*h,thickness*h,.004),1)
            holder.box((sign*(w*.5-inset),0.,depth),(thickness*h,h-2*inset-thickness*h,.004),1)
    if hi:
        for sign in (-1,1):
            for v in (-1,1):
                holder.stud((w*.5-h*.194)*sign,h*.286*v,.0065,.015*h)
                for a in (-1,1):
                    holder.box((sign*(w*.5-h*.37),v*h*.221+a*h*.022,.008),
                               (h*.11,h*.012,.0028),1)
    holder.finish(title+' · 双框',mats,tr,group,hi)
    curve=bpy.data.curves.new(title+' · '+letters,'FONT')
    curve.body=letters
    curve.font=font
    curve.align_x='CENTER'
    curve.align_y='CENTER'
    curve.space_character=1.29
    curve.size=.72*h
    curve.fill_mode='BOTH'
    curve.extrude=.0021 if hi else .0018
    curve.bevel_depth=.00065 if hi else 0.
    curve.bevel_resolution=2 if hi else 0
    curve.resolution_u=8 if hi else 2
    curve.render_resolution_u=12 if hi else 2
    curve.materials.append(mats[2])
    obj=bpy.data.objects.new(title+' · '+letters,curve)
    group.objects.link(obj)
    obj['xh.plate']='letters'
    obj['xh.keep_web']=True
    bpy.context.view_layer.update()
    extent=[Vector(v) for v in obj.bound_box]
    def minmax(c):return min(v[c] for v in extent),max(v[c] for v in extent)
    lo,upx=minmax(0);bot,top=minmax(1)
    if upx-lo<.08 or top-bot<.07:raise ValueError('Check the Chinese font for '+letters)
    scale=min(h*.618/(top-bot),w*.69/(upx-lo))
    correction=Matrix.Translation((-scale*(lo+upx)/2.,-scale*(bot+top)/2.,.011))
    obj.matrix_world=tr@correction@Matrix.Scale(scale,4)

def main():
    current_role('ART')
    dst=destination()
    key=scene['xh.slot']
    if key!=job['id'] or not key.startswith('su-') or not slots[key].get('bridge'):
        raise ValueError('Only Su Causeway bridge study files are supported')
    if Path(bpy.data.filepath).resolve().parent!=dst.parent:raise ValueError('Keep files beside one another')
    model,web,far=[bpy.data.collections[n] for n in ('XH_MODEL','XH_WEB','XH_WEB_FAR')]
    if model.get('xh.inscription') or len(web.all_objects) or len(far.all_objects):
        raise ValueError('Extract a fresh starter. Existing art must be edited separately.')
    letters=slots[key]['bridge']
    info=plates(model)
    path=root/'masters/font/MaShanZheng-Regular.ttf'
    if not path.is_file():raise ValueError('Expand the originals package for the licensed Ma Shan Zheng font')
    font=bpy.data.fonts.load(str(path))
    font.filepath=bpy.path.relpath(str(path),start=str(dst.parent))
    mats=[surface('题额 · 墨绿色漆',(.013,.059,.047),.43),
          surface('题额 · 熟铜双线',(.59,.408,.147),.37,.48),
          surface('题额 · 浅金题字',(.98,.8,.35),.34,.26)]
    for obj in list(model.all_objects):
        web.objects.link(obj)
        far.objects.link(obj)
    artist=add_collection(model,'桥名 · 立体题额与铜边')
    near=add_collection(web,'桥名 · 网页近景')
    # Allow evaluation of the new letters while their bounding boxes are measured.
    layer=next(l for l in layers(bpy.context.view_layer.layer_collection) if l.collection==web)
    layer.exclude=False
    for i,site in enumerate(info):
        board(site,letters,i,artist,True,font,mats)
        board(site,letters,i,near,False,font,mats)
    layer.exclude=True
    model['xh.inscription']=letters
    scene['xh.source']=job['variant']
    document('02 苏堤题名 · 字体与说明',letters+'''　/　立体题名版本
依据 R2 的实际匾面生成。堤面两块，迎水面两块。使用 Ma Shan Zheng 原字库，见 masters/font/OFL.txt。
字样、框线与表面均为当代游览场景中的设计推演，不代表对历史书迹或现场匾额的摹录。
母版保留文字物体、圆角修改器和立体框线。网页端可由独立副本另行导出。远景用原始图集。
切换总装或网页前请对照两端入口与两侧水面。''')
    bpy.context.view_layer.update()
    print(letters,'four outward plates, live font',font.name,flush=True)
    save_new(dst,False)
main()

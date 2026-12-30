"""Optional example of an artist-owned, reversible change, made OUTSIDE the generator.
The relief is an interpretive carving study, not a measured record of a historic object.
"""
from pathlib import Path
import sys
from math import cos,sin,pi
sys.path.insert(0,str(Path(__file__).resolve().parent))
from xihu_core import *

def create():
    current_role('ART')
    if scene['xh.slot']!='su-stele':raise ValueError('Example only fits su-stele')
    dst=destination()
    parent=bpy.data.collections['XH_MODEL']
    if parent.get('xh.study'):raise ValueError('Already decorated')
    # Far excerpt deliberately reuses the editable structural geometry, without fine carving.
    far=bpy.data.collections['XH_WEB_FAR']
    if len(far.all_objects):raise ValueError('Choose a fresh starter file')
    for o in parent.all_objects:far.objects.link(o)
    detail=add_collection(parent,'独立示例 · 卷草与莲瓣浅浮雕')
    detail.color_tag='COLOR_03'
    parent['xh.study']='stone-scroll-01'
    def material(name,c,roughness):
        m=bpy.data.materials.new(name)
        m.use_nodes=True
        m.diffuse_color=(*c,1)
        shader=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        shader.inputs['Base Color'].default_value=m.diffuse_color
        shader.inputs['Roughness'].default_value=roughness
        return m
    pale=material('手作 · 浅色石雕',(.64,.616,.53),.68)
    shade=material('手作 · 冷青石阴线',(.264,.281,.254),.79)
    def ribbon(name,thickness,mat):
        data=bpy.data.curves.new(name,'CURVE')
        data.dimensions='3D';data.bevel_depth=thickness;data.bevel_resolution=1
        data.use_fill_caps=True
        data.materials.append(mat)
        obj=bpy.data.objects.new(name,data)
        obj['xh.proof']='stone-scroll-01'
        obj['用途']='独立精修流程示例，图样为艺术创作。曲线直径和控制点可继续调整。'
        obj.rotation_euler.z=1.817
        obj.location.z=.105
        detail.objects.link(obj)
        def draw(points,loop=False):
            s=data.splines.new('POLY')
            s.points.add(len(points)-1)
            for pt,(u,d,h) in zip(s.points,points):pt.co=(u,-d,h,1.)
            s.use_cyclic_u=loop
        return draw
    line=ribbon('碑身 · 双面阴线',.0058,shade)
    vine=ribbon('碑身 · 双面卷草',.0071,pale)
    lotus=ribbon('须弥座 · 仰莲',.0092,pale)
    edge=ribbon('须弥座 · 青石线脚',.008,shade)
    for face in (-1,1):
        for side in (-1,1):
            x=side*.746
            for dx in (-.043,.043):
                line([(x+dx,face*.322,h) for h in (.78,3.023)])
            for k in range(11):
                h=.799+k*.2
                vine([(x+.026*sin(j*pi/10),face*.323,h+j*.01) for j in range(21)])
                for s in (1,-1):
                    ang=pi/6*s
                    vine([(x+s*.012+.014*cos(t)*cos(ang)-.025*sin(t)*sin(ang),face*.324,
                           h+.10+.05*s+.014*cos(t)*sin(ang)+.025*sin(t)*cos(ang))
                           for t in (i*pi/7 for i in range(14))],True)
        for h in (.348,.489):edge([(-.99,.626*face,h),(.99,.626*face,h)])
        for i in range(15):
            center=(i-7)*.129
            for s in (-1,1):
                lotus([(center+s*.052*sin(pi*t)**.86,face*(.629+.004*sin(pi*t)),.363+.111*t)
                       for t in (j/11 for j in range(12))])
            lotus([(center,.631*face,.362),(center,.638*face,.406),(center,.632*face,.44)])
    scene['xh.source']=job['variant']
    document('02 独立精修示例','此处卷草与仰莲为独立创作的工艺示例，未经现场测绘。XH_MODEL 的新增曲线完全独立于底模。XH_WEB_FAR 复用结构件，不含这些高频细节。')
    save_new(dst)
create()

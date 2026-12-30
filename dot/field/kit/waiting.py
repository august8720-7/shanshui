# SPDX-License-Identifier: GPL-3.0-or-later
"""A small modular waiting platform. Illustrative fittings, not a site survey.
The two prefabricated edges have different transverse falls to fit the source ground.
Master and web geometry are independent from the two walk surface triangles.
"""
import bpy
from math import radians

def platform(m):
    upper=m.entry['id']=='field-gate'
    center=-1.14
    width=6.0
    front=-1.28 if upper else -.76
    depth=2.7
    high=.145 if upper else .151
    fall=-.023 if upper else .029
    def height(y):return high+fall*y
    # A low stone edge, 20 slabs, two contrasting curb lines and a tactile strip.
    middle=front+depth*.5
    def floorbox(name,x,y,h,w,d,t,key,detail=False):
        return m.box(name,(x,y,height(y)+h),(w,d,t),key,.002 if detail else .005,
                     'DETAIL' if detail else 'AUTO',(fall,0.,0.))
    floorbox('站台基础',center,middle,-.218,width,depth,.403,'edgeStone')
    for i in range(10):
        x=center+(i-4.5)*.6
        for v in range(4):
            y=front+.6+v*.6
            floorbox('花岗石铺面',x,y,-.011,.596,.595,.024,'paveA' if (v+i*3)%4 else 'paveB')
        floorbox('路缘',x,front+.114,-.051,.595,.225,.105,'paveC')
        floorbox('警示带',x,front+.264,-.012,.598,.066,.027,'amber')
        # Inset brass studs at intervals along the edge.
        if i in {0,1,7,8,9}:
            for j in range(3):
                floorbox('触觉提示',x,front+.355+.079*j,.006,.518,.036,.011,'amber',True)
    # A dedicated single surface keeps the camera and feet above the platform
    # regardless of the visible level of detail at this distance.
    v=[(center+dx*width,y,height(y)+.003) for dx,y in
       [(-.5,front),(.5,front),(.5,front+depth),(-.5,front+depth)]]
    plane=bpy.data.meshes.new('站台通行平面')
    plane.from_pydata(v,[],[(0,1,2),(0,2,3)])
    plane.update()
    ob=m.add('站台 · 行走高度',plane,(0,0,0),None,role='WALK')
    ob.display_type='WIRE'
    ob.hide_render=True
    ob.hide_select=True
    # Freestanding slatted bench with a slightly reclined back.
    x0=-1.93
    y0=.445 if upper else .74
    z0=height(y0)
    for sign in [-1,1]:
        x=x0+sign*.824
        for d in [-1,1]:
            y=y0+d*.171
            m.box('凳脚',(x,y,z0+.188),(.061,.071,.39),'iron',.007)
            m.box('底脚座',(x,y,height(y)+.018),(.111,.119,.042),'edge',.005)
            m.pin('锚栓',(x-.03,y-.031,height(y)+.044),.008,.016,'gold',vertical=True,n=8)
        m.box('扶手支撑',(x,y0-.17,z0+.513),(.047,.047,.28),'iron',.008)
        m.box('扶手',(x,y0+.012,z0+.654),(.065,.428,.052),'edge',.009)
        m.box('座面托架',(x,y0,z0+.374),(.069,.491,.076),'iron',.005)
        m.box('靠背托架',(x,y0+.232,z0+.621),(.058,.048,.571),'iron',.009,rotation=(radians(-8),0,0))
    m.box('横梁',(x0,y0,z0+.31),(1.671,.047,.051),'edge',.004)
    for j in range(5):
        m.box('木椅面',(x0,y0-.198+j*.097,z0+.428),(2.035,.087,.039),'teak' if j%2 else 'oak',.009)
    for j in range(3):
        y=y0+.191+j*.014
        h=z0+.621+j*.102
        m.box('木靠背',(x0,y,h),(2.035,.039,.09),'oak' if j!=1 else 'teak',.008,rotation=(radians(-8),0,0))
        for s in [-1,1]:m.pin('黄铜铆钉',(x0+s*.824,y-.02,h),.011,.005,'gold',n=12)
    for j in range(-2,3):
        m.block(x0+j*.413,.298,y0)
    return high

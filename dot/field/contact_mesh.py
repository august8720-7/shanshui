"""Optional gameplay geometry. This runs only in the disposable export process.
A single-sided mesh in XH_WALK overrides walking height. Circular footprints
in XH_BLOCK add obstacles. Both are shared by every visual LOD.
"""
import bpy
import json

def attach(scene, selected):
    floors=[]
    posts=[]
    walk=bpy.data.collections.get('XH_WALK')
    block=bpy.data.collections.get('XH_BLOCK')
    for c in (walk,block):
        if not c:continue
        if c.library or c==selected:raise ValueError('Contact layers must be local, independent collections')
        for col in [c,*c.children_recursive]:col.hide_viewport=False
        # Reading all_objects and changing hide flags in the same pass
        # invalidates the evaluated collection iterator in Blender 4.5.
        for o in list(c.all_objects):
            if o.name in selected.all_objects:raise ValueError('Keep the contact proxy outside the visual groups: '+o.name)
            o.hide_viewport=False
            o.hide_set(False)
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    for obj in walk.all_objects if walk else ():
        if obj.type!='MESH':
            raise ValueError('Use single-sided meshes for XH_WALK: '+obj.name)
        ev=obj.evaluated_get(graph)
        mesh=ev.to_mesh()
        try:
            matrix=ev.matrix_world
            verts=[(matrix @ v.co)[:] for v in mesh.vertices]
            mesh.calc_loop_triangles()
            for t in mesh.loop_triangles:
                a,b,c=[verts[i] for i in t.vertices]
                area=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
                if abs(area)<1e-9:
                    raise ValueError('Use a walk surface, not a solid or a wall: '+obj.name)
                floors.append([*a,*b,*c])
        finally:
            ev.to_mesh_clear()
    for obj in block.all_objects if block else ():
        if obj.type!='EMPTY' or obj.instance_collection:raise ValueError('Use simple Empties for XH_BLOCK: '+obj.name)
        ev=obj.evaluated_get(graph)
        u,v,_=ev.matrix_world.to_scale()
        x,y,_=ev.matrix_world.translation
        radius=float(obj.get('xh.radius',ev.empty_display_size*max(abs(u),abs(v))))
        if radius<=0:raise ValueError('Set a positive xh.radius in metres: '+obj.name)
        posts.append([x,y,radius])
    if floors or posts:
        scene['xh.nav']=json.dumps({'format':1,'floors':floors,'posts':posts},allow_nan=False,separators=(',',':'))
        print('Contact proxies',len(floors),'triangles,',len(posts),'posts')
    elif 'xh.nav' in scene:
        del scene['xh.nav']

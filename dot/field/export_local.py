"""Export a non-destructive binary glTF from the artist's copy, in a throwaway Blender process."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'pipeline'))
sys.path.insert(0,str(Path(__file__).resolve().parent))
from xihu_core import *
from contact_mesh import attach

def visible(c):
    c.hide_viewport=False
    for child in list(c.children):visible(child)

def shader_proxy(mat):
    # Only our tagged generator materials use a runtime shader. No source material is saved.
    # Let artists use standard Blender glTF PBR for any untagged material.
    if mat.get('xh.web')!='auto' or not mat.get('xh.material'):return
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    nodes.clear()
    p=nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value=(1,1,1,1)
    p.inputs['Roughness'].default_value=.72
    out=nodes.new('ShaderNodeOutputMaterial')
    mat.node_tree.links.new(p.outputs[0],out.inputs[0])
    mat['xhShader']=mat['xh.material']

def emit(scene,key,level,out):
    """Call only on an in-memory current scene in a disposable Blender job."""
    if scene!=bpy.context.scene or out.exists():raise ValueError('Expected active staging scene and a new file')
    if scene.unit_settings.scale_length!=1.:raise ValueError('Keep scene in metres, unit scale 1.')
    name='XH_WEB_FAR' if level=='far' else 'XH_WEB'
    group=bpy.data.collections.get(name)
    def nonempty(c):
        return c is not None and any(o.type in {'MESH','CURVE','FONT','SURFACE','META'} for o in c.all_objects)
    if name=='XH_WEB' and not nonempty(group):group=bpy.data.collections.get('XH_MODEL')
    if not nonempty(group):raise ValueError('Create geometry in '+name+' first')
    if group.library:raise ValueError('Open the independent authoring file')
    view=bpy.context.view_layer
    visible(group)
    for node in layers(view.layer_collection):
        node.exclude=False;node.hide_viewport=False
    view.update()
    attach(scene,group)
    for o in list(view.objects):o.select_set(False)
    materials=set()
    for o in list(group.all_objects):
        if o.type in {'CAMERA','LIGHT','SPEAKER'}:continue
        if o.instance_type=='COLLECTION':raise ValueError('Make instances real on a WEB copy first: '+o.name)
        o.hide_viewport=False;o.hide_set(False)
        o.select_set(True)
        if o.type=='MESH' and o.data.color_attributes.get('Color'):
            o.data.color_attributes.active_color=o.data.color_attributes['Color']
        for item in o.material_slots:
            if item.material:materials.add(item.material)
    view.update()
    for mat in materials:shader_proxy(mat)
    if not bpy.context.selected_objects:raise ValueError('No selected objects')
    view.objects.active=bpy.context.selected_objects[0]
    flags=dict(filepath=str(out),check_existing=True,export_format='GLB',use_selection=True,use_active_scene=True,
        export_yup=True,export_extras=True,export_apply=True,export_texcoords=True,export_normals=True,
        export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=False,
        export_active_vertex_color_when_no_material=True,export_image_format='AUTO',
        export_animations=False,export_lights=False,export_cameras=False,export_draco_mesh_compression_enable=False)
    allowed=bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    for field in ['use_selection','use_active_scene','export_extras','export_vertex_color','export_yup']:
        if field not in allowed:raise RuntimeError('Please use Blender 4.3–4.5 LTS with the built-in glTF exporter')
    print('glTF',key,group.name,len(bpy.context.selected_objects),'objects')
    result=bpy.ops.export_scene.gltf(**{k:v for k,v in flags.items() if k in allowed})
    if 'FINISHED' not in result or not out.is_file():raise RuntimeError('Export failed')
    print('GLB OK',out,out.stat().st_size,flush=True)

def main():
    current_role('ART')
    check_external()
    key=job['id']
    if scene['xh.slot']!=key or scene['xh.world']!=contract['world'] or scene['xh.schema']!=contract['schema']:
        raise ValueError('Source and world contract differ')
    if list(scene['xh.anchor'])!=slots[key]['anchor']:raise ValueError('Check the anchor')
    emit(scene,key,job['level'],destination())

if __name__=='__main__':main()

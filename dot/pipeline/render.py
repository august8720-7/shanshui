"""Render a one-off shot. All changes are in a disposable Blender process.
No mainfile or user preferences are saved. PNG = display-referred, EXR = scene-linear.
"""
from pathlib import Path
import sys,time,math
sys.path.insert(0,str(Path(__file__).resolve().parent))
from xihu_core import *

def select_device(preference):
    scene.cycles.device='CPU'
    if preference=='CPU':return ['CPU']
    prefs=bpy.context.preferences.addons['cycles'].preferences
    options=['OPTIX','CUDA','HIP','METAL','ONEAPI'] if preference=='AUTO' else [preference]
    for typ in options:
        try:
            prefs.compute_device_type=typ
            prefs.refresh_devices()
            chosen=[x for x in prefs.devices if x.type==typ]
            if chosen:
                for x in prefs.devices:x.use=x.type==typ
                scene.cycles.device='GPU'
                return [x.type+' '+x.name for x in chosen]
        except (TypeError,RuntimeError,AttributeError):pass
    if preference!='AUTO':raise RuntimeError(preference+' unavailable. Choose AUTO or CPU, or check the graphics driver.')
    print('No compatible GPU device detected. AUTO selected CPU.',flush=True)
    return ['CPU']

def surfaces(aliases,sky,high_sky,sync,forest):
    changes=[]
    registry=read(root/'assets/materials.json')
    # Blender skips linked IDs when remapping their dependencies. Localize
    # only in this unsaved batch process, keeping the source files untouched.
    standards={m.get('xh.material'):m for m in bpy.data.materials
               if m.get('xh.web')=='auto' and m.library and linked_file(m.library).name=='World.blend'}
    swaps=[]
    if sync:
        for m in list(bpy.data.materials):
            if not(m.library and m.get('xh.web')=='auto') or m in standards.values():continue
            target=standards.get(m.get('xh.material'))
            if target is not None and target!=m:swaps.append((m,target))
    if (aliases or swaps or forest=='full') and bpy.data.libraries:
        if 'FINISHED' not in bpy.ops.object.make_local(type='ALL'):
            raise RuntimeError('Cannot create a local render copy')
        check_external()
    for m,target in swaps:
        m.user_remap(target)
        if any(m==x.material for mesh in bpy.data.objects for x in mesh.material_slots):
            raise RuntimeError('Could not bind the world material '+m.name)
        changes.append('generated surface → '+target.name)
    if forest=='full':
        count=0
        for obj in scene.objects:
            if obj.get('xh.foliage')!='park':continue
            full=bpy.data.objects.get(obj['xh.species']+' · 细节')
            if not full:raise ValueError('Missing prototype '+obj['xh.species'])
            for mod in obj.modifiers:
                if mod.type!='NODES' or not mod.node_group:continue
                for n in mod.node_group.nodes:
                    if n.bl_idname=='GeometryNodeObjectInfo':
                        n.inputs['Object'].default_value=full
                        count+=obj['株数']
        if not count:raise ValueError('This base predates the extended canopy tags')
        changes.append('Full foliage prototypes on '+str(count)+' additional park trees')
    if aliases:
        # Open only explicitly chosen 8K maps. Loading every map in the lake at
        # once can exceed even a high-memory card. Source files are never edited.
        if scene.get('xh.profile')!='studio':raise ValueError('Use a studio assembly for 8K maps')
        for alias in aliases:
            name=registry['textures'][alias]
            items=[im for im in list(bpy.data.images) if im.get('xh.hd') and Path(im.filepath).name.startswith(name+'_') and im.filepath.endswith('_4k.exr')]
            if not items:raise ValueError('No 4K maps are bound to '+alias)
            for im in items:
                path=root/'masters/ultra'/Path(im.filepath).name.replace('_4k.exr','_8k.exr')
                if not path.exists():raise FileNotFoundError(path)
                tex=bpy.data.images.load(str(path),check_existing=True)
                tex.colorspace_settings.name=im.colorspace_settings.name
                before=tex.users
                used=im.users
                im.user_remap(tex)
                if used>0 and (im.users or tex.users<=before):
                    raise RuntimeError('Could not bind the requested 8K map '+path.name)
                changes.append(path.name)
    if sky:
        names=['day','afternoon','sunset','night']
        stem=registry['skies'][names.index(sky)]
        path=root/'masters'/('ultra' if high_sky else 'studio')/(stem+('_16k.hdr' if high_sky else '_8k.hdr'))
        if not path.exists():raise FileNotFoundError(path)
        nodes=scene.world.node_tree.nodes
        env=next((n for n in nodes if n.type=='TEX_ENVIRONMENT'),None)
        bg=next((n for n in nodes if n.type=='BACKGROUND'),None)
        if not bg:raise ValueError('No Background shader found in the selected world')
        if env is None:
            env=nodes.new('ShaderNodeTexEnvironment')
            scene.world.node_tree.links.new(env.outputs['Color'],bg.inputs['Color'])
        env.image=bpy.data.images.load(str(path),check_existing=True)
        changes.append(path.name)
        # Match the sun with this time-of-day study. User lights are left alone.
        lamp=next((o for o in scene.objects if o.type=='LIGHT' and o.name=='斜阳'),None)
        alt,az,power,col,strength={
           'day':(38,121,3.32,(1.,.92,.83),.68),
           'afternoon':(22,-117,3.8,(1.,.792,.568),.68),
           'sunset':(5.3,-101,3.4,(1.,.48,.187),.62),
           'night':(14,-109,.49,(.41,.62,1.),.21)
        }[sky]
        # The sun/moon peaks in all four unrotated panoramas are at azimuth
        # 126 degrees. Rotate about world Z only, keeping the horizon level.
        links=scene.world.node_tree.links
        coord=nodes.new('ShaderNodeTexCoord')
        rot=nodes.new('ShaderNodeVectorRotate')
        rot.rotation_type='Z_AXIS'
        rot.inputs['Angle'].default_value=math.radians(az-126.)
        links.new(coord.outputs['Generated'],rot.inputs['Vector'])
        links.new(rot.outputs['Vector'],env.inputs['Vector'])
        sky_tint,air={
          'day':((1.,1.,1.,1.),(.59,.71,.85,1.)),
          'afternoon':((1.,.875,.77,1.),(.77,.687,.512,1.)),
          'sunset':((1.,.624,.431,1.),(.851,.486,.294,1.)),
          'night':((.225,.339,.701,1.),(.037,.068,.137,1.))
        }[sky]
        mul=nodes.new('ShaderNodeMixRGB')
        mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1.
        mul.inputs[2].default_value=sky_tint
        links.new(env.outputs['Color'],mul.inputs[1])
        links.new(mul.outputs[0],bg.inputs['Color'])
        bg.inputs['Strength'].default_value=strength
        if scene.use_nodes and scene.node_tree:
            for node in scene.node_tree.nodes:
                if node.bl_idname=='CompositorNodeMixRGB' and node.inputs[2].is_linked==False and node.inputs[0].is_linked:
                    node.inputs[2].default_value=air
        if sky in ('sunset','night'):
            try:scene.view_settings.look='AgX - Medium High Contrast'
            except TypeError:pass
        if lamp:
            az=math.radians(az);alt=math.radians(alt)
            direction=Vector((math.sin(az)*math.cos(alt),math.cos(az)*math.cos(alt),math.sin(alt)))
            lamp.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
            lamp.data.energy=power;lamp.data.color=col
            lamp.data.angle=math.radians(1.56 if sky=='sunset' else 2.91)
    return changes

def render():
    if scene.get('xh.role') not in ('ASSEMBLY','GENERATED'):raise ValueError('Choose a world or assembly')
    check_external()
    folder=Path(job['dir'])
    if list(folder.iterdir()):raise FileExistsError('Select a fresh shot name')
    if job['camera']:
        label=str(job['camera'])
        if label.isdecimal():label=label.zfill(2)+'  '
        cams=[o for o in scene.objects if o.type=='CAMERA' and (o.name==label or label.endswith('  ') and o.name.startswith(label))]
        if len(cams)!=1:raise ValueError('Choose one camera. Available: '+', '.join(sorted(o.name for o in scene.objects if o.type=='CAMERA')))
        scene.camera=cams[0]
    if not scene.camera:raise ValueError('Missing active camera')
    scene.render.engine='CYCLES'
    gpu=select_device(job['device'])
    changes=surfaces(job['textures'],job['sky'],job['highSky'],job['sync'],job['forest'])
    scene.render.use_simplify=False
    scene.render.resolution_percentage=100
    scene.render.resolution_x=job['width'];scene.render.resolution_y=job['height']
    scene.cycles.samples=job['samples']
    scene.cycles.use_denoising=job['denoise']
    if job['denoise']:scene.cycles.denoiser='OPENIMAGEDENOISE'
    if job.get('exposure') is not None:scene.view_settings.exposure=job['exposure']
    if job['threads']:
        scene.render.threads_mode='FIXED'
        scene.render.threads=job['threads']
    settings=scene.render.image_settings
    settings.file_format='OPEN_EXR'
    settings.color_depth='32'
    settings.color_mode='RGBA'
    settings.exr_codec='ZIP'
    scene.render.filepath=str(folder/'shot.exr')
    scene.render.use_overwrite=False
    t=time.perf_counter()
    print('Render',scene.camera.name,job['width'],job['height'],job['samples'],gpu,changes,flush=True)
    if 'FINISHED' not in bpy.ops.render.render(write_still=False):raise RuntimeError('Render cancelled')
    image=bpy.data.images['Render Result']
    def save(suffix):
        path=folder/('shot.'+suffix)
        if path.exists():raise FileExistsError(path)
        image.save_render(str(path),scene=scene)
        if not path.is_file() or path.stat().st_size<128:raise IOError(path)
    if job['format'] in ('both','exr'):save('exr')
    if job['format'] in ('both','png'):
        settings.file_format='PNG';settings.color_depth='16';settings.color_mode='RGB'
        settings.compression=20
        save('png')
    report={k:v for k,v in job.items() if k not in ('root','dir')}
    report.update(blender=bpy.app.version_string,deviceUsed=gpu,cameraName=scene.camera.name,
                  elapsed=round(time.perf_counter()-t,3),changes=changes,view=scene.view_settings.view_transform,
                  exposureUsed=scene.view_settings.exposure)
    with (folder/'shot.json').open('x',encoding='utf-8') as f:json.dump(report,f,indent=2,ensure_ascii=False)
    print('Saved',folder,flush=True)
render()

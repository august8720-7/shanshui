"""Build local, editable, marker-cut cameras from the recorded metric routes."""
from pathlib import Path
import sys, math
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'pipeline'))
from xihu_core import *

current_role('ASSEMBLY')
check_external()
if job['contract']['world']!=scene['xh.world']:
    raise ValueError('Different survey origin')
fps=job['fps']
count=sum(c['frames'] for c in job['clips'])

def check():
    start=scene.frame_start
    assert scene.frame_end-start+1==count
    assert scene.render.fps==fps
    for i,clip in enumerate(job['clips']):
        markers=[m for m in scene.timeline_markers if m.camera and m.frame==start]
        assert len(markers)==1
        ob=markers[0].camera
        assert ob.animation_data and ob.animation_data.action
        assert ob['xh.clip']==i and ob['xh.trail']==clip['id']
        for p in [clip['points'][0],clip['points'][len(clip['points'])//2],clip['points'][-1]]:
            scene.frame_set(start+p[0])
            assert scene.camera==ob
            assert (Vector(p[1:4])-ob.matrix_world.translation).length<.001
            aim=ob.matrix_world.to_quaternion() @ Vector((0,0,-1))
            pitch=math.radians(clip['pitch'])
            direction=Vector((math.sin(p[4])*math.cos(pitch), math.cos(p[4])*math.cos(pitch), math.sin(pitch)))
            assert direction.dot(aim)>.99999,(aim,direction)
        start+=clip['frames']
    print('PASS camera cuts, positions and directions',len(job['clips']),count,flush=True)

def keys(ob,points,start):
    # F-curves stay lightweight even for long walks. The user can edit each channel.
    ob.rotation_mode='XYZ'
    ob.animation_data_create()
    act=bpy.data.actions.new('运镜 · '+ob.name)
    ob.animation_data.action=act
    for n,(channel,index) in enumerate([('location',0),('location',1),('location',2),('rotation_euler',2)]):
        curve=act.fcurves.new(data_path=channel,index=index)
        curve.keyframe_points.add(len(points))
        coords=[]
        for p in points:coords.extend((p[0]+start,-p[4] if n==3 else p[n+1]))
        curve.keyframe_points.foreach_set('co',coords)
        for k in curve.keyframe_points:k.interpolation='LINEAR'
        curve.update()
    # In Blender 4.4+ legacy action assignment can precede slot creation.
    if hasattr(act,'slots') and len(act.slots)>0:
        ob.animation_data.action_slot=act.slots[0]

def create():
    dst=destination()
    group=add_collection(scene.collection,'18  实景游线 · 可编辑运镜','CAMERA_TOUR')
    group.color_tag='COLOR_07'
    cameras=[m for m in scene.timeline_markers if m.camera]
    start=max([scene.frame_end]+[m.frame for m in cameras])+1 if cameras else 1
    if start+count>1048574:raise ValueError('Choose a shorter path section')
    info=['西湖漫游 · 本地相机动画',str(fps)+' fps · '+str(count)+' 帧',
          '数字键盘 0 进入相机视角。空格播放。时间线上的标记绑定各段相机。',
          '轨迹由游览路线采样得到，可在集合 18 中编辑位置和旋转曲线。人物和船为当前总装的静态布景。',
          '使用网页接触面 '+str(job['webNav']), '来源 SHA-256 '+job['sha256'],'']
    scene.render.fps=fps
    scene.render.fps_base=1.
    scene.render.resolution_x=1920
    scene.render.resolution_y=1080
    scene.render.resolution_percentage=100
    scene.render.filepath='//../../renders/'+dst.stem+'/frame-'
    scene.use_preview_range=False
    scene.frame_start=start
    scene.frame_end=start+count-1
    for i,clip in enumerate(job['clips']):
        title='镜头 '+str(i+1).zfill(2)+' · '+clip['name']
        lens=bpy.data.cameras.new(title)
        lens.display_size=.55
        lens.clip_start=.06
        lens.clip_end=20000.
        lens.sensor_fit='HORIZONTAL'
        lens.sensor_width=36.
        lens.lens=36./(2*math.tan(math.radians(clip['fov'])*.5)*16/9)
        cam=bpy.data.objects.new(title,lens)
        group.objects.link(cam)
        cam['xh.clip']=i
        cam['xh.trail']=clip['id']
        cam['xh.start_m']=clip['from']
        cam['xh.end_m']=clip['to']
        cam.rotation_euler.x=math.pi/2+math.radians(clip['pitch'])
        keys(cam,clip['points'],start)
        marker=scene.timeline_markers.new(title,frame=start)
        marker.camera=cam
        if not i:scene.camera=cam
        info.append(str(start)+'–'+str(start+clip['frames']-1)+'   '+title)
        start+=clip['frames']
    scene.frame_set(scene.frame_start)
    bpy.data.texts.new('运镜 · '+dst.stem).write('\n'.join(info))
    save_new(dst)
if job.get('verify'):check()
else:create()

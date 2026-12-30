// Roaming optics. Nothing here adds a road, edits a coordinate, or reads the
// avatar's gait. Walk distance, coordinates and public closures live elsewhere.
const {PI,atan2,abs,max,min,hypot,sin,cos,tan,exp,log}=Math
const deg=PI/180
export const viewModes=['eye','follow','iso']
export const cut=(x,a,b)=>min(b,max(a,x))
const ramp=(x,a,b)=>{const t=cut((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export const angleDiff=(a,b)=>atan2(sin(b-a),cos(b-a))
const turn=(a,b,k)=>a+angleDiff(a,b)*k
const mix=(a,b,k)=>a+(b-a)*k
const gain=(dt,tau)=>1-exp(-cut(dt,0,.15)/tau)
const approach=(now,want,w,eps=1e-5)=>abs(now-want)<eps?want:mix(now,want,w)
const rads=(a,b,alt)=>hypot(b.x-a.x,b.z-a.z)>.025?atan2(b.x-a.x,b.z-a.z):alt
const grade=(a,b)=>atan2(b.y-a.y,max(.25,hypot(b.x-a.x,b.z-a.z)))
const maxRise=67*deg
const opacity=(mode)=>mode==='iso'?1:0
const eyeMode=(mode)=>mode==='eye'?1:0

// Compatibility path for V13.1 geometry until/without the motion patch.
// Reconstruct the interpolated centreline exactly from the immutable road,
// not from steps' visually quantized y. D is the graph's path distance.
function index(P,t,key='d'){
 let lo=0,hi=P.length-1
 while(hi-lo>1){const m=(lo+hi)>>>1;if(P[m][key]<=t)lo=m;else hi=m}
 return lo
}
function continuous(route,d){
 const s=cut(d,0,route.length)
 if(!route._roads?.length||!route.legs?.length)return route.at(s)
 const i=index(route.stops,s),l=route.legs[i],r=route._roads[i]
 if(!r||!l||!r.pts?.length)return route.at(s)
 const t=cut(s-l.d,0,r.length),dist=r.e.a===l.a?t:r.length-t
 const k=index(r.pts,dist),p=r.pts[k],q=r.pts[k+1]
 const k0=cut((dist-p.d)/max(.0001,q.d-p.d),0,1)
 return route.at(s).set(mix(p.x,q.x,k0),mix(p.y,q.y,k0),mix(p.z,q.z,k0))
}
export function cameraCentre(route,s,span=.96){
 if(route.glide)return route.glide(s,span)
 const d=cut(s,0,route.length),m=continuous(route,d)
 // Vertical low-pass only. On a switchback never draw a chord between
 // samples as an x/z camera path underfoot.
 m.y=(2*m.y+continuous(route,d-span).y+continuous(route,d+span).y)*.25
 return m
}
export function roadTangent(route,d,back=1.1,lead=5.7){
 const p=cameraCentre(route,d),a=cameraCentre(route,d-back),b=cameraCentre(route,d+.90)
 const rear=cameraCentre(route,d-3.5),front=cameraCentre(route,d+lead)
 const trailing=rads(rear,p,rads(a,b,0)),forward=rads(p,front,trailing)
 const local=rads(a,b,forward)
 const bend=abs(angleDiff(local,forward))
 const turnLook=.42*(1-ramp(bend,.52,1.56))
 const theta=turn(turn(local,forward,turnLook),trailing,.78*ramp(route.length-d,1.7,0))
 const near=grade(a,b),out=route.length-d<.25?grade(rear,p):grade(p,front)
 return {p,theta,slope:mix(near,out,(1-ramp(bend,.54,1.5))*.65),bend,front}
}

// Camera-to-target ray clearance. A local ridge may be higher than both
// endpoints. Margin is tapered at the anchor to avoid zoom spikes near a
// curb. Does not splice, straighten, or regrade the pedestrian path.
export function riseOverGround(ground,p,b,mid=.34){
 const dx=b.x-p.x,dz=b.z-p.z,w=hypot(dx,dz)
 const h=ground(b.x,b.z)
 let y=Number.isFinite(h)?max(b.y,h+1.36):b.y
 if(w<.42)return y
 const pivot=p.y+.94,n=cut(Math.ceil(w/.46),8,32)
 for(let i=1;i<n;i++){
   const t=i/n,x=p.x+t*dx,z=p.z+t*dz,q=ground(x,z)
   if(Number.isFinite(q))y=max(y,pivot+(q+mid*(.55+.45*t)-pivot)/t)
 }
 return y
}
function clearHeight(height,x,z,fallback){const h=height(x,z);return Number.isFinite(h)?h:fallback}
function optics(aspect,mode,zoom){
 // Give a wider vertical field on phones and slightly longer optics on very
 // wide displays, rather than cropping a chest-height camera after rotation.
 if(mode==='eye'){
   const v=cut(2*atan2(tan(46*deg),max(.43,aspect))/deg,58,83)
   return cut(2*atan2(tan(v*deg*.5),zoom)/deg,48,92)
 }
 if(mode==='iso')return 34
 return aspect<.78?55:53
}
function humanAim(slope,yaw,pitch){
 const oriented=slope*cos(yaw)*mix(.36,1,ramp(cos(yaw),-.25,.75))
 // On level ground an eye at 1.67 m looks past the next paving slab. An
 // uphill view follows the horizon of the climb before applying the user's
 // tilt, and a downhill view retains landscape above the steps.
 const tilt=oriented>=0?.038+.84*oriented:.036+.50*oriented
 return cut(tilt+pitch,-maxRise,maxRise)
}
export function trailShot({V,height,route,d,mode='follow',yaw=0,pitch=0,zoom=1,aspect=1.65,steer=null}){
 const iso=mode==='iso'
 const {p,theta,slope,bend}=roadTangent(route,d,1.31,mode==='eye'?7:5.7)
 const m=p.clone()
 if(steer){
   m.x+=cut(steer.x||0,-.85,.85);m.z+=cut(steer.z||0,-.85,.85)
 }
 const axis=(iso?PI*.78:theta)+yaw
 const u=V(sin(axis),0,cos(axis))
 const fov=optics(aspect,mode,zoom)
 let a,b,distance,half=0,lift=0
 if(mode==='eye'){
   b=m.clone()
   b.y=max(p.y+1.67,clearHeight(height,m.x,m.z,p.y)+1.46)
   const tilt=humanAim(slope,yaw,pitch)
   distance=8.0
   a=b.clone().addScaledVector(u,distance)
   a.y+=distance*tan(tilt)
 }else if(iso){
   // World-locked diagonal tactical camera until dragged: fixed azimuth through
   // bends (45° off the path is NOT recalculated at each step). Orthographic
   // scale keeps the traveller's height constant at screen centre.
   const down=cut(52*deg+pitch*.51,42*deg,64*deg)
   half=(aspect<.76?16.9:14.8)*zoom
   const reach=(aspect<.76?7.4:6.15)*zoom
   const away=half/tan(fov*deg*.5)
   const fwd=V(sin(theta),0,cos(theta))
   a=m.clone().addScaledVector(fwd,reach*.57)
   a.y=p.y+1.05+tan(cut(slope,-.72,.74))*reach*.31
   b=a.clone().addScaledVector(u,-cos(down)*away)
   b.y+=sin(down)*away
   lift=riseOverGround(height,p,b,.29)-b.y
   if(lift>0)b.y+=lift
   distance=a.distanceTo(b)
 }else{
   const nearby=10.65*zoom,reach=1.65+.67*ramp(zoom,1,1.9)
   const tiltedTail=ramp(-slope,.10,.75)
   const wide=aspect<.76?1.11:1
   const shoulder=(aspect<.76?.69:1.13)*zoom*(1-ramp(abs(yaw),.27,1.5))
   a=m.clone().addScaledVector(u,reach*(1-bend*.06))
   a.y=p.y+1.50+tan(cut(slope,-.65,.72))*reach*.39
   b=m.clone().addScaledVector(u,-nearby*wide*(1-.14*tiltedTail))
   b.x-=u.z*shoulder;b.z+=u.x*shoulder
   b.y=p.y+(2.65+2.88*tiltedTail+pitch*5.2)*zoom
   b.y=riseOverGround(height,p,b,.33)
   distance=a.distanceTo(b)
 }
 return {p,u,a,b,fov,half,distance,iso:opacity(mode),eye:eyeMode(mode),heading:axis,slope}
}

export function roamingRig({V,height,camera,ctrl,reduced=()=>false}){
 let pose=null,prevMode=null,iso=0,first=0,focusDist=0,orthoHalf=0,lookYaw=0,lookPitch=0,zoom=1,fov=0
 let oldDir=0,oldTilt=0,air=0,settle=0
 let lastPx=0,lastPy=0,lastPz=0,seen=false
 const gaze=V(),target=V(),eyePos=V(),previousPosition=V(),S=V()
 function reset(){pose=null;prevMode=null;seen=false;settle=0}
 function step({route,d,mode,yaw,pitch,range,dt,seek=false,steer,aspect}){
   const quiet=reduced(),snap=!pose||seek||quiet
   const changed=mode!==prevMode
   if(changed)settle=.47
   if(snap)settle=0
   else settle=max(0,settle-dt)
   // Input feeds desired absolute angles; damping once per display frame
   // (not per touch packet). Input wraps at 2π without rotating 359°.
   const w=snap?1:gain(dt,.064)
   lookYaw=turn(lookYaw,yaw,w);lookPitch=approach(lookPitch,pitch,w)
   zoom=exp(approach(log(zoom),log(range),snap?1:gain(dt,.092)))
   pose=trailShot({V,height,route,d,mode,yaw:lookYaw,pitch:lookPitch,zoom,aspect,steer})
   const at=pose.p,last=seen?hypot(at.x-lastPx,at.y-lastPy,at.z-lastPz):0
   lastPx=at.x;lastPy=at.y;lastPz=at.z;seen=true
   const switching=settle>.001
   const drift=snap?1:gain(dt,switching?.111:.076)
   focusDist=approach(focusDist,pose.distance,drift)
   orthoHalf=approach(orthoHalf,pose.half||max(1,pose.distance*tan(pose.fov*deg*.5)),drift)
   fov=approach(fov,pose.fov,drift,.001)
   iso=approach(iso,pose.iso,drift,.003);first=approach(first,pose.eye,drift,.017)
   if(snap){
       eyePos.copy(pose.b);target.copy(pose.a);air=pose.b.y
   }else{
       // Keep eye x/z attached through stairs and tight switchbacks after
       // the lens settles. Legs never drive the lens; vertical motion is
       // filtered separately from head direction.
       const p=pose.b,angleLag=gain(dt,switching?.107:mode==='eye'?.10:.095)
       if(mode==='eye'&&!switching){
         eyePos.x=p.x;eyePos.z=p.z
         air=approach(air,p.y,gain(dt,.085),.00012)
         eyePos.y=cut(air,p.y-.145,p.y+.165)
       }else{
         const k=max(drift,ramp(last,1,5)*.74)
         eyePos.lerp(p,k)
         eyePos.y=riseOverGround(height,at,eyePos,mode==='eye'?.18:.31)
         air=eyePos.y
       }
       gaze.copy(pose.a).sub(p)
       let dir=atan2(gaze.x,gaze.z),tilt=atan2(gaze.y,hypot(gaze.x,gaze.z))
       // In pure eye mode constrain target relative to the solved camera,
       // not the nominal eye. Remove shared-world wiggle from zoom/tilt.
       oldDir=turn(oldDir,dir,angleLag);oldTilt=turn(oldTilt,tilt,angleLag)
       const gx=cos(oldTilt)*focusDist
       gaze.set(sin(oldDir)*gx,sin(oldTilt)*focusDist,cos(oldDir)*gx)
       if(switching)target.lerp(pose.a,drift)
       else if(mode==='eye')target.copy(eyePos).add(gaze)
       else{
         // Small bends steer a steady chase via angle, not camera roll.
         S.copy(eyePos).add(gaze)
         S.lerp(pose.a,.60)
         target.lerp(S,gain(dt,.064))
       }
   }
   if(snap||switching){
      gaze.copy(target).sub(eyePos);oldDir=atan2(gaze.x,gaze.z);oldTilt=atan2(gaze.y,hypot(gaze.x,gaze.z))
   }
   // Avoid < one-pixel residual drift repeatedly forcing a new paint.
   if(previousPosition.distanceToSquared(eyePos)<.00000000001)eyePos.copy(previousPosition)
   previousPosition.copy(eyePos)
   camera.position.copy(eyePos);ctrl.target.copy(target);camera.lookAt(target)
   prevMode=mode
   pose.projection={fov,iso,first,distance:max(.45,focusDist),half:max(1,orthoHalf)}
   return pose
 }
 return {reset,step,get pose(){return pose}}
}

// Linear homogeneous blend. At the look target, both projections make an
// equally sized world feature the same size on screen. Inverse matrices are
// updated for labels, frusta and scene projections. Outside walking, normal
// Three.js perspective and cursor picking remain unmodified.
const maps=new WeakMap()
export function walkProjection({T,camera,p,dx=0,dy=0,w,h,near,far}){
 const using=p.iso>.0001
 camera.fov=p.fov;camera.near=near;camera.far=far
 camera.setViewOffset(w,h,dx,dy,w,h)
 if(!using)return
 const ob=p.half,ar=camera.aspect,rx=ob*ar,ox=2*dx*rx/w,oy=-2*dy*ob/h
 if(!maps.has(camera))maps.set(camera,new T.Matrix4())
 const ortho=maps.get(camera).makeOrthographic(-rx+ox,rx+ox,ob+oy,-ob+oy,near,far)
 const blend=p.iso,m=camera.projectionMatrix.elements,n=ortho.elements,d=p.distance
 for(let i=0;i<16;i++)m[i]=mix(m[i]/d,n[i],blend)
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

export function stabiliseOrbit(OrbitControls,camera,canvas,reduced=()=>false){
 class FrameOrbit extends OrbitControls {
    update(dt=null){
       if(this.defer&&dt===null)return false
       if(this.defer){this.enableDamping=!reduced();this.dampingFactor=gain(dt,.081)}
       return super.update(dt)
    }
    clearPending(){
       this._panOffset?.set(0,0,0)
       this._sphericalDelta?.set(0,0,0)
       this._scale=1;this._performCursorZoom=false
    }
 }
 const c=new FrameOrbit(camera,canvas)
 c.defer=true;c.rotateSpeed=.52;c.panSpeed=.88;c.zoomSpeed=.78
 c.enableDamping=!reduced()
 return c
}

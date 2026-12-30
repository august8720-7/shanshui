import {fitSilhouette} from './dot03-arrivals.js'
import {TrailFrame,openFrame,routeHeading} from './dot04-framing.js'
import {CanopyFrame} from './dot04-canopy-frame.js'
import * as T from 'three'
import {gateYaw} from './dot03-shoulder.js'
import {clamp,cos,sin,rad,ease,turn,smooth} from './math.js'

const neutral=-54*rad
const focusHeight=.72
const baseFov=14
const minSpan=5.7,maxSpan=37
export class Follow25{
 constructor(){
  this.span=20;this.liveSpan=20
  this.trail=new TrailFrame();this.clearance=new CanopyFrame();this.classic=false;this.freeVista=false
  this.mode='portrait';this.zoomWasSet=false
  this.target=new T.Vector3()
  this.ortho=new T.OrthographicCamera()
  this.projection='tele'
  this.orbitYaw=0;this.orbitGoal=0
  this.pitch=neutral;this.pitchGoal=neutral
  this.aim=new T.Vector3()
  this.bias=0;this.lead=0;this.shift=0;this.shiftGoal=0
  this.userOrbit=false
 }
 get yaw(){return this.lensYaw??this.orbitYaw}
 get offNorth(){return Math.abs(turn(0,this.orbitYaw))>.026||Math.abs(this.pitch-neutral)>.027}
 get inMotion(){return Math.abs(turn(this.orbitYaw,this.orbitGoal))>.0009||Math.abs(this.pitch-this.pitchGoal)>.0009||Math.abs(this.liveSpan-this.span)>.009||Math.abs(this.bias-this.lead)>.009||Math.abs(this.shift-this.shiftGoal)>.009}
 orbit(dx,dy){
  if(this.trail.active||Math.abs(this.clearance.pitch)>.0002){
   this.orbitGoal=this.orbitYaw=this.lensYaw??this.orbitYaw
   this.pitchGoal=this.pitch=this.lensPitch??this.pitch
   this.clearance.reset()
  }
  this.userOrbit=true;this.freeVista=false
  this.trail.cancel()
  this.mode='free'
  this.orbitGoal-=dx*.0053
  this.pitchGoal=clamp(this.pitchGoal+dy*.0043,-75*rad,-32.5*rad)
  this.lead=0
 }
 north(){
  if(this.visit?.wide&&this.span>maxSpan)this.span=21
  this.trail.cancel();this.freeVista=false;this.mode='north'
  this.visit=null;this.userOrbit=false;this.orbitGoal=0;this.pitchGoal=neutral;this.lead=0
 }
 gate(){
  this.visit=null;this.entry=true;this.userOrbit=false;this.mode='portrait';this.freeVista=false
  this.trail.reset();this.zoomWasSet=false
  this.span=this.classic?12.36:14.6;this.orbitGoal=gateYaw;this.pitchGoal=(this.classic?-42.35:-40.2)*rad
  this.lead=this.classic?3.78:4.6
 }
 releaseEntry(){
  if(!this.entry&&!this.visit)return
  if(this.visit?.wide&&this.span>maxSpan)this.span=21
  this.visit=null
  this.entry=false;this.lead=0
  if(!this.userOrbit)this.pitchGoal=neutral
 }
 zoom(delta){
  const hi=this.visit?.wide&&!this.visit.closing?this.visit.span:this.classic?maxSpan:61
  this.span=clamp(this.span*Math.exp(delta*.0014),minSpan,hi)
  if(!this.classic){this.trail.manualZoomed(this.span);this.zoomWasSet=true}
 }
 walkInto(){
  const v=this.visit
  if(!v?.wide||v.closing)return false
  v.closing=true
  this.span=Math.min(this.span,21)
  if(!this.userOrbit)this.pitchGoal=-48*rad
  return true
 }
 resetFraming(){
  this.trail.reset();this.clearance.reset();this.mode='portrait';this.freeVista=false;this.zoomWasSet=false
 }
 faceForward(yaw,r=null){
  if(this.classic)return
  this.releaseEntry();this.trail.point(yaw);this.trail.route=null
  this.trail.active=!!r
  this.userOrbit=false;this.zoomWasSet=false
  this.mode=r?'route':'forward'
  this.freeVista=!r
  this.span=r?30.8:28.5
  openFrame(this,yaw,{recall:true})
 }
 update(camera,world,p,floor,dt,snap=false,route=null,body=0,viewportHeight=720){
  const k=snap||!this.ready?1:1-Math.exp(-dt*6.2)
  this.target.x+=(p.x-this.target.x)*k
  this.target.y+=(floor+focusHeight-this.target.y)*k
  this.target.z+=(p.z-this.target.z)*k
  this.ready=true
  if(this.visit?.profile)fitSilhouette(this,camera.aspect)
  const managed=!this.classic&&!this.entry&&!this.visit
  const following=managed&&this.trail.update(this,route,body,camera.aspect,dt,snap)
  if(managed){
   if(following){this.mode='route';this.freeVista=false}
   else if(this.mode==='route'&&!route){
    // The player inherits the lens actually on screen, not the yaw of
    // an uncorrected route hidden behind it.
    this.orbitGoal=this.orbitYaw=this.lensYaw??this.orbitYaw
    // lensPitch already includes the last route canopy lift. Keep the
    // damped lift during takeover, but do not add it a second time.
    this.pitch=(this.lensPitch??this.pitch+this.clearance.pitch)-this.clearance.pitch
    this.mode='forward';this.freeVista=true
   }
   if(this.freeVista)openFrame(this,this.orbitGoal)
   else if(this.mode==='portrait'&&!this.userOrbit&&!route&&!this.zoomWasSet&&this.span<=21){
    this.mode='forward';this.freeVista=true;this.span=27.5
    openFrame(this,this.orbitGoal)
   }
  }
  // Travel in optical stops, not a fixed number of ground metres.
  // This matters on a long view of a tower when the player takes a step.
  const wide=this.visit?.wide||this.liveSpan>maxSpan+.1
  this.liveSpan=snap?this.span:wide?Math.exp(ease(Math.log(this.liveSpan),Math.log(this.span),4.81,dt)):ease(this.liveSpan,this.span,11,dt)
  this.shiftGoal=0
  if(this.visit){
   const d=Math.hypot(p.x-this.visit.x,p.z-this.visit.z)
   if(d>.27&&this.visit.wide)this.walkInto()
   const portrait=Math.max(1,.81/camera.aspect)
   const factor=this.visit.closing?smooth(21,this.visit.span,this.liveSpan):1.
   this.lead=this.userOrbit?0:Math.min(this.visit.lead,this.liveSpan*.298)*portrait*factor*(1-smooth(.42,7.5,d))
   if(!this.userOrbit&&this.visit.cross&&d<=7.52){
    const scale=smooth(21,this.visit.span,this.liveSpan)
    this.shiftGoal=this.visit.cross*scale*(1-smooth(.42,7.5,d))
   }
   if(d>7.52)this.releaseEntry()
  }
  if(this.entry){
   const d=Math.hypot(p.x+1079.15,p.z-1872.9)
   const portrait=Math.max(1,.87/camera.aspect)
   this.lead=this.userOrbit?0:Math.min(this.classic?3.78:4.47,this.liveSpan*.308)*portrait*(1-smooth(.23,7.8,d))
   if(d>7.85)this.releaseEntry()
  }
  const damping=snap?1:1-Math.exp(-dt*(following?10.8:16.5))
  this.orbitYaw+=turn(this.orbitYaw,this.orbitGoal)*damping
  this.pitch+=(this.pitchGoal-this.pitch)*damping
  if(Math.abs(turn(this.orbitYaw,this.orbitGoal))<.00018)this.orbitYaw=this.orbitGoal
  if(Math.abs(this.pitchGoal-this.pitch)<.00018)this.pitch=this.pitchGoal
  let heading=this.orbitYaw,pitch=this.pitch
  // The bottom controls take up real pixels, not a fixed fraction of
  // the frame. Preserve a view of the feet on short portrait displays.
  if(following&&camera.aspect<.93&&viewportHeight<680){
   this.lead*=.34+.66*smooth(440,666,viewportHeight)
  }
  this.bias=snap?this.lead:ease(this.bias,this.lead,wide?8.63:4.73,dt)
  // A large zoom must not outrun the look-ahead easing and lose the feet.
  this.bias=Math.min(this.bias,this.liveSpan*.316*Math.max(1,.87/camera.aspect))
  const q=this.aim.copy(this.target),aspect=camera.aspect
  const broad=managed&&(following||this.freeVista||this.mode==='free'||this.mode==='north')
  const height=this.liveSpan*Math.max(1,(broad?.64:.9)/aspect)
  // For a single hilltop portrait the tower and the walker bracket the
  // vertical centre line. Apply the move on the film plane only; neither
  // anchor nor camera leaves the original boom path. These limits keep
  // both the feet and their picking ray in view during takeover.
  const edge=height*aspect*.303
  this.shift=clamp(snap?this.shiftGoal:ease(this.shift,this.shiftGoal,wide?14.6:9.43,dt),-edge,edge)
  if(Math.abs(this.shift)<.00001)this.shift=0
  const desired=height/(2*Math.tan(baseFov*rad*.5))
  // Measure from the walker, not the point on the ground several metres
  // ahead. At a hilltop the latter can be inside the slope. Cutting the
  // arm there could put the visitor *behind* the lens on portrait screens.
  // Preserve telephoto scale and lift the camera over the rear skyline.
  const dist=desired
  const see=following?'route':this.freeVista&&managed?'free':''
  const guard=this.clearance.tick(world,p,floor,heading,pitch,dist,this.bias,dt,snap,see,()=>{
   if(!route)return null
   const pace=(route.pace??route.model.speed??1.66)*(route.factor||1)
   const future=Math.min(route.model.length,route.d+clamp(1.74+.505*pace,2.36,8.8))
   if(future-route.d<.78)return null
   const q=route.model.at(future)
   return {x:q.x,z:q.z,floor:world.floor(q.x,q.z),yaw:routeHeading(route.model,future,heading).yaw}
  })
  heading+=guard.yaw;pitch+=guard.pitch
  this.lensYaw=heading
  q.x+=sin(heading)*this.bias;q.z-=cos(heading)*this.bias
  const back=dist*cos(pitch)-this.bias
  let grade=0
  for(let d=1.1;d<back+1.6;d+=d<13?1:2.3){
   const g=world.ground(this.target.x-sin(heading)*d,this.target.z+cos(heading)*d)
   grade=Math.max(grade,(g-this.target.y+.32)/(d+.09))
  }
  const rise=Math.min(79*rad,Math.atan(grade)+.018)
  const decay=snap?0:Math.exp(-dt*5.8)
  this.lift=Math.max(rise,(this.lift||0)*decay+rise*(1-decay))
  pitch=Math.min(pitch,-this.lift)
  this.lensPitch=pitch
  camera.position.set(q.x-sin(heading)*cos(pitch)*dist,q.y-sin(pitch)*dist,q.z+cos(heading)*cos(pitch)*dist)
  camera.rotation.set(pitch,-heading,0,'YXZ')
  camera.userData.followDistance=dist;camera.userData.followAnchor=this.target;camera.userData.frameMode=this.mode
  camera.userData.canopy=[guard.goal.base||0,guard.goal.score||0,guard.yaw,guard.pitch]
  camera.near=Math.max(.18,dist*.155);camera.far=12500
  camera.fov=2*Math.atan(height/(2*dist))/rad
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  this.covered=false
  if(see&&world.passage?.near(p.x,p.z,7.3)){
   const x=camera.position.x-p.x,y=camera.position.y-floor-1.16,z=camera.position.z-p.z
   const d=Math.hypot(x,y,z),l=Math.min(d,12)
   if(d>.9){
    const hit=world.passage.firstScreen(p.x,floor+1.16,p.z,x/d,y/d,z/d,l)
    this.covered=hit>.4&&hit<l-.045
   }
  }
  if(this.shift){
   camera.projectionMatrix.elements[8]+=2*this.shift/(height*aspect)
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  if(this.projection==='ortho'){
   const o=this.ortho
   o.left=-height*aspect*.5+this.shift;o.right=height*aspect*.5+this.shift;o.bottom=-height*.5;o.top=-o.bottom
   o.userData.followDistance=dist;o.userData.followAnchor=this.target;o.userData.frameMode=this.mode
   o.userData.canopy=camera.userData.canopy
   o.near=camera.near;o.far=dist+400
   o.position.copy(camera.position);o.quaternion.copy(camera.quaternion)
   o.updateProjectionMatrix();o.updateMatrixWorld()
   return o
  }
  return camera
 }
}

// Draw the silhouette only where scene geometry is in front of the player.
// This never hides the actual roof, tree or hand-authored scenery.
export function playerVisibility(root,scene){
 // The depth offset is in metres, not a fixed number of z-buffer units. Without
 // it, the back of a hand would count as an obstruction by the same body.
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthFunc:T.GreaterDepth,side:T.DoubleSide,
  vertexShader:`varying vec3 vn;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);
    vn=normalMatrix*normal;
    p.z+=.72;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec3 vn;
   void main(){float rim=1.-abs(normalize(vn).z);
    gl_FragColor=vec4(mix(vec3(.95,.67,.25),vec3(1.,.96,.8),rim*rim),.62);}`})

 const group=new T.Group(),pairs=[]
 group.name='人物遮挡轮廓';group.visible=false
 root.traverse(src=>{
  if(!src.isMesh)return
  const ghost=new T.Mesh(src.geometry,mat);ghost.matrixAutoUpdate=false
  ghost.renderOrder=9
  // The renderer uses a separate shader/depth path for ordinary scenery.
  ghost.castShadow=false;ghost.receiveShadow=false
  pairs.push([src,ghost]);group.add(ghost)
 })
 const fade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec2 v;
 void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec2 v;
 void main(){float r=length(v-.5)*2.;gl_FragColor=vec4(.10,.13,.105,.37*(1.-smoothstep(.10,1.,r)));}
 `})
 const contact=new T.Mesh(new T.PlaneGeometry(.66,.75),fade)
 contact.rotation.x=-Math.PI*.5;contact.renderOrder=2
 contact.visible=false
 scene.add(group,contact)
 return (visible,p,y)=>{
  group.visible=contact.visible=visible
  if(!visible)return
  root.updateMatrixWorld(true)
  for(const [src,ghost] of pairs){ghost.geometry=src.geometry;ghost.matrix.copy(src.matrixWorld);ghost.matrixWorldNeedsUpdate=true}
  contact.position.set(p.x,y+.016,p.z)
 }
}

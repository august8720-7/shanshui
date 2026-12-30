import {hemJoint} from './dot03-seam.js'
import {shoeLevel} from './dot03-landings.js'
import {restPose,stance,counterRoll} from './dot03-pause.js'
import * as T from 'three'
import {garment} from './dot03-tailor.js'
import {clamp,cos,sin,turn,smooth} from './math.js'
// The original gait solver remains responsible for the stride in metres.
// This second solve plants each foot on its own support (the WALK layer,
// surveyed paving, bridge crown, etc), rather than a single planar guess.
const femur=.421,tibia=.411,sideGap=.091
// Lower envelope of the gum sole and the five heel/tread insets, in shoe
// coordinates. Sample its projected height against the two local gradients.
const soleSamples=[[-.056,-.181],[-.061,-.155],[-.063,-.147],[-.063,.049],[-.061,.053],[-.056,.079]]
const sum=(f,k)=>femur*cos(f)+tibia*cos(f+k)
const reach=(f,k)=>femur*sin(f)+tibia*sin(f+k)
function stepSupport(curve,side,grade,ground,foot){
 const {thigh:a,knee:b,ankle:c}=curve
 const centre=reach(a,b),f=centre+foot.forward,rest=curve.hip-sum(a,b)
 const tilt=a+b+c-Math.atan(grade)
 if(!ground)return {f,rest,pitch:a+b+c}
 const {w,p,floor,heading}=ground,sa=sin(heading),ca=cos(heading)
 const at=t=>{
  const along=f+(t-f)*cos(foot.turn),cross=side*sideGap+foot.across-(t-f)*sin(foot.turn)
  const x=p.x+ca*cross+sa*along,z=p.z+sa*cross-ca*along
  const d=shoeLevel(w,x,z,w.floor(x,z))-floor
  // Do not pin a planted shoe to the bottom of the water or the roof of
  // a second floor at a crossing. The body may overhang the path edge.
  return Math.abs(d)<.268?d:grade*t
 }
 const heel=at(f-.076),arch=at(f),toe=at(f+.181)
 const slope=clamp((toe-heel)/.257,-.39,.39)
 const pitch=tilt+Math.atan(slope)
 const lift=Math.max(0,rest-grade*centre-.061-Math.max(0,-sin(tilt))*.17-Math.max(0,sin(tilt))*.07)
 let sole=-Infinity
 const ct=cos(pitch),st=sin(pitch)
 for(const [y,z] of soleSamples){
  const front=-(z*ct+y*st)
  const plane=front<0?arch+(arch-heel)*front/.076:arch+(toe-arch)*front/.181
  sole=Math.max(sole,plane-(y*ct-z*st))
 }
 return {f,rest:sole+lift,pitch}
}
export function plantFoot(target,hip){
 const {f,rest,pitch}=target
 const r=clamp(Math.hypot(f,hip-rest),.02,femur+tibia-.00002)
 const knee=-Math.acos(clamp((r*r-femur*femur-tibia*tibia)/(2*femur*tibia),-1,1))
 const thigh=Math.atan2(f,hip-rest)+Math.acos(clamp((r*r+femur*femur-tibia*tibia)/(2*r*femur),-1,1))
 return {knee,thigh,ankle:pitch-knee-thigh}
}
export function traveller(mats,solver){
 const root=new T.Group(),legs=[],arms=[]
 root.name='西湖旅人'
 const piece=(id,side=1,cloth=false)=>{
  const g=garment(id,'summer',side)
  if(cloth)g.userData.outfit={part:'traveller',piece:id,side}
  const mesh=new T.Mesh(g,mats.traveller||mats.plain)
  mesh.name='旅人 · '+id
  // The moving shadow is evaluated directly on the affected surfaces;
  // do not bake it into the static shadow map twice.
  const joint=new T.Group();joint.name=id;joint.add(mesh)
  return joint
 }
 const torso=piece('chest',1,true),head=piece('face')
 torso.add(head);head.position.set(0,.593,-.002)
 root.add(torso)
 for(const side of [-1,1]){
  const leg=piece('leg',side),shin=piece('shin',side),shoe=piece('shoe',side)
  root.add(leg);leg.add(shin);shin.add(shoe)
  leg.position.set(side*sideGap,.895,0);shin.position.y=-femur;shoe.position.y=-tibia
  legs.push({side,leg,shin,shoe,joint:hemJoint(leg,torso)})
  const upper=piece('arm',side,true),forearm=piece('hand',side,true)
  torso.add(upper);upper.add(forearm)
  upper.position.set(.194*side,.466,.001)
  forearm.position.y=-.31
  arms.push({upper,forearm,side})
 }
 const samples=[{},{}]
 function pose(phase,strength=0,run=0,slope=0,ground=null){
  let hip=Infinity
  const breath=ground?.breath||0,soft=restPose(breath,strength)
  const right=soft.hipX
  for(let i=0;i<2;i++){
   const q=solver(phase,strength,run,legs[i].side,slope)
   const foot=stance(soft,legs[i].side),target=stepSupport(q,legs[i].side,slope,ground,foot)
   const dx=foot.across-right
   hip=Math.min(hip,q.hip-soft.drop,target.rest-foot.shift+Math.sqrt(Math.max(0,(femur+tibia-.00004)**2-target.f**2-dx*dx)))
   samples[i]={...target,dx,foot}
  }
  for(let i=0;i<2;i++){
   const {leg,shin,shoe,side}=legs[i],target=samples[i]
   const drop=hip+target.foot.shift-target.rest,roll=Math.atan2(target.dx,drop)
   const state=plantFoot(target,target.rest+Math.hypot(drop,target.dx))
   leg.position.set(side*sideGap+right,hip+target.foot.shift,0)
   leg.rotation.set(state.thigh,0,roll,'ZXY');shin.rotation.x=state.knee
   counterRoll(shoe,roll,target.foot.turn,state)
  }
  const step=phase+.15*run-.17,gait=cos(step)*strength,weight=sin(step)*strength
  const idle=1-strength,inhale=sin(breath)*idle
  const glance=ground?clamp(turn(ground.heading,ground.look),-.62,.62):0
  torso.position.set(right+.009*weight,hip+.004*inhale,0)
  torso.rotation.set(-.009-(.046+.104*run)*strength+.004*inhale,-.091*soft.idle+.087*gait+.017*idle*sin(.57*breath),soft.lean-.031*weight-.009*idle*sin(.62*breath),'YXZ')
  torso.updateMatrix()
  for(const limb of legs)limb.joint()
  // Stabilise the gaze against the shoulder swing. Look slightly at the
  // chosen direction when the body is halfway through a turn.
  head.rotation.set(.045+.061*strength+.007*inhale+.011*sin(phase*2)*strength-.065*soft.hand*soft.idle,-.44*glance-.061*gait+soft.neck,.013*weight-.54*soft.lean)
  for(const {upper,forearm,side} of arms){
   const reach=side<0?soft.arm:soft.idle*.067*soft.hand
   upper.rotation.set(-.147-side*gait*(.424+.205*run)+.016*inhale+side*soft.arm*.395,side*(.064-.11*soft.idle),side*(.108+.033*strength+.011*inhale+.041*soft.idle))
   forearm.rotation.set(.396+strength*(.135+.54*run)+.049*side*weight+.024*inhale+1.76*reach-.086*soft.idle,side*(.144*soft.idle-.11),side*(-.073+.032*run-.028*soft.idle))
  }
 }
 pose(0)
 return {root,torso,head,legs,arms,pose,samples,custom:true}
}


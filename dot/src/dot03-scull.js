// Dot03 • one travelling oarlock, two independent shoulders. The tiller
// and skin are separate, so modifying the boat does not regenerate people.
import * as T from 'three'
import {closePalm,dressRower,fitToBoard} from './dot03-riverfolk.js'
import {Model,place,lerpPt} from './mesh.js'
import {sin,cos,clamp,mix} from './math.js'
const A=[-.578,.727,-.868],B=[1.468,-1.435,2.589]
const base=[.622,1.016,2.887],grips=[.027,.099]
const axis=new T.Vector3(0,-1,0)
const palm=new T.Vector3(0,-.28,-.009),V=new T.Vector3()
const norm=palm.clone().normalize()
const p3=new T.Vector3(),p4=new T.Vector3(),guide=new T.Vector3(),dir=new T.Vector3(),perp=new T.Vector3()
const toLocal=new T.Quaternion()
const first=.31,second=palm.length()
export function makeScull(mats,occupied=true){
 const m=new Model(),wood=m.mat('beam'),w=m.solid
 const at=t=>lerpPt(A,B,t)
 // The scalar parameter is also used by both hand effectors.
 wood.tube(at(.157),at(.841),.042,.039,0xb78859,10,true)
 wood.tube(at(.0),at(.132),.023,.026,0xd4a874,10,true)
 wood.tube(at(.132),at(.157),.026,.042,0xb78859,10,true)
 for(const u of [.006,.044,.078,.119,.283,.36,.716,.748]){
  const ink=u<.2?0x675741:u<.6?0xba904d:0x453325
  const band=u<.2?.0265:.043
  w.tube(at(u),at(u+.0053),band,band,ink,10,true)
 }
 const vector=new T.Vector3().fromArray(B).sub(V.fromArray(A)).normalize()
 const hands=occupied?grips.map((t,i)=>closePalm(w,vector,new T.Vector3().fromArray(at(t)),i?1:-1).toArray()):[]
 const r=new T.Vector3(-vector.z,0,vector.x).normalize()
 const n=new T.Vector3().crossVectors(r,vector).normalize()
 let prev
 for(const [d,width,belly] of [[.735,.045,.031],[.78,.116,.042],[.865,.175,.042],[.952,.154,.028],[.999,.119,.016],[1.017,.087,.009]]){
  const p=at(d)
  const circ=[[1,0],[.61,.43],[0,1],[-.61,.46],[-1,0],[-.65,-.43],[0,-1],[.63,-.43]]
  const group=circ.map(([s,t])=>new T.Vector3().fromArray(p).addScaledVector(r,width*s).addScaledVector(n,belly*t).toArray())
  if(prev)for(let j=0;j<8;j++){
   const k=(j+1)%8
   wood.quad(prev[j],prev[k],group[k],group[j],j%4===1?0xb59168:0x976642,width*.7,d-.68)
  }
  prev=group
 }
 for(let i=1;i<7;i++)w.tri(prev[0],prev[i],prev[i+1],0x61402a)
 const root=place(m.build(mats,'长橹'),...base)
 root.userData.hands=hands
 return root
}
export function markRower(pilot){
 dressRower(pilot)
 pilot.root.name='艄公'
 pilot.root.position.set(.17,.557,2.411)
 pilot.root.rotation.y=-.062
 for(const {side,upper} of pilot.arms)upper.name=side<0?'左臂':'右臂'
 for(const {side,leg} of pilot.legs)leg.name=side<0?'左腿':'右腿'
}
function makeArm(rower,side){
 const upper=rower.getObjectByName(side<0?'左臂':'右臂')
 const forearm=upper.getObjectByName('手')
 return {side,upper,forearm,local:new T.Vector3(side*.195,1.362,0),target:new T.Vector3().fromArray(lerpPt(A,B,grips[side<0?0:1])),goal:new T.Vector3(),limit:0}
}
function reachArm(k,torso,paddle,rower){
 const {side,upper,forearm,target,goal,local}=k
 upper.position.copy(local).applyQuaternion(torso.quaternion).add(torso.position)
 goal.copy(target).applyQuaternion(paddle.quaternion).add(paddle.position)
 goal.sub(rower.position).applyQuaternion(toLocal).divide(rower.scale)
 dir.subVectors(goal,upper.position)
 const d=dir.length(),length=clamp(d,.041,first+second-.0001)
 k.limit=Math.abs(length-d)
 dir.multiplyScalar(1/Math.max(.00001,d))
 const chord=(first*first-second*second+length*length)/(2*length)
 const height=Math.sqrt(Math.max(0,first*first-chord*chord))
 // Keep elbows out of the body on both sides, with slight rearward pull.
 guide.set(side*.82,-.77,.36)
 perp.copy(guide).addScaledVector(dir,-guide.dot(dir)).normalize()
 const upperAxis=p3.copy(dir).multiplyScalar(chord).addScaledVector(perp,height)
 const lowerAxis=p4.copy(dir).multiplyScalar(length).sub(upperAxis)
 upper.quaternion.setFromUnitVectors(axis,upperAxis.normalize())
 forearm.quaternion.setFromUnitVectors(norm,lowerAxis.normalize())
 forearm.quaternion.premultiply(toLocal.copy(upper.quaternion).invert())
 toLocal.copy(rower.quaternion).invert()
}
export function scullRig(root){
 const rower=root.getObjectByName('艄公'),paddle=root.getObjectByName('长橹')
 if(!rower||!paddle)return null
 const torso=rower.getObjectByName('衣装')
 const arms=[makeArm(rower,-1),makeArm(rower,1)]
 const legs=[-1,1].map(side=>{
  const leg=rower.getObjectByName(side<0?'左腿':'右腿')
  const shin=leg.getObjectByName('小腿'),shoe=shin.getObjectByName('鞋')
  return {leg,shin,side,shoe}
 })
 return {rower,paddle,torso,arms,legs,animate(phase,stroke=1){
  const a=.224*sin(phase)*stroke,b=.057*cos(phase)*stroke
  paddle.rotation.set(-b,a,b*.41,'YXZ')
  const lean=-.043-.024*sin(phase+.31)*stroke
  torso.position.set(.006*sin(phase)*stroke,-.008+.006*cos(phase*2),.001)
  torso.rotation.set(lean,.083*sin(phase-.2)*stroke,.018*cos(phase)*stroke,'YXZ')
  toLocal.copy(rower.quaternion).invert()
  for(const k of arms)reachArm(k,torso,paddle,rower)
  for(const bone of legs){
   const {leg,shin,side}=bone
   const bend=side<0?.159:.234
   leg.rotation.set(.14+.091*side+cos(phase)*.009,-side*.058,side*.131)
   shin.rotation.x=-bend
   fitToBoard(rower,bone)
  }
 }}
}
export function oarlock(m){
 const w=m.mat('beam'),brass=m.mat('gold')
 const v=[base[0],.647,base[2]]
 w.tube(v,base,.056,.041,0xa37a49,9,true)
 for(const t of [.14,.74,.92]){
  const p=lerpPt(v,base,t)
  brass.tube(p,lerpPt(v,base,t+.06),.054,.054,0xd09a59,8,true)
 }
 for(const sign of [-1,1]){
  brass.tube([base[0],.959,base[2]],[base[0]+.084*sign,1.071,base[2]-.023*sign],.017,.012,0xb47d3a,7,true)
 }
 // Sloping wooden standing block follows the existing trunk of the skiff.
 const c=u=>mix(.494,.615,u)
 for(let i=0;i<4;i++){
  const z0=2.078+.16*i,z1=z0+.152,y0=c(i/4),y1=c((i+1)/4)
  w.quad([-.252,y0,z0],[.537,y0,z0],[.537,y1,z1],[-.252,y1,z1],0x9a693b,.48,.14)
 }
}

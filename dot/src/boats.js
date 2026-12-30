import {awning,upholstery,teaBoard} from './dot03-loom.js'
import {outfitBoat,dressing} from './dot03-ferry.js'
import {makeScull,markRower,scullRig} from './dot03-scull.js'
import * as T from 'three'
import {Model,place,add,lerpPt} from './mesh.js'
import {TAU,PI,rad,clamp,shade,hypot,min,max,mix,rng,cos,sin,bearing,atan2} from './math.js'
import {visitor} from './visitors.js'
import {gable} from './city.js'
import {beamBetween} from './landscape.js'
function hull(m,length,width,freeboard,large=false){
 const timber=m.mat('beam'),wood=m.mat('wood'),s=m.solid,n=large?22:26,L=length*.5
 let left,right,bow,stern
 function pt(u,side,v){
  const curve=large?Math.pow(Math.abs(u),5):Math.abs(u)**2.22
  const beam=(1-curve*(large?.47:.805))*width*.5
  const rise=curve*freeboard*(large?.43:.92)
  return [side*beam*(.74+.26*v),mix(-freeboard*.66,freeboard,v)+rise*(.57+.43*v),L*u]
 }
 for(let j=0;j<n;j++){
  const a=j/n*2-1,b=(j+1)/n*2-1
  for(let side of [-1,1]){
   for(let v=0;v<4;v++){
    const p=pt(a,side,v/4),q=pt(b,side,v/4),r=pt(b,side,(v+1)/4),d=pt(a,side,(v+1)/4)
    timber.quad(p,q,r,d,v===0?0x332722:large?0x693f27:0x704128,length/n/2.17,freeboard*.23,null,j*length/n/2.17,v*.25)
    if(v===3||v===2)s.tube(r,d,v===3?freeboard*.089:freeboard*.042,v===3?freeboard*.089:freeboard*.042,v===3?0xb57538:0xd4a667,6)
   }
  }
  const A=pt(a,-1,.89),B=pt(a,1,.89),C=pt(b,1,.89),D=pt(b,-1,.89)
  wood.quad(A,B,C,D,large?0xb0845b:0xefbd89,width/1.6,length/n/2.39,[0,1,0],0,j*length/n/2.39)
  if(j===0||j===n-1){
   const u=j===0?a:b
   s.quad(pt(u,-1,0),pt(u,1,0),pt(u,1,1),pt(u,-1,1),0x45271a)
   timber.tube(pt(u,-1,1),pt(u,1,1),freeboard*.102,freeboard*.102,0xc18748,7,true)
  }
 }
}
function lifesaver(m,x,y,z,r){
 const b=m.solid
 for(let i=0;i<16;i++){
  const pt=a=>[x,y+r*cos(a),z+r*sin(a)]
  b.tube(pt(i/16*TAU),pt((i+1)/16*TAU),r*.23,r*.23,(i+1)%4===0?0xfff1da:0xc94517,6)
 }
}
// Traditional paddle boat with a scalloped fabric awning. Local forward is -Z.
export function skiff(mats,style=0,passenger=false,occupied=true,kit=null){
 const root=new T.Group();root.name=passenger?'可操控 · 摇橹船':'摇橹船'
 const m=new Model(),s=m.solid,wood=m.mat('beam'),gold=m.mat('gold')
 const col=[0xe7c68a,0xd8783e,0xbb9b62,0x608b84][style%4]
 hull(m,7.7,1.96,.48)
 for(const side of [-1,1]){
  s.box(side*.658,.52,.224,.44,.368,2.83,0x60341e)
  if(kit)upholstery(m,style,side)
  else{
   s.box(side*.638,.756,.224,.456,.098,2.885,0x963727)
   s.box(side*.822,.917,.22,.103,.426,2.74,0x8b3923)
  }
  wood.box(side*.855,1.19,.224,.086,.084,2.81,0xd78d4f)
  for(let j=0;j<8;j++)s.post(side*.85,.77,-1.045+j*.365,.034,.422,0x99572d)
  for(let z of [-1.18,1.58]){
   const x=side*.793
   s.post(x,.45,z,.048,1.685,0x69371f,.041,8)
   gold.post(x,1.82,z,.058,.115,0xe1aa59,.058)
   const u=[x,1.733,z]
   wood.tube(u,[x,2.024,z-Math.sign(z)*.346],.034,.039,0xc08b54,6)
   wood.tube(u,[x-side*.366,2.034,z],.034,.039,0xc08b54,6)
  }
  wood.box(side*.862,2.06,.17,.117,.12,3.42,0x9b6d3e,0,1)
  s.post(side*.328,.6,-3.04,.047,.211,0x583629)
  s.tube([side*.354,.72,-3.23],[side*.262,.864,-3.72],.044,.036,0xb7884b,7)
  const glow=m.mat('lantern')
  for(let q of [-1.41,1.8]){
   glow.orb(side*.818,1.878,q,.107,.142,.107,0xe16726,10,6)
   gold.post(side*.818,1.646,q,.016,.123,0xdcb25e)
  }
 }
 // Canvas over transverse hoops.
 if(kit)awning(m,style,passenger)
 else{
  const beam=x=>2.478-.351*x*x
  for(let j=0;j<16;j++){
   const x=j/8-1,d=x+.125,y=beam(x),Y=beam(d)
   const a=[x,y,-1.546],b=[d,Y,-1.546],c=[d,Y,1.962],v=[x,y,1.962]
   s.quad(a,b,c,v,shade(col,.972+j%2*.045))
   gold.tube(a,b,.024,.024,0xe6be6f,5)
   gold.tube(v,c,.022,.022,0xe6be6f,5)
   for(const z of [-1.54,1.965]){
    const low=(front)=>front&&z<0?2.082:2.053
    s.quad([x,y,z],[d,Y,z],[d,low(passenger),z],[x,low(passenger),z],shade(col,.956))
    const p=[x,low(passenger),z],q=[d,low(passenger),z],middle=[x+.0625,low(passenger)-.038,z]
    s.tri(q,p,middle,col)
   }
  }
  for(let side of [-1,1]){
   for(let j=0;j<14;j++){
    const x=side*.999,z=-1.546+j*.251
    s.quad([x,2.129,z],[x,2.129,z+.251],[x,2.017,z+.251],[x,2.017,z],shade(col,.9))
    s.tri([x,2.018,z],[x,2.018,z+.251],[x,1.948,z+.125],col)
   }
  }
 }
 // Table, teapot, seats and mooring rope.
 s.box(0,.63,.1,.104,.45,.175,0x502d1c)
 if(kit)teaBoard(m)
 else wood.box(0,.893,.1,.642,.068,.94,0xc99158)
 s.orb(0,.998,.14,.106,.084,.106,0x68432b,9,6)
 s.post(0,1.06,.14,.057,.048,0x724627)
 for(let q=0;q<3;q++)s.post(-.143,.925,q*.136-.118,.042,.083,kit?0xc1d3c1:0xfcf2d6,.048)
 for(let j=0;j<5;j++){
  const rr=.218-j*.022
  for(let i=0;i<14;i++){
   const point=a=>[rr*cos(a),.653+.014*j,-2.744+rr*sin(a)]
   s.tube(point(i*TAU/14),point((i+1)*TAU/14),.015,.016,0xd2b582,4)
  }
 }
 lifesaver(m,.919,1.032,.772,.224);lifesaver(m,-.919,1.032,.772,.224)
 root.add(m.build(mats,'船身与篷'))
 const oar=new Model()
 oar.mat('beam').tube([-.62,.87,-.981],[.76,-.806,2.07],.051,.045,0xac8157,9,true)
 oar.mat('beam').tube([.527,-.519,1.54],[.949,-1.07,2.51],.086,.119,0x9d753f,5,true)
 const paddle=kit?makeScull(mats,occupied):place(oar.build(mats,'长橹'),.712,.718,2.78)
 root.add(paddle)
 let pilot
 if(occupied){
  pilot=visitor(mats,2,{rower:true,scale:.975})
  pilot.root.position.set(.214,.586,2.583);pilot.root.rotation.y=-.16
  if(kit)markRower(pilot)
  root.add(pilot.root)
  if(!passenger){
   for(let j=0;j<2;j++){
    const seat=visitor(mats,(style+1+j*3)%6,{seat:true,scale:.91})
    seat.root.position.set(j?.61:-.61,.053,j?.3:-.12)
    seat.root.rotation.y=j?1.49:-1.42
    root.add(seat.root)
   }
  }
 }
 const rig=kit&&scullRig(root)
 if(kit)root.add(kit(mats,style,false))
 return {root,paddle,pilot,rig,animate(t,amount=1){
  if(rig){rig.animate(t*1.79,amount);return}
  const q=t*1.79
  paddle.rotation.y=.37*sin(q)*amount
  paddle.rotation.x=-.089*cos(q)*amount
  paddle.rotation.z=.054*cos(q)*amount
  pilot?.pose(q)
 }}
}
export function barge(mats,style=0,kit=null){
 const m=new Model(),s=m.solid,glass=m.mat('window'),gold=m.mat('gold')
 const primary=style?0x196458:0x973c21
 hull(m,19.21,4.94,.923,true)
 for(let level=0;level<2;level++){
  const y=.782+level*2.72,w=level?2.89:3.42,len=level?10.15:13.31
  s.box(0,y,.021,w+.64,.17,len+.76,0x552a19)
  for(let side of [-1,1]){
   const x=side*w*.5
   glass.quad([x,y+.25,-len/2],[x,y+.25,len/2],[x,y+2.1,len/2],[x,y+2.1,-len/2],primary,8,1)
   for(let j=0;j<9;j++){
    const z=(j/8-.5)*len
    s.post(x,y,z,.09,2.5,primary,.095,6)
    gold.post(x,y+2.1,z,.114,.12,0xeaad4f)
    if(j%2===0)m.mat('lantern').orb(x*1.1,y+1.956,z,.132,.22,.132,0xe56821,7,4)
   }
   for(let j=0;j<18;j++){
    const z=(j/17-.5)*(len+1.24)
    s.post(x+side*.44,y,z,.045,.92,primary,.042,5,false)
   }
   gold.box(x+side*.44,y+.881,0,.116,.09,len+1.24,0xd79c54)
   s.box(x+side*.44,y+.28,0,.062,.08,len+1.24,primary)
   const z=side*len/2
   glass.quad([-w/2,y+.22,z],[w/2,y+.22,z],[w/2,y+2.18,z],[-w/2,y+2.18,z],primary,4,1)
  }
  s.box(0,y+2.235,0,w+.12,.314,len+.22,primary)
  gold.box(0,y+2.37,0,w+.54,.156,len+.65,0xe5ae61)
  gable(m,0,y+2.37,0,len+1.886,w+1.56,level?1.39:.735,PI/2,true,true,0x445b5e)
 }
 for(let side of [-1,1]){
  lifesaver(m,side*2.2,1.49,-4.39,.318)
  lifesaver(m,side*2.2,1.49,4.39,.318)
 }
 s.post(0,6.59,0,.056,1.354,0xaa8749)
 s.orb(0,7.97,0,.119,.18,.119,0xc49846)
 const ship=m.build(mats,'西湖画舫')
 if(kit)ship.add(kit(mats,style,true))
 return ship
}
function wakeMesh(R){
 const geo=new T.PlaneGeometry(4.9,8,1,1)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{time:R.uniforms.clockTime,waves:R.uniforms.waveMap,amount:{value:0}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform float time,amount;uniform sampler2D waves;
  void main(){
   float p=1.-vUv.y;
   float t=texture2D(waves,vec2(vUv.x*1.87,p-time*.26)).x;
   float a=abs(vUv.x-.5)*2.;
   float foam=.35*exp(-abs(a-p*.58-.25+t*.084)*26.)+.11*exp(-a*6.);
   gl_FragColor=vec4(vec3(.86,.946,.93),amount*foam*vUv.y*(.5+1.1*t));
  }`
 })
 const obj=new T.Mesh(geo,mat);obj.rotation.x=-PI*.5;obj.position.set(0,.042,4.1);obj.renderOrder=14
 return obj
}
export class Fleet{
 constructor(w,R,options={}){
  const kit=options.craft===false?null:(options.outfit||outfitBoat)
  this.root=new T.Group();this.root.name='游船与画舫'
  this.world=w;this.renderer=R
  this.user=skiff(R.mats,0,true,true,kit)
  this.wake=wakeMesh(R)
  this.user.root.add(this.wake);this.root.add(this.user.root)
  this.avail=[]
  const masters=[0,1,3].map(i=>skiff(R.mats,i,false,true,kit))
  const barges=[0,1].map(i=>barge(R.mats,i,kit))
  const rand=rng(13123)
  this.ships=[]
  const entries=[
   // At the mouth of Changqiao, an active skiff, a boat crossing further behind and a larger cruise boat.
   [767.23,1043.4,59,3.71,0],[696,1069,22,16,1],[584,1070,-6,27,3],
   [693,1013,88,14,2],[529,1019,68,19,1],[472,896,-8,42,4],
   [-974,1818,54,10,0],[-1028,1806,31,7,2],[-967.4,1763,153,5,1],
   [-794,-133,13,11,0],[-862,-120,168,11,2],
   [-194,622,80,7,1],[-229,586,55,7,0],[-144,682,-75,8,2],
   [517,-1736,-22,7,1],[469,-1735,148,8,0],[1414,-906,15,9,2],
   [1175,-901,33,30,3],[-186,-380,40,10,1],[26,426,30,9,1],
   [-50,-982,34,12,0],[803,283,15,12,2],[-355,1212,72,18,1]
  ]
  for(let j=0;j<82;j++)entries.push([rand(-1280,1410),rand(-1850,1280),rand(-180,180),rand(12,127),rand()>.38?Math.floor(rand(0,3)):Math.floor(rand(3,5))])
  for(let [x,z,angle,ampl,id] of entries){
   const dir=angle*rad,dx=sin(dir),dz=-cos(dir)
   const big=id>2,margin=big?10.7:4.6
   let valid=true
   for(let s=-ampl;s<=ampl;s+=1.85)if(!w.navigable(x+s*dx,z+s*dz,margin)){valid=false;break}
   if(!valid)continue
   const tpl=big?barges[id-3]:masters[id].root,root=tpl.clone(true)
   let paddle=big?null:root.getObjectByName('长橹')
   root.name=big?'西湖画舫':'手划游船'
   this.root.add(root)
   const joinery=kit?root.getObjectByName(dressing):null
   const rig=!big&&kit?scullRig(root):null
   this.ships.push({root,paddle,rig,joinery,x,z,dir,ampl,phase:rand(0,TAU),omega:rand(.72,1.02)/ampl,dx,dz,big})
  }
 }
 update(camera,t,ride=null){
  this.user.root.visible=!!ride
  if(ride){
   this.user.root.position.set(ride.x,.015+.018*sin(t*1.37),ride.z)
   this.user.root.rotation.set(sin(t*1.54)*.008,-ride.dir,sin(t*1.62)*.013,'YXZ')
   this.user.animate(t,clamp(ride.speed*.17,.25,1.12))
   this.wake.material.uniforms.amount.value=clamp(ride.speed*.21)*(this.renderer.moving||this.renderer.quality==='eco'?1:.36)
  }
  for(const p of this.ships){
   const q=p.omega*t+p.phase,dist=sin(q)*p.ampl
   const x=p.x+p.dx*dist,z=p.z+p.dz*dist
   const d=hypot(x-camera.x,z-camera.z,camera.y)
   p.root.visible=d<(p.big?940:255)&&(!ride||hypot(x-ride.x,z-ride.z)>(p.big?12.5:6.2))
   if(!p.root.visible)continue
   p.root.position.set(x,.021*sin(1.64*t+p.phase),z)
   const a=p.dir+PI*(.5-.5*clamp(cos(q)*4.5,-1,1))
   p.root.rotation.set(.0095*cos(t+p.phase),-a,.017*sin(t*1.52+p.phase),'YXZ')
   if(p.joinery)p.joinery.visible=d<(p.big?143:72)*(this.renderer.quality==='eco'?.61:1)
   if(p.rig)p.rig.animate(1.67*t+p.phase,.738+.248*Math.abs(cos(q)))
   else if(p.paddle)p.paddle.rotation.y=.325*sin(1.67*t+p.phase)
  }
 }
}

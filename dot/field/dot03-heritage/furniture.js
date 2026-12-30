// Fittings for the existing public furniture. Dimensions and axes come
// from src/fixtures.js, focus.js, districts.js and gardens.js. This layer
// never creates a new park seat, lamp, obstacle or reading light.
import {smudge} from './contact.js'
import {cedarUV} from './cedar.js'
import {PI,TAU,atan2,cos,sin,shade,onLine} from '../../src/math.js'
import {local} from '../../src/craft.js'
import {atPath} from './anchors.js'
import {pair,connect,chain} from './craft.js'
import {copies} from './rail.js'

const embankments={su:[11,136,138,139,142,144,150,2137],bai:[10,120,122,133]}
const styles={
 su:[0x394439,0x978056,0x75603d],
 bai:[0x37483f,0xa49367,0x746948],
 default:[0x303d35,0xa78952,0x795b37]
}
export function furniturePlan(w,id){
 const groups=[]
 function group(key){
  const a={key,lights:[],seats:[]}
  groups.push(a)
  return a
 }
 if(embankments[id]){
  for(const index of embankments[id]){
   const p=atPath(w,index)
   if(!p||p.type!==2)continue
   const block=group('fixtures:'+p.id)
   for(let d=13,j=0;d<p.len-7;d+=28.5,j++){
    const side=j%2?1:-1
    const a=onLine(p.segments,d,(p.w/2+.6)*side)
    if(w.lake(a.x,a.z))continue
    block.lights.push([a.x,w.ground(a.x,a.z),a.z,3.8])
    if(j%2===0)for(const sign of pair){
     const q=onLine(p.segments,d+3.66,(p.w/2+.94)*sign)
     if(w.lake(q.x,q.z)||w.collision(q.x,q.z,false,1.1))continue
     const yaw=atan2(a.e.dz,a.e.dx)+(sign<0?0:PI)
     block.seats.push([q.x,w.ground(q.x,q.z),q.z,yaw])
    }
   }
  }
  return groups
 }
 if(!['yuhu','peaks','chang','fountain','lei','bell'].includes(id))return groups
 const {lights,seats}=group('fixtures:'+id)
 if(id==='yuhu'){
  const y=w.ground(-1001.3,1866.52)
  lights.push([-1003.28,y,1866.14,3.16])
  seats.push([-996.64,y,1868.9,PI+.13])
 }
 if(id==='chang')seats.push([798.28,1.12,1027.2,1.21])
 for(const sign of pair){
  if(id==='peaks'){
   const x=-2308.37,z=-546.4
   lights.push([x+sign*4.2,w.ground(x,z)+.1,z+2.29,2.76])
  }
  if(id==='fountain'){
   const x=1376.9,z=-1264.5
   const q=local(x,w.ground(x,z)+.1,z,1.021)
   lights.push([...q(sign*10.45,-.5,0),3.67])
   seats.push([...q(sign*6.3,-4.41,0),1.021])
  }
  if(id==='lei'){
   const x=290.6,z=1232.2
   const u=x+sign*4.76,v=z+36.25
   lights.push([u,w.ground(u,v)+.12,v,3.48])
   const X=317.91+sign*3.16,Z=1259.3-sign*3.16
   lights.push([X,w.ground(X,Z)+.1,Z,3.58])
   seats.push([x+sign*15.6,w.ground(x,z)+.1,z+30.83,sign*.15])
  }
  if(id==='bell'){
   const x=187.6+sign*8.56,z=1504.2+6.09
   lights.push([x,w.ground(x,z)+.1,z,3.43])
  }
 }
 return groups
}

// A shallow repair to the east and west members of one pair. Their post
// heights were originally based on the centre of a sloping plaza. Enclose
// the exposed downhill shoe in stone; on the uphill side show a ferrule
// where the shaft already emerges through paving. Do not alter the PLAZA.
function sleeve(m,w,x,y,z){
 const s=m.solid,h=w.ground(x,z)+.101
 const rise=y-h
 if(Math.abs(rise)<.085)return
 const bottom=Math.min(...pair.flatMap(a=>pair.map(b=>w.ground(x+a*.174,z+b*.174)+.075)))
 if(rise>.085){
  s.post(x,bottom,z,.184,h+.137-bottom,0x757e74,.177,8)
  s.post(x,h+.105,z,.176,rise-.157,0x999b87,.151,8)
  s.post(x,y-.072,z,.169,.048,0xc5bfaa,.182,8)
  s.post(x,y-.028,z,.186,.047,0x817d6c,.18,8)
  for(let side=0;side<8;side++){
   const a=TAU*(side+.5)/8
   const point=(r,d)=>[x+cos(a)*r,h+d,z+sin(a)*r]
   connect(s,point(.158,.141),point(.137,rise-.108),.009,0x716e60,4,.007)
  }
 }else{
  s.post(x,bottom,z,.169,h+.067-bottom,0x888a78,.143,8)
  s.post(x,h+.043,z,.152,.053,0x9a875b,.121,9)
  s.post(x,h+.091,z,.112,.109,0x374738,.076,7)
 }
}

// The glass globe remains the original emitter. A narrow turned hood,
// shallow ribs and four folded corner ties sit outside its luminous core.
// Light position, footprint and brightness never change.
function cage(m,p,style){
 const [iron,burnished,patina]=style,s=m.solid
 const band=(h,r,t,T,col)=>s.post(...p(0,h,0),r,t,col,T,10,false,true)
 const at=(a,r,h)=>p(r*cos(a),h,r*sin(a))
 band(.405,.202,.024,.226,iron)
 band(.429,.231,.016,.216,burnished)
 band(.445,.216,.057,.083,iron)
 band(.501,.085,.014,.061,patina)
 band(-.163,.135,.013,.147,burnished)
 band(-.358,.077,.064,.094,iron)
 band(-.307,.093,.017,.097,patina)
 band(-.641,.059,.029,.079,iron)
 band(-.614,.08,.014,.075,patina)
 for(let i=0;i<4;i++){
  const a=i*PI/2
  const t=a+PI/4
  const cheek=(theta,h,r)=>at(t+theta,r,h)
  const fold=[cheek(0,.016,.195),cheek(.16,.108,.225),cheek(0,.191,.234),cheek(-.16,.108,.225),cheek(0,.016,.195)]
  chain(s,fold,.009,patina,4)
  connect(s,cheek(0,.191,.234),cheek(0,.33,.212),.006,iron,5)
  connect(s,cheek(0,.33,.212),cheek(0,.426,.22),.008,burnished,5)
  // One continuous folded strap from each original rib to the eyelet of
  // the adjacent corner tie, with no loose ends hovering on the glass.
  for(const sign of pair){
   const arc=[[0,.229,.173],[.174,.236,.203],[.382,.24,.218],[.608,.24,.201],[.785398,.234,.191]]
   chain(s,arc.map(([angle,r,h])=>at(a+angle*sign,r,h)),.007,iron,4)
  }
  const a0=at(a,.094,-.42),b0=at(a,.072,-.625)
  connect(s,a0,b0,.012,iron,5,.007)
  connect(s,a0,at(a,.085,-.32),.012,burnished,4,.009)
 }
}

// A thin, opt-out protective sheath over procedural bench planks. Each has
// a real chamfer and an end-grain cut. Registry dimensions leave the eight
// original 15 mm bolt heads standing proud of the sitting surface.
function sheath(m,p,style){
 const b=m.mat('heritageCedar')
 const hue=style===styles.su?0x935d3c:style===styles.bai?0x875635:0x905a3a
 const H=1.0685
 function plank(y,z,T,D,index,shift){
  const f=.0035,t=T-f,d=D-f
  const section=[[-d,T],[d,T],[D,t],[D,-t],[d,-T],[-d,-T],[-D,-t],[-D,t]]
  const point=(x,i)=>p(x,y+section[i][1],z+section[i][0])
  const endUV=i=>cedarUV(7,.5+.5*section[i][0]/D,.5+.5*section[i][1]/T)
  for(let j=0;j<8;j++){
   const k=(j+1)%8
   const uv=(u,v)=>cedarUV(index,.015+u*.97,(v+(j/11))*(j%2?.117:.583))
   const value=[1.106,1.16,.979,.898,.69,.802,.994,1.053][j]
   b.face(point(-H,j),point(-H,k),point(H,k),point(H,j),shade(hue,value*shift),
    [...uv(0,0),...uv(0,1),...uv(1,1),...uv(1,0)])
  }
  for(let sign of pair){
   const center=p(H*sign,y,z)
   const norm=p(H*sign+.01*sign,y,z).map((v,i)=>(v-center[i])*100)
   const base=b.pos.length/3
   b.vertex(center,norm,shade(hue,.91),...cedarUV(7,.5,.5))
   for(let i=0;i<8;i++)b.vertex(point(H*sign,i),norm,shade(hue,.943),...endUV(i))
   for(let i=0;i<8;i++)b.ind.push(base,base+1+i,base+1+(i+1)%8)
  }
 }
 for(let j=0;j<4;j++)plank(.457,j*.128-.19,.031,.0624,j,[.94,1.024,.975,1.036][j])
 for(let j=0;j<2;j++)plank(.681+j*.135,-.263-j*.015,.0634,.0286,4+j,1.036-.036*j)
}
function wear(m,p,style){
 sheath(m,p,style)
 // The native sun pass handles long shadows. These soft, short footprints
 // merely connect shoes to the paved or grassy footing under overcast light.
 smudge(m,(u,v)=>p(u,.009,v),2.84,1.486,.223)
 for(let sign of pair){
  for(let v of [-.19,.19])smudge(m,(u,w)=>p(u+sign*.81,.011,w+v),.397,.325,.568)
  for(let i=0;i<2;i++){
   const y=.681+i*.135,z=-.263-i*.015
   const pt=(u,h,d)=>p(sign*u,y+h,z+d)
   const s=m.solid
   for(const u of [.936,.948]){
    s.quad(pt(u,-.043,.0265),pt(u,.041,.0265),pt(u,.041,.032),pt(u,-.043,.032),0x815230)
   }
   s.quad(pt(.936,-.043,.032),pt(.948,-.043,.032),pt(.948,.041,.032),pt(.936,.041,.032),0xbb985f)
  }
 }
}
function ironwork(m,p,angle,style,wax){
 if(wax)wear(m,p,style)
 const [iron,metal,patina]=style,s=m.solid
 for(const sign of pair){
  const x=.81*sign
  for(const z of [-.19,.19]){
   s.post(...p(x,-.028,z),.068,.095,0x42483d,.06,6,true,false,-angle)
   s.post(...p(x,.066,z),.062,.013,patina,.058,6,true,false,-angle)
   s.post(...p(x,.251,z),.053,.039,iron,.057,6,false,true)
  }
  const side=(y,z,u=0)=>p(x+u*sign,y,z)
  const ox=[[.125,-.19],[.14,-.126],[.213,-.044],[.26,-.034],[.284,0],[.26,.034],[.213,.044],[.14,.126],[.125,.19]]
  chain(s,ox.map(([h,d])=>side(h,d)),.015,iron,5)
  connect(s,side(.26,0),side(.374,0),.017,patina,6,.013)
  for(let j=0;j<2;j++){
   const y=.681+j*.135,z=-.263-j*.015
   for(const h of [-.027,.027])connect(s,side(y+h,z+.023),side(y+h,z+.036),.012,metal,6,.01,true)
  }
  connect(s,side(.392,-.201),side(.581,-.272),.014,iron,5)
  connect(s,side(.313,-.142),side(.378,.138),.021,iron,6,.017)
 }
 if(!wax)for(const sign of pair){
  for(const j of [0,1]){
   const y=.681+j*.135,z=-.263-j*.015
   const at=(u,v,w)=>p(sign*u,y+v,z+w)
   s.quad(at(.936,-.043,.0265),at(.948,-.043,.0265),at(.948,.041,.0265),at(.936,.041,.0265),0x815230)
  }
 }
}
export function furniture(w,m,id,opts={}){
 const colors=styles[id]??styles.default
 for(const {key,lights,seats} of furniturePlan(w,id)){
  if(!(lights.length+seats.length))continue
  m.section(key,96,b=>{
   if(id==='peaks')for(const [x,y,z]of lights)sleeve(b,w,x,y,z)
   copies(b,lights.map(([x,y,z,h])=>[[x,y+h,z],0]),(m,p)=>cage(m,p,colors))
   copies(b,seats.map(([x,y,z,a])=>[[x,y,z],a]),(m,p,a)=>ironwork(m,p,a,colors,opts.wax!==false))
  },{lights,seats})
 }
}

import {atCoast} from './anchors.js'
// Shore fittings only on surveyed bank edges. The lake-facing half of the
// original 56 cm cap has no walkable footprint. Place the vertical pieces
// there so they cannot cut a shore walk, jetty, or route centreline.
import {PI,TAU,hypot,sin,cos,atan2,shade,rng,parallel,min,max,abs,mix} from '../../src/math.js'
import {add,lerpPt} from '../../src/mesh.js'
import {local} from '../../src/craft.js'
import {up,pair,connect,chain,ring,rosette,band} from './craft.js'
import {panel,rect,bevel} from './ornament.js'
import {lotusSeat} from './cane.js'
import {cell} from './stone.js'
import {eave} from './pavilions.js'
import {copies} from './rail.js'
const capY=1.164
// Multiple hand-set courses stop before jetties. The lowest visible face is
// darkened by immersion; neither depth nor water shading is modified.
function quay(w,m,e,start=0,end=e.len,warm=false){
 const random=rng(2355+e.x*731+e.z*71)
 const q=(d,h,v=0)=>{
  const [x,z]=parallel(e,d,v)
  return [x,h,z]
 }
 const face=m.mat('heritageTrim')
 const count=Math.ceil((end-start)/1.026)
 for(let j=0;j<count;j++){
  const d=mix(start,end,j/count),D=mix(start,end,(j+1)/count)
  const [u,v,dx,dz]=cell((j*7+3)%16)
  const color=shade(warm?0xbdb7a2:0xb7b7a9,random(.931,1.06))
  face.quad(q(d,capY,-.289),q(D,capY,-.289),q(D,capY,.242),q(d,capY,.242),color,dx,dz,null,u,v)
  face.quad(q(d,capY,-.289),q(D,capY,-.289),q(D,1.132,-.32),q(d,1.132,-.32),shade(color,1.119),dx,dz*.091,null,u,v+.028)
  face.quad(q(d,1.132,-.32),q(D,1.132,-.32),q(D,.987,-.317),q(d,.987,-.317),shade(color,.87),dx,dz*.36,null,u,v+.05)
  face.quad(q(d,.987,-.317),q(D,.987,-.317),q(D,.987,-.014),q(d,.987,-.014),shade(color,.6),dx,dz*.43,null,u,v)
  face.quad(q(d,capY,.242),q(D,capY,.242),q(D,1.139,.278),q(d,1.139,.278),shade(color,.812),dx,dz*.136,null,u,v+.056)
 }
 for(let k=0;k<3;k++){
  const h=.987-.320*k,H=h-.332
  const n=Math.ceil((end-start)/(.81+.16*(k%2)))
  let x=start
  for(let j=1;j<=n;j++){
   const X=j===n?end:mix(start,end,(j+.223*(k%2)+random(-.152,.176))/n)
   const [u,v,dx,dz]=cell(Math.floor(random(0,16)))
   const p=.021+random(.023,.071)
   const c=shade([0xabad9d,0x7f8c7e,0x5a6658][k],random(.85,1.096))
   face.quad(q(x,h,-p),q(X,h,-p),q(X,H,-p),q(x,H,-p),c,dx,dz,null,u,v,shade(c,.74))
   face.quad(q(x,h,-p),q(x,H,-p),q(x,H,-.014),q(x,h,-.014),shade(c,.58),dx*.21,dz,null,u,v)
   x=X
  }
 }
}
function safe(w,e,d,D,off){
 for(let i=0;i<=Math.ceil((D-d)/.16);i++){
  const t=mix(d,D,i/Math.ceil((D-d)/.16))
  const [x,z]=parallel(e,t,off)
  if(w.walkable(x,z)||w.building(x,z,true)||w.path(x,z,true,-.36))return false
 }
 return true
}
const rippled={beam:0x887e6d,wood:0x9a9a83,low:0x686e65,coffer:0xb3b5a3,tip:0xd4cbb1,leaf:0xbeb29a}
function lanternStone(m,p,a){
 const s=m.solid
 const box=(y,w,h,c)=>s.box(...p(0,y,0),w,h,w,c,a)
 box(.404,.182,.872,0xb5b7ac)
 box(.068,.239,.139,0x939582)
 box(.154,.208,.041,0xc3bba1)
 box(.735,.199,.042,0x8d9184)
 box(.831,.252,.066,0xc7c5b0)
 box(.878,.216,.047,0xb0b29f)
 s.post(...p(0,.898,0),.158,.066,0xc5c5b8,.07,4,true,false,PI/4-a)
 s.post(...p(0,.963,0),.064,.037,0xaaa797,.073,9,true)
 s.orb(...p(0,1.031,0),.079,.086,.079,0xb4b7a8,9,5,a)
 for(const dir of pair){
  const f=(u,h,d=0)=>p(u,h+.447,dir*(.094+d))
  panel(s,f,.134,.466,.002,.014,rippled,1)
  rosette(s,(u,v,d)=>f(u,v+.086,d+.008),.051,0xc8c6b3,6)
  const line=(x,v)=>f(x,v,.009)
  for(const i of pair)connect(s,line(i*.017,-.157),line(i*.017,-.009),.0049,0x989c8e)
 }
}
function inkRail(w,m,e,ends,poses){
 const s=m.solid,d0=0,D=e.len,off=-.096
 if(!safe(w,e,d0,D,off))return
 const N=max(1,Math.round((D-d0)/2.164)),theta=atan2(e.dz,e.dx)
 const get=t=>{
  const [x,z]=parallel(e,t,off)
  return [x,capY,z]
 }
 let a=get(d0)
 poses.push([a,theta])
 for(let j=1;j<=N;j++){
  const b=get(mix(d0,D,j/N))
  const len=hypot(b[0]-a[0],b[2]-a[2])
  const f=(u,v,h=0)=>add(up(lerpPt(a,b,u/len+.5),v),[-sin(theta),0,cos(theta)],h)
  const step=(y,w,h,c)=>s.box(...f(0,y),len-.143,h,w,c,theta)
  step(.232,.106,.162,0xadab9b)
  step(.317,.134,.036,0xc1bdac)
  step(.661,.146,.131,0xbcbcae)
  step(.736,.158,.031,0xd0c9b6)
  step(.594,.126,.043,0x909688)
  const x0=.25*(len-.242)
  for(const i of pair){
   const u=x0*i
   const ribbon=[[0,.326],[-.188,.453],[0,.585],[.188,.453],[0,.326]]
   chain(s,ribbon.map(([x,y])=>f(u+x,y)),.028,0xb2b5a2,4)
   s.box(...f(u,.456),.045,.235,.052,0xa3a898,theta)
  }
  step(.754,.13,.012,0x9e9e8c)
  s.box(...f(0,.45),.096,.31,.104,0xc1bdac,theta)
  const plate=m.mat('heritageTrim')
  const [u,v,r,t]=cell((j*3+11)%16)
  const k=len/2-.082,R=.061
  plate.quad(f(-k,.764,R),f(k,.764,R),f(k,.764,-R),f(-k,.764,-R),0xcccbc0,r,t*.311,null,u,v+.042)
  for(const i of pair){
   const h=(x,v,d=0)=>f(x,v+.227,i*(.056+d))
   bevel(s,h,0,0,len-.321,.117,.016,.001,.011,0xb3b5a2)
  }
  if(j<N||ends)poses.push([b,theta])
  a=b
 }
}
export function moonbank(w,m){
 const poses=[]
 for(const i of [2934,2935,2936]){
  const e=atCoast(w,i)
  if(!e)continue
  quay(w,m,e)
  inkRail(w,m,e,i===2936,poses)
 }
 copies(m,poses,lanternStone)
 eave(m,w,'月波亭',{lite:true,tint:1})
 eave(m,w,'御碑亭',{lite:true,tint:1})
}
// The fountain is entirely owned by src/fountain.js. These low ironwork
// bays end before the original timber landing at chainage 32.22 m.
function railIron(m,p,a){
 const s=m.solid,light=m.mat('lantern')
 const block=(y,w,h,c,d=w)=>s.box(...p(0,y,0),w,h,d,c,a)
 block(.057,.21,.136,0x525a50)
 block(.113,.183,.055,0x758074)
 block(.175,.126,.125,0x344440)
 block(.206,.127,.029,0x978261)
 block(.54,.092,.712,0x334743)
 block(.792,.133,.059,0x86734f)
 block(.841,.162,.052,0x304141)
 block(.979,.174,.049,0x3d4d48)
 block(1.02,.197,.041,0x61583e)
 block(1.047,.141,.029,0x5f756d)
 s.post(...p(0,1.049,0),.078,.044,0x394e43,.026,8,true,false,-a)
 light.box(...p(0,.915,0),.123,.098,.128,0xe8ce87,a)
 for(const i of pair){
  for(const j of pair){
   const q=(x,y,d)=>p(i*(.058+x),y,j*(.06+d))
   connect(s,q(0,.857,0),q(0,.982,0),.013,0x283f39,4)
   connect(s,p(.071*i,.122,.071*j),p(.071*i,.149,.071*j),.018,0x756748,7,.014,true)
  }
 }
}
export function fountain(w,m){
 const e=atCoast(w,1439),d=33.336,D=56.56,N=10,off=-.11
 if(!e)return
 if(!safe(w,e,d,D,off))return
 quay(w,m,e,d-.231,D+.27)
 const s=m.solid,poses=[],theta=atan2(e.dz,e.dx)
 const v=i=>{const [x,z]=parallel(e,mix(d,D,i/N),off);return [x,capY,z]}
 for(let j=0;j<=N;j++){
  const b=v(j)
  poses.push([b,theta])
  if(!j)continue
  const a=v(j-1),L=hypot(a[0]-b[0],a[2]-b[2])
  const q=(u,h,t=0)=>add(up(lerpPt(a,b,u/L+.5),h),[-sin(theta),0,cos(theta)],t)
  const rung=(h,r,c)=>connect(s,q(-L*.5+.04,h),q(L*.5-.04,h),r,c,9)
  rung(.807,.046,0x56655c)
  rung(.805,.039,0x626858)
  rung(.721,.02,0x485a4c)
  rung(.184,.024,0x48564d)
  rung(.249,.014,0x837352)
  // Alternating cast lyres and a short run of vertical bars. Keep most
  // of the bay open to see the lake at seated and standing eye heights.
  for(let i=-4;i<=4;i++){
   const d=i*.222
   if(abs(i)===1||i===0)continue
   connect(s,q(d,.19),q(d,.724),.013,0x415249,6)
  }
  for(const sign of pair){
   const curve=[[.409,.652],[.237,.663],[.129,.589],[.116,.506],[.162,.43],[.221,.426],[.273,.457],[.274,.493],[.243,.527]]
   chain(s,curve.map(([x,y])=>q(x*sign,y)),.013,0x687665,6)
   connect(s,q(.069*sign,.197),q(.061*sign,.711),.013,0x384c44,6)
   connect(s,q(.162*sign,.429),q(.065*sign,.451),.012,0x69705d,6)
   connect(s,q(.445*sign,.651),q(.397*sign,.651),.016,0x657365,6)
   s.orb(...q(.247*sign,.529),.026,.035,.026,0xb8995e,7,4)
  }
  for(let k=-1;k<=1;k++)s.post(...q(0,.347+k*.084),.021,.092,0x8f764a,.021,6)
  connect(s,q(0,.188),q(0,.721),.014,0x42564a,6)
 }
 copies(m,poses,railIron)
}
export function lotus(w,m,queue){
 eave(m,w,'曲院风荷水榭',{lite:true,tint:1})
 const a=atCoast(w,1633),b=atCoast(w,1634)
 if(a)quay(w,m,a,0,a.len,true)
 if(b)quay(w,m,b,0,10.25,true)
 lotusSeat(w,m,queue)
}

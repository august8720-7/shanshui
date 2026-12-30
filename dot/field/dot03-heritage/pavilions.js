// The original pavilions and their post centres remain authoritative. Only
// exposed timberwork is dressed; decorative geometry is a visual interpretation.
import {Matrix4} from 'three'
import {PI,TAU,min,max,sin,cos,shade,abs,rng} from '../../src/math.js'
import {add,lerpPt,lathePt} from '../../src/mesh.js'
import {local} from '../../src/craft.js'
import {pavilions,moonPositions} from '../../src/architecture.js'
import {pair,up,connect,shift,chain,spandrel,frieze,hues,chord,bindLantern,rosette,lip,ring,rimAt} from './craft.js'
import {paint} from './paint.js'
import {drum} from './ashlar.js'
import {crown} from './roof.js'
const nodes=Object.fromEntries(pavilions.map(([name,...info])=>[name,info]))

// Individually profiled eave supports, with warm carved infill and shadow gaps.
function bracket(m,P,a,size,colors){
 const s=m.solid
 const p=local(...P,-a)
 const volume=(u,v,h,w,l,r,col)=>s.box(...p(u*size,v*size,h*size),w*size,r*size,l*size,col,-a)
 volume(0,.15,-.645,.351,.53,.124,colors.beam)
 volume(0,.196,-.536,.299,.772,.101,colors.wood)
 volume(0,.283,-.416,.24,.966,.126,colors.low)
 for(const sign of pair){
  volume(.23*sign,.50,-.336,.152,.34,.123,colors.beam)
  volume(.226*sign,.542,-.258,.166,.29,.073,colors.low)
 }
 volume(0,.543,-.175,.694,.2,.117,colors.wood)
 volume(0,.49,-.095,.16,.757,.128,colors.beam)
 for(let i=0;i<3;i++){
  volume(0,.429+.224*i,-.61+i*.194,.137,.056,.083,colors.tip)
 }
}
// Curved S-profile backrest on existing alternating seating bays.
function rest(m,p,w,c){
 const s=m.solid
 const narrow=w*.5-.185
 for(let i=0;i<3;i++){
  const d=.087+.076*i
  s.box(...p(0,d,.48),2*narrow,.042,.074,shade(c.wood,.88+i*.109),Math.atan2(p(1,0,0)[2]-p(0,0,0)[2],p(1,0,0)[0]-p(0,0,0)[0]))
 }
 connect(s,p(-narrow,-.013,.979),p(narrow,-.013,.979),.043,c.beam,6)
 const N=Math.max(3,Math.ceil(w/.342))
 for(let i=0;i<=N;i++){
  const x=(-1+2*i/N)*narrow,j=i%2
  const points=[p(x,.13,.47),p(x,.142,.569),p(x,.04,.714),p(x,-.006,.93)]
  chain(s,points,j?.022:.032,c.wood,4)
  if(j===0){
   connect(s,p(x,.21,.488),p(x,.034,.317),.034,c.beam)
   connect(s,p(x,.022,.451),p(x,.066,.12),.041,c.beam)
  }
 }
}
function caisson(s,x,y,z,r,n,a,c,sectors,core){
 const point=(i,radius,h)=>lathePt(x,y+h,z,radius,a+i*TAU/n)
 const level=(i,j)=>point(i,r*(.61-.171*j),-.119+.024*j)
 for(let i=0;i<sectors;i++){
  const q=level(i,0),u=level(i+1,0)
  s.quad(q,u,level(i+1,1),level(i,1),c.beam)
  s.quad(level(i,1),level(i+1,1),level(i+1,2),level(i,2),c.coffer)
  s.tri(level(i,2),level(i+1,2),[x,y-.061,z],c.wood)
  connect(s,q,u,.047,c.tip)
  for(let j=0;j<2;j++){
   const turn=(t,k)=>lerpPt(level(i,j),level(i+1,j),t).map((v,h)=>h===1?v+k:v)
   const a=level(i,j),b=level(i,j+1)
   connect(s,a,b,.07,c.wood)
   connect(s,up(b,-.03),up(level(i+1,j+1),-.03),.036,c.leaf)
   const y0=turn(.5,-.026)
   for(const sign of pair){
    const g=lerpPt(level(i,j+1),level(i+1,j+1),.5+sign*.32)
    connect(s,y0,up(g,-.04),.023,c.tip)
   }
  }
 }
 rosette(core,(u,v,d)=>[x+u,y-.091-d,z+v],r*.193,c.tip,2*n,.115)
}
export function eave(m,w,site,spec={}){
 if(typeof site==='string')site=nodes[site]
 if(!site)return
 const [x,z,r,n,a,double,style]=site
 const y=spec.y??w.ground(x,z)+.015,h=min(6,r*.42+2.22),R=r*.704
 if(spec.floor!==false)drum(m,x,y,z,r,n,a,spec.tint??style)
 const base=m,every=n>4&&spec.seats!==false?2:1
 m=base.rotary?.(x,z,n/every)??base
 const sectors=m===base?n:every
 const s=m.solid,C=hues[spec.tint??style],reduced=spec.lite===true
 const edge=(i,t,radius,dy)=>rimAt(x,y+dy,z,radius,a,i,n,t)
 const endAngle=i=>a+TAU*i/n
 for(let i=0;i<sectors;i++){
  const center=endAngle(i)
  const A=edge(i,0,R,0),B=edge(i,1,R,0)
  const {p,length,angle}=chord(A,B)
  const hb=h-.304
  const letterBay=spec.plaque&&i%2===0
  const pane=letterBay?.047:.168
  const width=length-.234
  const thin=r>5.8?.358:.301
  s.box(...p(0,pane-.047,hb),width,.318,.147,C.beam,angle)
  frieze(s,p,width,pane+.025,hb,thin,C,!reduced)
  if(spec.spandrel!==false){
   for(const j of pair){
    const size=min(.947,length*.27),height=size*.87
    const P=(u,v,d=0)=>p(j*(length*.5-.061-u),.023+d,hb-height-.137+v)
    spandrel(s,P,size,height,.041,C.wood,C.tip,C.low)
   }
  }
  const beamAt=letterBay?-.048:.073
  // Avoid a full-width decorative screen. The central sightline stays open.
  for(const j of pair){
   const stop=.49*length
   s.box(...p(j*stop*.64,beamAt,hb-.187),stop*.64,.087,.19,C.wood,angle)
   if(!reduced){
    const lip=(x,h0)=>p(j*(stop-x),beamAt+.105,hb-.174-h0)
    const border=[[.05,0],[.23,.14],[.42,.149],[.48,.086],[.62,.09],[.72,.016]]
    chain(s,border.map(([u,v])=>lip(u,v)),.026,C.tip)
   }
  }
  const post=(dy,rad,ht,col,rad2=rad)=>s.post(A[0],y+dy,A[2],rad,ht,col,rad2,10,true,true)
  if(spec.collars!==false){
   post(.195,.205,.116,0x524034,.172)
   post(.296,.178,.032,C.tip);post(.358,.163,.012,C.leaf)
  }
  post(h-.692,.168,.098,C.beam);post(h-.646,.171,.019,C.tip)
  if(!reduced)post(h-.758,.16,.027,C.tip)
  if(n>4&&i%2===0&&spec.seats!==false)rest(m,p,length,C)
  bracket(m,up(A,h),center,min(1.42,max(.79,r*.187)),C)
  const purlin=d=>edge(i,d,r*.86,h-.135)
  connect(s,purlin(0),purlin(1),.071,C.wood,6)
  if(!reduced){
   const tip=lathePt(x,y+h-.348,z,r*.858,center)
   connect(s,up(A,h-.517),tip,.087,C.wood,5)
   connect(s,up(A,h-.457),up(tip,.081),.033,C.tip)
  }
  if(double){
   const light=edge(i,0,r*.858,h-.616)
   bindLantern(s,light,.186,.26,center)
   const trim1=edge(i,0,r*.528,h+r*.254)
   const trim2=edge(i,1,r*.528,h+r*.254)
   const top=up(trim1,.125*r),b=up(trim2,.125*r)
   connect(s,trim1,top,.061,C.wood)
   connect(s,top,b,.034,C.tip)
   for(let j=1;j<3;j++)connect(s,lerpPt(trim1,trim2,j/3),lerpPt(top,b,j/3),.052,C.wood)
  }
 }
 const tile=(base,wide,inner,rise,lift,upper)=>{
  const pitch=spec.pitch??(r>8?.346:r>6?.271:.235)
  const opts={pitch,sectors,compact:!!spec.compact,short:reduced,drip:!reduced&&(!double||!upper),tips:!reduced,bells:upper||!double?false:reduced?false:'full',tooth:!reduced}
  crown(m,x,base,z,wide,inner,rise,lift,n,a,style,5,opts)
 }
 if(double){
  tile(y+h,r,r*.49,r*.29,r*.145,false)
  tile(y+h+r*.42,r*.77,.12,r*.47,r*.152,true)
 }else tile(y+h,r,.14,r*.53,r*.149,false)
 lip(base.solid,[x,y+h+r*(double?.89:.53)+.086,z],r*.078,.092,C.bronze,10)
 if(spec.ceiling!==false){
  caisson(s,x,y+h,z,r,n,a,C,sectors,base.solid)
  if(m.ornamentPaint!==false)paint(m,x,y+h,z,r,n,a,sectors,reduced)
 }
}
// On the uphill pair the old flat drum disappears into the sloping
// courtyard. Keep the column centres and never exceed the original stone
// shoe's 220 mm radius. The lower arris follows the actual triangulated
// ground; above it, the bearing course is level.
function uphill(w,m,A){
 const [x,y,z]=A,h=w.ground(x,z)+.102
 if(h-y<.26)return
 const s=m.solid,n=12
 const p=(i,r)=>{
  const a=i*TAU/n
  return [x+cos(a)*r,z+sin(a)*r]
 }
 const floor=Array.from({length:n},(_,i)=>w.ground(...p(i,.217))+.102)
 const sill=Math.max(...floor)+.036
 const ring=(i,r,t,follow=false)=>{
  const [u,v]=p(i,r)
  return [u,(follow?floor[i%n]:sill)+t,v]
 }
 for(let i=0;i<n;i++){
  s.quad(ring(i,.217,-.026,true),ring(i+1,.217,-.026,true),
   ring(i+1,.214,0),ring(i,.214,0),i%2?0x827e6f:0x75796e)
 }
 for(const [a,b,r,R,c]of [[0,.031,.214,.218,0xbaafa0],[.031,.053,.218,.187,0xd3c7b0],
  [.053,.141,.186,.174,0x9f9e8e],[.141,.152,.175,.188,0xb89157],[.152,.171,.188,.169,0x735238],
  [.171,.212,.171,.165,0x553824],[.212,.221,.165,.158,0x956d3d]]){
  for(let i=0;i<n;i++){
   s.quad(ring(i,r,a),ring(i+1,r,a),ring(i+1,R,b),ring(i,R,b),c)
  }
 }
}
export function steles(w,m,id){
 const su=id==='stele'
 const [x,z,r,n,ori]=su?[-845,-128,5.51,4,PI*.28]:[-2308.37,-546.4,5.21,4,.814]
 const y=w.ground(x,z)+(su?0:.10)
 eave(m,w,[x,z,r,n,ori,true,0],{y,tint:su?3:0,floor:!su})
 const angle=su?-1.817:-1.453,scale=su?1:.963
 const p=local(x,y+(su?.105:.11),z,angle),s=m.solid
 for(const i of pair){
  for(const j of pair){
   // Thin aged bronze corner guards only: keep the hand-carved GLB motifs
   // and both original inscription faces visible, even at walking height.
   const v=(u,h,d)=>p(i*u*scale,d*scale*j,h*scale)
   const plate=(u,h,n)=>v(u,h,(su?.332:.325)+n)
   s.quad(plate(.70,.766,0),plate(.726,.766,0),plate(.726,3.09,0),plate(.70,3.09,0),0x777468)
   // The lining returns to the stone on both sides without crossing the
   // signed rectangle on the original tablet.
   if(su)for(const u of [.70,.726]){
    const inset=u===.70?.0012:-.0012
    s.quad(plate(u,.766,0),plate(u,3.09,0),plate(u+inset,3.09,-.014),plate(u+inset,.766,-.014),0x514c41)
   }
   for(let k=0;k<4;k++){
    const Y=.873+k*.69
    rosette(s,(u,l,d)=>plate(.752+u,Y+l,.004+d),.051,0xc0b490,6)
   }
  }
 }
 if(!su){
  for(let i=0;i<n;i++)uphill(w,m,lathePt(x,y,z,r*.704,ori+TAU*i/n))
  // This host sits on sloping ground; the pre-existing paved plinth projects
  // above grade on the downhill side. Close its skirting without raising it.
  const g=m.mat('stone')
  for(let i=0;i<n;i++){
   const A=lathePt(x,y+.068,z,r*.907,ori+TAU*i/n),B=lathePt(x,y+.068,z,r*.907,ori+TAU*(i+1)/n)
   const N=11
   for(let j=0;j<N;j++){
    const a=lerpPt(A,B,j/N),b=lerpPt(A,B,(j+1)/N)
    const low=q=>[q[0],min(w.ground(q[0],q[2])+.08,q[1]-.128),q[2]]
    g.quad(low(a),low(b),b,a,j%2?0x9f9f93:0xb3b2a7,.266,.239)
   }
  }
 }
}
export function moon(w,m){
 const [x0,z0]=moonPositions[0]
 const src=m.repeat?.(moonPositions.map(([x,z])=>new Matrix4().makeTranslation(x-x0,0,z-z0)))??m
 const stone=src.mat('marble'),s=src.solid
 for(const [x,z] of src===m?moonPositions:[moonPositions[0]]){
  const base=(a,r,h)=>lathePt(x,h,z,r,a)
  for(let j=0;j<30;j++){
   const a=TAU*j/30,b=TAU*(j+1)/30
   const rib=(t,r,h)=>base(t,r,h)
   // Dry-laid granite perimeters with recessed mortar and weathered waterline.
   stone.quad(rib(a+.0031,1.255,-.14),rib(b-.0031,1.255,-.14),rib(b-.0031,1.222,.202),rib(a+.0031,1.222,.202),shade(0xaba896,.89+.2*((j*9+3)%7)/6),.116,.098,null,.18,.32)
   const u=(a+b)*.5
   s.tri(rib(a,.947,.398),rib(b,.947,.398),rib(u,.741,.652),j%2?0xddd5bf:0xbbb8a6)
   s.tri(rib(a,.947,.398),rib(u,.741,.652),rib(u,.849,.592),0xc8c2ae)
   s.tri(rib(b,.947,.398),rib(u,.849,.592),rib(u,.741,.652),0xe0d8c3)
   const t=(a+b)*.5
   const p=(q,h,d=0)=>base(t+q, .937+d,h)
   s.tri(p(-.075,1.891),p(.075,1.891),p(0,1.798,.008),0x8e8f83)
   s.tri(p(-.054,1.894,.003),p(.054,1.894,.003),p(0,1.827,.014),0xc0beaf)
  }
  for(const [h,r,H,col] of [[.173,1.236,.036,0x89887b],[.342,1.246,.057,0xd9d1bc],[.395,1.035,.052,0xaaa594],[.566,.825,.038,0xc6c5b9],[1.676,.729,.052,0xb8b3a0],[1.821,.883,.053,0x9b9c8b],[1.987,.942,.063,0xe2deca],[2.202,.572,.046,0x777d74],[2.263,.381,.043,0xc2bcaa],[2.654,.211,.041,0xa6a497]]){
   s.post(x,h,z,r,H,col,r*.991,30)
  }
  for(let i=0;i<5;i++){
   const a=TAU*i/5
   const p=(u,v,d)=>shift(shift([x,1.12+v,z],a,d),a+PI*.5,u)
   const frame=(r,t,d)=>p(r*cos(t),r*sin(t),d)
   for(const [inner,outer,color] of [[.165,.183,0x87877a],[.182,.201,0xdad8c5],[.202,.251,0xb8b8a4]]){
    ring(s,(r,t)=>frame(r,t,.852-r*.64),outer,inner,color,18)
   }
   for(let k=0;k<14;k++){
    const mid=TAU*k/14
    const A=frame(.214,mid-.192,.727),B=frame(.214,mid+.192,.727)
    s.tri(A,B,frame(.236,mid,.717),0xe8e2ce)
   }
   const q=(t,k,h=1.12)=>base(a+PI/5+t,k,h)
   for(const j of pair){
    chain(s,[[.005,.719,1.16],[.064,.718,1.21],[.112,.692,1.335],[.194,.684,1.332],[.254,.703,1.29],[.183,.708,1.262]].map(([t,k,h])=>q(t*j,k,h)),.019,0xe5e1cf,5)
   }
   rosette(s,(u,v,d)=>shift(q(0,.726+d,1.079+v),a+PI/5+PI*.5,u),.119,0xaaa891,8)
  }
 }
}
export function bellDetails(w,m){
 eave(m,w,'南屏晚钟',{tint:1,ceiling:false})
 const x=187.6,z=1504.2,y=w.ground(x,z)+.015,s=m.solid
 const color=0x77603d,bronze=0xb99b64,glaze=0x4c4532
 for(let i=0;i<10;i++){
  const a=TAU*i/10,point=(v,h,d=0)=>lathePt(x,y+h,z,1.147-(h-1.36)*.108+d,a+v)
  const lo=point(0,1.458),hi=point(0,2.943)
  connect(s,lo,hi,.029,bronze,6)
  for(let j=0;j<3;j++){
   const b=.1+j*.211
   for(let k=0;k<3;k++){
    const h=2.398+k*.213
    const q=point(b,h,.004)
    connect(s,q,point(b,h,.083),.078,color,7,.046,true)
   }
  }
  if(i%2===0){
   const p=(u,v,d=.0)=>point(.315+u,1.886+v,.013+d)
   rosette(s,p,.283,bronze,10,.164)
   ring(s,(r,t)=>p(r*cos(t)*.917,r*sin(t)),.31,.281,color,16)
  }else{
   for(let j=0;j<4;j++){
    const p=(u,v,d=.0)=>point(.315+u,1.563+j*.166+v,.018+d)
    const bar=[[-.208,0],[-.193,.073],[-.066,.073],[-.066,.018],[.059,.018],[.059,.084],[.21,.084],[.21,.006]]
    chain(s,bar.map(c=>p(...c)),.015,color)
   }
  }
  s.post(...point(.31,1.334,.127),.071,.096,glaze,.051,6)
 }
 for(const [h,r] of [[1.03,1.387],[1.24,1.285],[1.309,1.217],[1.508,1.158],[2.285,1.073],[2.351,1.063],[3.155,.978]]){
  s.post(x,y+h,z,r,.043,color,r*.994,20)
 }
 const p=local(x,y,z,0)
 // Lift beams and suspension ropes attach to the existing log, outside the arch.
 for(const i of [1.63,3.58]){
  connect(s,p(i,0,1.975),p(i+.16,0,5.145),.036,0x57442c,6)
  connect(s,p(i-.084,0,1.898),p(i+.107,0,1.898),.259,0x494439,14,.263,true)
  connect(s,p(i-.01,0,1.898),p(i+.027,0,1.898),.268,bronze,12)
 }
 for(let k=0;k<6;k++){
  const a=k*TAU/6
  const q=(h,v)=>lathePt(x,y+h,z,v,a)
  chain(s,[q(3.314,.655),q(3.61,.633),q(3.728,.508),q(3.732,.34),q(3.53,.158)],.063,color,6)
 }
 s.box(...p(.268,0,5.096),8.42,.245,.301,0x66371d)
}

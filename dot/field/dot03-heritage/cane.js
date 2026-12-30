// Three deliberately removable, unlabelled garden studies. All are
// interpretation, NOT new POIs, surveyed furnishings or active tour steps.
import {PI,TAU,sin,cos,hypot,atan2,rng,mix,shade,min,max,abs} from '../../src/math.js'
import {hasExternalContact} from './kit.js'
import {up,pair,ring,dial,rosette,band,chain,connect} from './craft.js'
import {add,lerpPt} from '../../src/mesh.js'
import {local} from '../../src/craft.js'
import {rect,bevel,panel} from './ornament.js'
import {smudge} from './contact.js'
import {cell} from './stone.js'
const bronze=0xb39457,dark=0x28332e,black=0x273732,tarnish=0x6c745d
// Keep the broadest intended footprint away from authored contacts,
// buildings and the whole walkable width of each mapped road / trail.
function permit(w,volumes){
 for(const [x,z,r] of volumes){
  if(w.lake(x,z)||w.building(x,z)||w.building(x,z,true)||w.bankDist(x,z)<=r+.311)return false
  if(hasExternalContact(w,x,z,r+.167)||w.path(x,z,false,-r-.58))return false
 }
 return true
}
function series(p,x0,x1,z,r,stops){
 const out=[]
 for(let i=0;i<=stops;i++){
  const [x,,v]=p(mix(x0,x1,i/stops),z,0)
  out.push([x,v,r])
 }
 return out
}
function floor(w,m,p,width,depth){
 const s=m.solid,g=m.mat('heritageTrim')
 const count=7
 for(let i=0;i<count;i++){
  const a=width*(i/count-.5),b=a+width/count
  const G=(x,z)=>p(x,z,.024)
  const [u,v,t,o]=cell((i*7+4)%16)
  const q=G(a,-depth*.5),r=G(b,-depth*.5),h=G(b,depth*.5),k=G(a,depth*.5)
  g.face(q,r,h,k,i===0||i===6?0x9ba194:0xb0ada0,[u,v,u,v+o,u+t,v+o,u+t,v])
  for(const [c,d] of [[q,r],[r,h],[h,k],[k,q]])s.quad(d,c,up(c,-.057),up(d,-.057),0x858371)
 }
}
function tinyBird(s,q,x,y,k=1){
 // Flattened bronze oriole and willow motif; intentionally kept part of
 // the bench casting rather than a stationary, life-size bird in the tree.
 const f=(u,v,d=0)=>q(x+k*u,y+k*v,d)
 const contour=[[-.237,.067],[-.161,.085],[-.127,.132],[-.078,.137],[-.042,.127],[-.026,.101],[.063,.065],[.133,.011],[.203,-.087],[.317,-.168],[.128,-.111],[.063,-.111],[-.052,-.086],[-.106,-.04],[-.116,.031],[-.148,.064],[-.237,.067]]
 for(let i=1;i<contour.length;i++){
  const a=contour[i-1],b=contour[i]
  const center=i<6||i>14?[-.093,.079]:i>8&&i<12?[.127,-.069]:[-.002,-.022]
  s.tri(f(...a),f(...b),f(...center,.0235),i<9?0xbea35f:0x96743e)
 }
 const wing=[[.143,-.081],[.021,-.056],[-.034,.004],[-.019,.047],[.062,.029],[.119,-.011],[.143,-.081]]
 for(let i=1;i<wing.length;i++){
  const [u,v]=wing[i-1],[a,h]=wing[i]
  s.tri(f(u,v,.019),f(a,h,.019),f(.045,-.017,.033),i>3?0x856632:0x76522f)
 }
 const eye=(i,j,d=0)=>f(i-.107,.096+j,.0237+d)
 dial(s,eye,.014*k,0x423523,.006,10)
 dial(s,eye,.0054*k,0xd6b170,.007,8)
 for(const u of [-.05,.041])connect(s,f(u,-.077,.009),f(u-.015,-.138,.002),.007,tarnish,5)
}
function leaf(s,q,x,y,angle,k,c=0x98733e){
 const f=(u,v,d=0)=>q(x+(u*cos(angle)-v*sin(angle))*k,y+(u*sin(angle)+v*cos(angle))*k,d)
 const points=[f(0,0),f(.44,.09),f(.76,.078),f(1,0),f(.61,-.063),f(.31,-.031),f(0,0)]
 for(let i=1;i<points.length;i++)s.tri(points[i-1],points[i],f(.51,.016,.012),shade(c,i<4?1.09:.827))
}
export function birds(w,m,queue){
 const x=737.46,z=323.59,a=-1.39,p=local(x,w.ground(x,z),z,a)
 const volumes=series(p,-.89,.89,.014,.354,5)
 if(!permit(w,volumes))return
 volumes.forEach(v=>queue(...v))
 const s=m.solid,beam=m.mat('beam')
 floor(w,m,p,2.79,.977)
 const box=(u,v,h,l,d,t,c,b=s)=>b.box(...p(u,v,h),l,t,d,c,a,1.22)
 smudge(m,(u,v)=>p(u,v,.028),3.36,1.281,.288)
 // Slats have a shallow fall to shed water. The back faces the meadow;
 // the seat faces the lake on the opposite side of the existing path.
 for(let i=-2;i<=2;i++){
  const v=i*.097,ht=.465+i*.002
  box(0,v,ht,2.296,.086,.059,i%2?0xaf7044:0xa6643b,beam)
  box(0,v-.042,ht+.024,2.293,.006,.01,0xa67342)
  for(const j of pair)s.post(...p(j*.896,v,ht+.03),.013,.008,bronze,.011,8,true)
 }
 for(const j of pair){
  const u=j*.896
  const C=(v,h,x=0)=>p(u+x,v,h)
  for(const i of pair){
   const v=.188*i
   box(u,v,.059,.132,.132,.064,black)
   box(u,v,.094,.103,.106,.018,bronze)
   const heel=[[v,.096],[v*.936,.172],[v*.732,.253],[v*.691,.355],[v*.816,.419]]
   chain(s,heel.map(([v,h])=>C(v,h)),.042,black,7)
   smudge(m,(x,z)=>p(u+x,v+z,.031),.36,.32,.614)
  }
  box(u,0,.402,.093,.57,.081,dark)
  const shell=[[-.223,.413],[-.224,.504],[-.249,.564],[-.218,.631],[-.146,.659],[.147,.684],[.227,.701],[.264,.776],[.287,.911]]
  chain(s,shell.map(([v,h])=>C(v,h)),.027,black,8)
  chain(s,shell.slice(3,7).map(([v,h])=>C(v,h+.018)),.013,0x8c7345,5)
  connect(s,C(.193,.324),C(.308,.96),.032,dark,8,.038,true)
  for(const y of [.317,.668,.901]){
   const d=.192+(y-.32)*.189
   connect(s,C(d,y,-.043),C(d,y,.043),.017,bronze,7,.019,true)
  }
  const points=[[0,.416],[-.049,.368],[0,.262],[.051,.368],[0,.416]]
  chain(s,points.map(([v,h])=>C(v,h)),.018,0x3c4b40,6)
 }
 for(let j=0;j<3;j++){
  const h=.631+.129*j,v=.257+.019*j
  box(0,v,h,2.294,.056,.116,0x985d34+j*0x080403,beam)
  box(0,v+.027,h+.048,2.291,.006,.008,0xb87745)
  for(const i of pair){
   connect(s,p(i*.896,v-.046,h),p(i*.896,v+.048,h),.018,bronze,8,.017,true)
  }
 }
 box(0,.301,.974,2.322,.097,.053,0x895131,beam)
 box(0,.349,.964,2.28,.013,.012,bronze)
 const placard=(u,h,d=0)=>p(u,.332+.152*h+d,.774+h)
 // Stamped openwork with one small central raised emblem.
 const C={beam:0x353e33,wood:0x535644,leaf:0xb89952,coffer:0x334038,tip:0x937345,low:0x434531}
 panel(s,placard,1.505,.321,.004,.012,C,1)
 const q=(u,v,h=0)=>placard(u,v,.012+h)
 tinyBird(s,q,-.092,.016,.741)
 const branch=[[-.632,.072],[-.465,.018],[-.293,-.057],[-.168,-.091],[-.061,-.088],[.174,-.047],[.372,.049],[.673,.114]]
 chain(s,branch.map(([u,v])=>q(u,v,.012)),.0083,bronze,6)
 for(const [u,v,t,k] of [[-.451,.018,-.66,.154],[-.582,.059,.182,.129],[-.346,-.025,1.053,.136],[.305,.029,-.977,.148],[.396,.053,-.523,.143],[.505,.08,-.762,.193],[.524,.079,-.187,.135]]){
  leaf(s,(u,v,d)=>q(u,v,d+.009),u,v,t,k,0x9d8045)
 }
 for(const i of pair)for(const j of pair)connect(s,q(i*.725,j*.127,-.019),q(i*.725,j*.127,.009),.009,bronze,7,.008,true)
}
// Split bamboo, cut ends, tied intersections, and two open sections with
// a deliberate 3 m clear interval, not a fictional locked gate.
function hedge(w,m,queue,A,B,seed,highEnd){
 const s=m.solid,r=rng(seed),L=hypot(A[0]-B[0],A[1]-B[1])
 const angle=atan2(B[1]-A[1],B[0]-A[0])
 const xy=local(A[0],0,A[1],angle)
 const p=(u,v,h)=>{
  const q=xy(u,v+.089*sin(u/L*PI),h);q[1]+=w.ground(q[0],q[2]);return q
 }
 const volumes=series(p,0,L,0,.126,Math.ceil(L/.211))
 if(!permit(w,volumes))return
 volumes.forEach(v=>queue(...v))
 const N=Math.ceil(L/1.208)
 for(let i=0;i<=N;i++){
  const tall=i===highEnd||highEnd===-1&&i===N
  const u=i*L/N,k=tall?.068:r(.041,.054),H=tall?1.035:r(.807,.946)
  const stem=(t,d=0)=>p(u+d*t/H,0,t)
  const color=shade(0xa78f55,r(.822,1.036))
  const pt=stem(-.038)
  s.post(...pt,k,H+.038,color,k*.869,8,true,true)
  for(let j=0;j<4;j++){
   const y=.139+j*H*.212
   s.post(...stem(y),k*1.036,.017,shade(color,.668),k*1.021,8,false,true)
   s.post(...stem(y+.015),k*1.047,.01,shade(color,1.178),k*1.004,8,false,true)
  }
  const base=stem(H)
  s.post(...base,k*.886,.011,0xb4a068,k*.871,8,true)
  s.post(...up(base,.009),k*.612,.005,0x4b3d25,k*.62,9,true)
  if(tall){
   s.post(...stem(H-.171),k*1.09,.086,0x5b4932,k*1.048,12)
   for(let j=0;j<4;j++)s.post(...stem(H-.17+j*.021),k*1.096,.01,0x998554,k*1.067,12,false)
  }
  for(const h of [.238,.685]){
   for(let j=0;j<3;j++){
    const points=[]
    for(let n=0;n<=16;n++){
     const t=TAU*n/16
     points.push(p(u+(k+.014)*cos(t),.026+(k+.044)*sin(t),h+j*.013+.039*sin(t-.5)))
    }
    chain(s,points,.0085,0x645239,4)
   }
  }
  smudge(m,(a,b)=>p(u+a,b,.014),.41,.32,.438)
 }
 for(let j=0;j<N;j++){
  const u=j*L/N,v=(j+1)*L/N
  for(const h of [.247,.704]){
   connect(s,p(u,.041,h),p(v,.041,h+.013),.029,0xb09861,8,.032,true)
   for(let i=1;i<4;i++){
    const d=i/4
    const a=lerpPt(p(u,.041,h),p(v,.041,h+.013),d)
    const b=lerpPt(p(u,.041,h),p(v,.041,h+.013),d+.012)
    connect(s,a,b,.034,0x7a693d,7,.036)
   }
  }
  const sub=4,span=(v-u)/sub
  for(let k=0;k<sub;k++){
   const start=u+k*span,end=start+span
   const H=r(.669,.724)
   for(const sign of pair){
    const c=sign===1?0x95834f:0xab9056
    const m0=sign===1?start:end,m1=sign===1?end:start
    const y=sign*.012
    connect(s,p(m0,y,.25),p(m1,y,H),.016,shade(c,r(.86,1.04)),6,.013,true)
    connect(s,p(m0,y,.227),p(m0,y,.698),.01,0x8d7647,5,.012)
   }
   const U=(start+end)/2
   for(let j=0;j<2;j++){
    connect(s,p(U-.032,.023,.446+j*.019),p(U+.02,.023,.482+j*.019),.007,0x675430,4)
   }
  }
  smudge(m,(a,b)=>p((u+v)/2+a,b,.012),(v-u)*1.5,.456,.176)
 }
}
export function bamboo(w,m,queue){
 hedge(w,m,queue,[-495.66,-427.65],[-494.48,-424.35],13429,-1)
 hedge(w,m,queue,[-493.92,-421.14],[-491.58,-417.43],33618,0)
}

// A low, gently bowed lotus rest. The lip and continuous frame are carved
// stone, not a signed relic. The near side is 0.48 m high.
export function lotusSeat(w,m,queue){
 const x=-1438.36,z=-743.258,a=1.805,flat=local(x,w.ground(x,z),z,a)
 const p=(u,v,h)=>flat(u,v-.128*u*u,h)
 const volumes=series(p,-.926,.926,0,.329,6)
 if(!permit(w,volumes))return
 volumes.forEach(v=>queue(...v))
 const s=m.solid,stone=m.mat('heritageTrim')
 const color={beam:0x767d6d,wood:0x9d9e8e,low:0x898d7a,coffer:0x949481,tip:0xbebba2,leaf:0xbdba9f}
 const top=1.179
 for(const sign of pair){
  const curve=sign*.735,theta=a+Math.atan(-.256*curve)
  const [X,Y,Z]=p(curve,0,0),f=local(X,Y,Z,theta)
  const plate=(u,y,d=0)=>f(u,d+.222,y+.188)
  for(const [h,w,d,t,c] of [[.05,.519,.532,.143,0x868779],[.132,.437,.473,.061,0xa09c8c],[.207,.353,.439,.112,0x929581],[.266,.427,.463,.045,0xaeac97],[.311,.5,.516,.071,0x8f9485]]){
   s.box(...f(0,0,h),w,t,d,c,theta)
  }
  panel(s,plate,.264,.091,0,.013,color,0)
  for(let i=-1;i<=1;i++)rosette(s,(u,v,d)=>plate(u+i*.078,v,.004+d),.029,0x88896c,5)
  smudge(m,(u,v)=>f(u,v,.012),1.03,.867,.591)
 }
 smudge(m,(x,z)=>p(x,z,.007),3.36,1.62,.35)
 const shape=[[.293,.258],[.321,.251],[.338,.303],[.371,.308],[.395,.283],[.417,.294],[.434,.304],[.477,.292],[.497,.263]]
 const corners=(u,j,t)=>{
  const [y,d]=shape[j]
  const trim=1-.38*max(0,(abs(u)-.999)/.18)
  return p(u,t*trim*d,y)
 }
 const count=18
 for(let i=0;i<count;i++){
  const l=(-1+2*i/count)*top,r=(-1+2*(i+1)/count)*top
  const [u,v,du,dv]=cell((7*i+3)%16)
  for(const side of pair)for(let k=1;k<shape.length;k++){
   const c=[0x959886,0x808372,0x98967f,0xb6af95,0x888d7d,0x9e9e8f,0xb4b095,0xbebca7][k-1]
   s.quad(corners(l,k-1,side),corners(r,k-1,side),corners(r,k,side),corners(l,k,side),c)
  }
  const q=side=>corners(l,8,side),t=side=>corners(r,8,side)
  // Three large stones rather than eighteen narrow, repetitive top seams.
  const [x0,z0,dx,dz]=cell(Math.floor(i/6)*7)
  stone.quad(q(-1),q(1),t(1),t(-1),0xc3c4b1,dx,dz/6,null,x0,z0+dz*(i%6)/6)
  s.quad(corners(l,0,-1),corners(r,0,-1),corners(r,0,1),corners(l,0,1),0x707462)
 }
 for(const sign of pair){
  const u=top*sign
  for(let j=1;j<shape.length;j++){
   s.quad(corners(u,j-1,-1),corners(u,j,-1),corners(u,j,1),corners(u,j-1,1),0x999d8d)
  }
 }
 // Sculpted lotus flowers on the central apron. The large curved seat
 // itself remains clear, with only an incised ripple near each end.
 for(let j=-2;j<=2;j++){
  const d=.299*j
  const f=(u,v,h=0)=>p(d+u,.312+h,.376+v)
  for(let n=0;n<2;n++){
   const x0=-.1495+n*.1495,x1=x0+.1495
   s.quad(f(x0,-.052,-.013),f(x1,-.052,-.013),f(x1,.046,-.02),f(x0,.046,-.02),0x848b75)
   s.quad(f(x0,.044,-.023),f(x1,.044,-.023),f(x1,.036,-.001),f(x0,.036,-.001),0xaba58f)
   s.quad(f(x0,-.043,-.005),f(x1,-.043,-.005),f(x1,.036,-.002),f(x0,.036,-.002),0x8e927c)
  }
  for(let i=-3;i<=3;i++){
   const t=i*.416
   const petal=(x,y,z=0)=>f(x*cos(t)-y*sin(t),x*sin(t)+y*cos(t)-.043,z)
   const c=petal(0,.066,.013),l=petal(-.017,.057),r=petal(.017,.057),tip=petal(0,.099),b=petal(0,.014)
   s.tri(l,c,tip,0xadae98);s.tri(tip,c,r,0xbab69a);s.tri(r,c,b,0x96967e);s.tri(b,c,l,0x848873)
  }
  for(const sign of pair)connect(s,f(sign*.022,-.051),f(sign*.147,-.036),.006,0x7c806e)
 }
 for(const sign of pair){
  for(let j=0;j<3;j++){
   const radius=.077+j*.029,center=sign*.862
   const lines=[]
   for(let i=0;i<=14;i++){
    const t=PI*(.18+i*.118)
    lines.push(p(center+radius*cos(t),radius*sin(t),.499))
   }
   chain(s,lines,.0037,0x7e836d,4)
  }
 }
}

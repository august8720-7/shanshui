import {atPath} from './anchors.js'
// Fine cover tiles and drainage at the two already-authored entrance bays.
// The maker's original rolls, lettering, bracket silhouette and slope stay.
// All new metalwork/weathering is an interpretation, not a replica survey.
import {PI,TAU,sin,cos,abs,min,max,mix,shade,hypot,rng,parallel} from '../../src/math.js'
import {add,lerpPt} from '../../src/mesh.js'
import {local} from '../../src/craft.js'
import {conform} from '../../src/paving.js'
import {up,connect,pair} from './craft.js'
import {cell} from './stone.js'

const X=-1078.72,Z=1870.03,A=.183,K=1.19
const mix3=(p,q,r,u,v)=>[p[0]*(1-u-v)+q[0]*u+r[0]*v,p[1]*(1-u-v)+q[1]*u+r[1]*v,p[2]*(1-u-v)+q[2]*u+r[2]*v]
function fireClay(w,m){
 const rotating=m.rotary?.(X,Z,2)??m,s=rotating.solid
 const G=local(X,w.ground(X,Z),Z,A)
 const rnd=rng(15001)
 for(const face of rotating===m?pair:[1]){
  const node=(u,t)=>G(3.58*K*u*(.71+.29*t),face*1.585*K*t,
    4.14*K+1.2*K*(1-t)*(1-.235*t)+abs(u)**3*.46*(1+t))
  const roll=(i,t)=>{
   const x=Math.floor(i/5)*.25-1
   return up(lerpPt(node(x,t),node(x+.25,t),(i%5)/5),.019)
  }
  // The cover rolls are straight on each of the original four courses.
  // The pan between two rolls follows the diagonal of the old roof quad.
  function pan(i,t,h){
   const j=min(7,Math.floor(i/5)),l=min(3,Math.floor(t*4))
   const u=i/5-j,v=t*4-l,a=j*.25-1,b=l*.25
   const P=node(a,b),Q=node(a+.25,b),R=node(a+.25,b+.25),T=node(a,b+.25)
   return up(u>v?mix3(P,Q,R,u-v,v):mix3(P,T,R,v-u,u),h)
  }
  for(let i=1;i<40;i++){
   for(let j=0;j<4;j++){
    const P=roll(i,j/4),Q=roll(i,(j+1)/4)
    const L=hypot(Q[0]-P[0],Q[1]-P[1],Q[2]-P[2])
    const dx=(Q[0]-P[0])/L,dy=(Q[1]-P[1])/L,dz=(Q[2]-P[2])/L
    const axial=hypot(dx,dz),sx=dz/axial,sz=-dx/axial
    // Shallow, overlapping half-round clay collars. No repeated coplanar
    // shells: only a 17–29 mm lip stands proud of the original tube.
    const cap=(t,angle,r)=>{
     const c=cos(angle)*r,b=sin(angle)*r
     return add(lerpPt(P,Q,t),[sx*b-dx*dy*c/axial,axial*c,sz*b-dz*dy*c/axial])
    }
    for(let k=0;k<2;k++){
     const t=(k?.837:.319)+rnd(-.044,.044),u=t-rnd(.019,.031)
     const base=j<3?0x454e4e:0x4c5353
     const cover=shade(base,rnd(.83,1.18)),T=shade(cover,1.164)
     const r=.051+.007*t
     let q
     for(let f=-2;f<=2;f++){
      const angle=f*.741
      const now=[cap(u,angle,r-.004),cap(t,angle,r+.0075),cap(t+.015,angle,r-.003)]
      if(q){
       s.quad(q[0],now[0],now[1],q[1],f===0?T:cover)
       s.quad(q[1],now[1],now[2],q[2],shade(cover,.68))
      }
      q=now
     }
    }
   }
   const end=roll(i,1),p=local(...end,A)
   const mark=(u,v,h=0)=>p(u,face*(.079+h),v-.036)
   // A small pressed petal, not another sign or a commercial crest.
   const color=[0x636c69,0x7d827a,0x59636a,0x6d766c][i%4]
   for(let j=0;j<5;j++){
    const t=j*TAU/5
    const leaf=(r,d=0,z=0)=>mark(sin(t)*r+cos(t)*d,cos(t)*r-sin(t)*d,z)
    const a=leaf(.003),b=leaf(.019,-.009),c=leaf(.034),d=leaf(.019,.009),e=leaf(.021,0,.006)
    s.tri(a,b,e,shade(color,.84));s.tri(b,c,e,shade(color,.88))
    s.tri(c,d,e,shade(color,1.19));s.tri(d,a,e,shade(color,1.09))
   }
  }
  // Hand-laid overlaps in the valley of the pan; broken rhythm kept subtle.
  for(let i=1;i<39;i++){
   const tile=shade(0x454c4f,rnd(.88,1.083))
   for(let j=1;j<=7;j++){
    const t=(j+rnd(-.082,.082))*.125
    const q=(u,v,h)=>pan(i+u,t+v,h)
    const width=rnd(.003,.008)
    s.quad(q(.18,-width,.004),q(.82,-width,.004),q(.82,0,.013),q(.18,0,.013),shade(tile,1.17))
    s.quad(q(.18,0,.013),q(.82,0,.013),q(.82,.005,.005),q(.18,.005,.005),shade(tile,.63))
   }
   const T=pan(i+.5,1,-.014)
   const p=local(...T,A)
   const f=(u,v,h=0)=>p(u,face*(.051+h),v)
   const span=.057
   s.quad(f(-span,0),f(span,0),f(.033,-.081),f(-.033,-.081),0x374040)
   s.tri(f(-.033,-.081),f(.033,-.081),f(0,-.107,.006),0x454e50)
   s.quad(f(-span,0),f(span,0),f(span,.034,-.093),f(-span,.034,-.093),0x656a65)
   s.tri(f(-.024,-.03,.004),f(.024,-.03,.004),f(0,-.074,.006),i%3===0?0x81817a:0x636c69)
  }
 }
}
// Flush stone runners and grate sockets in the station-side approach only.
// These insets cover neither a yellow line nor the middle field of Dot02.
function apron(w,m){
 const p=atPath(w,3568)
 if(!p||p.type!==0||abs(p.w-4.47)>.001||abs(p.f[0]+1078)>.01)return
 const e=p.segments[0],s=m.solid,stone=m.mat('heritageTrim')
 const point=(u,v)=>{
  const [x,z]=parallel(e,v,u)
  return [x,0,z]
 }
 const lap=(sheet,u,U,a,b,d,c,idx=null)=>{
  const [x,y,du,dv]=idx===null?[0,0,1,1]:cell(idx)
  conform(w,sheet,[point(u,a),point(U,a),point(U,b),point(u,b)],[x,y,x+du,y,x+du,y+dv,x,y+dv],c,d)
 }
 for(const side of pair){
  const centre=2.117*side
  const drain=(u,U,a,b,h,c)=>lap(s,centre+u,centre+U,3.39+a,3.39+b,.071+h,c)
  drain(-.095,.095,0,.781,.006,0x464943)
  drain(-.076,.076,.027,.752,.009,0x252d2a)
  for(let i=0;i<=12;i++){
   const a=.035+.0584*i
   drain(-.082,.082,a,a+.012,.0103,0x6f766e)
   drain(-.082,.082,a+.012,a+.017,.011,0x81847b)
  }
  for(const x of [-.071,-.006,.060])drain(x,x+.012,.027,.752,.013,0x59635c)
 }
 // One existing longitudinal joint accepts a threshold 1.4 centimetres
 // above the base. Two subdued chisel lines, with no text or emblem.
 const start=e.len-.125,stop=e.len-.014
 for(let j=0;j<8;j++){
  const a=(j-4)*.48
  lap(stone,a,a+.48,start,stop,.076,j%3===0?0x9f9f8e:0xb7b5a7,(j*7)%16)
 }
 for(const v of [start-.026,stop+.002])lap(s,-1.929,1.929,v,v+.023,.079,0x777e75)
}
// A weathering band on the original ten-sided shaft. The rust freckles,
// shoe studs and few exposed fibres follow its real taper, not a round
// cylinder hovering outside the ten corners.
function shoes(w,m){
 const F=local(X,w.ground(X,Z),Z,A),s=m.solid,rnd=rng(737)
 for(const side of pair){
  const P=F(2.36*K*side,0,0)
  const radius=h=>.235*K-.023*h/4.38
  const normal=t=>[-cos(t),.00525,sin(t)]
  const offset=(n,r,h)=>add([P[0],P[1]+h,P[2]],n,r)
  // Thin temper joins adhere to the 16-sided cast-bronze shoes of Dot01.
  for(let j=0;j<16;j++){
   const t=(j+.5)*TAU/16,N=normal(t)
   const stud=(u,h,d)=>add(offset(N,.324*cos(PI/16)+d,h),[sin(t),0,cos(t)],u)
   const low=stud(0,.661,-.003),high=stud(0,.661,.012)
   connect(s,low,high,.0125,0x655035,6,.0095,true)
   connect(s,high,stud(0,.661,.0136),.006,0xb69c71,6,.004,true)
   s.quad(stud(-.054,.636,.002),stud(.054,.636,.002),stud(.054,.642,.002),stud(-.054,.642,.002),j%4===1?0x6f664c:0x615940)
  }
  for(let j=0;j<10;j++){
   const theta=j*TAU/10,a=normal(theta),b=normal(theta+TAU/10)
   const skin=(t,h,d=.0044)=>offset(lerpPt(a,b,t),radius(h)+d,h)
   const stage=(t,h,d,c)=>s.vertex(skin(t,h,d),lerpPt(a,b,t),c,t,h)
   const a0=stage(0,.806,.002,0x583127),b0=stage(1,.806,.002,0x583127)
   const a1=stage(0,1.143,.004,0x773c29),b1=stage(1,1.143,.004,0x773c29)
   const a2=stage(0,1.523+.068*cos(theta*2),.003,0x824430),b2=stage(1,1.523+.068*cos((theta+TAU/10)*2),.003,0x824430)
   s.ind.push(a0,b0,b1,a0,b1,a1,a1,b1,b2,a1,b2,a2)
   for(let k=0;k<9;k++){
    const t=rnd(.052,.936),h=rnd(.822,1.241),l=rnd(.011,.196),dx=rnd(.006,.011)
    const aa=skin(t,h,.007),bb=skin(t+dx,h+.005,.007)
    const cc=skin(t+.005,h+l,.007),dd=skin(t-dx,h+.63*l,.007)
    s.quad(aa,bb,cc,dd,k%5===1?0x8e4f2c:0x623321,1,1,lerpPt(a,b,t))
   }
  }
 }
}
export function porch(w,m){
 shoes(w,m)
 fireClay(w,m)
 apron(w,m)
}

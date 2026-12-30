// Water-facing ashlar for single *procedural* masonry spans. Not a record
// of the physical masonry, a new route, or a change to the barrel clearance.
// The six authored causeway arches and the two Ji Hong models are excluded.
import {BANK} from '../../src/world.js'
import {deckPoint} from '../../src/landscape.js'
import {rng,shade} from '../../src/math.js'
import {atPath} from './anchors.js'
import {rail} from './rail.js'
import {course} from './course.js'
import {cell} from './stone.js'
import {rosette} from './craft.js'
const {abs,ceil,max,min,sqrt,round,floor}=Math

// Names here identify the owning chapter, not the proper names of bridges.
// 315 has no name in lake.bin. 1399 is the short, single span in the lake
// model; never project its key onto the other multisegment path of that name.
export const spans=Object.freeze({
 court:[315],lotus:[1399],xiling:[118],bai:[119],duan:[121],west:[278,279,282,283]
})
export const walkways=[315,1399]
const palette={
 court:[0xc5c1ad,0xdfd8c0,0x93958a],
 lotus:[0xc0bfb1,0xdbd3ba,0x8a998f],
 xiling:[0xb0b6ab,0xd4d0c2,0x828d81],
 bai:[0xc5c8bf,0xd8ddcd,0x88998f],
 duan:[0xd1cfc2,0xe2deca,0x959a8f],
 west:[0xbabbb2,0xd4d1c2,0x868e83]
}
export function barrel(w,p){
 if(!p||p.arch||p.type!==3||p.segments.length!==1)return null
 const e=p.segments[0]
 if(abs(e.len-p.len)>.001||abs(e.dx*e.l[0]+e.dz*e.l[1])>.0001||
    abs(e.dx*e.r[0]+e.dz*e.r[1])>.0001)return null
 // Match the existing intrados, sampled with the native .82 m key.
 const half=p.w/2,length=e.len,mid=length/2,r=min(9,length*.29)
 const count=ceil(length/.82),pitch=length/count
 function section(k,hand){
  const d=length*k/count
  const [x,top,z]=deckPoint(w,e,d,hand*half)
  const t=(d-mid)/r
  const y=abs(t)>1?-.63:-.05+sqrt(max(0,1-t*t))*(BANK+p.rise-.93)
  return {x,z,d,y,top}
 }
 function point(hand,d,y,depth){
  const v=hand*(half+depth)
  return [e.x+d*e.dx-v*e.dz,y,e.z+d*e.dz+v*e.dx]
 }
 return {e,count,pitch,section,point,mid,r}
}

// Flat courses are cut *by* the arch, not pinched into a fan at its spring.
// A running joint may cross several of the legacy .82 m segments; continue
// the same texture, colour and bed elevation across those invisible breaks.
// All corners are clipped in local metres before any Float32 conversion.
function levelBed(t,P,hand,profile,index,base,wet){
 const {e,mid}=profile,normal=[-hand*e.dz,0,hand*e.dx]
 const pitch=index===119||index===121?.348:index===118?.327:.304
 const length=pitch*2.49,foot=-.144
 function crop(poly,distance){
  const next=[]
  let a=poly[poly.length-1],ha=distance(a)
  for(const b of poly){
   const hb=distance(b)
   if((ha<0)!==(hb<0)){
    const f=ha/(ha-hb)
    next.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])
   }
   if(hb>=0)next.push(b)
   a=b;ha=hb
  }
  return next
 }
 return (a,b,outer,high)=>{
  const h=high(a),k=high(b),u=outer(a),v=outer(b)
  const H=(k-h)/(b.d-a.d),L=(v-u)/(b.d-a.d)
  const first=max(0,floor((min(u,v)-foot)/pitch)),last=ceil((max(h,k)-foot)/pitch)
  for(let row=first;row<last;row++){
   const lower=foot+row*pitch+.0056,upper=lower+pitch-.0112
   const start=mid+length*((row&1)?.49:0)+Math.sin(row*2.1+index)*.062
   const seam=j=>start+j*length+.069*Math.sin(j*3.93+row*4.87+index)
   const j0=floor((a.d-start)/length)-1,j1=ceil((b.d-start)/length)+1
   for(let j=j0;j<j1;j++){
    const s=seam(j)+.0076,E=seam(j+1)-.0076
    const x=max(a.d,s),X=min(b.d,E)
    if(X-x<.0027)continue
    let poly=[[x,lower],[X,lower],[X,upper],[x,upper]]
    poly=crop(poly,([d,y])=>y-(u+(d-a.d)*L)-.005)
    if(poly.length<3)continue
    poly=crop(poly,([d,y])=>h+(d-a.d)*H-y-.006)
    if(poly.length<3)continue
    // A tiny corner (less than a few mm) may otherwise collapse at the
    // far edge of the lake. The uncut mortar face remains behind it.
    for(let i=poly.length-1;i>=0&&poly.length>=3;i--){
     const [x,y]=poly[i],A=poly[(i+poly.length-1)%poly.length],B=poly[(i+1)%poly.length]
     const d=A[0]-x,z=A[1]-y
     if(d*d+z*z<.000009||abs(d*(B[1]-y)-z*(B[0]-x))<.000009)poly.splice(i,1)
    }
    if(poly.length<3)continue
    const rand=rng(778253+index*7907+row*1234+j*73)
    const depth=rand(.020,.027)
    const colour=shade(row===0?wet:base,rand(.927,1.037)*(row===1?.926:1))
    const [U,V,W,Z]=cell(floor(rand(0,16)),rand()>.5,rand()>.5)
    if(hand===-1)poly.reverse()
    const first=t.pos.length/3
    for(const [d,y]of poly)t.vertex(P(d,y,depth),normal,colour,
     U+W*(d-s)/(E-s),V+Z*(y-lower)/(upper-lower))
    for(let i=2;i<poly.length;i++)t.ind.push(first,first+i-1,first+i)
   }
  }
 }
}

// World UV follows the stone, not the shoreline, including the short radial
// skew at the voussoirs. The joint and both end cuts sit on the *outside* of
// the old wall. Winding is reversed on the opposite face of the bridge.
function bank(m,profile,hand,index,colors){
 const {section,count,pitch,point,mid,r}=profile
 const [body,ring,water]=colors
 const s=m.solid,t=m.mat('heritageTrim'),g=rng(271833+index*719)
 const P=(d,y,h)=>point(hand,d,y,h)
 const dual=(a,b,c,d,col,tex=false)=>{
  if(!tex){
   if(hand===1)s.quad(a,b,c,d,col)
   else s.quad(b,a,d,c,col)
   return
  }
  const [u,v,l,h]=cell(floor(g(0,16)),g()>.5,g()>.5)
  if(hand===1)t.face(a,b,c,d,col,[u,v,u+l,v,u+l,v+h,u,v+h])
  else t.face(b,a,d,c,col,[u+l,v,u,v,u,v+h,u+l,v+h])
 }
 const dress=levelBed(t,P,hand,profile,index,body,water)
 const reach=min(mid-.043,r+(index===119||index===121?11.45:8.9))
 const closest=round(mid/pitch-.5)
 for(let k=0;k<count;k++){
  const a=section(k,hand),b=section(k+1,hand)
  if(abs((a.d+b.d)*.5-mid)>reach)continue
  const spring=a.y>-.1||b.y>-.1
  const summit=spring&&k===closest&&count%2===1
  const outer=A=>spring?A.y+.432:-.144
  const high=A=>A.top-.215
  if(high(a)>outer(a)&&high(b)>outer(b)){
   dual(P(a.d,outer(a),.008),P(b.d,outer(b),.008),P(b.d,high(b),.008),P(a.d,high(a),.008),0x686d66)
   dress(a,b,outer,high)
   // Preserve the prior colour sequence on the dressed arch and coping.
   const oldCells=max(1,round((high(a)-outer(a)+high(b)-outer(b))/.841))
   for(let l=0;l<5*oldCells;l++)g()
  }
  // One recessed shadow channel and one pale weathering strip. The
  // unbroken 42 mm line at the top belongs to the existing deck.
  dual(P(a.d,high(a),.024),P(b.d,high(b),.024),P(b.d,b.top-.048,.024),P(a.d,a.top-.048,.024),0x606559)
  dual(P(a.d+.009,a.top-.179,.038),P(b.d-.009,b.top-.179,.038),
   P(b.d-.009,b.top-.052,.038),P(a.d+.009,a.top-.052,.038),shade(ring,g(.89,1.02)),true)
  dual(P(a.d,a.top-.052,.038),P(b.d,b.top-.052,.038),P(b.d,b.top-.041,.001),P(a.d,a.top-.041,.001),body)
  if(!spring)continue
  // Arch barrel. The base segment is the actual old line, not an ellipse
  // reconstructed with more segments; no daylight cracks at the haunch.
  const skew=A=>.233*(A.d-mid)/r
  const inner=(q,dir)=>P(q.d+dir*.011,q.y+.009,.038)
  const rim=(q,dir)=>P(q.d+skew(q)+dir*.014,outer(q),.038)
  const front=summit?.098:g(.063,.077)
  const key=summit?.066:0
  const A=inner(a,1),B=inner(b,-1),C=rim(b,-1),D=rim(a,1)
  const shift=abs(a.y-b.y)>.68?.009:.022
  const E=P(a.d+shift,a.y+.026,front),F=P(b.d-shift,b.y+.026,front)
  const G=P(b.d+skew(b)-shift*1.06,outer(b)-.014+key,front)
  const H=P(a.d+skew(a)+shift*1.06,outer(a)-.014+key,front)
  dual(P(a.d,a.y+.004,.031),P(b.d,b.y+.004,.031),
   P(b.d+skew(b),outer(b),.031),P(a.d+skew(a),outer(a),.031),0x696d63)
  const color=shade(ring,summit?1.033:g(.899,1.025))
  dual(A,B,F,E,shade(body,.72)); dual(B,C,G,F,shade(body,.87))
  dual(C,D,H,G,ring);dual(D,A,E,H,shade(body,.92))
  dual(E,F,G,H,color,true)
  // A quiet eight-lobed boss in low relief, matched on both cheeks.
  // On even-segment arches the centre is a joint; straddle the seam
  // using a separate, centred cap rather than offsetting the motif.
  if(summit&&count%2===1){
   const F=(u,y,h=0)=>P(mid+hand*u,a.y+.249+y,front+.003+h)
   rosette(s,F,.144,shade(body,1.014),8,.219)
  }
 }
 if(count%2===0){
  const y=section(count/2,hand).y+.233
  const F=(u,v,h=0)=>P(mid+hand*u,y+v,.113+h)
  const u=.247,k=.184
  const pairs=[[-u,-k],[u,-k],[u,k],[-u,k]]
  for(let i=0;i<4;i++){
   const a=pairs[i],b=pairs[(i+1)%4]
   s.quad(F(...a,-.062),F(...b,-.062),F(...b),F(...a),shade(body,i===2?1.061:.85))
  }
  s.quad(F(-u,-k),F(u,-k),F(u,k),F(-u,k),body)
  rosette(s,(a,b,h=0)=>F(a,b,h+.003),.132,shade(ring,.979),8,.217)
 }
}
export function vaults(w,m,id){
 for(const index of spans[id]||[]){
  const p=atPath(w,index),frame=barrel(w,p)
  if(!frame)continue
  m.section('vault:'+index,192,b=>{
   for(const hand of [-1,1])bank(b,frame,hand,index,palette[id])
  })
  if(walkways.includes(index))m.section('walkway:'+index,151,b=>{
   rail(w,b,p,index===315?'cove':'ribbon')
   for(const e of p.segments)course(w,b,e,{tone:index===315?'salt':'jade',height:.011,trim:true,
    border:.183,block:.932,start:.23,end:e.len-.23})
  })
 }
}

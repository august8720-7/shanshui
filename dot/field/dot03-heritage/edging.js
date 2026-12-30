// Detail the last few courses of the three existing approaches. All marks
// remain inside the paved footprint. Centres, grade control and clear width
// are untouched. These are visual repairs, not measured municipal fixtures.
import {deckPoint} from '../../src/landscape.js'
import {conform} from '../../src/paving.js'
import {rng,shade,parallel,edgeDist} from '../../src/math.js'
import {atPath} from './anchors.js'
import {cell} from './stone.js'
const approaches={
 su:[138,0,.92,43.34,0x939c94,0x755e40],
 bai:[133,-1,96.26,137.54,0x949e9c,0x797f70],
 xiling:[9,-1,32.48,46.68,0xa5a397,0x876548]
}
// A flush slotted cast-iron insert. Pressed rib and recessed dark webs at
// different heights read at eye level and resolve to a quiet grey at range.
function grate(s,q,length,shadeTone){
 const A=.032,B=length-.032,L=-.078,R=.078
 const slab=(a,b,l,r,h,c)=>s.quad(q(a,l,h),q(b,l,h),q(b,r,h),q(a,r,h),c)
 slab(A,B,L,R,.004,0x435049)
 slab(A+.046,B-.046,L+.018,R-.018,.007,0x232e2b)
 const k=Math.max(6,Math.floor((B-A-.104)/.054))
 for(let i=0;i<=k;i++){
  const u=A+.051+(B-A-.102)*i/k
  const a=u-.011,b=u+.011,l=L+.014,r=R-.014
  slab(a,b,l,r,.011,(i%4===0)?0x68726a:0x535f5a)
  s.quad(q(b,l,.011),q(b,r,.011),q(b+.006,r,.007),q(b+.006,l,.007),0x79817b)
 }
 for(const u of [A+.024,B-.024])for(const side of [-1,1]){
  const x=q(u,side*.043,.004)
  s.post(...x,.011,.006,shadeTone,.01,6,true,false)
 }
}
function block(m,q,hue,tone,kind,rand,length){
 const stone=m.mat('heritageTrim')
 const s=m.solid
 const [u,v,du,dv]=cell(Math.floor(rand(0,16)),rand()>.5,rand()>.5)
 const a=.006,b=length-.006,c=-.104,d=.104
 const top=shade(hue,rand(.91,1.08))
 stone.quad(q(a,c,0),q(b,c,0),q(b,d,0),q(a,d,0),top,du,dv,[0,1,0],u,v)
 for(const sign of [-1,1]){
  const r=.104*sign,R=.115*sign
  s.quad(q(a,r,0),q(b,r,0),q(length,R,-.009),q(0,R,-.009),shade(top,sign>0?.72:1.13))
  s.quad(q(0,R,-.009),q(length,R,-.009),q(length,R,-.041),q(0,R,-.041),0x686c61)
 }
 for(const [u,v]of [[a,0],[b,length]]){
  s.quad(q(u,c,0),q(u,d,0),q(v,.115,-.011),q(v,-.115,-.011),v?0x626b67:0x818a82)
 }
 if(kind)grate((m.within?.(42)??m).solid,q,length,tone)
}
export function edgework(w,m,id){
 if(id==='yue')return landing(w,m)
 const spec=approaches[id]
 if(!spec)return
 const [index,slot,start,end,hue,tone]=spec
 const p=atPath(w,index),e=p?.segments.at(slot)
 if(!e||e.len<end||p.type!==(id==='xiling'?1:2))return
 const radius=p.w*.5-.1175,rand=rng(index*3167)
 m.section('edging:'+index,88,sub=>{
  const n=Math.round((end-start)/.917),length=(end-start)/n
  for(let j=0;j<n;j++){
   const d=start+j*length,D=d+length
   for(const side of [-1,1]){
    // Keep original crossings open. The last western stones also stay
    // clear of the existing Mucai pavilion's slightly projecting base.
    if(id==='su'&&side===1&&d<16.12&&D>6.75)continue
    if(id==='xiling'&&side===1&&D>45.84)continue
    const h=p.type===1?.021:.031
    const q=(u,v,l)=>deckPoint(w,e,d+u,side*(radius+v),h+l)
    const slot=(j+(side===1?2:3))%(id==='xiling'?8:15)===0
    block(sub,q,hue,tone,slot,rand,length)
   }
  }
 })
}

// The south entrance to the existing Yue hall meets path 610 at a very
// shallow skew. The original tile edge forms a hard rectangular notch in
// the asphalt. Follow the actual split lines of the DEM; cross-lay grey
// stone and pale, weathered runners. No new route or real crossing claim.
export function crossFrame(w){
 const walk=atPath(w,3559),road=atPath(w,610)
 if(!walk||!road||walk.w!==4.84||road.w!==10)return null
 const E=walk.segments[0],e=road.segments.find(e=>edgeDist(e,-1176,-1011)<1)
 if(!e)return null
 const r=road.w*.5,width=walk.w*.5
 const n=(x,z)=>e.dx*(z-e.z)-e.dz*(x-e.x)
 function point(u,v){
  const s=parallel(E,0,u),t=parallel(E,E.len,u)
  const a=n(...s),b=n(...t)
  const d=(a-v)/(a-b)
  // The two precomputed mitres differ by 0.04 to 0.13 m near the kerbs.
  // Solving d separately for each u, rather than projecting a rectangle,
  // keeps both ends exactly on the original road's outside edge.
  const x=s[0]+d*(t[0]-s[0]),z=s[1]+d*(t[1]-s[1])
  return [x,w.ground(x,z)+.082,z]
 }
 return {point,r,width,e,E}
}
function landing(w,m){
 const frame=crossFrame(w)
 if(!frame)return
 const {point,r,width}=frame
 m.section('transition:610',558,model=>{
  const stone=model.mat('heritageTrim'),s=model.solid,random=rng(6853559)
  const W=width+.015
  function lay(U,V,a,b,c,top=.082,flat=false){
   const [u,v,du,dv]=cell(Math.floor(random(0,16)),random()>.5,random()>.5)
   const sides=[point(U,a),point(V,a),point(V,b),point(U,b)]
   conform(w,flat?s:stone,sides,[u,v,u+du,v,u+du,v+dv,u,v+dv],c,top)
  }
  // The two side bands quiet the cut between the original stone and
  // asphalt. Their top is below 45 mm above the underlying driving lane.
  for(const k of [-1,1]){
   const lamp=(u,U,v,V,tone,y=.082)=>lay(k*u,k*U,v,V,tone,y)
   for(let j=0;j<10;j++){
    const v=-r+j
    lamp(W-.171,W,v,v+1,shade(0x696d69,random(.92,1.09)))
    lamp(W-.218,W-.171,v,v+1,shade(0x495252,random(.92,1.07)))
   }
   for(let i=0;i<5;i++){
    const a=-W+i*W*.4,b=a+W*.4
    lay(a,b,k*r,k*(r+.21),shade(0x888d81,random(.92,1.06)))
    lay(a,b,k*(r+.21),k*(r+.58),shade(0xafada2,random(.91,1.09)))
   }
   // Fine, flush drainage scores, deliberately not an embossed warning.
   for(let j=0;j<3;j++){
    const v=k*(r+.086+.046*j)
    lay(-W+.12,W-.12,v,v+k*.017,0x4b524d,.089,true)
   }
  }
  const u=W-.218
  for(let i=0;i<10;i++){
   const at=i-r
   const a=at+.236,b=at+.764
   // Offset joints by a half-course. Only the lighter runners cross the
   // existing approach. Irregularity is restricted to individual blocks.
   for(const [v,V,lite]of [[at,a,false],[a,b,true],[b,at+1,false]]){
    const block=lite?4:5
    for(let j=0;j<block;j++){
     const t=-u+2*u*j/block,T=-u+2*u*(j+1)/block
     lay(t,T,v,V,shade(lite?0xb4b6af:0x535b5a,random(.935,1.06)))
    }
   }
  }
 })
}

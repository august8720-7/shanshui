// Sample the *existing* two-triangle deck and then lay individual courses.
// A point on the inside of a bend uses the original mitre, not a straight
// perpendicular offset. The centreline, crown, snaps and collision stay put.
import {min,max,abs,shade,tint,rng,floor,clamp} from '../../src/math.js'
import {deckPoint} from '../../src/landscape.js'
import {conform} from '../../src/paving.js'
import {cell} from './stone.js'

export function deckFace(w,e){
 const p=e.path,s=p.w*.5
 const hill=w.ground(e.x,e.z)>1.16||w.ground(e.bx,e.bz)>1.16
 const n=Math.ceil(e.len/(p.arch?.74:p.type===3||p.name==='霁虹桥'?1.5:hill?3.45:13))
 const step=e.len/n
 const rows=Array.from({length:n+1},(_,i)=>[deckPoint(w,e,i*step,-s),deckPoint(w,e,i*step,s)])
 const at=(d,off,h=0)=>{
  const i=min(n-1,max(0,floor(d/step))),t=clamp(d/step-i),u=clamp(.5+off/p.w)
  const A=rows[i][0],C=rows[i+1][1],B=u>=t?rows[i][1]:rows[i+1][0]
  const c=min(t,u),b=abs(t-u),a=1-b-c
  const v=[a*A[0]+b*B[0]+c*C[0],a*A[1]+b*B[1]+c*C[1]+h,a*A[2]+b*B[2]+c*C[2]]
  if((p.type===2||p.type===0)&&hill)v[1]=w.ground(v[0],v[2])+(p.type===2?.081:.06)+h
  return v
 }
 return {step,n,at,hill}
}
// The two offsets of a mitred span have unequal longitudinal endpoints.
// Intersect each rectangular lap with the original pair of triangles. This
// keeps the paving truly perpendicular and the deck camber deterministic.
function trim(poly,axis,bound,sign){
 const out=[]
 if(!poly.length)return out
 let a=poly.at(-1),s=sign*(a[axis]-bound)
 for(const b of poly){
  const t=sign*(b[axis]-bound)
  if(s*t<0){
   const r=s/(s-t)
   out.push([a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r,a[2]+(b[2]-a[2])*r])
  }
  if(t>=0)out.push(b)
  a=b;s=t
 }
 return out
}
function mitres(w,e,n,h){
 const p=e.path,half=p.w/2
 const node=(i,o)=>{
  const [x,y,z]=deckPoint(w,e,e.len*i/n,o,h)
  return [(x-e.x)*e.dx+(z-e.z)*e.dz,o,y]
 }
 const strips=[]
 for(let j=0;j<n;j++){
  const A=node(j,-half),B=node(j,half),C=node(j+1,half),D=node(j+1,-half)
  strips.push({x0:min(A[0],B[0]),x1:max(C[0],D[0]),tri:[[A,B,C],[A,C,D]]})
 }
 function clip(ground,d,D,l,L,tone,inv,u,v,du,dv){
  for(const {x0,x1,tri} of strips){
   if(x0>D-1e-5||x1<d+1e-5)continue
   for(const src of tri){
    const face=trim(trim(trim(trim(src,0,d,1),0,D,-1),1,l,1),1,L,-1)
    if(face.length<3)continue
    const pts=face.map(([x,o,y])=>[e.x+e.dx*x-e.dz*o,y,e.z+e.dz*x+e.dx*o])
    let result=0
    for(let j=0;j<face.length;j++){
     const a=face[j],b=face[(j+1)%face.length];result+=a[0]*b[1]-a[1]*b[0]
    }
    if(abs(result)<.00000018)continue
    const UV=face.map(([d0,v0])=>{
     const i=(d0-d)/(D-d),j=(v0-l)/(L-l)
     return inv?[u+du*i,v+dv*j]:[u+du*j,v+dv*i]
    })
    for(let j=2;j<pts.length;j++){
     const a=face[0],b=face[j-1],c=face[j]
     if(abs((a[0]-c[0])*(b[1]-c[1])-(a[1]-c[1])*(b[0]-c[0]))<1.e-7)continue
     ground.tri(pts[0],pts[j-1],pts[j],tone,[...UV[0],...UV[j-1],...UV[j]])
    }
   }
  }
 }
 return {x0:strips[0].x0,x1:strips.at(-1).x1,clip}
}
const colors={
 black:[0xb9bbb2,0x9ba6a3,0x848e87,0xd6d3c5],
 pearl:[0xcacbc3,0xa5a69a,0x8f938b,0xe1ded2],
 jade: [0xc6c7bd,0x98a59e,0x828b82,0xddd9ca],
 salt: [0xd1cdbf,0xa3a192,0x777e78,0xd1d5ce],
 fog:  [0xbfc5c3,0x98a5a0,0x7a8b84,0xcdcbbb]
}
// A step-aligned full band of stone blocks. The central walk is intentionally
// quiet: only the narrow outside runners use a contrasting iron-rich stone.
export function course(w,m,e,spec={}){
 const ground=m.mat(spec.trim?'heritageTrim':'heritageSlab')
 const {n,step,at,hill}=deckFace(w,e)
 const p=e.path,type=p.type,half=p.w/2
 const h=spec.height??.011
 const skew=max(abs(e.l[0]*e.dx+e.l[1]*e.dz),abs(e.r[0]*e.dx+e.r[1]*e.dz))
 const clipped=skew>.011&&p.type>=3?mitres(w,e,n,h):null
 const low=spec.start??clipped?.x0??0,high=spec.end??clipped?.x1??e.len
 const origin=spec.offset??0
 const edge=spec.half??half-(type===2||p.name==='双投桥'?.246:.086)
 const thin=edge<2.21,border=spec.border??(thin?.232:.354)
 const kerf=spec.kerf??(thin?.077:.126)
 const inn=edge-border-kerf
 const C=colors[spec.tone||'jade']
 const rand=rng((e.x*12007+e.z*8093)|0)
 const bed=(d,D,l,L,tone,flip=false)=>{
  if(L-l<.031||D-d<.035)return
  const a=at(d,origin+l,h),b=at(d,origin+L,h),c=at(D,origin+L,h),f=at(D,origin+l,h)
  const [u,v,t,s]=cell(floor(rand(0,16)),rand()>.5,rand()>.5)
  if(clipped)return clipped.clip(ground,d,D,l+origin,L+origin,tone,flip,u,v,t,s)
  const uv=flip?[u,v,u,v+s,u+t,v+s,u+t,v]:[u,v,u+t,v,u+t,v+s,u,v+s]
  // A very small cross-grade correction is needed only on the fitted DEM
  // approaches. The bridge barrel itself follows the baked triangles.
  if((type===2||type===0)&&hill)conform(w,ground,[a,b,c,f],uv,tone,(type===2?.081:.06)+h)
  else ground.face(a,b,c,f,tone,uv)
 }
 let index=0
 for(let j=0;j<n;j++){
  const start=clipped?low+(high-low)*j/n:max(low,j*step)
  const end=clipped?low+(high-low)*(j+1)/n:min(high,(j+1)*step)
  if(end<=start+.041)continue
  const len=end-start
  const count=max(1,Math.round(len/(spec.course??(thin?.515:.679))))
  const stride=(end-start)/count
  const sideN=max(1,Math.round(len/(thin?.84:1.13)))
  for(const sign of [-1,1]){
   for(let k=0;k<sideN;k++){
    const d=start+len*k/sideN,D=start+len*(k+1)/sideN
    const [u,v]=sign>0?[edge-border,edge]:[-edge,-edge+border]
    const [l,L]=sign>0?[inn,edge-border]:[-edge+border,-inn]
    bed(d,D,u,v,shade(C[1],rand(.947,1.049)),true)
    if(kerf>.032)bed(d,D,l,L,shade(C[2],rand(.96,1.047)),true)
   }
  }
  if(spec.edgesOnly)continue
  for(let k=0;k<count;k++,index++){
   const d=start+k*stride,D=d+stride
   const span=inn*2,blocks=max(2,Math.round(span/(spec.block??(thin?.97:1.231))))
   const pitch=span/blocks
   let v=-inn
   let shift=(index%2===1?.391:-.074)*pitch
   for(let t=1;t<=blocks;t++){
    const u=t===blocks?inn:-inn+pitch*t+shift+rand(-.142,.108)*pitch
    const clean=shade(tint(C[0],C[3],rand(.06,.61)),rand(.964,1.037))
    const edgeWear=(t===1||t===blocks)&&blocks>3?.161:0
    bed(d,D,v,u,tint(clean,C[1],edgeWear))
    v=u
   }
  }
 }
}
// End offsets are absolute distances along the native path, not normalized.
export function approach(w,m,p,nearStart,length,spec={}){
 for(const e of p.segments){
  const d=nearStart?0:p.len-length
  const D=nearStart?length:p.len
  const start=max(0,d-e.d),end=min(e.len,D-e.d)
  if(end>start+.16)course(w,m,e,{...spec,start,end})
 }
}
// Road 9 and the first kerb of Xiling Bridge meet at one OSM node but
// the 4 cm difference in offsets exposes the terrain from a low viewpoint.
// Ease the top and fan it out from the asphalt; the route is unchanged.
export function threshold(w,m,e,incoming,length=2.31){
 const batch=m.mat('heritageSlab'),s=m.solid,count=4
 const radius=incoming.path.w*.5
 const point=(k,o)=>{
  const t=k/count
  const u=deckPoint(w,incoming,incoming.len-length,o*radius,.008)
  const v=deckPoint(w,e,.062,o*(e.path.w*.5-.089),.016)
  const x=u[0]+(v[0]-u[0])*t,z=u[2]+(v[2]-u[2])*t
  return [x,max(u[1]+t*(v[1]-u[1]),w.ground(x,z)+.051),z]
 }
 for(let k=0;k<count;k++){
  const n=k%2?8:7
  for(let i=0;i<n;i++){
   const a=i*2/n-1,b=(i+1)*2/n-1
   const [u,v,t,r]=cell((i+k*7)%16)
   const hue=k===0||i===0||i===n-1?0x888f8a:0xadb1a9
   batch.quad(point(k,a),point(k,b),point(k+1,b),point(k+1,a),hue,t,r,null,u,v)
  }
  for(const side of [-1,1]){
   const a=point(k,side),b=point(k+1,side)
   s.quad(a,b,[b[0],b[1]-.111,b[2]],[a[0],a[1]-.111,a[2]],0x86887d)
  }
 }
}

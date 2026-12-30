// The centre of a mapped bridge way is not necessarily above the channel. Fit
// the aperture inside the mapped water at both faces and along the centreline.
// The structure and dressed-stone profiles are estimates, in metres.
import {min,max,PI,cos,sin,hypot,rng,shade,parallel} from './math.js'
import {BANK} from './world.js'
import {suBridges} from './bridgeNames.js'
export function fitSuBridges(w,paths){
 for(const p of paths){
  if(!suBridges.includes(p.name))continue
  if(p.segments.length!==1)throw Error('请重新核对桥位 '+p.name)
  const e=p.segments[0]
  // Clip every surveyed shoreline segment to the full width of this
  // straight bridge. Projected intervals cut the centreline into dry,
  // partly wet and completely wet sections, even for an oblique bank.
  const limit=p.w/2+.06,blocked=[]
  const u=(x,z)=>(x-e.x)*e.dx+(z-e.z)*e.dz
  const v=(x,z)=>(z-e.z)*e.dx-(x-e.x)*e.dz
  for(const segment of w.coast){
   const {x,z,bx,bz}=segment
   const A=v(x,z),B=v(bx,bz)
   if(min(A,B)>limit||max(A,B)<-limit)continue
   const start=u(x,z),end=u(bx,bz)
   if(max(start,end)<0||min(start,end)>e.len)continue
   const t1=A===B?0:(-limit-A)/(B-A),t2=A===B?1:(limit-A)/(B-A)
   const a=start+(end-start)*max(0,min(t1,t2)),b=start+(end-start)*min(1,max(t1,t2))
   if(max(a,b)>0&&min(a,b)<e.len)blocked.push([max(0,min(a,b)),min(e.len,max(a,b))])
  }
  blocked.sort((r,s)=>r[0]-s[0])
  let left=0,right=0,at=0
  for(const [l,r] of [...blocked,[e.len,e.len]]){
   if(l-at>right-left&&w.lake(...parallel(e,(l+at)/2,0))){left=at;right=l}
   at=max(at,r)
  }
  if(right-left<5)throw Error('请重新核对桥下水面 '+p.name)
  const c=(left+right)/2,a=(right-left)/2-.1
  const b=BANK+p.rise-.958
  p.arch={c,a,b,joints:Math.round(1.82*a)*2+1}
 }
}
export function suVault(w,m,e,deckPoint){
 const {c,a,b,joints}=e.path.arch,half=e.path.w/2
 const wall=m.mat('wall'),stone=m.mat('marble')
 const rand=rng(5831+Math.round(e.len*100))
 const edges=[]
 for(let i=0;i<joints*2+1;i++){
  const th=PI*(i/(joints*2)-.5)
  edges.push({d:c+a*sin(th),h:b*cos(th)-.055,th})
 }
 const left=Math.ceil((c-a)/.75),right=Math.ceil((e.len-c-a)/.75)
 const pts=Array.from({length:left},(_,i)=>({d:(c-a)*i/left,h:-.56}))
 pts.push(...edges)
 for(let j=1;j<=right;j++)pts.push({d:c+a+(e.len-c-a)*j/right,h:-.56})
 function point(d,s,h){
  const [x,z]=parallel(e,d,s)
  return [x,h,z]
 }
 for(let j=1;j<pts.length;j++){
  const l=pts[j-1],r=pts[j]
  const f=point(l.d,half,l.h),g=point(r.d,half,r.h),h=point(r.d,-half,r.h),k=point(l.d,-half,l.h)
  wall.quad(f,g,h,k,0x787b74,(r.d-l.d)/2.5,half,null,l.d/2.5,0)
  for(const side of [1,-1]){
   const p=deckPoint(w,e,l.d,half*side),q=deckPoint(w,e,r.d,half*side)
   const u=[p[0],p[1]-.195,p[2]],v=[q[0],q[1]-.195,q[2]]
   wall.face(side===1?f:k,side===1?g:h,v,u,0xbdbdb2,[l.d/2.8,l.h/2.8,r.d/2.8,r.h/2.8,r.d/2.8,v[1]/2.8,l.d/2.8,u[1]/2.8])
   stone.quad(u,v,q,p,0xd9d6c9,(r.d-l.d)/1.3,.09,null,l.d/1.3,.033)
  }
 }
 // Individually jointed arch ring. Each voussoir has a recessed edge,
 // an exposed soffit and a face whose outer edge follows the ellipse normal.
 function at(th,s,t,out){
  const nx=b*sin(th),ny=a*cos(th),len=hypot(nx,ny)
  const d=c+a*sin(th)+t*nx/len
  return point(d,(half+out)*s,b*cos(th)-.055+t*ny/len)
 }
 for(const side of [-1,1]){
  for(let i=0;i<joints;i++){
   const key=2*i+1===joints
   const ashlars=shade(key?0xe0d9c5:0xc1c1b7,rand(.91,1.075))
   const out=key?.098:.054,thickness=key?.466:.387
   const t0=edges[2*i].th+.00155,t1=edges[2*i+2].th-.00155
   const v=(angle,r,shift=out)=>at(angle,side,r,shift)
   const A=v(t0,-.011),B=v(t1,-.011),C=v(t1,thickness),D=v(t0,thickness)
   stone.quad(A,B,C,D,ashlars,.156,.112,null,.16,.37)
   stone.quad(A,B,v(t1,-.011,-.089),v(t0,-.011,-.089),shade(ashlars,.8),.154,.052)
   stone.quad(C,D,v(t0,thickness,-.006),v(t1,thickness,-.006),ashlars,.154,.041)
   for(const t of [t0,t1])stone.quad(v(t,-.011),v(t,thickness),v(t,thickness,-.003),v(t,-.011,-.003),shade(ashlars,.65),.079,.06)
  }
 }
}
// A recessed panel with a weathered fillet follows each sloping stone rail.
export function reliefPanel(rail,start,end,normalX,normalZ){
 const d=hypot(end[0]-start[0],end[2]-start[2])
 if(d<1)return
 const p=(s,h,offset)=>[start[0]+(end[0]-start[0])*s/d+normalX*offset,start[1]+(end[1]-start[1])*s/d+h,start[2]+(end[2]-start[2])*s/d+normalZ*offset]
 const frame=(x,y,r,offset)=>[[x+r,y],[d-x-r,y],[d-x,y+r],[d-x,.7-y-r],[d-x-r,.7-y],[x+r,.7-y],[x,.7-y-r],[x,y+r]].map(([s,h])=>p(s,h,offset))
 function band(a,b,col){
  for(let i=0;i<8;i++){
   const j=(i+1)%8
   rail.quad(a[i],a[j],b[j],b[i],col,.119,.016,null,.055,.1)
  }
 }
 const lip=frame(.218,.227,.066,.097)
 band(frame(.194,.202,.079,.078),lip,0xcccbba)
 band(lip,frame(.238,.247,.057,.079),0x95998b)
}

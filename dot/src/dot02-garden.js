// Dot02 landscape kit. Anchors stay in World metres; all additions are seeded,
// visual-only and use the original material library. No new collision volumes.
import {parallel,edgeDist,rng,shade,tint,sin,cos,TAU} from './math.js'

function sword(b,x,y,z,axis,reach,h,w,c){
 const u=cos(axis),v=sin(axis)
 const norm=[-.42*u,.82,-.42*v]
 const base=b.vertex([x,y,z],norm,shade(c,.4),.5,0)
 b.vertex([x+u*reach*.36-v*w,y+h*.7,z+v*reach*.36+u*w],norm,shade(c,.87),0,.43)
 b.vertex([x+u*reach*.36+v*w,y+h*.7,z+v*reach*.36-u*w],norm,c,1,.43)
 b.vertex([x+u*reach,y+h,z+v*reach],norm,shade(c,1.23),.5,1)
 b.ind.push(base,base+1,base+2,base+1,base+3,base+2)
}
export function sedge(batch,x,y,z,height,width,a,col){
 const r=rng((x*217327+z*913731+a*771797)|0),reed=y<0
 const n=reed?8:5
 const k=reed?0x95a55d:0x7e934c
 const base=tint(k,col,.17)
 for(let j=0;j<n;j++){
  const angle=a+j*2.39996+r(-.35,.35)
  const s=width*r(.026,.19)
  const h=r(.59,1.11)*height
  const len=r(.12,.46)*width
  sword(batch,x+cos(angle)*s,y,z+sin(angle)*s,angle,len,h,reed?r(.016,.033):r(.010,.025),shade(base,r(.73,1.17)))
 }
}
// A second crown of up-facing, curled branches breaks up the edge-on silhouette
// of upright cards when viewed from the follow camera. Reuse original palettes.
export function cutLeafCrown(m,x,y,z,radius,height,kind){
 const rand=rng((x*71663+z*41509)|0)
 const col=kind===3?0xa06650:kind===1?0x918043:0x41653a
 const b=m.mat('leaves')
 for(let i=0;i<4;i++){
  const a=i*2.4
  const r=radius*rand(.29,.48),h=height*rand(.51,.78)
  const X=x+cos(a)*radius*.27,Z=z+sin(a)*radius*.27
  for(let j=0;j<7;j++){
   const az=j*TAU/7+i
   const u=r*cos(az),v=r*sin(az)
   const ca=cos(az+.91),sa=sin(az+.91)
   b.tri([X,y+h,Z],[X+u,y+h*.46,Z+v],[X+r*ca,y+h*.46,Z+r*sa],shade(col,rand(.65,1.28)),null,[u/r,.64,v/r])
   const l=rand(.17,.37)*radius
   const sx=X+u*.43,sz=Z+v*.43
   sword(b,sx,y+h*.58,sz,az+.12,l*1.45,l*rand(.59,1.21),l*.18,shade(col,rand(1.24,1.73)))
  }
 }
}
// Hand-cut limestone edging for urban walks and park paths. Only nearby tiles
// exist; no extra tessellation is held in memory when the camera leaves.
export function pavingEdges(m,w,ix,iz,size){
 const cx=ix*size,cz=iz*size,half=size*.5
 const edges=new Set()
 w.pathIndex.nearby(cx+half,cz+half,half+6,e=>edges.add(e))
 for(const e of edges){
  const path=e.path
  if(path.type!==0||path.w<1.58||path.w>8.5||e.len<.38)continue
  const steps=Math.ceil(e.len/.86),step=e.len/steps
  const start=Math.max(0,Math.floor(((cx+half-e.x)*e.dx+(cz+half-e.z)*e.dz-half*1.5-6)/step))
  const end=Math.min(steps,start+Math.ceil((size*1.5+13)/step)+1)
  for(const side of [-1,1]){
   for(let k=start;k<end;k++){
    const lo=step*k+.004,hi=step*(k+1)-.004
    const [x,z]=parallel(e,(lo+hi)*.5,side*(path.w*.5-.06))
    if(x<cx||x>=cx+size||z<cz||z>=cz+size)continue
    if(x>-1095&&x< -1050&&z>1845&&z<1886)continue  // gate kit owns this court
    if(w.lake(x,z)||w.courtyard?.(x,z))continue
    if(w.pathIndex.at(x,z).some(q=>q.path!==path&&edgeDist(q,x,z)<q.path.w*.5+.32))continue
    const rise=w.ground(x,z)
    const P=(d,s,h)=>{
     const [a,b]=parallel(e,d,side*(path.w*.5+s))
     return [a,w.ground(a,b)+h,b]
    }
    const A=P(lo,-.142,.071),B=P(hi,-.142,.071),C=P(hi,.029,.083),D=P(lo,.029,.083)
    if(Math.abs(A[1]-rise)>.189||Math.abs(B[1]-rise)>.189)continue
    const rand=rng((x*127518+z*431513)|0)
    const tone=shade(0xa0a397,rand(.84,1.13)),b=m.mat('marble')
    b.quad(A,B,C,D,tone,.382,.081,[0,1,0],.06,rand())
    b.quad(D,C,P(hi,.029,-.028),P(lo,.029,-.028),shade(tone,.71),.365,.044)
    if(rand()<.22){
     const [u,v]=parallel(e,lo,side*(path.w*.5+.077))
     const y=w.ground(u,v)
     for(let j=0;j<6;j++)sword(m.mat('leaves'),u+rand(-.046,.046),y-.012,v+rand(-.046,.046),rand(0,TAU),rand(.056,.172),rand(.078,.228),.012,shade(0x8c9f56,rand(.7,1.11)))
    }
   }
  }
 }
}


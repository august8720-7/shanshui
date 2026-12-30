// Mouldings and lattice for several regional structures.
// p(u,v,d) runs along the facing, up it, and then out toward the visitor.
import {PI,TAU,sin,cos,min,max,shade} from '../../src/math.js'
import {add,lerpPt} from '../../src/mesh.js'
import {pair,connect,rosette,ring,chain,dial} from './craft.js'
export const rect=(s,p,x,y,w,h,d,c)=>s.quad(p(x-w*.5,y-h*.5,d),p(x+w*.5,y-h*.5,d),p(x+w*.5,y+h*.5,d),p(x-w*.5,y+h*.5,d),c)
// Four bevels with a colder below-facing return and a slender upper highlight.
export function bevel(s,p,x,y,width,height,edge,d0,d1,c){
 const corner=(i,t,d)=>{
  const u=(i===0||i===3?-1:1)*(width/2-t)
  const v=(i<2?-1:1)*(height/2-t)
  return p(u+x,v+y,d)
 }
 for(let i=0;i<4;i++){
  const j=(i+1)%4
  const color=shade(c,[1.13,.86,.61,.91][i])
  s.quad(corner(i,0,d0),corner(j,0,d0),corner(j,edge,d1),corner(i,edge,d1),color)
 }
}
export function panel(s,p,w,h,d,t,palette,detail=1){
 const {beam,low,coffer,tip,wood,leaf}=palette
 const b=min(t,min(w,h)*.123)
 rect(s,p,0,0,w,h,d,beam)
 bevel(s,p,0,0,w,h,b*.46,d,d+b*.31,wood)
 bevel(s,p,0,0,w-b*.92,h-b*.92,b*.21,d+b*.31,d+b*.4,tip)
 bevel(s,p,0,0,w-b*1.34,h-b*1.34,b*.48,d+b*.4,d+b*.10,wood)
 const W=w-b*2.3,H=h-b*2.3
 rect(s,p,0,0,W,H,d+b*.1,coffer)
 if(!detail)return
 for(const i of pair)for(const j of pair){
  const corner=(x,y,D)=>p(i*(W*.485-x*b),j*(H*.462-y*b),d+b*(.17+D))
  const t=min(W,H)*.24/b
  s.quad(corner(0,0,0),corner(t,.0,0),corner(t*.4,t*.4,.12),corner(0,t,0),low)
  if(detail>1)s.quad(corner(.07,.06,.12),corner(t*.61,.075,.12),corner(t*.26,t*.28,.19),corner(.07,t*.65,.12),tip)
 }
 if(detail>1)rosette(s,(u,v,h)=>p(u,v,d+.22*b+h),min(W,H)*.376,leaf,8,.13)
}
// Piecework geometrical grilles. No texture cards; every bead is solid.
export function lattice(s,p,width,height,depth,c,pattern='key'){
 const W=width*.5,H=height*.5,r=min(.028,width*.02)
 const stroke=(points,d=depth,r0=r,col=c.wood)=>chain(s,points.map(([x,y])=>p(W*x,H*y,d)),r0,col)
 for(let j of pair){
  stroke([[-1,j],[1,j]],depth,r*1.68,c.beam)
  stroke([[j,-1],[j,1]],depth,r*1.62,c.beam)
 }
 if(pattern==='grid'){
  for(const i of pair){
   stroke([[i*.374,-1],[i*.374,1]],depth,r*1.23)
   stroke([[-1,i*.335],[1,i*.335]],depth,r*1.27)
  }
  return
 }
 if(pattern==='fan'){
  const v=(t,r=1)=>[Math.cos(t)*r,-1+2*r*Math.sin(t)]
  const segments=Array.from({length:11},(_,i)=>PI*i/10)
  stroke(segments.map(t=>v(t,.97)),depth,r*1.38,c.wood)
  stroke(segments.map(t=>v(t,.48)),depth+.013,r*.78,c.tip)
  for(let i=1;i<10;i++)stroke([v(segments[i],.1),v(segments[i],.962)],depth,r*.92)
  return
 }
 // The two short centre stiles are shared by both mirrored returns.
 // Build them once, not once on each side of the same glazing bar.
 for(const sign of pair)stroke([[0,.73*sign],[0,.46*sign]])
 for(const i of pair){
  stroke([[i*.75,-1],[i*.75,-.46],[i*.38,-.46],[i*.38,.46],[i*.75,.46],[i*.75,1]])
  stroke([[i*.315,-1],[i*.315,-.73],[0,-.73]])
  stroke([[0,-.46],[i*.38,-.46]])
  stroke([[i*.315,1],[i*.315,.73],[0,.73]])
  stroke([[0,.46],[i*.38,.46]])
  stroke([[i,0],[i*.38,0]])
  stroke([[0,-.46],[i*.38,0],[0,.46]],depth+.011,r*.72,c.tip)
 }
}
// Pointed fret with scalloped inner edge, repeated under a gallery bay.
export function hanging(s,p,w,h,c,count){
 const n=count??max(3,Math.round(w/.332)),pitch=w/n
 const v=(i,j,d=0)=>p((i/n-.5)*w,j*h,d)
 for(let i=0;i<n;i++){
  const col=i%2?c.beam:c.wood
  const scallop=[[0,1],[.04,.58],[.18,.49],[.3,.26],[.5,.14],[.7,.26],[.82,.49],[.96,.58],[1,1]]
  const edge=scallop.map(([a,b])=>v(i+a,b,.033))
  for(let k=1;k<edge.length;k++){
   const a=scallop[k-1],b=scallop[k],mid=v(i+.5,1,.014)
   s.tri(edge[k-1],edge[k],mid,col)
   if(k%3===0||k%3===1)connect(s,edge[k-1],edge[k],min(h*.062,.02),c.tip)
  }
  const u=v(i+.5,.522,.037)
  s.tri(v(i+.3,.724,.035),v(i+.7,.724,.035),u,c.tip)
 }
}
// A precisely profiled lotus cloud used on bronze, stone and wood. Shape
// is deliberately asymmetric to avoid a repeated pawn-like silhouette.
export function ruyi(s,p,w,h,c){
 const trace=[[-.5,.31],[-.36,.35],[-.318,.235],[-.218,.202],[-.166,.331],[-.058,.401],[0,.25],[.137,.286],[.259,.01],[.336,.048],[.411,.239],[.5,.264]]
 for(let k=1;k<trace.length;k++){
  const f=(t,z,d)=>p(w*t[0],h*(t[1]+z),d)
  const a=trace[k-1],b=trace[k]
  s.quad(f(a,-.13,.016),f(b,-.13,.016),f(b,.012,.047),f(a,.012,.047),c.tip)
  s.quad(f(a,-.13,.016),f(b,-.13,.016),f(b,-.2,.012),f(a,-.2,.012),c.beam)
 }
}
// Antique metal handle and mounting backplate on an already closed door.
export function knocker(s,p,r,c){
 const polar=(f,t,d=0)=>p(r*f*cos(t),r*f*sin(t),d*r)
 dial(s,(u,v,d)=>p(u,v,d+.011),r*1.18,c.beam,0,16)
 ring(s,(f,t)=>polar(f,t,.168),1.09,.85,c.tip,18)
 rosette(s,(u,v,d)=>p(u,v,d+.024),r*.882,c.leaf,7,.224)
 connect(s,p(0,0,.008),p(0,0,r*.89),r*.292,c.bronze,7,r*.181,true)
 const pts=Array.from({length:18},(_,i)=>p(r*.77*sin(TAU*i/17),r*.77*(cos(TAU*i/17)-1),r*.746))
 chain(s,pts,r*.108,c.tip,6)
}
// Low relief brick-and-stucco frieze; uses the host noise atlas.
export function coursing(b,p,w,h,cols,rows,tint,jitter=.097,seed=0,depth=.018){
 for(let r=0;r<rows;r++){
  const off=(r%2)*.5
  for(let i=0;i<cols+off;i++){
   const x0=max(-.5,(i-off)/cols-.5)*w,x1=min(.5,(i+1-off)/cols-.5)*w
   const y0=(r/rows-.5)*h,y1=((r+1)/rows-.5)*h
   if(x1-x0<.025)continue
   const value=(Math.sin(i*391.87+r*78.39+seed*34.873)*798.41)%1
   const d=depth+.006*value,toned=shade(tint,1+value*jitter)
   b.quad(p(x0+.006,y0+.004,d),p(x1-.006,y0+.004,d),p(x1-.006,y1-.006,d),p(x0+.006,y1-.006,d),
    toned,(x1-x0)*.353,(y1-y0)*.387,null,i*.217+.037,r*.206+.063,shade(toned,.977))
  }
 }
}

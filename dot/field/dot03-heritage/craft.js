// Additive visual interpretation in existing engineering metres (X east, Z south).
// Pieces are batched per material and per anchor; no renderer or DOM globals.
import {PI,TAU,sin,cos,mix,shade,max,min,hypot} from '../../src/math.js'
import {add,lerpPt,lathePt} from '../../src/mesh.js'
import {local} from '../../src/craft.js'
export const pair=[-1,1]
export const up=(p,h)=>[p[0],p[1]+h,p[2]]
export const shift=(p,a,d,h=0)=>[p[0]+sin(a)*d,p[1]+h,p[2]+cos(a)*d]
export const connect=(b,P,Q,width,c,n=4,end=width,capped=false)=>b.tube(P,Q,width,end,c,n,capped,n>=6)
export function chain(b,points,width,col,n=4){
 for(let j=1;j<points.length;j++)connect(b,points[j-1],points[j],width,col,n)
}
// Continuous facets: neighbouring vertices are shared unless the normal changes.
export function band(b,outer,inner,col,normal=null){
 for(let i=1;i<outer.length;i++)b.quad(outer[i-1],outer[i],inner[i],inner[i-1],col,1,1,normal)
}
export function ring(b,fn,outer,inner,col,n=24,phase=0){
 const arc=r=>Array.from({length:n+1},(_,i)=>fn(r,phase+TAU*i/n))
 band(b,arc(outer),arc(inner),col)
}
export function dial(b,P,r,col,y=0,n=12){
 const q=(i,t)=>P(r*i*cos(t),r*i*sin(t),y)
 for(let i=0;i<n;i++)b.tri(q(0,0),q(1,TAU*i/n),q(1,TAU*(i+1)/n),col)
}
// A small petal relief. P is a local projection (X, height, relief depth).
export function rosette(b,P,r,col,n=8,size=.2){
 for(let i=0;i<n;i++){
  const a=TAU*i/n
  const q=(x,v,h=0)=>P(r*(cos(a)*x-sin(a)*v),r*(sin(a)*x+cos(a)*v),r*h)
  const l=q(.63,-size),t=q(1,0),u=q(.63,size),p=q(.13,0,.03),mid=q(.62,0,.18)
  b.tri(l,t,mid,shade(col,.96));b.tri(t,u,mid,shade(col,1.13))
  b.tri(u,p,mid,shade(col,.81));b.tri(p,l,mid,shade(col,.64))
 }
 dial(b,P,r*.2,shade(col,1.16),r*.09,8)
}
// Chiselled notched spandrel. Outline in local units + triangular ridges
// rather than flat painted-on trim; the centre stays open behind its bamboo bars.
export function spandrel(s,P,w,h,t,wood,border,accent){
 const trace=[[0,0],[.03,.52],[.12,.63],[.21,.61],[.29,.71],[.29,.82],[.38,.9],[.53,.85],[.7,.94],[.77,1],[1,1]]
 const Q=(u,v,d=0)=>P(u*w,h*v,d)
 const outline=trace.map(([u,v])=>Q(u,v,t))
 chain(s,outline,t*1.03,wood,5)
 const p=trace.map(([u,v])=>Q(u*.974,.063+.9*v,t*1.97))
 chain(s,p,t*.26,border,4)
 const panel=[[.09,.64],[.09,.92],[.682,.92],[.682,.995]]
 chain(s,panel.map(([u,v])=>Q(u,v,t*.87)),t*.66,accent)
 for(let j=1;j<4;j++){
  const u=.12+j*.104
  connect(s,Q(u,.39+u*.78,t*.6),Q(u,.905,t*.6),t*.36,wood)
 }
 connect(s,Q(0,.12),Q(.86,.98),t*.88,wood,6)
 connect(s,Q(.05,.39,t*.57),Q(.547,.96,t*.57),t*.36,accent)
}
// Frieze with dark patina recess, narrow twin gold fillets and an open fret.
export function frieze(s,p,width,depth,high,h,c,scroll=true){
 const panel=(u,v,y)=>p(u*width,v+depth,y*h+high)
 const quad=(a,b,y,t,d,color)=>s.quad(panel(a,d,y),panel(b,d,y),panel(b,d,t),panel(a,d,t),color)
 quad(-.499,.499,-.5,.49,.01,c.beam)
 quad(-.478,.478,-.37,.36,.018,c.coffer)
 for(const j of pair){
  quad(-.49,.49,j*.348,j*.407,.024,c.leaf)
  quad(-.457,.457,j*.289,j*.31,.025,c.low)
  const tip=.45*j
  s.tri(panel(tip,.026,-.31),panel(tip-j*.092,.026,0),panel(tip,.026,.31),c.tip)
  s.tri(panel(tip,.027,-.234),panel(tip-j*.069,.027,0),panel(tip,.027,.234),c.coffer)
 }
 if(!scroll)return
 for(const j of pair){
  const L=(u,v)=>panel(j*u,.03,v)
  s.quad(L(.071,0),L(.157,.16),L(.308,0),L(.15,-.157),c.low)
  const loop=[[.056,0],[.129,.204],[.275,.204],[.318,.075],[.28,-.117],[.219,-.117],[.208,.012]]
  for(let k=1;k<loop.length;k++){
   const [u,v]=loop[k-1],[x,y]=loop[k]
   const dh=.057*(Math.abs(u-x)>.044?1:.75)
   s.quad(L(u,v-dh),L(x,y-dh),L(x,y+dh),L(u,v+dh),c.tip)
  }
 }
 rosette(s,(u,v,d)=>p(u,depth+.037+d,high+v),h*.315,c.leaf,6,.24)
}
export const hues=[
 // Light wood screws, mellow bronze, blue-green and red lacquer.
 {beam:0x5d3627,wood:0x77422e,coffer:0x204143,low:0x3f655f,tip:0x9b763e,leaf:0xe0b971,bronze:0x765b32,tile:0x4a5252},
 {beam:0x402b22,wood:0x73412c,coffer:0x293f3e,low:0x516755,tip:0xb68c4c,leaf:0xd0b076,bronze:0x88744a,tile:0x414e4c},
 {beam:0x59301d,wood:0x843b20,coffer:0x4d3021,low:0x884921,tip:0xcc873b,leaf:0xedbd70,bronze:0xb47f45,tile:0x907553},
 {beam:0x483329,wood:0x743f27,coffer:0x334042,low:0x617875,tip:0xb28b5a,leaf:0xdcc292,bronze:0x6a5440,tile:0x445254}
]
export function bell(s,p,k,decoration=true){
 const [x,y,z]=p
 s.post(x,y-.34*k,z,.014*k,.37*k,0x53452d,.016*k,5,false)
 s.post(x,y-.536*k,z,.096*k,.215*k,0x65513b,.052*k,8,false,true)
 s.post(x,y-.592*k,z,.147*k,.082*k,0x9c7244,.089*k,8,true)
 if(!decoration)return
 s.post(x,y-.77*k,z,.011*k,.185*k,0x946334,.009*k,4,false)
 const f=(a,h)=>[x+a*k,y+h*k,z+a*k*.6]
 s.quad(f(0,-.714),f(.061,-.837),f(0,-.932),f(-.061,-.837),0x926742)
 s.post(x,y-.436*k,z,.082*k,.021*k,0xc1955a,.08*k,8,false)
}
// Helper for linearly matched corners. Edge ribbon follows the host triangle,
// not a smooth curve that could pop in and out between tesselation stations.
export function chord(P,Q,a=0){
 const c=Math.atan2(Q[2]-P[2],Q[0]-P[0])
 const middle=lerpPt(P,Q,.5)
 return {p:local(...middle,c+a),length:hypot(Q[0]-P[0],Q[2]-P[2]),angle:c}
}
// A modest articulated drum, held by the same pendant as the existing light.
export function bindLantern(s,P,r,h,a=0){
 const [x,y,z]=P
 for(const j of pair){
  s.post(x,y+j*h*.88-h*.062,z,r*.61,h*.124,0x593124,r*.55,9)
  s.post(x,y+j*h*.799-h*.03,z,r*.671,h*.059,0xc49352,r*.667,9)
 }
 for(let i=0;i<6;i++){
  const b=a+i*PI/3
  const u=shift(P,b,r*1.019)
  for(const j of pair){
   const mid=shift(P,b,r*.89,h*j*.53)
   connect(s,u,mid,r*.034,0x9a4a21)
   connect(s,mid,shift(P,b,r*.55,h*j*.889),r*.031,0x94451b)
  }
 }
 for(let k=0;k<3;k++)s.post(x+(k-1)*r*.18,y-1.69*h,z,r*.057,h*.64,k===1?0xcb772b:0xa54320,r*.026,4,false)
}
export function lip(s,pt,r,h,color,cast=8){
 const [x,y,z]=pt
 s.post(x,y,z,r*.96,h*.26,shade(color,.73),r,cast,true)
 s.post(x,y+h*.26,z,r,h*.54,color,r,cast,false)
 s.post(x,y+h*.80,z,r,h*.2,shade(color,1.18),r*.94,cast,true)
}
// Polygon-to-polygon flared rim matching the original Blender / Three axis.
export function rimAt(x,y,z,R,theta,edge,count,t){
 const a=theta+edge*TAU/count
 return lerpPt(lathePt(x,y,z,R,a),lathePt(x,y,z,R,a+TAU/count),t)
}

// Quiet, weathered stone returns on top of the existing polygonal decks.
// The kerf is only a pigment seam; none of these overlays changes the floor.
import {PI,TAU,min,max,sin,cos,mix,shade,rng} from '../../src/math.js'
import {lathePt,lerpPt} from '../../src/mesh.js'
import {local} from '../../src/craft.js'
import {cell} from './stone.js'
import {smudge} from './contact.js'
import {pair} from './craft.js'

// Analytic short-range occlusion. The surrounding shadow is not an invented
// raised base: it lies directly on the top of the source stone/drain slab.
function seat(m,p,diameter){
 smudge(m,p,diameter,diameter,.374)
 smudge(m,p,diameter*1.42,diameter*1.42,.203)
}
function ring(m,x,y,z,R,n,a,apron,rows,cover,shadow){
 const stone=m.mat('heritageTrim'),s=m.solid
 const length=2*R*sin(PI/n),N=Math.max(4,Math.round(length/rows))
 const rand=rng((x*403+z*73)|0)
 const at=(t,i,h)=>lathePt(x,y+h,z,R-i,a+TAU*t/n)
 for(let i=0;i<n;i++){
  const P=(u,v,h)=>lerpPt(at(i,v,h),at(i+1,v,h),u)
  const stripe=(u,U,j,k,h,H,c)=>s.quad(P(u,j,h),P(U,j,h),P(U,k,H),P(u,k,H),c)
  for(let j=0;j<N;j++){
   const left=j/N,right=(j+1)/N
   const c=shade(cover,rand(.925,1.039)),t=shade(shadow,rand(.89,1.06))
   const pt=(p,d)=>P(p,d,.0046)
   const [u,v,du,dv]=cell((j+3*i)%16,i%3===1,j%2===0)
   stone.face(pt(left,.027),pt(right,.027),pt(right,apron),pt(left,apron),c,
    [u,v,u+du,v,u+du,v+dv,u,v+dv])
   // The arris returns into the upright, rather than hovering as a lip.
   stripe(left,right,.027,-.009,.004,-.006,shade(c,1.035))
   stripe(left,right,-.009,-.009,-.006,-.046,t)
   const start=left+.003/length,end=right-.003/length
   stripe(start,end,-.009,-.004,-.046,-.059,shade(t,.91))
   if(i%2===j%2){
    stripe(start,start+.161/N,.028,.034,.0057,.0061,shade(c,.79))
   }
  }
  for(const [u,v,k] of [[apron+.005,apron+.026,.99],[apron+.05,apron+.061,1.12]]){
   stripe(0,1,u,v,.0054,.0054,shade(shadow,k))
  }
 }
}
export function drum(m,x,y,z,r,n,a,style){
 // Vertical shadow spill at each base. Radius checks against the apothem
 // keep all four decal corners back from the open water at a small kiosk.
 const limit=2*cos(PI/n)*.199*r
 const d=min(.934,limit/1.42)
 const R=.704*r
 for(let i=0;i<n;i++){
  const t=a+TAU*i/n,V=lathePt(x,y+.125,z,R,t)
  const f=local(...V,-t)
  seat(m,(u,v)=>f(u,v,0),d)
 }
 const pale=[0xbabbb1,0xc5c3b6,0xc4c1b4,0xbebfb1][style]
 const dark=[0x838b82,0x8b8b7d,0x948879,0x7f8881][style]
 ring(m,x,y+.12,z,r*.91,n,a,min(.44,r*.086),.842,pale,dark)
}
export function octagon(m,x,y,z){
 // Existing fourth tread: -0.90 + 3 x .31 + .33 = .36 m.
 const n=8,a=PI/8
 ring(m,x,y+.36,z,29.52,n,a,.632,1.152,0xc2bfb0,0x848479)
 for(let i=0;i<n;i++){
  const t=a+i*TAU/n,A=lathePt(x,y+.367,z,28,t),B=lathePt(x,y+.367,z,28,t+TAU/n)
  for(let j=0;j<6;j++){
   const p=local(...lerpPt(A,B,j/6),-t-PI/n)
   seat(m,(u,v)=>p(u,v,0),1.871)
  }
 }
}
export function columns(m,x,y,z,width,depth,a,gate){
 const pt=local(x,y,z,a),bays=width>18?7:5
 const step=(width-.84)/bays
 for(const sign of pair){
  for(let i=0;i<=bays;i++){
   const u=(i-bays*.5)*step,v=sign*(depth*.5+.262)
   const top=gate?.0164:.5726
   const mark=(p,q)=>pt(u+p,v+q,top)
   if(gate)seat(m,mark,1.282)
   else smudge(m,mark,1.223,.926,.433)
  }
 }
}

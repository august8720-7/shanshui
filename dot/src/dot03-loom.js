// Woven sun cloth, stitched boat cushions and the table top. The existing
// hull, keeper positions and all oar, hand and prop anchors are unchanged.
import {sin,cos,TAU,shade} from './math.js'
const PI=Math.PI
const hem=(side,front)=>side<0&&front?2.082:2.053
const curve=x=>2.478-.351*x*x
const dyes=[0xc6a369,0xba693e,0xb19358,0x547e75]
const cot=[0x95402d,0x743327,0x8a4333,0x625e48]
const stitch=(b,at,normal,tone,rows,depth)=>{
 // A shallow continuous arc replaces the triangular sawtooth cutout.
 const n=7
 for(let i=0;i<rows;i++){
  let previous
  for(let j=0;j<=n;j++){
   const u=(i+j/n)/rows
   const p=at(u,j/n)
   const drop=depth*Math.pow(Math.max(0,sin(j*PI/n)),.67)
   const a=b.vertex(p,normal,shade(tone,.816+.053*cos(u*29.4)),u,0)
   b.vertex([p[0],p[1]-drop-.013,p[2]],normal,shade(tone,.821+.036*sin(u*45)),u,.45)
   b.vertex([p[0],p[1]-drop-.025,p[2]],normal,shade(tone,1.134),u,.533)
   b.vertex([p[0],p[1]-drop-.032,p[2]],normal,shade(tone,.52),u,.551)
   if(j)for(let k=0;k<3;k++)b.ind.push(previous+k,a+k,previous+k+1,a+k,a+k+1,previous+k+1)
   previous=a
  }
 }
}
export function awning(m,style,front){
 const s=m.solid,wood=m.mat('beam')
 const c=dyes[style%4]
 const N=24,rows=[-1.546,-1.414,-1.01,-.606,-.202,.202,.606,1.01,1.414,1.818,1.962]
 // Longitudinal sag between hoops. Use shared normals and vary the tension
 // with distance to the crown; the support ribs remain exactly at rest.
 for(const [i,z] of rows.entries())for(let j=0;j<=N;j++){
  const x=j/N*2-1,tension=sin(PI*j/N),slack=!!i&&i<rows.length-1&&!(i%2)
  const y=curve(x)-(slack?.0094*tension:0)
  const mix=.876+.072*tension+.018*cos(x*14.5+1.1)+.022*(+!slack)+.025*sin(i*1.573)
  const k=s.vertex([x,y,z],[x*.702,1,.034*sin(i*1.574)],shade(c,mix),x,z)
  if(i&&j)s.ind.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
 }
 for(const sign of [-1,1]){
  const z=sign<0?-1.546:1.962,base=hem(sign,front)
  const along=[0,0,sign]
  for(let i=0;i<24;i++){
   const x=i/12-1,X=(i+1)/12-1
   const A=[x,curve(x),z],B=[X,curve(X),z]
   const a=[x,base,z],b=[X,base,z]
   // Duller forward canvas avoids clipping to white against the sun.
   s.quad(a,b,B,A,shade(c,.842+.012*cos(i*2.87)),.12,1,along,0,0,shade(c,.733))
   wood.tube(A,B,.017,.017,0x996139,5)
  }
  stitch(s,u=>[u*2-1,base,z],along,c,13,.028)
  const normal=[sign,0,0],x=sign
  const side=z=>[x,2.017,z]
  const lane=t=>t*3.508-1.546
  for(let k=0;k<14;k++){
   const a=lane(k/14),b=lane((k+1)/14)
   s.quad(side(a),side(b),[x,curve(x),b],[x,curve(x),a],shade(c,.827),.251,.119,normal,0,0,shade(c,.728))
  }
  stitch(s,u=>side(lane(u)),normal,c,14,.052)
 }
}
// Compressed piping follows the rounded corners instead of floating as a
// second box on the seats. Draw the curved sections in the same material.
function cushion(b,x,y,z,w,h,d,r,col){
 const N=16
 const sections=[[-1,-.011,.513,-.74],[-.75,0,.781,-.31],[-.34,.002,.96,-.03],[.04,.004,.844,.026],
  [.16,.005,1.191,.064],[.245,.002,.752,.154],[.63,0,.947,.47],[.91,-.011,1.012,.87],[1,-.028,1.07,1]]
 let last
 for(const [row,[q,off,k,yNorm]] of sections.entries()){
  const current=[]
  for(let i=0;i<N;i++){
   const corner=Math.floor(i/4),a=(corner+(i%4)/3)*TAU/4
   const cx=corner===0||corner===3?1:-1,cz=corner<2?1:-1
   const dx=cx*(w*.5-r)+(r+off)*cos(a),dz=cz*(d*.5-r)+(r+off)*sin(a)
   const n=Math.sqrt(1-yNorm*yNorm)
   const id=b.vertex([x+dx,y+q*h*.5,z+dz],[cos(a)*n,yNorm,sin(a)*n],shade(col,k),i/N,row/sections.length)
   current.push(id)
  }
  if(last)for(let j=0;j<N;j++){
   const k=(j+1)%N
   b.ind.push(last[j],current[j],current[k],last[j],current[k],last[k])
  }
  last=current
 }
 const mid=b.vertex([x,y+h*.504,z],[0,1,0],col,.5,.5)
 for(let i=0;i<N;i++)b.ind.push(mid,last[(i+1)%N],last[i])
}
export function upholstery(m,style,side){
 const red=cot[style%4],s=m.solid
 cushion(s,side*.638,.756,.224,.456,.098,2.885,.071,red)
 cushion(s,side*.822,.917,.22,.103,.426,2.74,.041,shade(red,.852))
 // Narrow creases and restrained fastenings on the inward face.
 for(let i=0;i<7;i++){
  const z=-.87+i*.363
  s.orb(side*.766,.933,z,.009,.02,.019,shade(red,.57),5,3)
  s.orb(side*.762,.934,z,.009,.011,.011,shade(red,1.133),5,3)
 }
}
export function teaBoard(m){
 const wood=m.mat('beam'),s=m.solid
 wood.box(0,.891,.1,.637,.059,.937,0x835632)
 wood.box(0,.921,.1,.594,.012,.889,0x9f6e43)
 for(const sign of [-1,1]){
  s.box(sign*.316,.891,.1,.009,.031,.91,0x5d351f)
  s.box(0,.891,.1+sign*.469,.627,.038,.007,0x633e29)
  s.box(0,.887,.1+sign*.474,.569,.008,.003,0xa86e36)
  for(const sx of [-1,1]){
   s.box(sx*.295,.866,.1+sign*.446,.046,.019,.049,0x643d20)
   s.orb(sx*.297,.891,.1+sign*.473,.006,.007,.005,0xb48c51,5,3)
  }
 }
 for(let i=0;i<6;i++)s.box(.069,.9274,-.096+i*.019,.102,.0028,.0041,0x4a311f,.112)
}


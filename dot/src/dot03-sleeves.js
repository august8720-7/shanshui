// One-piece sleeves, independent of the torso, skeleton and hand solve.
// Profile entries in millimetres are [height, width, depth, lateral offset,
// rear offset, dye, amplitude of the diagonal crease, fibre relief]. A
// centred derivative across rings preserves highlight continuity at bends.
import {sin,cos,TAU,shade} from './math.js'
const jacquard=[
 [-351,  4, 5, 1, 8,.64,0,0],
 [-343, 32,35, 2, 6,.81,1,1],
 [-326, 50,52, 3, 6,.87,3,1],
 [-301, 57,65, 4, 6,.98,5,2],
 [-286, 55,62, 3, 5,.87,5,3],
 [-276, 61,64, 4, 5,.99,5,4],
 [-258, 56,58, 3, 8,.85,8,3],
 [-246, 61,62, 2,10,1.06,10,3],
 [-217, 58,65, 0,11,.94,7,2],
 [-186, 59,66,-3,12,.91,3,2.5],
 [-161, 62,72,-4,10,1.01,-5,2.2],
 [-116, 66,74,-5, 5,.98,-9,3],
 [ -92, 67,71,-5, 1,.94,-11,3],
 [ -78, 72,73,-5, 0,1.04,-8,2.5],
 [ -54, 75,74,-5,-2,1.01,-5,1.9],
 [ -31, 74,70,-8,-2,.99,-1,1.6],
 [  -8, 69,66,-9,-3,.99,0,1.2],
 [   9, 60,60,-9,-4,1.04,0,.94],
 [  23, 48,50,-12,-4,1.06,0,.52],
 [  34, 30,33,-17,-4,1.02,0,.41],
 [  39, 13,16,-21,-4,.99,0,.1],
 [  41,  2, 2,-21,-4,.97,0,0]
]
const roll=[
 [-207, 52,57, 0, 9,.74,2,.4],[-199, 64,71,0,10,.9,3,1],
 [-191, 68,75,-2,10,1.04,4,1],[-163,66,76,-2,8,1,4,1.2],
 [-159, 63,72,-3, 9,.85,4,1],[-153,62,72,-3,8,.91,3,1.3]
]
const forearm=[
 [0,34,36,1,0,.8,0,.4],[3,41,43,1,0,.95,0,.5],[16.25,46,48,1,0,.97,1,.5],
 [21.7,44,46,1,0,.8,1.55,.82],[28,51,54,1,2,1.05,5,2],
 [39,55,56,0,4,.99,6,2.7],[48,51,51,0,4,.91,8,3],
 [62,53,57,-1,4,.97,11,3.8],[86,54,58,-2,3,1,12,2.7],
 [114,58,62,-1,2,.98,5,3],[134,55,57,0,1,.85,-9,3],
 [148,61,62,1,1,1.03,-13,4],[163,55,58,2,0,.91,-7,3],
 [177,59,64,3,2,1.03,-3,2.2],[195,58,62,4,2,.88,-2,2],
 [208,55,55,4,2,.81,-2,1],[227,31,38,4,3,.71,-2,1],
 [237,14,17,5,3,.68,-1,.25],[243,3,4,5,3,.61,0,0]
]
const difference=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
function sew(s,stops,palette,side,weight=1,n=16){
 const {shell,hem}=palette
 const grid=stops.map(([y,x,z,u,v,tone,rise,relief,trim],row)=>
  Array.from({length:n},(_,k)=>{
   const a=k*TAU/n
   const r=sin(a),d=cos(a)
   const arc=side*r*.49+d*.67-.16*sin(2*a)
   const p=sin(a*4+side*y*.013)+.55*cos(3*a-y*.034)-.33*sin(2*a+.4)
   const seam=side*r>.99?.67:0
   const ripple=relief*p
   const light=tone*(1+Math.min(.08,ripple*.015))*(seam?.913:1)
   return {xyz:[(u*side+r*(x*weight+ripple+seam))*.001,
    (y+arc*rise)*.001,(v+d*(z*weight+ripple))*.001],
    col:shade(trim?hem:shell,light)}
  }))
 for(let i=0;i<grid.length;i++){
  const p=grid[i],prev=grid[i?i-1:i],next=grid[Math.min(i+1,grid.length-1)]
  for(let j=0;j<=n;j++){
   const k=j%n,g=p[k],a=difference(p[(j+1)%n].xyz,p[(j+n-1)%n].xyz)
   const b=difference(next[k].xyz,prev[k].xyz)
   const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0]
   const f=1/Math.max(.00000001,Math.hypot(x,y,z))
   const id=s.vertex(g.xyz,[x*f,y*f,z*f],g.col,j/n,g.xyz[1])
   if(j&&i)s.ind.push(id-n-2,id-n-1,id,id-n-2,id,id-1)
  }
 }
}
export function shoulder(s,palette,season,side){
 const short=season==='summer'
 if(short){
  sew(s,[...roll.map(row=>[...row,1]),...jacquard.slice(11)],palette,side,1.02)
  sew(s,[[-343, 6, 6, 1, 3,.81,0,0],[-328,37,38,1,3,.85,0,0],
   [-308,51,51,2,5,.89,1,.23],[-291,52,53,2,6,.99,1,.38],
   [-267,50,54,2,8,.99,1,.53],[-219,51,57,0,8,.97,1,.4],
   [-188,52,57,-1,9,.79,1,.15],[-161,51,59,-2,10,.66,2,0]],
   {shell:0xe9af84},side,1,12)
 }else sew(s,jacquard,palette,side,season==='winter'?1.055:1)
}
export function wrist(s,palette,season,side){
 if(season==='summer')return
 const long=season==='winter'
 const fall=long?241:213
 const stops=forearm.map(([y,...row])=>[y*fall/213-fall,...row,y<=21.7])
 sew(s,stops,palette,side,long?1.049:1,14)
 const stud=long?.049:.046
 s.orb(stud*side,(-fall+11)/1000,.001,.0045,.0054,.0066,0xddb775,7,4)
}

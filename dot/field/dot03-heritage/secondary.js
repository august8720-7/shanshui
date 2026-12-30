// Authored pavilions outside the portrait camera footprints. Attach them
// to the nearest editorial district only for the toggle; their actual local
// centre, plan, seat bays, shade and height come from the source pavilions.
// No new visitor destination, description, path or marker is introduced.
import {PI,TAU,min,max,sin,cos,mix,hypot,shade} from '../../src/math.js'
import {pavilions} from '../../src/architecture.js'
import {local} from '../../src/craft.js'
import {lathePt,lerpPt} from '../../src/mesh.js'
import {eave} from './pavilions.js'
import {cell} from './stone.js'
import {pair,hues,connect,chain} from './craft.js'

const byName=Object.fromEntries(pavilions.map(([title,...v])=>[title,v]))
byName['酿叶亭']=[-657.34,504.2,3.52,6,1.31+PI/2-PI/6,false,1]
const groups={
 yue:[['风雨亭',3,.313,'rain']],
 duan:[['圣塘闸亭',0,.262,'water']],
 xiling:[['观乐楼',1,.315,'cloud']],
 lei:[['四望亭',0,.319,'wind']],
 fish:[['藏山阁',3,.259,'cloud']],
 west:[['三台阁',1,.288,'wind']],
 moon:[['我心相印亭',3,.279,'water']],
 island:[['南舒亭',0,.244,'water']],
 su:[['酿叶亭',1,.247,'leaf']]
}
// The base of the host model is a 53 cm stone drum. Two native hillside
// pavilions have a visible gap below its downhill side. Fill *inside* that
// footprint, never past the cliff, steps, landing or outside path. The DEM
// is retained: uphill soil can still rise above the host's original seat.
function footings(w,m,site,y){
 const [x,z,r,n,a]=site,R=r*.91
 const rim=i=>lathePt(x,y,z,R,a+i*TAU/n)
 const d=2*R*sin(PI/n),N=Math.max(2,Math.ceil(d/.79))
 const ground=(p)=>w.ground(p[0],p[2])-y
 if(Array.from({length:n*2},(_,j)=>ground(rim(j*.5))).every(h=>h>-.347))return
 const stone=m.mat('heritageTrim')
 const low=-.389
 for(let i=0;i<n;i++){
  const A=rim(i),B=rim(i+1)
  const pt=(t,h,recess=.014)=>{
   const q=lerpPt(A,B,t),k=recess/(R*cos(PI/n))
   return [mix(q[0],x,k),y+h,mix(q[2],z,k)]
  }
  const floor=Math.min(...Array.from({length:N+1},(_,j)=>ground(pt(j/N,0))))-.172
  if(floor>-.515)continue
  const courses=Math.ceil((low-floor)/.243)
  for(let k=0;k<courses;k++){
   const v=low-.243*k,t=v-.245
   for(let j=0;j<N+(k&1);j++){
    const left=max(0,(j-(k&1)*.38)/N),right=min(1,(j+1-(k&1)*.38)/N)
    const recess=.021+.004*cos(j*137+k*13)
    const p=(u,h)=>pt(u,h,recess)
    if(Math.min(ground(p(left,0)),ground(p(right,0)))>v+.08)continue
    const [sx,sy,u,vh]=cell((i*3+j*5+k*7)%16,k%2===1)
    const c=shade([0x96978c,0x959588,0x858776,0x929489][(j+k+i)%4],1-k*.045)
    stone.face(p(left,t),p(right,t),p(right,v),p(left,v),c,[sx,sy,sx+u,sy,sx+u,sy+vh,sx,sy+vh])
   }
  }
 }
}
// A single narrow pattern in a painted infill on the alternating seating
// bays; motifs are evocative workshop choices, not historical provenance.
function motive(w,m,site,y,style,kind){
 const [x,z,r,n,a]=site,h=min(6,r*.42+2.22),R=.704*r
 const C=hues[style],b=m.rotary?.(x,z,3)??m,s=b.solid
 const A=lathePt(x,y,z,R,a),B=lathePt(x,y,z,R,a+TAU/n)
 const width=hypot(B[0]-A[0],B[2]-A[2])
 for(let i=0;i<(b===m?6:2);i+=2){
  const angle=-(a+PI/n+i*TAU/n)
  const F=local(x,y,z,angle),offset=R*cos(PI/n)+(kind==='leaf'?.113:.226)
  // A recessed beam is left behind the existing hanging plaque.
  const p=(u,v,d=0)=>F(u,offset+d,h-.304+v)
  const span=min(width*.237,.853)
  const paths={
   water:[[0,.026],[.16,-.017],[.27,-.045],[.47,.032],[.63,.048],[.75,-.013],[1,-.024]],
   cloud:[[0,.0],[.28,.061],[.48,.061],[.59,.001],[.48,-.044],[.37,-.044],[.34,-.014],[.42,-.008]],
   wind:[[0,.057],[.27,.009],[.53,-.041],[.8,-.036],[.894,.022],[.847,.048],[.759,.028]],
   rain:[[0,.06],[.17,-.048],[.29,.052],[.47,-.039],[.62,.017],[.81,-.03],[1,.0]],
   leaf:[[0,-.01],[.18,.033],[.38,.051],[.65,.043],[.86,-.006],[.52,-.042],[.27,-.051],[0,-.01]]
  }
  for(const dir of pair){
   const pattern=paths[kind]
   const points=pattern.map(([u,v])=>p(dir*u*span,v))
   chain(s,points,.011,C.tip,4)
   if(kind==='leaf')connect(s,p(0,-.01),p(dir*.86*span,-.006),.006,C.low,4)
   else if(kind==='cloud')connect(s,p(dir*.62*span,0),p(dir*span,0),.009,C.tip,4)
   else if(kind==='water')connect(s,p(dir*.55*span,-.046),p(dir*.84*span,-.067),.006,C.low,4)
  }
  // Threadbare brass edge on the existing upper backrest.
  const u=width*.5-.24
  connect(s,F(-u,R*cos(PI/n)+.051,.945),F(u,R*cos(PI/n)+.051,.945),.0085,C.bronze,4)
 }
}
export function secondary(w,m,id){
 for(const [name,tint,pitch,design] of groups[id]||[]){
  const site=byName[name]
  if(!site)continue
  const y=w.ground(site[0],site[1])+(name==='酿叶亭'?0:.015)
  m.section('side:'+name,129,b=>{
   eave(b,w,site,{y,lite:true,tint,pitch,compact:true,plaque:name==='酿叶亭'})
   footings(w,b,site,y)
   motive(w,b,site,y,tint,design)
  })
 }
}
export const secondaryIds=Object.values(groups).flat().map(([k])=>k)

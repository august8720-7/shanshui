// Existing seven-cornered waterfront platform. Respect the one original
// index polygon, the walkable surface, its two shore approaches and the
// seven already-authored posts. No seating, extra trip hazards or controls.
import {BANK} from '../../src/world.js'
import {cos,sin,PI,min,max,abs,hypot,atan2,shade,rng,mix} from '../../src/math.js'
import {atJetty} from './anchors.js'
import {cedarUV} from './cedar.js'
import {connect} from './craft.js'
const surface=BANK+.05
const green=0x526557,dark=0x363f37,brass=0x938362

function clip(poly,axis,edge,dir){
 const out=[]
 if(!poly.length)return out
 let a=poly.at(-1),da=(a[axis]-edge)*dir
 for(const b of poly){
  const db=(b[axis]-edge)*dir
  if(da*db<0){
   const k=da/(da-db)
   out.push([mix(a[0],b[0],k),mix(a[1],b[1],k)])
  }
  if(db>=0)out.push(b)
  a=b;da=db
 }
 return out
}
export function area(poly){
 let a=poly.at(-1),v=0
 for(const b of poly){v+=(a[0]+b[0])*(a[1]-b[1]);a=b}
 return .5*v
}
export function platformPlan(w){
 const f=atJetty(w,0)
 if(!f||f.length!==14)return null
 const x=f[0],z=f[1]
 const L=hypot(f.at(-2)-x,f.at(-1)-z),angle=atan2(f.at(-1)-z,f.at(-2)-x)
 const u=cos(angle),v=sin(angle)
 const toWorld=(a,b,h=surface)=>[x+u*a-v*b,h,z+v*a+u*b]
 const ring=[]
 for(let i=0;i<f.length;i+=2){
  const a=f[i]-x,b=f[i+1]-z
  ring.push([u*a+v*b,u*b-v*a])
 }
 if(!(area(ring)>0))return null
 const end=i=>ring[(i+1)%ring.length]
 const normals=ring.map(([p,q],i)=>{
  const [r,s]=end(i),d=hypot(r-p,s-q)
  return [(s-q)/d,(p-r)/d]
 })
 // All seven mitres solve the intersection of both adjacent inward
 // offsets. No plank extends into the lake beyond its host platform.
 const inset=distance=>ring.map(([p,q],i)=>{
  const [a,b]=normals.at(i-1),[c,d]=normals[i]
  const k=distance/(1+a*c+b*d)
  return [p+(a+c)*k,q+(b+d)*k]
 })
 const field=inset(.165),r=rng(122803)
 const panels=[]
 const extent=max(...field.map(p=>p[1]))-.165
 const rows=Math.ceil(extent/.185),stride=extent/rows
 for(let j=0;j<rows;j++){
  const low=.165+j*stride+.0025,high=low+stride-.005
  const sliced=clip(clip(field,1,low,1),1,high,-1)
  const start=(j%3)*1.151+r(-.082,.082)-3.41
  let p=start
  for(let i=0;p<L;i++){
   const q=p+r(2.65,3.42)
   const l=p+.0035,h=q-.0035
   const ring=clip(clip(sliced,0,l,1),0,h,-1)
   const size=area(ring)
   if(size>.00072){
    const color=shade([0x78503b,0x865a3b,0x78563e,0x886146][(i+j*2)%4],r(.952,1.056))
    const kind=Math.floor(r(0,7)),turn=r()<.5
    const uv=([x,y])=>cedarUV(kind,turn?(x-l)/(h-l):(h-x)/(h-l),(y-low)/(high-low))
    panels.push({ring,size,uv,color,low,high,l,h})
   }
   p=q
  }
 }
 return {ring,field,inset,normals,panels,toWorld,angle}
}
function laidBoards(m,g){
 const b=m.mat('heritageCedar'),s=(m.within?.(41)??m).solid
 const {toWorld:pt,panels,ring,inset}=g
 const height=surface+.009
 for(const {ring:poly,uv,color,l,h,low,high} of panels){
  const start=b.pos.length/3
  for(let i=0;i<poly.length;i++){
   const p=poly[i]
   b.vertex(pt(...p,height),[0,1,0],color,...uv(p))
   if(i>=2)b.ind.push(start,start+i-1,start+i)
  }
  // Place the head only when both ends of its board made a full seam.
  if(poly.length===4){
   const gap=(high-low)*.206
   for(const edge of [l,h]){
    if(poly.filter(x=>abs(x[0]-edge)<1e-5).length!==2)continue
    const x=edge+(edge===l?.071:-.071)
    const whole=poly.every(a=>abs(a[1]-low)<1e-5||abs(a[1]-high)<1e-5)
    if(!whole||x<min(...poly.map(a=>a[0]))+.028||x>max(...poly.map(a=>a[0]))-.028)continue
    for(const y of [low+gap,high-gap]){
     // At a trapezoid's clipped end a rectangular fit would overhang.
     const ok=g.field.every(([a,z],i)=>(x-a)*g.normals[i][0]+(y-z)*g.normals[i][1]>.018)
     if(ok)s.post(...pt(x,y,height-.002),.0089,.006,0x4b4336,.0081,5,true)
    }
   }
  }
 }
 const edge=inset(.001),inner=inset(.161)
 for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length
  const length=hypot(ring[i][0]-ring[j][0],ring[i][1]-ring[j][1])
  const n=Math.round(length/1.834)
  const at=(set,t,h)=>pt(mix(set[i][0],set[j][0],t),mix(set[i][1],set[j][1],t),h)
  for(let k=0;k<n;k++){
   const a=(k+.0025)/n,d=(k+.9975)/n,H=height+.003
   const tone=[0x75503a,0x83573c,0x7d5037][(k+i)%3]
   const f=(u,v)=>cedarUV((k+i*2)%7,u,v)
   b.face(at(edge,a,H),at(edge,d,H),at(inner,d,H),at(inner,a,H),tone,
    [...f(0,0),...f(1,0),...f(1,1),...f(0,1)])
  }
 }
}
function postCaps(m,g){
 const s=m.solid,trim=(m.within?.(71)??m).solid
 const top=1.32
 for(const p of g.ring){
  const at=h=>g.toWorld(...p,h)
  s.post(...at(1.224),.214,.042,green,.216,12)
  s.post(...at(1.268),.215,.019,dark,.215,12)
  s.post(...at(top-.013),.214,.02,dark,.211,12)
  s.post(...at(top+.006),.21,.011,0x7d6848,.196,12,true)
  s.post(...at(top+.017),.182,.004,0x72533b,.174,12,true)
  for(let i=0;i<8;i++){
   const a=i*PI/4,x=p[0]+cos(a)*.144,z=p[1]+sin(a)*.144
   trim.post(...g.toWorld(x,z,top+.02),.012,.009,brass,.01,6,true)
  }
 }
}
function skirts(w,m,g){
 const timber=m.mat('heritageCedar'),s=m.solid
 const shadow=(m.within?.(79)??m).solid
 for(let i=0;i<g.ring.length-1;i++){
  const [x,z]=g.ring[i],[X,Z]=g.ring[i+1]
  const length=hypot(X-x,Z-z)
  const [a,b]=g.normals[i]
  const P=(t,v,h)=>g.toWorld(mix(x,X,t/length)+a*v,mix(z,Z,t/length)+b*v,h)
  const count=Math.max(2,Math.round(length/2.49))
  // The original vertical beam is at 0.63–1.17 m. Taper upper face toward
  // it so offsets never exceed 14 mm and do not encroach on walking space.
  for(let j=0;j<3;j++){
   const y=.637+.181*j
   for(let k=0;k<count;k++){
    const l=k*length/count+.004,r=(k+1)*length/count-.004
    const f=(u,v)=>cedarUV((2*i+j+k)%7,u,v)
    const tone=[0x513e2c,0x67452f,0x795438][j]
    timber.face(P(l,-.014,y),P(r,-.014,y),P(r,-.009,y+.175),P(l,-.009,y+.175),tone,
     [...f(0,0),...f(1,0),...f(1,1),...f(0,1)])
   }
  }
  for(let j=0;j<count;j++){
   const d=length*j/count,D=length*(j+1)/count
   const a=P(d+.142,.184,.173),b=P(D-.142,.184,.615)
   connect(s,a,b,.069,0x524133,6,.073,true)
   connect(s,P(d+.14,.217,.593),P(D-.14,.217,.196),.05,0x4a4336,6,.063,true)
   if(!j)continue
   const base=P(d,.163,-.39)
   if(!w.lake(base[0],base[2]))continue
   s.post(...base,.158,1.075,0x5d4833,.14,9)
   s.post(...P(d,.163,.036),.164,.206,dark,.16,9,false)
   s.post(...P(d,.163,.263),.158,.039,green,.155,9,false)
   {
    const y=.674
    const front=(d,h,v=0)=>P(d,-.018-v,h)
    shadow.quad(front(d-.071,y),front(d+.071,y),front(d+.071,y+.481),front(d-.071,y+.481),0x343833)
    for(let u of [-.044,.044])for(const h of [.076,.394])connect(shadow,front(d+u,y+h),front(d+u,y+h,.011),.016,0x766948,6,.013,true)
   }
  }
 }
}
export function platform(w,m){
 const frame=platformPlan(w)
 if(!frame)return
 m.section('quay:0',151,b=>{
  laidBoards(b,frame)
  skirts(w,b,frame)
  postCaps(b,frame)
 })
}

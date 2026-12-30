// Nearby walkers keep their appearance when distance order changes.
// Routes use the original metric curves, never an imagined straight line
// across the water. We choose one of a handful of short *lateral* offsets
// and retain load-time WALK / BLOCK contacts on every candidate.
import * as T from 'three'
import {onLine,cos,sin,smooth,clamp,hypot} from './math.js'
import {widthAt} from './world.js'
const sq=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2
const maxVisible=12
export function shoeAO(){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 v;void main(){
   v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`,
  fragmentShader:`varying vec2 v;void main(){
   float r=dot(v,v);if(r>=1.)discard;
   float a=.33*exp(-r*4.4)*(1.-smoothstep(.4,1.,r));gl_FragColor=vec4(.024,.031,.027,a);
  }`})
 const geo=new T.PlaneGeometry(1.07,.86)
 geo.rotateX(-Math.PI*.5)
 const mesh=new T.InstancedMesh(geo,mat,maxVisible)
 mesh.name='游人 · 贴地软影';mesh.count=0;mesh.renderOrder=2;mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 return mesh
}
function apart(w,candidate,person,chosen){
 const {q,r,d}=candidate
 const local=w.path(q.x,q.z)
 const p=q.e.path||local?.p
 if(!p||p.type===1)return null
 const cap=Math.max(.12,widthAt(p)-.375)
 const home=clamp(r.offset,-cap,cap)
 const point=onLine(r.path,d,home)
 const near=onLine(r.path,d,home+1)
 const norm=Math.max(.05,hypot(near.x-point.x,near.z-point.z))
 const nx=(near.x-point.x)/norm,nz=(near.z-point.z)/norm
 let target=home
 function avoid(pos,clearance){
  const dx=point.x-pos.x,dz=point.z-pos.z
  const lateral=dx*nx+dz*nz
  if(Math.abs(lateral)>clearance+.25)return
  const depth=Math.abs(dx*nz-dz*nx)
  const approach=1-smooth(.79,2.48,depth)
  const sign=Math.abs(lateral)>.08?Math.sign(lateral):Math.sign(r.offset)
  target+=Math.max(0,clearance-Math.abs(lateral))*sign*approach
 }
 if(person)avoid(person,.965)
 for(const item of chosen)if(sq(item.q,point)<6.3)avoid(item.q,.768)
 const candidates=[clamp(target,-cap,cap),home,home*.38,0,-home,-cap,cap]
 const valid=v=>{
  if(person&&sq(person,v)<.688**2)return false
  if(chosen.some(o=>sq(o.q,v)<.623**2))return false
  if(!w.walkable(v.x,v.z,.216))return false
  const path=w.path(v.x,v.z)
  if(!path||path.p.type===1||path.r<.161)return false
  return true
 }
 for(const o of candidates){
  const a=onLine(r.path,d,o)
  if(valid(a))return {q:a,d,o}
 }
 // On a constricted turn or between occupied posts, the other visitor
 // gives way along the same path. Never displace a player or edit the path.
 const direction=cos(candidate.p)<0?-1:1
 for(const offset of [-.54,-.97,-1.37,.67,1.26,-1.92]){
  const s=clamp(d+offset*direction,0,r.path[0].total)
  const a=onLine(r.path,s,home)
  if(valid(a))return {q:a,d:s,o:home}
 }
 return null
}
export function gathering(world,routes,position,t,person,max=maxVisible){
 const near=[],selected=[]
 for(const r of routes){
  const p=t/r.period+r.t,d=r.center+r.range*sin(p)
  const q=onLine(r.path,d,r.offset)
  if(q.e.path?.type===1)continue
  const distance=sq(q,position)
  if(distance>83**2)continue
  near.push({r,q,p,d,distance})
 }
 near.sort((a,b)=>a.distance-b.distance||a.r.id-b.r.id)
 const count=new Uint8Array(7)
 for(const candidate of near){
  if(selected.length>=max)break
  const {r,p}=candidate,look=r.id%7
  if(count[look]>=3)continue
  const solution=apart(world,candidate,person,selected)
  if(!solution)continue
  const {q,d,o}=solution
  if(sq(q,position)<.566**2)continue
  const back=onLine(r.path,Math.max(0,d-.44),o),ahead=onLine(r.path,Math.min(r.path[0].total,d+.64),o)
  const angle=Math.atan2(ahead.x-back.x,back.z-ahead.z)
  const u=cos(p),change=1-smooth(-.062,.062,u)
  const yaw=angle-change*Math.PI
  const speed=Math.abs(u)*r.range/r.period
  const slot=look+7*count[look]++
  const scale=1-(r.id%4)*.038
  const floor=world.floor(q.x,q.z)
  selected.push({r,q,p,d,yaw,speed,slot,scale,floor})
 }
 return selected
}
const item=new T.Object3D()
export function updateWalker(h,entry,w,t,shadow,i,groundSlope,strideLength){
 const {r,q,d,yaw,p,scale,floor,speed}=entry
 const dir=cos(p)<0?-1:1
 const walk=smooth(.024,.62,speed)
 const step=dir*d*2*Math.PI/(strideLength(0)*scale)
 h.root.visible=true
 h.root.userData.placeId=r.id
 h.root.scale.setScalar(scale)
 h.root.position.set(q.x,floor+.004,q.z);h.root.rotation.y=-yaw
 const grade=groundSlope(w,q.x,q.z,yaw)
 h.pose(step,walk,0,grade)
 const inhale=.012*sin(t*1.33+r.id*4.91)
 h.torso.rotation.y+=.056*sin(t*.675+r.id)*(.34+.66*(1-walk))
 h.torso.position.y+=.33*inhale
 for(const {upper,forearm,side} of h.arms){
  upper.rotation.x-=.069+inhale
  forearm.rotation.x+=.09+.032*sin(t*.761+side*.67)
  // Derive, don't integrate: the same timestamp always gives the same pose.
  upper.rotation.z=side*(.097+inhale*.7)
 }
 item.position.set(q.x,floor+.019,q.z)
 item.rotation.set(Math.atan(grade),-yaw,0,'YXZ')
 item.scale.setScalar(scale)
 item.updateMatrix()
 shadow.setMatrixAt(i,item.matrix)
}


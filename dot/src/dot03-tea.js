// Dot03 · close foliage for existing shrubs. The garden tile, timestamp and
// author-provided plant position stay authoritative. Small stems terminate
// in folded blades; outer leaves catch light, inner leaves hold deep green.
import * as T from 'three'
import {Model,lerpPt} from './mesh.js'
import {oval} from './dot03-botany.js'
import {rng,sin,cos,tint,shade} from './math.js'
import {liveMasks} from './dot03-steward.js'
import {bindBotany} from './dot03-canopy.js'

function rod(b,l,r,h,c){
 const a=Math.atan2(r[2]-l[2],r[0]-l[0])
 const U=-h*sin(a),V=h*cos(a)
 const p=(q,s)=>[q[0]+U*s,q[1],q[2]+V*s]
 b.quad(p(l,-1),p(l,1),p(r,.84),p(r,-.84),c,1,1,[0,1,0],0,0,shade(c,1.21))
}
export function teaBush(kind=0){
 const r=rng(164111+kind*3701)
 const lo=[0x395626,0x475d31,0x495c24,0x825333][kind]
 const hi=[0x86a356,0x8caa4b,0xafad69,0xc69f52][kind]
 const m=new Model(),b=m.mat('leaves')
 const count=kind===1?34:30
 for(let k=0;k<count;k++){
  const t=(k+.5)/count
  const a=k*2.39996323+r(-.23,.23)
  const reach=Math.pow(t,.53)*r(.72,1.12)
  const h=(1-.47*t*t)*r(.8,1.12)
  const root=[r(-.19,.19),-.035,r(-.19,.19)]
  const elbow=[cos(a)*reach*.63,h*.39,sin(a)*reach*.63]
  const top=[cos(a)*reach,h,sin(a)*reach]
  rod(b,root,elbow,.009,0x4a3e2a)
  rod(b,elbow,top,.007,0x657243)
  const c=tint(lo,hi,r(.036,.71))
  for(let j=0;j<=11;j++){
   const s=.019+j*.088
   const point=lerpPt(elbow,top,s)
   const yaw=a+(j%2?-1:1)*r(.34,1.73)
   const len=r(.124,.246)*(.96+s*.18)
   const tilt=r(-.44,.45)+s*.251
   const light=shade(tint(c,hi,s*.41),r(.72,1.21)*(.65+s*.567))
   oval(b,point,yaw,len,len*tilt,len*r(.174,.313),light)
  }
  oval(b,top,a+r(-.55,.55),r(.072,.15),r(.05,.19),r(.022,.043),shade(hi,r(.912,1.147)))
 }
 return m
}
const key=(x,z)=>Math.floor(x/24)*32768+Math.floor(z/24)
function scan(root,add){
 root.traverse(o=>{
  const rows=o.geometry?.userData?.xhSprouts
  if(!rows)return
  // A moved/replaced authored child is never used as an absolute anchor.
  o.updateWorldMatrix(true,false)
  if(!o.matrixWorld.equals(identity))return
  for(const p of rows)add(p)
 })
}
const identity=new T.Matrix4()
const variety=p=>p.kind===1?2:p.kind===3?3:Math.abs(Math.floor((p.x*7163+p.z*4151)))%2
export class Tea{
 constructor(w,scene,mats,understory){
  this.w=w;this.source=understory
  this.root=new T.Group();this.root.name='新梢 · 近看茶与山花'
  this.pose=new T.Object3D()
  this.at=new Map()
  scan(scene,p=>{
   const k=key(p.x,p.z)
   if(!this.at.has(k))this.at.set(k,[])
   this.at.get(k).push(p)
  })
  this.draw=[]
  for(let i=0;i<4;i++){
   const g=teaBush(i).sheets.leaves.geometry()
   bindBotany(g,0)
   const o=new T.InstancedMesh(g,mats.leaves,36)
   o.count=0;o.visible=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.name='山花叶簇 · '+i;o.userData.key='leaves'
   this.root.add(o);this.draw.push(o)
  }
  scene.add(this.root)
  this.indexed=[...this.at.values()].reduce((a,b)=>a+b.length,0)
  this.used=0
 }
 update(subject,detail,wide=false){
  const {w,source}=this,{x,z}=subject
  const span=wide||detail<=40||!source.root.visible?0:detail>74?18.4:detail>56?14:10
  this.root.visible=span>0
  if(!span){this.last=0;this.used=0;return}
  const layers=liveMasks(w,subject)
  if(span===this.last&&this.epoch===source.ring.epoch&&
   this.layers.length===layers.length&&layers.every((o,i)=>o===this.layers[i])&&
   Math.hypot(x-this.x,z-this.z)<.832)return
  this.last=span;this.x=x;this.z=z;this.layers=layers;this.epoch=source.ring.epoch
  const nearest=[]
  const include=p=>{
   const d=(p.x-x)**2+(p.z-z)**2
   if(d>span*span)return
   for(const mask of layers)if(mask.obstacle(p.x,p.z,p.r*.66)||mask.height?.(p.x,p.z)>p.y-.1)return
   nearest.push({p,d})
  }
  const k=key(x,z)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const q=this.at.get(k+i*32768+j)
   if(q)for(const p of q)include(p)
  }
  for(const tile of source.pool.values())scan(tile,include)
  nearest.sort((a,b)=>a.d-b.d||a.p.x-b.p.x||a.p.z-b.p.z)
  const limit=detail>74?36:detail>56?22:11
  const pose=this.pose
  for(const o of this.draw)o.count=0
  this.used=0
  for(const {p,d} of nearest.slice(0,limit)){
   const o=this.draw[variety(p)]
   const yaw=p.x*1.844-p.z*6.728,base=1-.31*Math.min(1,Math.max(0,(Math.sqrt(d)-span*.68)/(span*.32)))
   pose.rotation.y=yaw;pose.position.set(p.x,p.y,p.z)
   pose.scale.set(p.r*base,p.height*base,p.r*base)
   pose.updateMatrix()
   o.setMatrixAt(o.count++,pose.matrix);this.used++
  }
  for(const o of this.draw){
   o.visible=!!o.count
   if(o.visible){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}
  }
 }
 dispose(){
  for(const o of this.draw){o.geometry.dispose();o.dispose()}
  this.root.removeFromParent();this.at.clear()
 }
}

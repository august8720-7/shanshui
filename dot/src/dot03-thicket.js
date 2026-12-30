import {uplandPatches05} from './dot05-upland.js'
// Dot03 · living middle storey under hill trees and across steep terrain.
// These are atmospheric landscape models, NOT independently surveyed trees,
// revised elevation, route geometry or permanently blocking obstacles.
// Large growth uses the stem position of a tree already in Park01; low
// shoots are soft, at least one crown width from pavement/known routes.
import * as T from 'three'
import {Model,add,lerpPt} from './mesh.js'
import {bindBotany} from './dot03-canopy.js'
import {isPaved} from './dot03-soil.js'
import {rng,sin,cos,shade,clamp} from './math.js'
const size=32
const caps=[470,480,810,590,360,350]
const inks=[0x9eb190,0xbd9c70,0xaebd8b,0x99a668,0x747756,0x817664]
const woodland=['常绿侧枝','落叶侧枝','茶灌','新竹','浅砂岩','风化岩']
const keys=['foliage','foliage','foliage','needles','rock','rock']
const TAU=2*Math.PI
function origin(o,a,d,h){return add(o,[cos(a)*d,h,sin(a)*d])}
function flank(sheet,p,a,r,h,wd,c,tilt){
 const v=sin(a),u=cos(a)
 let k
 for(let j=0;j<3;j++){
  const t=j*.5,bow=Math.sin(t*Math.PI)*.29
  const reach=r*t
  const x=p[0]+u*reach,y=p[1]+h*t+bow*wd,z=p[2]+v*reach
  const extent=wd*(.268+.291*t)
  const norm=[u*(.31+t*.46),.91-.31*t,v*(.31+t*.46)]
  const s=shade(c,.61+.48*t)
  const i=sheet.vertex([x-v*extent,y+tilt*extent,z+u*extent],norm,s,0,t)
  sheet.vertex([x+v*extent,y-tilt*extent,z-u*extent],norm,shade(s,1.114),1,t)
  if(j)sheet.ind.push(k,k+1,i+1,k,i+1,i)
  k=i
 }
}
export function copse(kind,art05=false){
 const r=rng(9575+kind*131)
 const m=new Model()
 const b=m.mat(keys[kind])
 const c=art05&&kind>=4?[0x5a635d,0x636762][kind-4]:inks[kind]
 if(kind>3){
  for(let j=0;j<(kind===5?3:2);j++){
   const x=j*.378-.213,z=r(-.219,.22)
   const a=r(0,TAU),l=r(.276,.643),t=r(.317,.526)
   const base=[],crown=[]
   const off=r(.082,.204)
   for(let k=0;k<6;k++){
    const A=a+TAU*k/6
    const dx=l*cos(A),dz=t*sin(A)
    base.push([x+dx*.937,-.628,z+dz])
    crown.push([x+dx*.826+off*.39,r(.122,.251)-dz*.14,z+dz*.821])
   }
   const highest=[x+.066,.277,z-.03]
   for(let k=0;k<6;k++){
    const next=(k+1)%6
    b.quad(base[k],base[next],crown[next],crown[k],shade(c,.44),l,.638,null,.13,.44,shade(c,r(.82,1.07)))
    b.tri(crown[next],crown[k],highest,shade(c,r(.93,1.196)))
   }
  }
  return m
 }
 const mature=kind<2
 const count=mature?14:kind===3?10:9
 for(let i=0;i<count;i++){
  const t=(i+.5)/count
  const a=i*2.3999632+r(-.16,.16)
  const d=mature?r(.48,.899)*(1.-.56*t):r(.038,.266)
  const h=mature?.423+t*.461:r(.18,.45)
  const O=[0,mature?.247:-.083,0]
  const p=origin(O,a,d,h-O[1])
  // Thin branch ribbons, deliberately not a new trunk growing in free space.
  const mid=lerpPt(O,p,.63)
  const n=[cos(a),.37,sin(a)]
  const off=[.0124*sin(a),0,-.0124*cos(a)]
  b.quad(add(O,off,-1),add(O,off),add(p,off),add(p,off,-1),0x90795d,.08,.46,n,.399,.231)
  const edge=shade(c,r(.72,1.109)*(.79+.21*t))
  const radius=mature?.443-.149*t:.632
  flank(b,mid,a,radius,r(.28,.589),r(.452,.74),edge,r(-.471,.448))
  flank(b,p,a+r(.81,1.709),radius*.82,r(.17,.349),r(.45,.83),shade(edge,.94),r(-.43,.47))
  if(mature||kind===2)flank(b,p,a-r(.41,1.309),radius*.84,r(-.08,.278),r(.49,.78),shade(edge,.891),r(-.34,.78))
 }
 return m
}
function distToLine(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz+1e-6),0,1)
 return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)
}
function visible(p){
 // Guard the designed ground-level arrival sightlines, including the
 // unobstructed base and landing of each structure. Coordinates in Park01.
 for(const [x,z,r] of [[132.32,-2033.27,14],[290.6,1232.2,34],[1726,677.86,33],
  [187.6,1504.2,12],[-2300,-545,11],[-777,-1006,11]]){
  if((p.x-x)**2+(p.z-z)**2<r*r)return false
 }
 for(const [x,z,u,v] of [[110.31,-2001.32,132.32,-2033.27],[336,1277.2,290.6,1232.2],[1753.27,617.74,1726,677.86],
  [180.09,1518.9,187.6,1504.2],[-2295.63,-544.54,-2300,-545]]){
  if(distToLine(p,{x,z},{x:u,z:v})<3.68)return false
 }
 return true
}
const gradient=(w,x,z)=>[(w.ground(x+2,z)-w.ground(x-2,z))*.25,(w.ground(x,z+2)-w.ground(x,z-2))*.25]
const crowd=(x,z)=>.485+.187*sin(.159*x+.19*z)+.213*cos(.296*z-.132*x)+.133*sin(.661*x-.074*z)+.11*cos(.441*z-.288*x)
export function hillCell(w,i,j,art05=false){
 const a=i*size,b=j*size
 const nodes=[]
 if(Math.max(w.ground(a,b),w.ground(a+size,b),w.ground(a,b+size),w.ground(a+size,b+size),w.ground(a+16,b+16))<4.72)return nodes
 const r=rng(975117+136271*i+115739*j)
 w.treeIndex.nearby(a+16,b+16,23,t=>{
  const {x,y,z,h}=t
  if(t.hidden||x<a||x>=a+size||z<b||z>=b+size||h<3.16||y<4.63||w.hardscape(x,z)||!visible(t))return
  const grad=gradient(w,x,z),s=Math.hypot(...grad)
  if(s<.087&&y<16)return
  const girth=clamp(h*.373,1.49,4.42)
  if(w.path(x,z,false,-Math.min(girth*.43,1.89)))return
  const r=rng(t.key*7381+87671)
  nodes.push({x,y,z,kind:r()<.176?1:0,width:girth,height:girth*r(.928,1.43),yaw:t.key*1.133,base:t.key})
 })
 for(let k=0;k<33;k++){
  const x=a+r()*size,z=b+r()*size,y=w.ground(x,z)
  if(y<4.27)continue
  const [dx,dz]=gradient(w,x,z),slope=Math.hypot(dx,dz)
  if(slope<.101&&y<18)continue
  const rise=clamp((y-3)*.172,.38,1)
  const m=crowd(x,z)
  if(r()>Math.max(.04,m*1.58)*rise||w.lake(x,z)||w.path(x,z,false,-2.49)||
     w.hardscape(x,z)||isPaved(w,x,z)||w.collision(x,z,false,1.34)||!visible({x,z}))continue
  const stone=slope>.286&&m<.736&&r()<.469
  const kind=stone?(r()<.67?4:5):m>.579?2:3
  const width=r(.968,1.695)
  const height=stone?r(.629,1.081):r(.46,.964)
  const yaw=stone?-Math.atan2(dz,dx)+Math.PI*.5+r(-.141,.145):r(0,TAU)
  nodes.push({x,y:y-Math.min(.23,slope*(stone?.327:.259)),z,width:width*(art05&&stone?.84:1),height:height*(art05&&stone?.83:1),yaw,kind,slope,stone})
 }
 return art05?nodes.concat(uplandPatches05(w,i,j,size,visible)):nodes
}
export class HillGarden{
 constructor(w,mats,art05=false){
  this.art05=art05
  this.w=w;this.root=new T.Group();this.root.name='山麓 · 林下与坡石'
  this.types=[]
  this.cache=new Map();this.serial=0
  this.pose=new T.Object3D()
  for(let k=0;k<6;k++){
   const model=copse(k,this.art05),g=model.sheets[keys[k]].geometry()
   bindBotany(g,k===3?2:0)
   const o=new T.InstancedMesh(g,mats[keys[k]],caps[k])
   o.name='山麓 · '+woodland[k];o.userData.key=keys[k]
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.count=0;o.visible=false
   if(k<2)o.layers.enable(1)
   this.types.push(o);this.root.add(o)
  }
 }
 update(eye,detail,overhead=false,force=false){
  const reach=overhead||detail<=40?0:detail>=95?168:detail>=74?126:98
  this.root.visible=!!reach
  if(!reach){this.reach=0;return}
  if(!force&&this.reach===reach&&(eye.x-this.x)**2+(eye.z-this.z)**2<36)return
  this.reach=reach;this.x=eye.x;this.z=eye.z;this.serial++
  const cx=Math.floor(eye.x/size),cz=Math.floor(eye.z/size)
  const n=Math.ceil(reach/size),queue=[]
  for(let i=cx-n;i<=cx+n;i++)for(let j=cz-n;j<=cz+n;j++){
   const dist=Math.hypot((i+.5)*size-eye.x,(j+.5)*size-eye.z)
   if(dist>reach+24)continue
   const id=i*32768+j
   let cell=this.cache.get(id)
   if(!cell){cell={all:hillCell(this.w,i,j,this.art05)};this.cache.set(id,cell)}
   cell.at=this.serial
   for(const p of cell.all){
    const d=(eye.x-p.x)**2+(eye.z-p.z)**2
    if(d<reach*reach)queue.push({p,d})
   }
  }
  for(const [id,v] of this.cache)if(v.at+2<this.serial)this.cache.delete(id)
  queue.sort((a,b)=>a.d-b.d||a.p.x-b.p.x)
  this.total=0;this.triangles=0;this.overflow=0
  const counts=[0,0,0,0,0,0],max=detail>=95?1230:detail>=74?735:355
  for(const {p,d} of queue){
   const k=p.kind
   if(counts[k]>=caps[k]||this.total>=max){this.overflow++;continue}
   const o=this.types[k],t=clamp((Math.sqrt(d)/reach-.744)*3.884,0,1)
   const f=1-t*t*.84
   this.pose.position.set(p.x,p.y,p.z);this.pose.rotation.y=p.yaw
   this.pose.scale.set(p.width*f,p.height*f,p.width*f);this.pose.updateMatrix()
   o.setMatrixAt(counts[k]++,this.pose.matrix)
   this.total++;this.triangles+=o.geometry.index.count/3
  }
  for(let k=0;k<6;k++){
   const o=this.types[k]
   o.count=counts[k];o.visible=!!o.count
   if(o.visible){
    o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,o.count*16)
    o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()
   }
  }
 }
 dispose(){
  for(const o of this.types){o.geometry.dispose();o.dispose()}
  this.root.removeFromParent();this.cache.clear()
 }
}

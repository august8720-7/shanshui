// A metre-anchored middle distance on slopes: leaf banks, drifts of
// bamboo grass and very low karst chips. No new buildings, trees, routes,
// collisions or ridge heights. The world and its studio exports are untouched.
import * as T from 'three'
import {isPaved} from './dot03-soil.js'
import {bindBotany} from './dot03-canopy.js'
import {archedSpray,ribbon,oval} from './dot03-botany.js'
import {Model} from './mesh.js'
import {shade,rng,cos,sin,TAU} from './math.js'
const SIZE=36,capacity=3950
const classes=[
 ['箬竹',0x779253,2],['山茶',0x738a56,0],['林缘草',0x97a768,0],['露石',0x798172,2]
]
function profile(kind){
 const m=new Model(),r=rng(1500+kind)
 const c=classes[kind][1]
 if(kind===3){
  const b=m.mat('rock')
  for(let j=0;j<3;j++){
   const a=j*2.4,width=r(.181,.542)
   const P=[],Q=[]
   for(let i=0;i<6;i++){
    const t=i*TAU/6
    const x=cos(a)*.28,z=sin(a)*.28
    const u=cos(t)*width,v=sin(t)*width*r(.61,1.071)
    P.push([x+u,-.245,z+v])
    Q.push([x+.74*u-.031,r(.049,.236),z+.75*v+.046])
   }
   for(let i=0;i<6;i++){
    const k=(i+1)%6
    b.quad(P[i],P[k],Q[k],Q[i],shade(c,.428),width*.67,.231,null,0,0,shade(c,.81))
    b.tri(Q[i],Q[k],[cos(a)*.28,.237,sin(a)*.28],shade(c,r(.86,1.19)))
   }
  }
 }else if(kind===0){
  const b=m.mat('leaves')
  for(let j=0;j<6;j++){
   const a=j*2.4,t=r(.32,.82),h=r(.31,.84)
   const x=cos(a)*.17,z=sin(a)*.17
   ribbon(b,x,-.099,z,a,t,h,.016,.09,shade(c,.74),2)
   for(let n=0;n<3;n++){
    const v=(n+1)/3
    const p=[x+cos(a)*t*v*v,h*(2-v)*v-.128,z+sin(a)*t*v*v]
    oval(b,p,a+1.3*(n%2?1:-1),.34,r(-.16,.22),.064,shade(c,r(.76,1.11)))
   }
  }
 }else if(kind===1){
  const b=m.mat('foliage')
  for(let i=0;i<6;i++){
   const a=i*2.4
   archedSpray(b,[.223*cos(a),-.092,.223*sin(a)],r(.844,1.29),r(.363,.75),a-1.57,r(.248,.8),shade(0xa2cc88,r(.71,1.04)))
  }
 }else{
  const b=m.mat('leaves')
  for(let i=0;i<14;i++){
   const a=i*2.4,t=.23+.19*sin(i*4.9)
   ribbon(b,t*cos(a),-.079,t*sin(a),a,r(.15,.57),r(.153,.462),r(.043,.071),.09,shade(c,r(.67,1.11)),2)
  }
 }
 return m
}
function createCell(w,i,j){
 const list=[],r=rng(i*73487+j*26897+3978659)
 for(let k=0;k<106;k++){
  const x=(i+r())*SIZE,z=(j+r())*SIZE,y=w.ground(x,z)
  if(y<2.48)continue
  const a=(w.ground(x+2,z)-w.ground(x-2,z))*.25
  const b=(w.ground(x,z+2)-w.ground(x,z-2))*.25
  const slope=Math.hypot(a,b)
  if(slope<.078&&y<14)continue
  const shape=.54+.171*sin(x*.61+z*.13)+.2*cos(z*.367-x*.184)+.127*sin(x*.13+z*.388)
  if(r()>shape*(y>25?.84:slope>.128?.94:.56))continue
  if(w.hardscape(x,z)||w.lake(x,z)||w.path(x,z,false,-1.16)||isPaved(w,x,z))continue
  if(w.collision(x,z,false,.39))continue
  const kind=slope>.271&&r()<.32?3:shape>.754?1:r()<.457?0:2
  const width=kind===3?r(.58,1.21):r(.71,1.382)
  const height=r(.74,1.05)
  list.push({x,y:y-Math.min(.127,slope*.245),z,width,height,a:r(0,TAU),kind})
 }
 return list
}
export class Glen{
 constructor(w,mats){
  this.w=w;this.mats=mats;this.root=new T.Group();this.root.name='山麓 · 竹影、林缘与露石'
  this.prototypes=[];this.cache=new Map();this.pose=new T.Object3D()
  this.anchor=new T.Vector3(Infinity,0,Infinity)
  this.total=0;this.built=0;this.overflow=0;this.shift=0
  for(let k=0;k<classes.length;k++){
   const art=profile(k).build(mats,classes[k][0],false)
   const group={items:[],count:0}
   for(const obj of art.children){
    bindBotany(obj.geometry,classes[k][2])
    const mesh=new T.InstancedMesh(obj.geometry,obj.material,capacity)
    mesh.name='林下 · '+classes[k][0];mesh.userData.key=obj.name
    mesh.count=0;mesh.visible=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.items.push(mesh);this.root.add(mesh)
   }
   this.prototypes.push(group)
  }
 }
 update(eye,detail,overhead=false,full=false){
  this.root.visible=!overhead&&detail>36
  if(!this.root.visible)return
  const reach=detail>=95?143:detail>=74?112:detail>=56?93:71
  if(!full&&this.reach===reach&&this.anchor.distanceToSquared(eye)<6**2)return
  this.anchor.copy(eye);this.reach=reach
  const {x,z}=eye,I=Math.floor(x/SIZE),J=Math.floor(z/SIZE)
  const n=Math.ceil(reach/SIZE)
  this.shift++
  for(const v of this.prototypes)v.count=0
  this.total=0;this.overflow=0
  for(let i=I-n;i<=I+n;i++)for(let j=J-n;j<=J+n;j++){
   const key=i*32768+j
   let piece=this.cache.get(key)
   if(!piece){
    piece={list:createCell(this.w,i,j),last:this.shift}
    this.cache.set(key,piece);this.built++
   }
   piece.last=this.shift
   for(const node of piece.list){
    if((node.x-x)**2+(node.z-z)**2>reach**2)continue
    const v=this.prototypes[node.kind],pose=this.pose
    if(v.count>=capacity){this.overflow++;continue}
    pose.position.set(node.x,node.y,node.z);pose.rotation.y=node.a
    pose.scale.set(node.width,node.height,node.width);pose.updateMatrix()
    for(const mesh of v.items)mesh.setMatrixAt(v.count,pose.matrix)
    v.count++;this.total++
   }
  }
  for(const [id,cell] of this.cache)if(this.shift-cell.last>2)this.cache.delete(id)
  for(const v of this.prototypes)for(const mesh of v.items){
   mesh.count=v.count;mesh.visible=v.count>0
   if(v.count){
    mesh.instanceMatrix.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0,v.count*16)
    mesh.instanceMatrix.needsUpdate=true
    mesh.computeBoundingSphere()
   }
  }
 }
 dispose(){
  this.root.removeFromParent()
  for(const v of this.prototypes)for(const m of v.items){m.dispose();m.geometry.dispose()}
  this.cache.clear();this.total=0
 }
}

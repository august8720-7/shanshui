// Dot03 · cut-stone margins and a narrow drainage bevel for existing paths.
// This is an interpretive edge treatment, not a new path or a walkability
// record. All geometry is generated from the actual path and DEM. Existing
// hand-dressed districts, bridge pieces, asphalt and junctions take priority.
import * as T from 'three'
import {Batch} from './mesh.js'
import {parallel,edgeDist,project,shade,clamp,cos,sin} from './math.js'
import {conform} from './paving.js'
const skip=new Set([1498,3553,3554,3555,3556,3558,3559,3560,3561])
const size=28
const ink=[0xc1beae,0xb1afa0,0xa1a89e,0xb9bda7,0xbbbaae]
const tint=(x,z,k)=>.5+.24*cos(x*.31+z*.43+k)+.11*sin(x*.17-z*.61+k)+.15*sin(z*4.3+x*1.45)
function eligible(e){
 const p=e.path
 return p.type===0&&p.w>.7&&p.w<5.6&&e.len>.386&&!p.rise&&!p.arch&&!skip.has(p.id)
}
function clear(w,e,x,z,r){
 if(w.hardscape(x,z)||w.lake(x,z)||w.bankDist(x,z)<.43)return false
 for(const other of w.pathIndex.at(x,z)){
  if(other.path===e.path)continue
  if(edgeDist(other,x,z)<other.path.w*.5+r)return false
 }
 return true
}
const pos=(w,e,d,v,off)=>{
 const [x,z]=parallel(e,d,v)
 return [x,w.ground(x,z)+off,z]
}
// Short quads meet both faces of the same ground triangle. On a non-planar
// crossing use the engine's full DEM-conforming tessellation instead.
function top(w,b,a,c,d,f,col,width,depth,s,t,uvOffset){
 if(a[1]<1.245&&c[1]<1.245&&d[1]<1.245&&f[1]<1.245){
  b.quad(a,c,d,f,col,width,depth,[0,1,0],s,t);return
 }
 const pts=[a,c,d,f],deltas=pts.map(([x,y,z])=>y-w.ground(x,z))
 conform(w,b,pts,[s,t,s+width,t,s+width,t+depth,s,t+depth],col,uvOffset||deltas)
}
export function kerbPatch(w,i,j,inspect=null){
 const x0=i*size,z0=j*size,x1=x0+size,z1=z0+size
 const a=x0+size*.5,b=z0+size*.5,r=size*.714+5
 const cells=new Set(),stepper=new Batch()
 const add=e=>{
  if(!eligible(e)||cells.has(e)||edgeDist(e,a,b)>r)return
  cells.add(e)
 }
 w.pathIndex.nearby(a,b,r,add)
 let stones=0,blocked=0
 for(const e of cells){
  const span=e.path.w*.5,wild=e.path.w<2.35,grade=wild?.136:.181
  const n=Math.max(1,Math.round(e.len/(wild?.756:1.123))),len=e.len/n
  const focus=project(e,a,b)
  const first=Math.max(0,Math.floor((focus-r)/len)-1),last=Math.min(n,Math.ceil((focus+r)/len)+1)
  for(const side of [-1,1]){
   for(let k=first;k<last;k++){
    const m=len*(k+.5)
    const [x,z]=parallel(e,m,(span+grade*.57)*side)
    if(x<x0||x>=x1||z<z0||z>=z1)continue
    const shadeRand=tint(x,z,e.path.id)
    const offset=clamp(.138*(shadeRand-.5),-.063,.063)
    let start=k*len+.008,end=(k+1)*len-.008
    if(k>0)start+=.033*sin((e.d+k*len)*3.2+side)
    if(k+1<n)end+=.033*sin((e.d+(k+1)*len)*3.2+side)
    const outer=(span+grade+offset*.4)*side
    const u=parallel(e,start,outer),v=parallel(e,end,outer)
    const length=(v[0]-u[0])*e.dx+(v[1]-u[1])*e.dz
    if(length<.226||length>1.91||!clear(w,e,x,z,.22)||!clear(w,e,...u,.118)||!clear(w,e,...v,.118)){blocked++;continue}
    const inside=(span-.021)*side,lip=outer-side*.038,crest=.075+offset*.04
    const A=pos(w,e,start,inside,.072),B=pos(w,e,end,inside,.072)
    const C=pos(w,e,end,lip,crest),D=pos(w,e,start,lip,crest)
    const E=pos(w,e,end,outer,.043),F=pos(w,e,start,outer,.043)
    const G=pos(w,e,end,outer+side*.009,-.017),H=pos(w,e,start,outer+side*.009,-.017)
    const col=shade(ink[(e.path.id*7+k*3+(side+1)*2)%ink.length],.846+shadeRand*.24)
    const s=(e.d+start)%17,t=e.path.id*.171%1
    top(w,stepper,A,B,C,D,col,length*.67,grade*.71,s,t)
    top(w,stepper,D,C,E,F,shade(col,.746),length*.67,.037,s,t+grade*.71)
    stepper.quad(F,E,G,H,shade(col,.579),length,.082,[-e.dz*side,.15,e.dx*side],s,.3)
    // Two irregular recessed end cuts create readable joints without decals.
    stepper.quad(A,D,F,H,shade(col,.581),grade,.079,[-e.dx,0,-e.dz],.42,t)
    stepper.quad(B,C,E,G,shade(col,.521),grade,.079,[e.dx,0,e.dz],.42,t)
    if(inspect)inspect({path:e.path.id,x,z,k,side,A,B,C,D,E,F,G,H})
    stones++
   }
  }
 }
 return {stones,blocked,batch:stepper}
}
export class WalkMargins{
 constructor(w,materials){
  this.root=new T.Group();this.root.name='沿道 · 青石收边'
  this.m=materials.rock||materials.stone;this.w=w
  this.cache=new Map();this.serial=0;this.resident=0;this.trimmed=0
  this.reach=0;this.budget=8*1048576
 }
 load(i,j,key){
  const {stones,blocked,batch}=kerbPatch(this.w,i,j)
  let bytes=0,obj=null,faces=0
  if(stones){
   const g=batch.geometry()
   faces=g.index.count/3
   for(const x of Object.values(g.attributes))bytes+=x.array.byteLength
   bytes+=g.index.array.byteLength
   obj=new T.Mesh(g,this.m);obj.userData.key='rock'
   obj.name='路沿石 · '+key;this.root.add(obj)
  }
  const t={obj,stones,blocked,faces,i,j,key,bytes,age:this.serial}
  this.cache.set(key,t);this.resident+=bytes
  return t
 }
 update(p,quality,off=false,complete=false){
  const reach=off||quality<=40?0:quality>=95?77:quality>=74?57:39
  this.root.visible=reach>0
  if(!reach){this.reach=0;return}
  if(!complete&&!this.pending&&reach===this.reach&&(p.x-this.x)**2+(p.z-this.z)**2<25)return
  this.serial++;this.reach=reach;this.x=p.x;this.z=p.z;this.pending=false
  const X=Math.floor(p.x/size),Z=Math.floor(p.z/size)
  const n=Math.ceil(reach/size)+1,queue=[]
  for(let i=X-n;i<=X+n;i++)for(let j=Z-n;j<=Z+n;j++){
   const x=(i+.5)*size-p.x,z=(j+.5)*size-p.z
   const d=Math.hypot(x,z)
   if(d>reach+11)continue
   queue.push([d,i,j])
  }
  queue.sort((a,b)=>a[0]-b[0])
  let added=0
  this.faces=0;this.stones=0;this.skipped=0;this.draws=0
  for(const [d,i,j] of queue){
   const key=i*32768+j
   let h=this.cache.get(key)
   if(!h){
    if(!complete&&d>26&&added>=3){this.pending=true;continue}
    h=this.load(i,j,key);added++
   }
   if(h.obj)this.draws++
   h.age=this.serial;this.faces+=h.faces;this.stones+=h.stones;this.skipped+=h.blocked
  }
  const cold=[]
  for(const a of this.cache.values()){
   if(a.obj)a.obj.visible=a.age===this.serial
   if(a.age!==this.serial)cold.push(a)
  }
  if(this.cache.size>57||this.resident>this.budget){
   cold.sort((a,b)=>a.age-b.age)
   for(const c of cold){
    if(this.cache.size<=57&&this.resident<=this.budget)break
    this.cache.delete(c.key);this.resident-=c.bytes;this.trimmed++
    if(c.obj){c.obj.geometry.dispose();c.obj.removeFromParent()}
   }
  }
 }
 dispose(){
  for(const c of this.cache.values())if(c.obj)c.obj.geometry.dispose()
  this.cache.clear();this.root.clear();this.root.removeFromParent();this.resident=0;this.reach=0
 }
}


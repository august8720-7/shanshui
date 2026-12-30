// Sliding garden ring. Never count waiting for WebGL as terrain work.
// One shader fader cannot hide a 25-cell rebuild on the main thread. Retain
// a small buffer of real meshes at the leading edge, owned and disposed here.
import {destroy} from './mesh.js'
const key=(i,j)=>i*32768+j
const sizeOf=piece=>{
 let bytes=0
 piece.traverse(o=>{
  const g=o.geometry
  if(!g)return
  for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
  if(g.index)bytes+=g.index.array.byteLength
 })
 return bytes
}
export class MeadowRing{
 constructor(source){
  this.source=source
  this.staged=new Map()
  this.queue=[]
  this.cacheBytes=0;this.cacheLimit=9*1048576
  this.cacheCount=12
  this.dropped=0;this.reused=0;this.built=0;this.maxInteractive=0
  this.epoch=0;this.near=0;this.lastBuilt=0
 }
 park(k,tile){
  if(this.staged.has(k))return
  tile.removeFromParent()
  const bytes=tile.userData.xhBytes??(tile.userData.xhBytes=sizeOf(tile))
  this.staged.set(k,tile);this.cacheBytes+=bytes
  while(this.cacheBytes>this.cacheLimit||this.staged.size>this.cacheCount){
   const k=this.staged.keys().next().value
   const a=this.staged.get(k)
   this.staged.delete(k)
   this.cacheBytes-=a.userData.xhBytes
   destroy(a);this.dropped++
  }
 }
 warm(k){
  const tile=this.staged.get(k)
  if(!tile)return null
  this.staged.delete(k)
  this.cacheBytes-=tile.userData.xhBytes
  this.reused++
  return tile
 }
 attach(k,tile,near){
  const world=this.source
  world.pool.set(k,tile)
  world.root.add(tile)
  this.epoch++;if(near)this.near++
 }
 // Build only towards an edge the subject is approaching. If the subject
 // reverses at a cell boundary, the original meshes are still in the cache.
 predict({x,z},i,j,dx,dz){
  const {size,pool}=this.source
  if(!dx&&!dz)return
  const ax=x/size-i,az=z/size-j
  const edgeX=ax<.205&&dx<0?-3:ax>.795&&dx>0?3:0
  const edgeZ=az<.205&&dz<0?-3:az>.795&&dz>0?3:0
  if(!edgeX&&!edgeZ)return
  const candidate=(u,v)=>{
   const k=key(u,v)
   if(pool.has(k)||this.staged.has(k))return false
   this.park(k,this.source.create(u,v))
   this.lastBuilt++;this.built++
   return true
  }
  for(const q of [0,1,-1,2,-2]){
   if(edgeX&&candidate(i+edgeX,j+q))return
   if(edgeZ&&candidate(i+q,j+edgeZ))return
  }
  if(edgeX&&edgeZ)candidate(i+edgeX,j+edgeZ)
 }
 update(camera,complete=true){
  const {x,y,z}=camera
  const s=this.source,{w,pool,size}=s
  this.lastBuilt=0
  const active=y-w.ground(x,z)<28
  s.root.visible=active
  if(!active)return
  const dx=x-this.x,dz=z-this.z
  this.x=x;this.z=z
  const X=Math.floor(x/size),Z=Math.floor(z/size)
  const at=X+'-'+Z
  let teleport=false
  if(s.at!==at){
   teleport=!(Math.abs(dx)<size*1.4&&Math.abs(dz)<size*1.4)
   s.at=at
   const live=new Set()
   this.queue.length=0
   for(let i=X-2;i<=X+2;i++)for(let j=Z-2;j<=Z+2;j++){
    const k=key(i,j)
    live.add(k)
    if(pool.has(k))continue
    const a=Math.max(i*size-x,x-(i+1)*size,0)
    const b=Math.max(j*size-z,z-(j+1)*size,0)
    const d=a*a+b*b
    const ready=this.warm(k)
    if(ready)this.attach(k,ready,d<34**2)
    else this.queue.push({k,i,j,d})
   }
   this.queue.sort((a,b)=>a.d-b.d||a.k-b.k)
   for(const [k,tile] of pool)if(!live.has(k)){
    pool.delete(k);this.park(k,tile);this.epoch++
   }
  }
  if(!this.queue.length){
   if(!complete)this.predict(camera,X,Z,dx,dz)
   return
  }
  const start=performance.now()
  while(this.queue.length){
   const {k,i,j,d}=this.queue[0]
   // Fill the occupied area on a warp, then spread the nonessential
   // periphery across frames. A native photograph always drains the queue.
   if(!complete&&this.lastBuilt&&(d>27**2||!teleport)&&
     (this.lastBuilt>=2||performance.now()-start>2.35))break
   this.queue.shift()
   this.attach(k,this.source.create(i,j),d<34**2)
   this.built++;this.lastBuilt++
  }
  if(!complete&&!teleport)this.maxInteractive=Math.max(this.maxInteractive,this.lastBuilt)
 }
 dispose(){
  for(const g of this.staged.values())destroy(g)
  this.staged.clear();this.cacheBytes=0;this.queue.length=0
  for(const g of this.source.pool.values())destroy(g)
  this.source.pool.clear()
  this.source.at='';this.x=this.z=undefined;this.epoch++;this.near++
 }
}

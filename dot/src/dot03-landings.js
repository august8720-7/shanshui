// The authored pavilion floors are regular stone drums. Read the exact
// drum descriptors from the assembled scene, not a second list of waypoints.
//
// Two *visual* consumers only: thin the understory through the existing
// reversible index adapter, and support the shoes at the top of the stone.
// No collision, walking, heightfield, slot or routing data is modified.
import * as T from 'three'
import {Index,clamp} from './math.js'
const decks=new WeakMap()
const tau=Math.PI*2
function base(o,p){
 const {x,y,z,radius:r,n,angle}=p
 const world=o.matrixWorld
 const centre=new T.Vector3(x,y,z).applyMatrix4(world)
 const cap=[]
 for(let k=0;k<n;k++){
  const a=tau*k/n+angle
  // Same orthonormal basis as Batch.tube for a vertical stone post.
  cap.push(new T.Vector3(x-Math.cos(a)*r,y,z+Math.sin(a)*r).applyMatrix4(world))
 }
 if(cap.some(p=>Math.abs(p.y-centre.y)>.0001))return null
 const X=centre.x,Z=centre.z,limit=Math.max(...cap.map(p=>p.distanceTo(centre)))
 const planes=cap.map((p,k)=>{
  const q=cap[(k+1)%n],ux=p.z-q.z,uz=q.x-p.x
  const length=Math.hypot(ux,uz),a=ux/length,b=uz/length
  const d=(p.x-X)*a+(p.z-Z)*b,s=d<0?-1:1
  return [s*a,s*b,s*d]
 })
 const distance=(x,z)=>{
  let v=-Infinity
  const dx=x-X,dz=z-Z
  for(const edge of planes)v=Math.max(v,dx*edge[0]+dz*edge[1]-edge[2])
  return v
 }
 return {
  x:X,z:Z,y:centre.y,limit,cap,root:o,planes,distance,
  label:o.name,posts:[{x:X,z:Z,r:limit+.8}],floors:{cells:new Map()},
  // Tea undergrowth and the staged geometry mask use the same interface.
  obstacle(x,z,r=.4){
   const pad=Math.max(.38,r)
   return Math.abs(x-X)<limit+pad&&Math.abs(z-Z)<limit+pad&&distance(x,z)<pad
  }
 }
}
export function trackLandings(w,scene){
 const index=new Index(32),all=[]
 scene.traverse(o=>{
  if(!o.xhCaps?.length)return
  o.updateWorldMatrix(true,false)
  for(const p of o.xhCaps){
   const item=base(o,p)
   if(item){
    const {x,z,limit}=item
    all.push(item)
    index.put(item,x,z,x,z,limit+2)
   }
  }
 })
 const handle={index,all,dispose(){if(decks.get(w)===handle)decks.delete(w)}}
 decks.set(w,handle)
 return handle
}
export function landingMasks(w,camera){
 const a=decks.get(w)
 if(!a)return []
 // A hand-authored replacement can hide its construction host. Its own
 // contact masks then take over, not the original procedural floor.
 return a.all.filter(o=>o.root.visible&&o.root.parent&&
  Math.abs(o.x-camera.x)<68+o.limit&&Math.abs(o.z-camera.z)<68+o.limit)
}
export function shoeLevel(w,x,z,original){
 const find=decks.get(w)
 if(!find)return original
 let y=original
 for(const d of find.index.at(x,z)){
  if(!d.root.visible||!d.root.parent||d.y<=y||d.y-original>.222)continue
  if(Math.abs(d.x-x)>d.limit+.15||Math.abs(d.z-z)>d.limit+.15)continue
  const side=d.distance(x,z)
  if(side>.142)continue
  // Never compete with a WALK proxy, even on a second level of the pier.
  if(w.contacts?.size){
   let claimed=false
   for(const layer of w.contacts.values())if(layer.height(x,z)>-Infinity){claimed=true;break}
   if(claimed)continue
  }
  // A shoe can extend 14 cm past its ankle. Smooth that short transition,
  // not the pavilion floor, which must remain level edge-to-edge.
  const k=clamp(1-Math.max(0,side)/.142)
  y=Math.max(y,original+(d.y-original)*k*k*(3-2*k))
 }
 return y
}


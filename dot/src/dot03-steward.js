// Reuse the hand-finished GLB footprint adapter for removable garden props.
// No mutation of the world's contact or obstacle lists; release is detected
// from actual index membership, not the visibility of a draw call.
import {furnitureMasks} from './dot03-prune.js'
import {landingMasks} from './dot03-landings.js'
const maps=new WeakMap()
function clusters(w,x,z){
 const nearby=new Set()
 w.obstacles?.nearby(x,z,66,obj=>{
  if(obj.kind==='dot03-heritage'&&!obj.removed)nearby.add(obj)
 })
 const current=maps.get(w)
 if(!nearby.size){maps.delete(w);return []}
 if(current&&current.source.size===nearby.size&&[...nearby].every(o=>current.source.has(o)))return current.layers
 const byID=new Map()
 for(const obj of nearby){
  const id=obj.id
  if(!byID.has(id))byID.set(id,[])
  byID.get(id).push(obj)
 }
 const layers=[]
 for(const posts of byID.values()){
  const post=posts[0],reach=posts.reduce((r,p)=>Math.max(r,p.r+.34),0)
  const close=posts.map(p=>[p.x,p.z,(p.r+.19)**2])
  const x0=Math.min(...posts.map(p=>p.x))-reach,x1=Math.max(...posts.map(p=>p.x))+reach
  const z0=Math.min(...posts.map(p=>p.z))-reach,z1=Math.max(...posts.map(p=>p.z))+reach
  layers.push({label:post.id,posts,floors:{cells:new Map()},obstacle(x,z){
   if(x<x0||x>x1||z<z0||z>z1)return false
   for(const p of close)if((x-p[0])**2+(z-p[1])**2<p[2])return true
   return false
  }})
 }
 maps.set(w,{source:nearby,layers})
 return layers
}
export function liveMasks(w,camera){
 return [...w.contacts.values(),...clusters(w,camera.x,camera.z),...landingMasks(w,camera),...furnitureMasks(w,camera)]
}
const masks=new WeakMap()
export function applyOnce(piece,layers,shade){
 const prev=masks.get(piece)
 if(prev&&layers.length===prev.layers.length&&layers.every((a,i)=>a===prev.layers[i]))return prev.count
 if(!prev&&!layers.length)return 0
 let count=0
 for(const child of piece.children)count+=shade(child.geometry,layers)
 if(layers.length)masks.set(piece,{count,layers})
 else masks.delete(piece)
 return count
}

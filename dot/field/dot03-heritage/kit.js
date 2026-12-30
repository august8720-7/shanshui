// Sectors and repeated bays share one geometry. All inputs are in the same
// coordinates as Park01. No shader hooks or changes to the GLB loader.
import {InstancedMesh, Matrix4} from 'three'
import {protect} from './hosts.js'
import {tiers,build,bindTier} from './tiers.js'
import {compact} from './compact.js'
import {Model} from '../../src/mesh.js'
import {TAU} from '../../src/math.js'

export function kit(options={},pack=options.compact!==false) {
 const use=options.tiers!==false
 const model=tiers(new Model(),use),templates=[],sections=[]
 model.ornamentPaint=options.paint!==false
 model.section=(id,range,draw,anchors=null)=>{
  if(options.fittings?.[id]===false)return
  const custom=typeof options.fittings?.[id]==='function'
  const sub=kit(options,pack&&!custom)
  sections.push({id,range,sub,custom,anchors})
  const job=typeof options.fittings?.[id]==='function'?options.fittings[id]:draw
  job(sub.model)
 }
 if(options.instances!==false){
  // Supply affine, positive handed rigid placements. The source is modelled
  // at the first location; transforms are ATLAS offsets from that location.
  model.repeat=frames=>{
   const base=tiers(new Model(),use)
   base.ornamentPaint=options.paint!==false
   templates.push({base,frames})
   return base
  }
  model.rotary=(x,z,count)=>{
   if(!Number.isInteger(count)||count<2)return model
   const offsets=[]
   const a=new Matrix4().makeTranslation(x,0,z)
   const b=new Matrix4().makeTranslation(-x,0,-z)
   for(let i=0;i<count;i++)offsets.push(new Matrix4().makeRotationY(TAU*i/count).premultiply(a).multiply(b))
   return model.repeat(offsets)
  }
 }
 return {
  model,
  bake(mats,name) {
   const part=build(model,mats,name)
   for(const {base,frames} of templates){
    if(!frames.length)continue
    const src=build(base,mats,name)
    for(const mesh of src.children){
     const geom=mesh.geometry
     const origin=geom.boundingSphere.center.clone()
     geom.translate(-origin.x,-origin.y,-origin.z)
     const batch=new InstancedMesh(geom,mesh.material,frames.length)
     // Keep local instance matrices small to avoid banding at the lake edges.
     batch.position.copy(origin)
     batch.name=mesh.name;batch.userData.key=mesh.userData.key
     batch.layers.mask=mesh.layers.mask
     const local=new Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z)
     const world=new Matrix4().makeTranslation(origin.x,origin.y,origin.z)
     for(let i=0;i<frames.length;i++){
      const transform=frames[i].clone().premultiply(local).multiply(world)
      batch.setMatrixAt(i,transform)
     }
     batch.instanceMatrix.needsUpdate=true
     batch.computeBoundingSphere()
     // The host range index reads geometry.boundingSphere, whereas Three's
     // native frustum tests use InstancedMesh.boundingSphere. Cover both.
     geom.boundingSphere.copy(batch.boundingSphere)
     part.add(batch)
    }
   }
   for(const mesh of part.children){
    if(pack)compact(mesh.geometry)
    bindTier(mesh)
   }
   for(const {id,range,sub,custom,anchors} of sections){
    const group=sub.bake(mats,name+' / '+id)
    group.userData.fittingId=id
    if(!custom){
     protect(group,id,options.refined)
     if(anchors)group.userData.heritageAnchors=anchors
    }
    group.traverse(o=>{
     if(!o.geometry)return
     if(!o.userData.range)o.userData.range=range
     if(custom)o.userData.manualHeritage=true
    })
    part.add(group)
   }
   return part
  }
 }
}

// Share exact matches on a hot reload. Each returned release closure owns one
// reference, and only the final release removes the original object identity.
// This registry is scoped to the obstacle index and never persists on w.
const inventories=new WeakMap(),owned=new WeakSet()
export function hasExternalContact(w,x,z,r){
 const a=w.collision(x,z,false,r)
 if(!a)return false
 if(!owned.has(a))return true
 // w.collision returns the first hit. Check behind our own previous copy
 // too, so a later hand-placed tree or rock can still suppress a study.
 for(const b of w.obstacles.at(x,z)){
  if(b.removed||owned.has(b))continue
  if((x-b.x)**2+(z-b.z)**2<(r+b.r)**2)return true
 }
 return false
}
export function insertProxies(w,list) {
 if(!list.length)return ()=>{}
 const index=w.obstacles,leases=[]
 let inventory=inventories.get(index)
 if(!inventory){inventory=new Map();inventories.set(index,inventory)}
 function release(){
  for(const entry of leases){
   if(--entry.refs>0)continue
   for(const k of entry.cells){
    const arr=index.cells.get(k)
    if(!arr)continue
    const i=arr.indexOf(entry.obstacle)
    if(i!==-1)arr.splice(i,1)
    if(!arr.length)index.cells.delete(k)
   }
   owned.delete(entry.obstacle)
   inventory.delete(entry.key)
  }
  leases.length=0
  if(inventory.size===0)inventories.delete(index)
 }
 try{
  for(const item of list){
   const {id,x,z,r}=item,key=id+':'+x+':'+z+':'+r
   const held=inventory.get(key)
   if(held){held.refs++;leases.push(held);continue}
   const obstacle={...item,kind:'dot03-heritage'},cells=[]
   const lo=x=>Math.floor((x-(r+2))/index.size),hi=x=>Math.floor((x+(r+2))/index.size)
   for(let i=lo(x);i<=hi(x);i++)for(let j=lo(z);j<=hi(z);j++)cells.push(i*32768+j)
   const entry={key,cells,refs:1,obstacle}
   // Enlist before calling a user-supplied spatial index. Even if it throws
   // after populating a subset of the cells, every leased record is removed.
   owned.add(obstacle);inventory.set(key,entry);leases.push(entry)
   index.put(obstacle,x,z,x,z,r+2)
  }
  return release
 }catch(error){
  release()
  throw error
 }
}

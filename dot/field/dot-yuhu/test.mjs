import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
const base=new URL('../../',import.meta.url)
registerHooks({resolve(id,context,next){
 if(['three','fflate','earcut'].includes(id))return {url:new URL('dot/vendor/'+id+'.js',base).href,shortCircuit:true}
 return next(id,context)
}})
const {decode}=await import('../../src/world.js')
const {prepareFocus}=await import('../../src/focus.js')
const w=decode(readFileSync(new URL('public/lake.bin',base)))
prepareFocus(w)
import assert from 'node:assert/strict'
const {MeshBasicMaterial}=await import('three')
const {yuhuDetails}=await import('./index.js')
const mats={plain:new MeshBasicMaterial()}
const before=[w.paths.length,w.coast.length,w.trees.length,w.contacts.size]
const layers=yuhuDetails(w,mats)
assert.deepEqual(layers.children.map(c=>c.userData.detailId),['arch','bridge','bank'])
assert.equal(yuhuDetails(w,mats,{arch:false,bridge:false,bank:false}).children.length,0)
const again=yuhuDetails(w,mats)
let total=0
for(const [index,part] of layers.children.entries()){
 const mesh=part.children[0],g=mesh.geometry,positions=g.attributes.position
 assert.equal(part.children.length,1)
 for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
 assert.ok(g.index.array.every(v=>v<positions.count))
 assert.deepEqual(positions.array,again.children[index].children[0].geometry.attributes.position.array)
 g.computeBoundingBox()
 const {min,max}=g.boundingBox
 assert.ok(min.x> -1100&&max.x< -940&&min.z>1710&&max.z<1880)
 if(index===0){
  for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),z=positions.getZ(i)
   if(positions.getY(i)<w.ground(x,z)+2.2)assert.ok(Math.abs((x+1078.72)*Math.cos(.183)+(z-1870.03)*Math.sin(.183))>2.4)
  }
 }
 if(index===1){
  const e=w.ji.segments[4]
  for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),z=positions.getZ(i)
   assert.ok(Math.abs((x-e.x)*e.dz-(z-e.z)*e.dx)>1.49)
  }
 }
 total+=g.index.count/3
 console.log(part.name,g.index.count/3,'triangles',min.toArray().map(Math.round),max.toArray().map(Math.round))
}
assert.ok(total<24000)
assert.deepEqual([w.paths.length,w.coast.length,w.trees.length,w.contacts.size],before)
console.log('PASS: deterministic mesh / clearances / layer opt-out / geometry budget',total)


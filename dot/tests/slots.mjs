import {model} from '../scripts/studio.mjs'
import {bindSlots,slotOrigin,contract} from '../src/slots.js'
import {Box3,Vector3} from 'three'
import assert from 'node:assert/strict'
const {R}=model(true)
const units=bindSlots(R.scene)
let total=0
for(const [id,groups] of units){
 const info=contract.slots[id]
 assert.match(id,/^[a-z][a-z0-9-]+$/)
 assert(info.anchor.every(Number.isFinite))
 const origin=new Vector3(...slotOrigin(id))
 const bounds=new Box3()
 let count=0
 for(const group of groups){
  group.updateWorldMatrix(true,true)
  bounds.expandByObject(group)
  group.traverse(o=>{if(o.isMesh){count+=o.geometry.index.count/3;assert.equal(o.userData.xhSlot,id)}})
 }
 assert(count>0)
 const far=Math.max(bounds.min.distanceTo(origin),bounds.max.distanceTo(origin))
 console.log(id,groups.length,count,Math.round(far*10)/10,info.radius)
 assert(far<info.radius*1.35,'Incorrect anchor or bound '+id+' '+far)
 total+=count
}
console.log('PASS',units.size,'modules /',total,'triangles')

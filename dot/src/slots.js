// This is the sole contract between the procedural model, the DCC assembly and glTF.
// Display names may change independently. Stable keys and anchors are versioned in assets/slots.json.
import contract from '../assets/slots.json' with {type:'json'}
export {contract}
export const slotIds=Object.keys(contract.slots)
export const slotOrigin=key=>{
 const [east,north,up]=contract.slots[key].anchor
 return [east,up,-north]
}
const sources=new Map()
for(const [key,v] of Object.entries(contract.slots)){
 const bindings=[...(v.parts||[])]
 if(v.bridge)bindings.push(v.bridge+' · 铺面',v.bridge+' · 桥体与栏杆',v.bridge+' · 题名')
 for(const name of bindings){
  if(sources.has(name))throw Error('Ambiguous module '+name)
  sources.set(name,key)
 }
}
export function bindSlots(scene){
 const units=new Map()
 for(const key of slotIds)units.set(key,[])
 scene.traverse(group=>{
  if(!group.isGroup||!sources.has(group.name))return
  const key=sources.get(group.name)
  group.userData.xhModule=key
  units.get(key).push(group)
  group.traverse(m=>{
   if(!m.isMesh)return
   if(m.userData.xhSlot&&m.userData.xhSlot!==key)throw Error('Nested module '+key)
   m.userData.xhSlot=key
  })
 })
 for(const [key,groups] of units){
  if(!groups.some(g=>g.children.length))throw Error('找不到模型部件 '+key)
 }
 return units
}

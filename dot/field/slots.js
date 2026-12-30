/** Adapter used in a scratch web build. The original runtime and artist files
 * remain unchanged. Each additive entry has an empty, independent fallback. */
import {Group,Object3D} from 'three'
import {bindSlots as bindCore,contract} from './slots-r2.js'
export * from './slots-r2.js'
export function bindSlots(scene){
 for(const [key,item] of Object.entries(contract.slots)){
  if(!item.additive)continue
  const group=new Group()
  group.name=item.parts[0]
  group.userData.fieldId=key
  // An unresolved or out-of-range additive element has no hard-coded model.
  group.add(new Object3D())
  scene.add(group)
 }
 return bindCore(scene)
}

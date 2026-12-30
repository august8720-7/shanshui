// Geometry & runtime verification using the original world and skiff routes.
import * as T from 'three'
import {strict as assert} from 'node:assert'
import {Fleet} from '../src/boats.js'
import {Wardrobe} from '../src/visitors.js'
import {model} from '../scripts/studio.mjs'
import {dressing,outfitBoat} from '../src/dot03-ferry.js'
const {w,R}=model()
const legacy=new Fleet(w,R,{craft:false}),fleet=new Fleet(w,R)
assert.equal(legacy.ships.length,fleet.ships.length)
const ward=new Wardrobe(fleet.root)
const count=(root,full=false)=>{
 let triangles=0;root.traverse(o=>{
  if(!o.geometry)return
  const g=o.geometry
  for(const att of Object.values(g.attributes))if(full)assert(att.array.every(Number.isFinite))
  triangles+=g.index.count/3
 })
 return triangles
}
const close=[false,true].map(big=>count(outfitBoat(R.mats,1,big),true))
assert(close[0]<9500&&close[1]<17500)
const boats=fleet.ships.filter(s=>!s.big)
assert(boats.every(s=>s.rig&&s.joinery?.name===dressing))
assert(legacy.ships.every(s=>!s.rig&&!s.joinery))
const c=new T.Vector3()
let checks=0,frames=0,maxDifference=0,bodies=0
for(const season of ['summer','winter','spring','autumn']){
 ward.wear(season)
 for(const quality of ['eco','auto','high']){
  R.quality=quality
  for(let j=0;j<42;j++){
   const ship=fleet.ships[j%fleet.ships.length]
   c.set(ship.x,2,ship.z)
   const ride=j%5===3?{x:ship.x,z:ship.z,dir:1.1,speed:7.12}:null,t=13.5+j*3.2173
   fleet.update(c,t,ride);legacy.update(c,t,ride)
   assert.equal(fleet.user.root.visible,legacy.user.root.visible)
   assert(fleet.user.rig)
   for(const [i,boat] of fleet.ships.entries()){
    const ref=legacy.ships[i]
    assert.equal(boat.root.visible,ref.root.visible)
    if(!boat.root.visible)continue
    const expected=boat.root.position.distanceTo(ref.root.position)
    maxDifference=Math.max(maxDifference,expected)
    const gap=boat.root.quaternion.angleTo(ref.root.quaternion)
    assert(gap<.000001)
    if(boat.rig)for(const hand of boat.rig.arms){assert(hand.limit<.002);checks++}
    if(boat.joinery.visible)bodies++
   }
   frames++
  }
 }
}
assert.equal(maxDifference,0);assert(checks>200&&bodies>80)
console.log('PASS same trajectories and sailing conditions; unaltered hull selection and near-only ornaments',
 {count:fleet.ships.length,skiffs:boats.length,largestLandingVariance:maxDifference,checks,bodies,frames,addedNear:close})

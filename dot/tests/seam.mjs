// Weighted upper denim: no intrusion into a conservative inner ellipsoid
// through the closed waist, no change below the cargo pocket.
import * as T from 'three'
import {visitor} from '../src/visitors.js'
import {garment} from '../src/dot03-tailor.js'
import {TAU} from '../src/math.js'
import {strict as assert} from 'node:assert'
const rig=visitor({plain:new T.MeshBasicMaterial()},0,{player:true})
const p=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),map=new T.Matrix4()
let excess=0,worst=0,waist=0,unchanged=0,poses=0,maxY=-10,origin=0,badOrigin=0
const raw=rig.legs.map(l=>garment('leg','summer',l.side).attributes.position)
for(const slope of [-.28,-.15,0,.1,.28]){
 const w={floor:(x,z)=>-slope*z},ground={w,p:{x:0,z:0},floor:0,heading:0,look:.28,breath:0}
 for(const run of [0,.5,1])for(const m of [0,.57,1])for(let i=0;i<60;i++){
  const phase=i*TAU/60;ground.breath=phase*2
  rig.pose(phase,m,run,slope,ground);poses++
  for(const [j,{leg}] of rig.legs.entries()){
   const pos=leg.children[0].geometry.attributes.position
   map.copy(rig.torso.matrix).invert().multiply(leg.matrix)
   for(let k=0;k<pos.count;k++){
    p.fromBufferAttribute(pos,k)
    a.fromBufferAttribute(raw[j],k)
    if(a.y<-.24){assert(p.equals(a));unchanged++}
    b.copy(a).applyMatrix4(map)
    if(b.y>-.041&&Math.abs(b.z)<.177){origin++;if((b.x/.157)**2+(b.z/.103)**2>1)badOrigin++}
    p.applyMatrix4(map)
    if(p.y<-.041||Math.abs(p.z)>=.177)continue
    maxY=Math.max(maxY,p.y)
    const r=Math.hypot(p.x/.157,p.z/.103)
    worst=Math.max(worst,r);waist++
    if(r>1)excess++
   }
  }
 }
}
console.log({poses,waist,worst,maxY,excess,origin,badOrigin,unchanged})
assert.equal(excess,0);assert.ok(waist>1e5&&unchanged>9e5&&badOrigin>1000)
assert.ok(maxY<.075)
console.log('PASS chest-local clearance in sampled idle, walking and running poses.')


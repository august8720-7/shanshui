import * as T from 'three'
import {visitor} from '../src/visitors.js'
import {TAU} from '../src/math.js'
import {strict as assert} from 'node:assert'
const h=visitor({plain:new T.MeshBasicMaterial()},0,{player:true})
const v=new T.Vector3(),axis=new T.Vector3()
let hi=-Infinity,lo=Infinity,drift=0,n=0,breath=0,blends=0,largest=0
for(const heading of [0,.4,1.7,-2.543])for(const slope of [-.25,-.095,0,.133,.28]){
 h.root.position.set(0,.004,0)
 h.root.rotation.y=-heading
 const sa=Math.sin(heading),ca=Math.cos(heading)
 const w={floor:(x,z)=>slope*(sa*x-ca*z)}
 const contact={heading,look:heading,p:{x:0,z:0},floor:0,breath:0,w}
 let baseline=[],last
 for(let i=0;i<84;i++){
  contact.breath=i*.2618
  h.pose(0,0,0,slope,contact);h.root.updateMatrixWorld(true)
  for(const {shoe,side} of h.legs){
   const id=side>0?1:0
   const centre=v.setFromMatrixPosition(shoe.matrixWorld)
   if(!i)baseline[id]=centre.clone()
   drift=Math.max(drift,centre.distanceTo(baseline[id]))
   const p=shoe.children[0].geometry.attributes.position
   let clear=Infinity
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(shoe.matrixWorld)
    clear=Math.min(clear,v.y-w.floor(v.x,v.z))
   }
   hi=Math.max(hi,clear);lo=Math.min(lo,clear);n++
  }
  breath=Math.max(breath,Math.abs(h.head.rotation.y))
 }
 for(let i=0;i<=120;i++){
  const strength=i/120
  h.pose(.39*TAU,strength,.06,slope,contact);h.root.updateMatrixWorld(true)
  const ankle=axis.setFromMatrixPosition(h.legs[1].shoe.matrixWorld)
  if(last)largest=Math.max(largest,last.distanceTo(ankle))
  last=ankle.clone();blends++
 }
}
console.log({lo,hi,n,drift,breath,blends,largest})
assert(lo>-.005&&hi<.014)
assert(drift<1e-6&&largest<.014&&breath>.11)
console.log('PASS planted stance, slope, uninterrupted blend; all visible shoe vertices')

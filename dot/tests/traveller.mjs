// Verify the *displayed* gum sole, not the analytical ankle approximation.
import * as T from 'three'
import {strict as assert} from 'node:assert'
import {visitor,Wardrobe} from '../src/visitors.js'
import {contactUniforms,contactUpdate} from '../src/dot03-contact.js'
import {TAU} from '../src/math.js'
const mat={plain:new T.MeshBasicMaterial()}
const h=visitor(mat,0,{player:true})
const alt=visitor(mat,0,{player:true,pilot:true})
const fmt=new Wardrobe(h.root)
const sizes=[]
for(const season of ['summer','winter','autumn','spring','autumn']){
 fmt.wear(season)
 let n=0
 h.root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  for(const copy of Object.values(g.attributes))assert(copy.array.every(Number.isFinite))
  n+=g.index.count/3
 })
 assert(n<15000&&n>10300,'traveller triangles '+n)
 sizes.push(n)
}
assert.equal(sizes[2],sizes[4])
const helper=new T.Vector3()
const shape=h.legs[1].shoe.children[0].geometry.attributes.position
let low=Infinity,high=-Infinity,count=0,maxFootChange=0
const uniforms={...contactUniforms(),lightDir:{value:new T.Vector3(-.61,.4,.33)}}
const R={uniforms}
for(const slope of [-.28,-.25,-.165,-.03,0,.067,.154,.25,.28]){
 for(const run of [0,.25,.5,.75,1]){
  const heading=.13+slope*3+run
  const sa=Math.sin(heading),ca=Math.cos(heading)
  const w={floor:(x,z)=>slope*(sa*x-ca*z)}
  const support={w,p:{x:0,z:0},floor:0,heading,look:heading}
  h.root.rotation.y=-heading;h.root.position.y=.004
  let oldY
  for(let n=0;n<300;n++){
   const t=n/300
   h.pose(t*TAU,1,run,slope,support)
   contactUpdate(R,h,w,support.p,0,heading)
   assert(uniforms.xhTraveller.value.w===1)
   const heel=h.legs[1].shoe.children[0].matrixWorld
   let y=heel.elements[13]
   if(oldY!==undefined)maxFootChange=Math.max(maxFootChange,Math.abs(oldY-y))
   oldY=y
   if(t>.54-.21*run)continue
   let clearance=Infinity
   for(let i=0;i<shape.count;i++){
    const v=helper.fromBufferAttribute(shape,i).applyMatrix4(heel)
    clearance=Math.min(clearance,v.y-w.floor(v.x,v.z))
   }
   low=Math.min(low,clearance);high=Math.max(high,clearance);count++
  }
 }
}
console.log('Measured planted sole incl. tread (metres)',{count,low,high,maxFootChange})
assert(low>-.003&&high<.015&&maxFootChange<.042)
contactUpdate(R)
assert(uniforms.xhTraveller.value.w===0)
for(let i=0;i<38;i++){
 const phase=i/5
 h.pose(phase,.72,.22,.1)
 alt.pose(phase,.72,.22,.1)
 for(const key of ['leg','shin','shoe'])assert.deepEqual(h.legs[0][key].quaternion.toArray(),alt.legs[0][key].quaternion.toArray())
 assert.deepEqual(h.torso.position.toArray(),alt.torso.position.toArray())
}
const classic=visitor(mat,0,{player:true,classic:true})
assert(!classic.custom&&h.custom&&alt.custom)
console.log('PASS wardrobe, actual footwear, continuity in both player views and fallback.',sizes)


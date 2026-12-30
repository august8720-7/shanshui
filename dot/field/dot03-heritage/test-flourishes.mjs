// Supplementary checks for optional flourishes, run from test.mjs.
// Project units are metres. None of these checks establishes survey accuracy.
import assert from 'node:assert/strict'
import {crossFrame} from './edging.js'
import {heritage} from './index.js'
import {pins} from './anchors.js'
import {subject} from './paint.js'
export function certifyFlourishes(w,kit,mats,disabled){
 const anchors={paths:pins.p.length,banks:pins.c.length,houses:pins.h.length,platforms:pins.j.length}
 assert.deepEqual(anchors,{paths:46,banks:6,houses:1,platforms:1})
 const {point,e,r,width}=crossFrame(w)
 const report={anchors,edges:{},crest:{},skewSamples:0,groundError:0,crossError:0}
 for(let j=0;j<=8;j++)for(let k=0;k<=20;k++){
  const u=(j/4-1)*width,v=(k/10-1)*r
  const [x,,z]=point(u,v)
  const offset=e.dx*(z-e.z)-e.dz*(x-e.x)
  report.crossError=Math.max(report.crossError,Math.abs(offset-v))
  report.skewSamples++
 }
 assert.ok(report.crossError<1e-6)
 kit.traverse(node=>{
  const slot=node.userData.fittingId
  if(!slot?.match(/^(?:edging|transition):/))return
  let triangles=0
  node.traverse(mesh=>{
   if(!mesh.isMesh)return
   triangles+=mesh.geometry.index.count/3
   if(slot!=='transition:610')return
   assert.ok(!mesh.isInstancedMesh)
   const pos=mesh.geometry.attributes.position.array
   for(let i=0;i<pos.length;i+=3){
    const h=pos[i+1]-w.ground(pos[i],pos[i+2])
    report.groundError=Math.max(report.groundError,Math.min(Math.abs(h-.082),Math.abs(h-.089)))
   }
  })
  report.edges[slot]=triangles
  assert.ok(triangles>48)
 })
 assert.equal(Object.keys(report.edges).length,4)
 assert.ok(report.groundError<.0002)
 const test={hu:-224.5,lotus:-1402,stele:-845,renfeng:-994.8}
 const count=(root,id)=>{
  const target=root.children.find(o=>o.userData.detailId===id)
  let total=0
  target.traverse(o=>{if(o.isMesh)total+=o.geometry.index.count/3*(o.isInstancedMesh?o.count:1)})
  return total
 }
 const enabled=Object.fromEntries(Object.keys(test).map(id=>[id,true]))
 const off=heritage(w,mats,{...disabled,...enabled,su:true,yue:true,
  plates:false,collisions:false,paint:false,edging:false,fittings:{'fixtures:11':false}})
 try{
  off.traverse(o=>{
   const key=o.userData.fittingId
   assert.ok(!key?.match(/^(?:edging|transition):|^fixtures:11$/))
  })
  for(const [id,x]of Object.entries(test)){
   const key=subject(x)
   const extra=count(kit,id)-count(off,id)
   assert.ok(extra>200,'No detachable art at '+id)
   report.crest[key]=extra
  }
  assert.equal(Object.keys(report.crest).length,4)
 }finally{off.userData.disposeHeritage()}
 return report
}

// Validate added bridge cheeks in the same local coordinates as the old span.
// The face tests for Park01 and the seven-route body sweep are independent.
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {heritage} from './index.js'
import {spans,walkways,barrel} from './vaults.js'
import {deckFace} from './course.js'
import {atPath} from './anchors.js'
function vertices(group,callback){
 const M=new Matrix4(),P=new Vector3()
 group.traverse(o=>{
  if(!o.isMesh)return
  const pos=o.geometry.attributes.position
  for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
   if(o.isInstancedMesh){o.getMatrixAt(k,M);M.premultiply(o.matrixWorld)}
   else M.copy(o.matrixWorld)
   for(let i=0;i<pos.count;i++)callback(P.fromBufferAttribute(pos,i).applyMatrix4(M),o)
  }
 })
}
function attachments(root){
 const slots=new Map()
 root.traverse(o=>{
  const key=o.userData.fittingId
  if(!key?.match(/^(vault|walkway):/))return
  assert.ok(!slots.has(key))
  slots.set(key,o)
 })
 return slots
}
export function certifyArches(w,kit,mats,disabled){
 const seen=attachments(kit)
 const entries=Object.entries(spans).flatMap(([id,group])=>group.map(i=>[id,i]))
 assert.equal(entries.length,9);assert.equal(seen.size,11)
 assert.ok(!entries.some(([,i])=>i===187))
 const output={exteriors:0,walkways:0,vertices:0,byId:{}}
 for(const [id,i] of entries){
  const p=atPath(w,i)
  assert.ok(p)
  const {e,section,count,pitch}=barrel(w,p)
  const slot='vault:'+i,group=seen.get(slot)
  assert.equal(group.parent.userData.detailId,id)
  const near={front:0,back:0,outMin:Infinity,outMax:-Infinity,topGap:Infinity}
  output.exteriors++
  const local=v=>[(v.x-e.x)*e.dx+(v.z-e.z)*e.dz,(v.z-e.z)*e.dx-(v.x-e.x)*e.dz]
  vertices(group,v=>{
   const [u,h]=local(v)
   assert.ok(u>=-.001&&u<=e.len+.001,slot+' exceeded longitudinal span')
   const gap=Math.abs(h)-p.w/2
   if(h>0)near.front++;else near.back++
   near.outMin=Math.min(near.outMin,gap)
   near.outMax=Math.max(near.outMax,gap)
   const k=Math.max(0,Math.min(count-1,Math.floor(u/pitch)))
   const t=u/pitch-k
   const top=section(k,Math.sign(h)).top*(1-t)+section(k+1,Math.sign(h)).top*t
   near.topGap=Math.min(near.topGap,top-v.y)
   output.vertices++
  })
  assert.ok(near.outMin>.00055&&near.outMax<.161,slot+' did not remain outside old walls')
  assert.ok(near.topGap>.037,slot+' is above old coping')
  assert.ok(near.front>0&&near.front===near.back,slot+' unmatched stone faces')
  if(walkways.includes(i)){
   const {at}=deckFace(w,e)
   const deck=seen.get('walkway:'+i)
   assert.equal(deck.parent.userData.detailId,id)
   near.walkRadius=Infinity;near.surfaceError=0;near.railTips=0;near.stones=0
   vertices(deck,(v,o)=>{
    const [u,h]=local(v)
    // The coping wears the same stone as the path. It is identifiable
    // by elevation and must stay outside the pedestrian envelope as well.
    const rise=v.y-at(u,h,0)[1]
    if(o.userData.key==='heritageTrim'&&rise<.69){
     near.stones++
     near.surfaceError=Math.max(near.surfaceError,Math.abs(rise-.011))
    }else{
     if(o.userData.key==='heritageTrim'){
      assert.ok(rise>.801&&rise<.994,slot+' unexpected cap height')
      near.railTips++
     }
     near.walkRadius=Math.min(near.walkRadius,Math.abs(h))
    }
    output.vertices++
   })
   assert.ok(near.railTips>0&&near.stones>0)
   assert.ok(near.walkRadius>.832,slot+' overhung a narrow walk')
   assert.ok(near.surfaceError<.0002,slot+' changed the grade')
   output.walkways++
  }
  output.byId[i]=near
 }
 const focus={...disabled,court:true,lotus:true,collisions:false}
 function selection(source,settings){
  const check=heritage(source,mats,{...focus,...settings})
  const keys=[...attachments(check).keys()]
  check.userData.disposeHeritage()
  return keys.sort()
 }
 assert.deepEqual(selection(w,{vaults:false}),[])
 assert.deepEqual(selection(w,{fittings:{'vault:315':false}}),['vault:1399','walkway:1399','walkway:315'])
 const altered=Object.create(w)
 altered.paths=w.paths.slice()
 altered.paths[1399]={...w.paths[1399],w:w.paths[1399].w+.025}
 assert.deepEqual(selection(altered,{}),['vault:315','walkway:315'])
 return output
}

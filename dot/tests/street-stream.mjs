import {strict as assert} from 'node:assert'
import {Vector3} from 'three'
import {model} from '../scripts/studio.mjs'
import {city} from '../src/city.js'
import {places} from '../src/places.js'
const {w,R}=model()
const blocks=city(w,R.mats,{stream:true}),stream=blocks.xhStreets
assert(stream.bounds.size>140)
let peak=0,visible=0,visits=0,peakCPU=0,peakNear=0
for(const p of [...places,...places.slice(0,4)]){
 const e=new Vector3(p.x,2,p.z)
 const t=performance.now();stream.update(e,1,false,true)
 peakCPU=Math.max(peakCPU,performance.now()-t)
 assert(!stream.pending)
 const shown=Array.from(stream.resident.values()).filter(a=>a.piece.visible)
 assert.equal(shown.length,stream.visible)
 peak=Math.max(peak,stream.bytes)
 visible=Math.max(visible,shown.length)
 peakNear=Math.max(peakNear,shown.reduce((n,c)=>n+c.bytes,0))
 const memory=stream.bytes,n=stream.resident.size,k=stream.totalBuilt
 assert(!stream.update(e,1,false,false))
 assert.equal(stream.bytes,memory)
 assert.equal(stream.resident.size,n)
 assert.equal(stream.totalBuilt,k)
 stream.update(e,1,true,false);assert(!stream.group.visible)
 stream.update(e,1,false,false);assert(stream.group.visible)
 visits++
}
assert(stream.totalEvicted>100)
assert(peak<64*1048576&&peakNear<43*1048576)
console.log('PASS LRU on walk / air / revisit',{visits,cells:stream.bounds.size,visible,built:stream.totalBuilt,evicted:stream.totalEvicted,peakMiB:peak/1048576,nearMiB:peakNear/1048576,peakCPU})
stream.dispose();assert.equal(stream.bytes,0);assert(!stream.group.parent)


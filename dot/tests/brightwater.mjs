import assert from 'node:assert/strict'
import {LakeCurrents} from '../src/dot03-current.js'
import {rippledShallows} from '../src/dot03-brightwater.js'
import {lakeshore} from '../src/dot02-light.js'
import {lakeFS} from '../src/shaders.js'
import fs from 'node:fs'
const U={},c=new LakeCurrents(U)
const fragment=rippledShallows(lakeshore)
assert(fragment.includes('vec3 beam=refract('))
assert.equal((fragment.match(/float patchTone=/g)||[]).length,1)
assert.equal(rippledShallows('artist replacement'),'artist replacement')
assert.equal((lakeFS.match(/uniform float xhTide;/g)||[]).length,1)
assert(lakeFS.includes(fragment))
assert(U.xhTide.value===1)
const sail=new Set()
const boats=Array.from({length:10},(_,k)=>({root:{position:{x:k,z:0},rotation:{y:.034*k},visible:true},big:k%3===2,ampl:.2,phase:k,omega:1.122333}))
const fish=Array.from({length:7},(_,k)=>({count:3,instanceMatrix:{array:Float32Array.from({length:48},(_,j)=>k*.73+j)}}))
let count=0
for(const area of [3,110,128,500])for(const moving of [false,true])for(const quality of ['auto','eco','high'])for(const flag of [1,0]){
 U.xhTide.value=flag
 for(let t=0;t<90;t++){
  c.update({quality,moving},{ships:boats,user:boats[9]},{pond:{root:{visible:true},pools:fish}},{x:0,y:area,z:0},t/9,{speed:2.47})
  const on=!moving&&quality!=='eco'
  assert.equal(U.xhTide.value,flag)
  assert.equal(U.wakeCount.value,area<125&&on?4:0)
  assert.equal(U.pondCount.value,on?4:0)
  for(const h of [...c.hulls,...c.pulses,...U.pondPulse.value])assert(h.toArray().every(Number.isFinite))
  count++
 }
}
let minY=1,maxM=0
for(let k=0;k<1000;k++){
 const incidence=k/999
 const lowered=.75019*Math.sqrt(1-incidence*incidence),down=Math.sqrt(1-lowered*lowered)
 minY=Math.min(minY,down);maxM=Math.max(maxM,.97*lowered/down)
}
assert(minY>.65&&maxM<1.102)
console.log('PASS water input and parallax bounds; GL checked separately',{count,minY,maxM})

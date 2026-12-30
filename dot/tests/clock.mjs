import assert from 'node:assert/strict'
import {model} from '../scripts/studio.mjs'
import {installPassages} from '../src/dot03-passage.js'
import {railTime,shiftClock,clockText,nearBridgeRate,tripTime} from '../src/dot03-clock.js'
import {makeList} from '../src/templates.js'
const {w,R,ex}=model()
installPassages(w,ex,R)
let measured=0,iterations=0,secondsError=0,bridgeTime,bridgeStraight
const times={}
for(const [id,t] of Object.entries(ex.trips)){
 ex.startStroll(id)
 const r=ex.route
 const span=tripTime(r)
 assert.equal(span.position,0)
 times[id]=clockText(span.total)
 assert.equal(span.rest,span.total)
 if(id==='bridges'){
  bridgeTime=span.total
  bridgeStraight=t.length/r.pace
  assert(bridgeTime>bridgeStraight)
 }
 for(let n=1;n<=300;n++){
  r.d=t.length*(n-.5)/300
  const q=tripTime(r),a=r.d
  assert(Math.abs(q.position+q.rest-q.total)<.000001)
  for(const dt of [-15,-2,2,15]){
   const b=shiftClock(r,dt)
   const time=tripTime(r,b).position
   assert(Math.abs(time-Math.min(q.total,Math.max(0,q.position+dt)))<.000001)
   assert.equal(r.d,a);measured++
  }
  r.factor=8
  assert.equal(tripTime(r).total,q.total/8)
  r.factor=1
 }
 r.d=0
 if(id!=='bridges')continue
 let now=0
 while(ex.route){
  const prev=r.d
  ex.advance(.0125)
  now+=.0125
  secondsError=Math.max(secondsError,Math.abs(now-tripTime(r).position))
  assert(r.d>prev);iterations++
 }
}
assert(secondsError<.018)
assert.equal(clockText(3600),'1:00:00');assert.equal(clockText(0),'00:00')
assert.equal(nearBridgeRate(0),.34);assert.equal(nearBridgeRate(96),1)
assert.equal((makeList(ex,'trips').match(/可快进/g)||[]).length,7)
console.log(JSON.stringify({times,measured,iterations,secondsError,bridgeTime,bridgeStraight}))

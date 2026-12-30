import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {FootResponse,FramePacer,walkRate,jogRate} from '../src/dot03-response.js'
import {southGate} from '../src/dot02-walk.js'
import {gateYaw} from '../src/dot03-shoulder.js'
const a=new FootResponse()
const result={walkRate,jogRate,lenses:[],deltas:{},adaptive:{},cancelled:0}
for(const hz of [15,24,30,45,60,72,90,120,144,240]){
 let x=0
 a.reset()
 for(let j=0;j<hz*4;j++){
  const v=a.drive(0,1,j<hz?walkRate:j<3*hz?jogRate:walkRate,1/hz)
  x+=v/hz
  assert(v>0&&v<=jogRate)
 }
 assert.equal(a.drive(0,0,walkRate,1/hz),0)
 assert.equal(a.v,0)
 result.deltas[hz]=x
}
assert(Math.max(...Object.values(result.deltas))-Math.min(...Object.values(result.deltas))<1e-6)
const {ex}=model()
for(const lens of ['high','shoulder','eye']){
 ex.goPoint(southGate.x,southGate.z,'walk',gateYaw);ex.setFollow(true);ex.follow.gate()
 if(lens!=='high')ex.toggleView()
 if(lens==='eye')ex.toggleView()
 ex.updateCamera(0)
 const test=Number(ex.inFollow)*2+Number(!ex.inFollow&&ex.third)
 assert.equal(test,lens==='eye'?0:lens==='shoulder'?1:2)
 let time=0
 ex.keys.add('KeyW')
 for(let j=0;j<120;j++)ex.tick(1/60,time+=1/60)
 const end={...ex.p}
 const walk=Math.hypot(end.x-southGate.x,end.z-southGate.z)
 assert(Math.abs(walk-3.21874)<.0001)
 ex.keys.add('ShiftLeft')
 for(let j=0;j<60;j++)ex.tick(1/60,time+=1/60)
 const after={...ex.p}
 const jog=Math.hypot(after.x-end.x,after.z-end.z)
 assert(Math.abs(jog-3.419)<.001)
 ex.keys.clear()
 for(let j=0;j<30;j++)ex.tick(1/60,time+=1/60)
 assert.deepEqual(after,ex.p);result.cancelled++
 result.lenses.push({lens,walk,jog})
}
const r={quality:'auto',soft:false,throttle:false}
const p=new FramePacer()
let now=0
const step=(n,d,m=true,studio=false)=>{
 let hit=0
 for(let j=0;j<n;j++)if(p.observe(now+=d,m,r,studio))hit++
 return hit
}
assert.equal(step(850,16),0)
assert.equal(step(1,723),0)
assert.equal(step(20,51),0)
assert.equal(step(20,49,false),0)
assert(step(28,55)>0);assert(r.throttle)
assert.equal(step(20,23),20)
step(331,17)
assert(!r.throttle);assert.equal(p.recovers,1)
const first={drops:p.drops,recovers:p.recovers}
step(25,50)
assert(r.throttle)
step(380,18)
assert(r.throttle)
step(333,17)
assert(!r.throttle)
result.adaptive={...first,backoff:p.recovers===2}
r.soft=true
assert(step(5,33)===5)
assert(step(10,40,false)===5)
r.quality='high'
assert(!step(150,66))
r.quality='eco'
assert.equal(step(150,24,true,true),0)
assert.equal(step(10,33),10)
console.log(JSON.stringify(result,null,2))

import assert from 'node:assert/strict'
import {model} from '../scripts/studio.mjs'
import {southGate} from '../src/dot02-walk.js'
const {w,ex}=model()
const base=ex.trips.yuhu,total=base.length
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
ex.goPoint(southGate.x,southGate.z,'walk',0)
ex.setFollow()
const start={...ex.p}
assert(ex.nearGate)
assert(ex.startGallery())
const segment=ex.route.model
assert(dist(start,segment.at(0))<.001)
assert.equal(segment.stops.length,5)
assert.equal(ex.trips.yuhu,base)
const result={origin:start,length:segment.length,pace:segment.speed,stops:segment.stops}
let m=0,previous=start,step=0
for(let d=0;d<segment.length;d+=.1){
 const q=segment.at(d)
 assert(w.walkable(q.x,q.z),'blocked at '+d)
 assert(dist(previous,q)<.101,'discontinuous route')
 step=Math.max(step,Math.abs(w.floor(q.x,q.z)-w.floor(previous.x,previous.z)))
 m++;previous=q
}
assert(step<.27)
let time=0
for(const stop of segment.stops){
 ex.seek(stop.d)
 const p=ex.p
 assert(dist(p,stop)<.01)
 assert(dist(p,ex.follow.target)<.01)
}
ex.seek(0)
ex.route.playing=false
ex.tick(1/30,0)
assert(dist(start,ex.p)<.001)
ex.route.playing=true
ex.route.factor=4
const rate=1/45
while(ex.route&&time<100){
 ex.tick(rate,time+=rate)
 assert(w.walkable(ex.p.x,ex.p.z))
 assert(Math.abs(ex.pilot.root.position.y-w.floor(ex.p.x,ex.p.z)-.004)<.001)
}
assert(!ex.route)
const finish=base.at(465)
assert(dist(ex.p,finish)<.001)
assert(Math.abs(time-segment.length/(segment.speed*4))<.024)
ex.goto('wuzhuang')
assert(ex.startGallery())
ex.tick(.04,time+=.04);ex.keys.add('KeyD')
ex.tick(.04,time+=.04)
assert(!ex.route)
ex.keys.clear()
ex.goto('su')
assert(!ex.startGallery())
assert.equal(base.length,total)
assert.equal(Object.keys(ex.trips).length,7)
console.log(JSON.stringify({...result,samples:m,maxVerticalStep:step,finish:[finish.x,finish.z]},null,2))
console.log('PASS · no warp, continuous gallery walk, walkable every 0.1 m, seek, pause, 4x, keyboard takeover, original seven intact')

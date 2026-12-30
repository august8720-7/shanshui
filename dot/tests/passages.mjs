// Dot03 · Distance conservation, source anchors and rollback around old rails.
import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {installPassages} from '../src/dot03-passage.js'
import {corridors} from '../src/dot03-pockets.js'
import {approach,southGate} from '../src/dot02-walk.js'
import {known} from '../field/dot03-heritage/hosts.js'
const {ex,w}=model()
const old={...ex.trips},archive=JSON.stringify(w.routes)
const refs={refined:{entries:new Map()}}
const first=installPassages(w,ex,refs)
assert.equal(first,installPassages(w,ex,refs))
assert.equal(first.active,corridors.length)
const dist=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
const sizes={},delta=1e-5
let samples=0,faults=0,rise=0,step=0,spread=0,anchors=0
for(const [id,q] of Object.entries(ex.trips)){
 const prior=old[id]
 if(!['yuhu','loop'].includes(id)){assert.equal(q,prior);continue}
 sizes[id]={source:prior.length,physical:q.length,windows:q.passages.length}
 assert.equal(q.rawAt,prior.at)
 assert.equal(q.reference,prior)
 assert.equal(q.stops.length,prior.stops.length)
 assert(dist(prior.at(0),q.at(0))<delta&&dist(prior.at(prior.length),q.at(q.length))<delta)
 for(let i=0;i<q.stops.length;i++){
  const now=q.stops[i],before=prior.stops[i]
  assert.equal(now.name,before.name)
  assert(dist(now,before)<delta)
  assert(dist(q.at(now.d),prior.at(before.d))<delta)
  anchors++
 }
 for(let a=0;a<q.length;a+=.07){
  assert(Math.abs(q.toDistance(q.toStation(a))-a)<1e-7)
  if(!q.passages.some(({start,end})=>a>=start&&a<=end))assert(dist(q.at(a),prior.at(q.toStation(a)))<delta)
 }
 for(const {lo,hi,start,end} of q.passages){
  assert(Math.abs(q.toDistance(lo)-start)<delta&&Math.abs(q.toDistance(hi)-end)<delta)
  assert(dist(q.at(start),prior.at(lo))<delta&&dist(q.at(end),prior.at(hi))<delta)
  let p,h
  for(let d=start-.3;d<end+.3;d+=.01){
   const t=q.at(d),y=w.floor(t.x,t.z)
   if(p){
    step=Math.max(step,dist(p,t))
    rise=Math.max(rise,Math.abs(y-h))
   }
   if(!w.walkable(t.x,t.z))faults++
   spread=Math.max(spread,dist(t,prior.at(q.toStation(d))))
   p=t;h=y;samples++
  }
 }
}
assert.equal(faults,0)
assert(step<.0102&&rise<.235)
const route=approach(w,ex.trips.yuhu,southGate)
assert(route&&route.length>279)
const oldRoute=approach(w,old.yuhu,southGate)
assert(!oldRoute,'The uncorrected route must not silently phase through solid gates')
for(let i=0;i<route.length;i+=.05){
 const q=route.at(i);assert(w.walkable(q.x,q.z))
}
const y=ex.trips.yuhu,at=y.toDistance(398.45)
const before=y.rawAt(398.45),after=y.at(at)
assert(dist(before,after)>1&&first.contains(before.x,before.z))
for(const sha256 of known['yuhu-jihong']){
 refs.refined.entries.set('yuhu-jihong',{active:{sha256}})
 assert(dist(y.at(at),after)<delta)
}
refs.refined.entries.set('yuhu-jihong',{active:{sha256:'changed'}})
assert(dist(y.at(at),before)<delta&&!first.contains(before.x,before.z))
refs.refined.entries.clear()
first.release();first.release()
assert(!w.passage)
for(const [key,v] of Object.entries(old))assert.equal(ex.trips[key],v)
assert.equal(JSON.stringify(w.routes),archive)
const oldEntry=approach(w,ex.trips.yuhu,southGate)
assert(Math.abs(oldEntry.length-279.067)<.1)
assert(dist(oldEntry.at(oldEntry.length),route.at(route.length))<delta)
const altered=structuredClone(corridors[0])
altered.legs[0].guide[0]++
assert.equal(installPassages(w,ex,refs,[altered]).active,0)
assert(!w.passage)
const second=installPassages(w,ex,refs)
assert.equal(second.active,first.active)
const mine={...old.loop}
ex.trips.loop=mine
second.release()
assert.equal(ex.trips.loop,mine)
console.log(JSON.stringify({pass:true,lanes:corridors.length,anchors,samples,faults,rise,step,spread,sizes,
 entry:{physical:route.length,reference:oldEntry.length},roundTrip:true,hostReplaced:true,unknownRoute:true},null,2))

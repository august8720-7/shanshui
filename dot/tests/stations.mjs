import {stationAt} from '../src/dot03-clock.js'
import {describeScrub} from '../src/dot03-scrub.js'
import {model} from '../scripts/studio.mjs'
import assert from 'node:assert/strict'
const {ex}=model(),byId={}
let samples=0,gaps=0,onSite=0,accessibility=0
const slider={value:'',data:'',matches:()=>false,getAttribute(){return this.data},setAttribute(_,v){this.data=v}}
for(const [id,t] of Object.entries(ex.trips)){
 ex.startRoute(id)
 const cols=byId[id]=[]
 const stops=t.stops||[]
 for(const {name,d} of stops){
  const q=stationAt(t,d)
  assert.equal(q.nearest.name,name);cols.push(name)
 }
 const radius=id==='bridges'?65:t.segment?4:t.mode==='boat'?55:17
 for(let d=0;d<t.length;d+=.31){
  const {nearest,past,next}=stationAt(t,d)
  if(nearest){assert(Math.abs(nearest.d-d)<radius);onSite++}
  else {assert(stops.every(s=>Math.abs(s.d-d)>=radius));gaps++}
  if(past)assert(past.d<=d)
  if(next)assert(next.d>d)
  ex.route.d=d
  if(id==='bridges'){
   const area=ex.currentArea().title
   if(nearest)assert(area.includes(nearest.name))
   else assert.equal(area,'苏堤东侧')
  }
  const line=describeScrub({slider},ex.route)
  assert(slider.data.includes(line))
  if(nearest)assert(slider.data.includes('靠近'+nearest.name))
  else if(next)assert(slider.data.includes('下一站'+next.name))
  else if(past)assert(slider.data.includes('已过'+past.name))
  samples++;accessibility++
 }
}
const t=ex.trips.bridges,d=t.length*.4369
assert.equal(stationAt(t,d).nearest?.name,'望山桥')
assert.equal(stationAt(t,d).past?.name,'锁澜桥')
console.log('PASS rail location vs last stop, trip labels, accessible progress',{samples,onSite,gaps,accessibility})


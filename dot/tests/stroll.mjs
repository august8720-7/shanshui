// Current player time and source timeline are separate, both reversible.
import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {installPassages} from '../src/dot03-passage.js'
import {routeSpeed,cyclePace} from '../src/dot03-scrub.js'
import {walkRate} from '../src/dot03-response.js'
const {w,R,ex}=model()
installPassages(w,ex,R)
const modes={}
let loops=0,held=0,walked=0
for(const [id,t] of Object.entries(ex.trips)){
 const ref=t.speed
 ex.startStroll(id)
 const r=ex.route,mode=t.mode==='walk'
 const v=mode?walkRate:ref
 assert.equal(r.pace,v)
 assert.equal(routeSpeed(r),'1×')
 const speeds=[]
 for(let j=0;j<(mode?5:4);j++){
  const before=r.d
  const rate=r.pace*r.factor
  speeds.push([routeSpeed(r),rate])
  r.dragging=true
  for(let k=0;k<60;k++){ex.advance(.01);assert.equal(r.d,before);held++}
  r.dragging=false
  for(let k=0;k<100;k++)ex.advance(.01)
  if(id!=='bridges')assert(Math.abs(r.d-before-rate)<1e-8)
  else assert(r.d-before>0&&r.d-before<=rate+.00001)
  cyclePace(r)
  loops++
 }
 assert.equal(r.pace,v)
 assert.equal(r.preview,false)
 if(mode){
  assert.equal(speeds[4][1],t.speed)
  ex.seek(0)
  const q=ex.route
  while(ex.route){ex.advance(.05);walked++}
  assert.equal(q.d,t.length)
 }
 assert.equal(t.speed,ref)
 ex.startRoute(id)
 assert.equal(ex.route.pace,ref)
 R.classicWalk=true;ex.startStroll(id);assert.equal(ex.route.pace,ref);R.classicWalk=false
 modes[id]=speeds
}
console.log(JSON.stringify({modes,loops,held,walked,walkRate}))


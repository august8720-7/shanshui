import {strict as assert} from 'node:assert'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {places} from '../src/places.js'
import {frameArrival,portraits} from '../src/dot03-arrivals.js'
import {rad} from '../src/math.js'
const {ex,w,R}=model()
let samples=0,checks=0,foot=1,farthest=0,shadow=0
for(const aspect of [320/568,390/844,1280/720,1440/900,844/390])for(const mode of ['ortho','tele']){
 R.camera.aspect=aspect
 ex.follow.projection=mode
 for(const p of places.filter(p=>portraits[p.id][0]>37)){
  ex.setFollow(false);ex.goto(p);ex.setFollow()
  assert(frameArrival(ex))
  const c=ex.displayCamera
  const m=new T.Vector3(...p.marker).project(c)
  const strong=['yuhu','lei','wushan','bao','duan','hu','fountain'].includes(p.id)
  if(strong){
   farthest=Math.max(farthest,Math.abs(m.x),Math.abs(m.y))
   if(m.x< -1||m.x>1||m.y< -1||m.y>1)console.log('outside',aspect,mode,p.id,m.x,m.y)
   assert(m.z>-1&&m.z<1)
  }
  const ref=[ex.p.x,ex.p.z]
  assert(ex.follow.walkInto())
  let span=ex.follow.liveSpan
  for(let k=0;k<149;k++){
   ex.updateCamera(1/60)
   const c=ex.displayCamera
   const q=new T.Vector3(ex.p.x,w.floor(ex.p.x,ex.p.z),ex.p.z).project(c)
   foot=Math.min(foot,q.y)
   assert(q.z>-1&&q.z<1)
   assert(q.y>-.66&&q.y<.08)
   assert(ex.follow.liveSpan<=span+1e-6)
   span=ex.follow.liveSpan
   assert(c.matrixWorld.elements.every(Number.isFinite))
   const h=w.ground(c.position.x,c.position.z)
   assert(c.position.y>h+.24)
   shadow=Math.max(shadow,Math.abs(c.rotation.x/rad))
   samples++
  }
  assert(Math.abs(span-21)<.001)
  assert.deepEqual([ex.p.x,ex.p.z],ref)
  checks++
 }
}
console.log('PASS zoom remains monotone, no foot or lens clipping, no player movement',{samples,checks,foot,farthest,shadow})

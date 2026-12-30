import {strict as assert} from 'node:assert'
import * as T from 'three'
import fs from 'node:fs'
import {model} from '../scripts/studio.mjs'
import {places} from '../src/places.js'
import {rad} from '../src/math.js'
import {frameArrival,lookAtSite,sightline,portraits} from '../src/dot03-arrivals.js'
const {w,R,ex}=model()
const extra=Object.values(JSON.parse(fs.readFileSync('authoring/field/Park01/field.json')).parts).map(a=>a.place).filter(Boolean)
const all=[...places,...extra]
let cases=0,low=0,high=1,water=0
const sample=(x,y,z)=>new T.Vector3(x,y,z).project(ex.displayCamera)
assert.equal(all.length,31)
assert.deepEqual(Object.keys(portraits).sort(),all.map(p=>p.id).sort())
for(const aspect of [320/568,390/844,16/10,844/390]){
 R.camera.aspect=aspect
 for(const p of all){
  ex.setFollow(false)
  assert(ex.goto(p))
  ex.updateCamera(0)
  const raw=[...ex.displayCamera.matrixWorld.elements]
  const base=[ex.p.x,ex.p.z]
  if(p.mode==='boat'){
   assert(!frameArrival(ex));assert(!sightline(ex));water++
   continue
  }
  ex.setFollow(true)
  assert(frameArrival(ex),p.id+' cannot frame')
  const pin=sightline(ex)
  assert.equal(pin.id,p.id)
  assert.equal(pin.yaw,(p.id==='chang'&&aspect<.95?-116.6:p.yaw)*rad)
  for(const mode of ['tele','ortho']){
   ex.follow.projection=mode;ex.updateCamera(0)
   const y=w.floor(...base),foot=sample(ex.p.x,y,ex.p.z),head=sample(ex.p.x,y+1.82,ex.p.z)
   // Only 城隍阁 is deliberately reframed to stop the roof merging
   // with a distant building: at all other places keep the centre line.
   if(p.id==='wushan'){
    const span=ex.follow.liveSpan*Math.max(1,.9/aspect)
    const predicted=-2*ex.follow.shift/(span*aspect)
    assert(predicted<-.17&&predicted>=-.607,'missing film-plane shift')
    assert(Math.abs(foot.x-predicted)<1e-5&&Math.abs(head.x-predicted)<1e-5)
    assert(Math.abs(foot.x)<.62&&Math.abs(head.x)<.62)
   }else{
    assert(Math.abs(foot.x)<.05&&Math.abs(head.x)<.05,p.id+' off centre')
   }
   assert(head.y>foot.y&&head.y<.36&&foot.y>-.7,p.id+' cropped')
   assert(head.z<1&&head.z>-1)
   const cam=ex.displayCamera
   assert(cam.position.y>w.ground(cam.position.x,cam.position.z)+.5,p.id+' below ground')
   low=Math.min(low,foot.y);high=Math.min(high,head.y)
   cases++
  }
  assert(lookAtSite(ex))
  assert(!ex.inFollow&&!ex.third)
  assert.deepEqual(base,[ex.p.x,ex.p.z])
  assert(ex.displayCamera.matrixWorld.elements.every((n,i)=>Math.abs(n-raw[i])<1e-5),p.id+' different view')
  assert.equal(sightline(ex),null)
  ex.setFollow(true);frameArrival(ex)
  ex.follow.orbit(12,-35);ex.updateCamera(.02)
  assert.equal(sightline(ex),null)
  ex.follow.releaseEntry()
  assert.equal(ex.follow.visit,null)
 }
}
console.log('PASS original eye camera, unchanged stations and fitted high poses',{cases,water,minimumNDC:low,minimumHead:high})


for(const mode of ['high','shoulder','eye']){
 ex.goPoint(-1079.15,1872.9,'walk',.143)
 ex.setFollow(mode==='high')
 ex.third=mode==='shoulder'
 if(mode==='eye')ex.pitch=.388
 const old=[ex.p.x,ex.p.z]
 assert(ex.startGallery())
 assert.deepEqual(old,[ex.p.x,ex.p.z])
 for(let i=1;i<51;i++)ex.tick(.04,i*.04)
 assert(Math.abs(ex.route.d-3.32)<.0001)
 assert(ex.displayCamera.matrixWorld.elements.every(Number.isFinite))
 if(mode==='eye')assert(Math.abs(ex.pitch)<.02)
 assert(ex.inFollow===(mode==='high'))
 ex.stopRoute()
}
console.log('PASS no warping from high, shoulder or eye lens on the Wuzhuang approach')

// Exercise the actual Explorer transitions, with no rendering mocks beyond
// the inherited studio camera and scene. Deep-link startRoute stays legacy.
import assert from 'node:assert/strict'
import {model} from '../scripts/studio.mjs'
import {installPassages} from '../src/dot03-passage.js'
const {w,R,ex}=model()
installPassages(w,ex,R)
let checks=0
const lens=()=>ex.mode==='walk'?ex.inFollow?'high':ex.third?'shoulder':'eye':ex.mode
const verify=(kind,count=true)=>{
 assert.equal(lens(),kind)
 assert([ex.p.x,ex.p.z,...ex.displayCamera.matrixWorld.elements].every(Number.isFinite))
 if(count)checks++
}
for(const kind of ['high','shoulder','eye']){
 ex.goto('wuzhuang');ex.setFollow(true)
 if(kind!=='high')ex.toggleView()
 if(kind==='eye')ex.toggleView()
 verify(kind)
 for(const source of ['bridges','lake','cove']){
  for(const ground of ['yuhu','bai','su','loop']){
   for(const u of [0,.53,.992]){
    ex.startStroll(source,u)
    verify('boat')
    ex.toggleView();verify('boat')
    ex.startStroll(ground,u)
    verify(kind)
    assert.equal(ex.route.model.id,ground)
    assert.equal(ex.route.playing,true)
    const p=ex.route.model.at(u*ex.route.model.length)
    assert(Math.hypot(ex.p.x-p.x,ex.p.z-p.z)<.0001)
    ex.updateCamera(1/60);verify(kind)
   }
  }
 }
 ex.stopRoute()
 ex.goto('moon');verify('boat')
 ex.goto('ji');ex.resumeGroundLens();verify(kind)
 const original={...ex.p}
 ex.viewAir(true);verify('air')
 ex.switch('walk');verify(kind)
 assert(Math.hypot(original.x-ex.p.x,original.z-ex.p.z)<.00001)
 ex.goto('moon');ex.switch('walk');verify(kind)
 ex.goto('wuzhuang');ex.resumeGroundLens();verify(kind)
 ex.viewAir();ex.startStroll('yuhu');verify(kind)
}
ex.setFollow(true);ex.startStroll('lake')
R.classicWalk=true
ex.startStroll('bai');verify('eye')
assert.equal(ex.route.pace,ex.route.model.speed)
R.classicWalk=false;ex.startRoute('lake');ex.startRoute('bai');verify('eye')
assert.equal(ex.route.pace,ex.route.model.speed)
console.log('PASS camera continuity, source tours unchanged',checks)

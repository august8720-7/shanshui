import * as T from 'three'
import {strict as assert} from 'node:assert'
import {visitor} from '../src/visitors.js'
import {makeScull,markRower,scullRig} from '../src/dot03-scull.js'
import {deckHeight} from '../src/dot03-riverfolk.js'
import {TAU} from '../src/math.js'
const mat=new T.MeshBasicMaterial(),mats={plain:mat,beam:mat}
const root=new T.Group()
const artist=visitor(mats,2,{rower:true,scale:.975})
markRower(artist)
root.add(artist.root,makeScull(mats))
let wristGap=0,soleGap=0,shoeSamples=0
let error=0,reach=0,largest=0,tests=0,armLo=1,armHi=0
const tmp=new T.Vector3(),want=new T.Vector3()
for(const owner of [root,root.clone(true)]){
 const rig=scullRig(owner)
 assert(rig)
 for(const amount of [0,.25,.75,1,1.12]){
  const prior=[]
  for(let i=0;i<=240;i++){
   const t=TAU*i/240
   rig.animate(t,amount)
   owner.position.set(344,.015+Math.sin(t*1.14)*.016,-1409)
   owner.rotation.set(.011*Math.sin(t),.72+.31*Math.cos(t),.016*Math.sin(t*.77),'YXZ')
   owner.updateMatrixWorld(true)
   for(const {shoe} of rig.legs){
    const foot=shoe.children[0].geometry.attributes.position
    let diff=9
    const local=owner.matrixWorld.clone().invert().multiply(shoe.matrixWorld)
    for(let k=0;k<foot.count;k++){
     tmp.fromBufferAttribute(foot,k).applyMatrix4(local);diff=Math.min(diff,tmp.y-deckHeight(tmp.z));shoeSamples++
    }
    soleGap=Math.max(soleGap,Math.abs(diff-.0018))
   }
   for(const k of rig.arms){
    want.copy(k.target).applyMatrix4(rig.paddle.matrixWorld)
    tmp.set(0,-.28,-.009).applyMatrix4(k.forearm.matrixWorld)
    const d=tmp.distanceTo(want)
    error=Math.max(error,d);reach=Math.max(reach,k.limit);tests++
    const span=k.goal.distanceTo(k.upper.position)
    armHi=Math.max(span,armHi);armLo=Math.min(span,armLo)
    const key=k.side>0?1:0
    if(prior[key])largest=Math.max(largest,prior[key].distanceTo(tmp))
    prior[key]=tmp.clone()
    tmp.set(0,-.22,-.008).applyMatrix4(k.forearm.matrixWorld)
    want.fromArray(rig.paddle.userData.hands[key]).applyMatrix4(rig.paddle.matrixWorld)
    wristGap=Math.max(wristGap,tmp.distanceTo(want))
   }
  }
 }
}
console.log({wristGap,soleGap,shoeSamples,tests,error,reach,largest,armLo,armHi})
assert(soleGap<.0001&&wristGap<.052)
assert(error<.002&&reach<.002)
assert(largest<.026&&armLo>.123)
console.log('PASS active boat and animated clone: both palms follow their own physical grip')

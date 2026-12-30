import {strict as assert} from 'node:assert'
import * as T from 'three'
import {Wildlife,egret} from '../src/wildlife.js'
import {greatEgret,flockPhase,roll} from '../src/dot03-heron.js'
import {model} from '../scripts/studio.mjs'
const {w,R}=model(),old=new Wildlife(w,R,{birds:false}),now=new Wildlife(w,R)
const shape=greatEgret(R.mats)
const tris=shape.geometry.index.count/3
assert(tris<=2400)
for(const a of Object.values(shape.geometry.attributes))assert(a.array.every(Number.isFinite))
const m=new T.Matrix4(),c=new T.Matrix4(),view=new T.Vector3()
let checks=0,maxStep=0,maxChange=0,angleOrigin=0
const phaseMap=new Map()
for(const [g,flight] of now.flocks.entries()){
 const [x,z,h,n]=flight
 view.set(x,h,z)
 now.update(view,13.5,true)
 for(let i=0;i<n;i++){
  const tag=flockPhase(g,i)
  let prev
  for(let frame=0;frame<1000;frame++){
   const t=frame/120,a=roll(t,tag,.74)
   assert(a<.72&&a>-.84)
   if(frame)maxStep=Math.max(maxStep,Math.abs(a-prev));prev=a
  }
 }
 for(let i=0;i<now.birds.count;i++){
  now.birds.getMatrixAt(i,m)
  phaseMap.set([m.elements[12],m.elements[14]].join(':'),now.flight.getX(i))
 }
 now.update(view,13.5);old.update(view,13.5)
 assert.equal(now.birds.count,old.birds.count)
 for(let i=0;i<now.birds.count;i++){
  now.birds.getMatrixAt(i,m);old.birds.getMatrixAt(i,c)
  for(let j=0;j<16;j++)maxChange=Math.max(maxChange,Math.abs(m.elements[j]-c.elements[j]))
  const key=[m.elements[12],m.elements[14]].join(':')
  assert.equal(now.flight.getX(i),phaseMap.get(key))
  angleOrigin+=Number(i===0);checks++
 }
}
console.log('PASS original sky paths and cull-independent phase',{checks,angleOrigin,tris,original:egret(R.mats).geometry.index.count/3,maxChange,maxStep})
assert(maxChange===0&&checks>40&&maxStep<.086)

// Validate the solver in world-space units, including every interpolation
// between walking and running, both left and right, and stationary feet.
import assert from 'node:assert/strict'
import * as T from 'three'
import {motion,strideLength,visitor,Wardrobe} from '../src/visitors.js'
import {fountainNozzles} from '../src/fountain.js'
import {TAU} from '../src/math.js'
let low=10,high=-10,drift=0,steps=0,diff=0
for(const slope of [-.28,-.23,-.21,-.08,0,.08,.21,.23,.28])for(let j=0;j<=20;j++){
 const run=j/20
 const contact=.54-.21*run
 let last
 for(let i=0;i<=1000;i++){
  const t=i/1000
  const leg=motion(t*TAU,1,run,1,slope)
  const other=motion(t*TAU,1,run,-1,slope)
  const a=leg.thigh,b=leg.thigh+leg.knee,c=b+leg.ankle-Math.atan(slope)
  const y=leg.hip-.421*Math.cos(a)-.411*Math.cos(b)
  const x=.421*Math.sin(a)+.411*Math.sin(b)
  assert(Number.isFinite(y)&&Number.isFinite(x))
  assert(Math.abs(leg.hip-other.hip)<.00001)
  if(last)diff=Math.max(diff,Math.abs(y-last.y),Math.abs(x-last.x))
  last={x,y}
  if(t<contact){
   const sole=y-x*slope-.059*Math.cos(c)+Math.min(.18*Math.sin(c),-.08*Math.sin(c))
   low=Math.min(low,sole);high=Math.max(high,sole)
   drift=Math.max(drift,Math.abs(x-strideLength(run)*(contact*.5-t)))
   steps++
  }
 }
}
console.log('Foot samples',steps,'clearance',low,high,'drift',drift,'delta',diff)
assert(low>-.005&&high<.013&&drift<.004&&diff<.011)
const group=new T.Group(),mats={plain:new T.MeshBasicMaterial()}
for(let i=0;i<7;i++){
 const p=visitor(mats,i)
 group.add(p.root)
 p.pose(i*.9,1,.78)
}
const outfit=new Wardrobe(group)
assert.equal(outfit.pieces.length,35)
for(const season of ['spring','winter','autumn','summer']){
 outfit.wear(season)
 for(const [mesh,base] of outfit.pieces)assert.equal(mesh.geometry===base,season==='summer')
}
assert.equal(fountainNozzles().length,150)
console.log('PASS gait, all seven clothing variants and fountain geometry')

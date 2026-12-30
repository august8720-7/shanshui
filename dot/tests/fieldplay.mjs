// Simulated steps under Park01 metre units, not an FPS benchmark.
import {strict as assert} from 'node:assert'
import {ex,w,R,proof} from './field-fixture.mjs'
import {ShoulderRig} from '../src/dot03-shoulder.js'
import {clearLine,localWalk} from '../src/dot03-guide.js'
import {southGate} from '../src/dot02-walk.js'
import {corridors} from '../src/dot03-pockets.js'
import {turn,bearing,rng} from '../src/math.js'
const r=rng(777),stats={routes:{},full:0,pockets:proof.active,clearances:0,eye:0,unchanged:0,avoided:0,remains:0,prior:0,pre:0,foot:0,smaller:0,manual:0,examples:[]}
assert.equal(proof.active,14)
const noGrid=Object.create(w)
noGrid.passage=null
const old=new ShoulderRig(),improved=new ShoulderRig()
const point=(a,b,t)=>[a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t]
// A conservative analytic sweep must never clear an edge which a finer
// physical sample found blocked, including diagonally cut cell corners.
for(const lane of corridors){
 const [x,z]=lane.origin
 for(let j=0;j<397;j++){
  const p={x:x+r(-1,lane.w*lane.step+1),z:z+r(-1,lane.h*lane.step+1)}
  const q={x:p.x+r(-2,2),z:p.z+r(-2,2)}
  const hit=proof.crosses(p.x,p.z,q.x,q.z)
  for(let i=0;i<=320;i++){
   if(proof.contains(...point(p,q,i/320))){assert(hit);break}
  }
  if(!proof.contains(p.x,p.z)&&!proof.contains(q.x,q.z)&&hit){
   assert(!clearLine(w,p,q))
   stats.clearances++
  }
  if(!w.walkable(p.x,p.z))continue
  const end={...p}
  w.move(end,q.x-p.x,q.z-p.z)
  assert(w.walkable(end.x,end.z));stats.manual++
 }
}
assert(stats.clearances>0)
for(const [id,t] of Object.entries(ex.trips)){
 const count=stats.routes[id]={m:t.length,probes:0,mode:t.mode}
 ex.startRoute(id,0)
 ex.setFollow(false)
 let real=0
 // Use simulation steps at normal pace for every original itinerary.
 while(ex.route){
  const previous=ex.route.d
  const dt=.05
  ex.advance(dt)
  const d=ex.route?.d??t.length
  assert(d>=previous)
  real+=dt
  assert(d-previous<=t.speed*dt+1e-6)
  const p=t.at(d)
  assert(Math.hypot(ex.p.x-p.x,ex.p.z-p.z)<.000001)
  assert(Number.isFinite(ex.yaw+ex.bodyDir))
  assert(t.mode==='boat'?w.navigable(p.x,p.z):w.walkable(p.x,p.z))
  count.probes++;stats.full++
  assert(real<t.length*4)
 }
 count.seconds=+real.toFixed(2)
 if(!t.passages)continue
 for(const {start,end} of t.passages){
  ex.startRoute(id,start/t.length)
  ex.setFollow(false);ex.toggleView();ex.seek(start-.26)
  assert(ex.third&&!ex.inFollow)
  const hz=30,dt=1/hz
  let time=0
  while(ex.route&&ex.route.d<end+.26){
   const prev={...ex.p}
   const d=ex.route.d
   ex.tick(dt,time+=dt)
   if(!ex.route)break
   const p=ex.p
   const motion=bearing(prev.x,prev.z,p.x,p.z)
   const before=t.at(Math.max(0,d-1.18)),after=t.at(Math.min(t.length,d+2.68))
   const yaw=bearing(before.x,before.z,after.x,after.z)
   const beforeAngle=Math.abs(turn(motion,yaw)),afterAngle=Math.abs(turn(motion,ex.bodyDir))
   stats.pre+=beforeAngle;stats.foot+=afterAngle
   if(afterAngle<beforeAngle)stats.smaller++
   stats.eye++
   const c=R.camera.position
   assert(Number.isFinite(c.x+c.y+c.z))
   if(proof.screen(c.x,c.y,c.z)){
    stats.remains++
    if(stats.examples.length<5)stats.examples.push({id,d,p:{...p},c:[c.x,c.y,c.z],arm:ex.shoulder.arm})
   }
   const base=w.floor(p.x,p.z)
   for(const off of [0,-.74,.83,1.74,-2.14]){
    const params=[p,base,yaw+off,-.154,0,false,1.6]
    const a=old.solve(noGrid,...params),b=improved.solve(w,...params)
    assert(b.arm<=a.arm+.157)
    const prior=proof.screen(a.x,a.y,a.z)
    if(prior){stats.prior++;if(!proof.screen(b.x,b.y,b.z))stats.avoided++}
    if(Math.abs(b.arm-a.arm)<.01)stats.unchanged++
   }
  }
 }
}
stats.pre=stats.pre/stats.eye*180/Math.PI;stats.foot=stats.foot/stats.eye*180/Math.PI
console.log(JSON.stringify(stats,null,2))
assert.equal(Object.keys(stats.routes).length,7)
assert(stats.foot<stats.pre)
assert(stats.prior>0&&stats.avoided>=stats.prior*.998)
assert.equal(stats.remains,0)
ex.stopRoute();ex.goPoint(southGate.x,southGate.z,'walk',.143);ex.setFollow(true);assert(ex.startGallery())
ex.tick(1/60,.017)
assert(ex.route)
ex.keys.add('KeyW');ex.tick(1/60,.033);assert(!ex.route)
assert(w.walkable(ex.p.x,ex.p.z));ex.keys.clear()
const r0=ex.trips.yuhu
const a=r0.at(r0.toDistance(393)),b=r0.at(r0.toDistance(404))
const plan=localWalk(w,a,b,3600)
assert(plan)
let now=a
for(const next of plan.points){assert(clearLine(w,now,next));now=next}
console.log('PASS · gallery keyboard takeover and local bypass',plan.points.length,plan.length)


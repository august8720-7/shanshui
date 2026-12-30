import assert from 'node:assert/strict'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {Follow25} from '../src/follow25.js'
import {routeHeading,TrailFrame} from '../src/dot04-framing.js'
import {turn} from '../src/math.js'
import {writeFile,mkdir} from 'node:fs/promises'
import {dirname} from 'node:path'

const {w,ex}=model()
function lies(v){return v.x>-1&&v.x<1&&v.y>-1&&v.y<1&&v.z>-1&&v.z<1}
const p3=new T.Vector3()
const p2=new T.Vector3()
function contents(f,c,p,d,r,floor,aspect){
 const high=f.update(c,w,p,floor,0,true,r,0)
 const foot=p3.set(p.x,floor,p.z).project(high)
 const head=p2.set(p.x,floor+1.78,p.z).project(high)
 assert(lies(foot)&&lies(head))
 let front=0,visible=0
 for(let n=1;n<=110&&d+n<=r.model.length;n++){
  const at=r.model.at(d+n)
  const {x,z}=at
  const q=new T.Vector3(x,w.floor(x,z),z).project(high)
  if(!lies(q))break
  front=n
  if(q.y>-.58&&Math.abs(q.x)<.95)visible=n
 }
 const data={height:(1-foot.y)/2,feetY:foot.y,headY:head.y,front,visible}
 assert(data.height<.841&&data.height>=.51,JSON.stringify({d,aspect,data,id:r.model.id}))
 assert(high.position.y>w.ground(high.position.x,high.position.z)+.15)
 return data
}
const deltas=[],snap=[],summary=[]
for(const aspect of [320/568,390/844,4/3,16/9,2048/1086,844/390]){
 for(const [id,m] of Object.entries(ex.trips).filter(([,m])=>m.mode==='walk')){
  let n=0,sum=0,oldsum=0,worse=0,maxHeadPx=0
  let minY=1,maxY=0,fwd=[],shifts=[]
  for(let d=1.5;d<m.length-.11;d+=Math.max(.45,m.length/260)){
   const r={model:m,d,factor:1},p=m.at(d),floor=w.floor(p.x,p.z)
   const yaw=routeHeading(m,d,0).heading
   const c=new T.PerspectiveCamera(50,aspect,.1,12500)
   const a=new Follow25(),classic=new Follow25()
   classic.classic=true;classic.orbitGoal=yaw
   const current=contents(a,c,p,d,r,floor,aspect)
   const old=contents(classic,c,p,d,r,floor,aspect)
   n++;sum+=current.front;oldsum+=old.front
   maxHeadPx=Math.max(maxHeadPx,(current.headY-current.feetY)*height(aspect)*.5)
   minY=Math.min(minY,current.height);maxY=Math.max(maxY,current.height)
   if(current.front<old.front-1)worse++
   fwd.push(current.front);shifts.push(current.front-old.front)
   if(Math.abs(d-31)<.46)snap.push({aspect,id,d,old,current})
  }
  fwd.sort((a,b)=>a-b);shifts.sort((a,b)=>a-b)
  const avg=current=>+(current/n).toFixed(3)
  summary.push({aspect,id,n,old:avg(oldsum),after:avg(sum),medianAhead:fwd[Math.floor(n/2)],medianGain:shifts[Math.floor(n/2)],worse,maxHeadPx,minY,maxY})
  assert(sum>oldsum*1.175,JSON.stringify(summary.at(-1)))
 }
}
function height(a){return a<.57?844:a>1.92?390:900}
const cosmetic=new TrailFrame()
const rail=ex.trips.yuhu,ride={model:rail,d:31,factor:8}
const camera=new T.PerspectiveCamera(50,16/9,.1,12500)
const f=new Follow25()
const logs=[]
function step(d,dt,snap=false){
 const p=rail.at(d);ride.d=d
 const prev=f.orbitGoal
 f.update(camera,w,p,w.floor(p.x,p.z),dt,snap,ride,0)
 const diff=Math.abs(turn(prev,f.orbitGoal))
 if(!snap)assert(diff<=dt*1.281+1e-8,{d,dt,diff})
 logs.push([d,dt,diff,f.span,f.mode])
}
step(31,0,true)
assert.equal(f.mode,'route')
for(let j=0;j<900;j++)step(31+13.28*j/44,1/44)
f.orbit(52,-16)
const manual=f.orbitGoal
for(let j=0;j<60;j++)step(312+.18*j,1/44)
assert.equal(f.orbitGoal,manual)
assert.equal(f.mode,'free')
f.faceForward(0,ride);step(403,0,true)
assert.equal(f.mode,'route')
f.north()
for(let j=0;j<80;j++)step(403+.18*j,1/44)
assert.equal(f.orbitGoal,0);assert.equal(f.mode,'north')
f.faceForward(0,ride);step(427,0,true);f.zoom(260)
const zoom=f.span
step(430,.022)
assert.equal(f.span,zoom,'expressly chosen zoom persisted on same tour')
step(530,0,true)
assert.equal(f.span,zoom,'scrub does not burn hand zoom')
// Do not silently snap away from a canopy-corrected bearing when the
// traveller takes over at the tight section visible in the report.
const keep=new Follow25(),walk={model:rail,d:41,factor:1}
const point=rail.at(walk.d),floor=w.floor(point.x,point.z)
keep.update(camera,w,point,floor,0,true,walk,0)
assert(Math.abs(keep.clearance.yaw)+Math.abs(keep.clearance.pitch)>.08,'camera guard engaged on the actual tree')
const bearing=keep.yaw
keep.update(camera,w,point,floor,0,true,null,0)
assert(Math.abs(turn(keep.yaw,bearing))<1e-8,'manual takeover retains displayed bearing')
const hand=new Follow25()
hand.update(camera,w,point,floor,0,true,walk,0)
const visible=hand.yaw
hand.orbit(0,0)
hand.update(camera,w,point,floor,0,true,walk,0)
assert(Math.abs(turn(hand.yaw,visible))<1e-8,'hand on camera uses displayed bearing')
const result={passed:true,canopyTakeover:true,cases:summary.reduce((a,b)=>a+b.n,0),summary,roughStepSamples:logs.length,spot:snap}
const output=process.env.OUT||'qa04/framing-cpu.json'
await mkdir(dirname(output),{recursive:true})
await writeFile(output,JSON.stringify(result,null,2)+'\n')
console.log('PASS',result.cases,'fixed projections and',logs.length,'walk and takeover frames')
console.log(summary.map(a=>[a.aspect.toFixed(3),a.id,a.old,a.after,a.medianGain,Math.round(a.maxY*100),a.worse].join(' ')).join('\n'))


// Dot03 / geometry, local walking and camera invariants. No network.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import crypto from 'node:crypto'
import {model} from '../scripts/studio.mjs'
import {places,itineraries} from '../src/places.js'
import {regions,bedAt,microMeadow,limestone} from '../src/dot03-botany.js'
import {mediumTree,canopyRadius} from '../src/dot03-canopy.js'
import {LocalGuide,localWalk,clearLine} from '../src/dot03-guide.js'
import {southGate} from '../src/dot02-walk.js'
import {Model} from '../src/mesh.js'
import {dist,rng,turn,rad} from '../src/math.js'
import {heritage} from '../field/dot03-heritage/index.js'
const {w,ex,R}=model()
const park=JSON.parse(fs.readFileSync('authoring/field/Park01/field.json'))
const list=[...places,...Object.values(park.parts).map(p=>p.place).filter(Boolean)]
assert.equal(list.length,31)
assert.equal(regions.length,list.length)
assert.equal(itineraries.length,7)
const digest=b=>crypto.createHash('sha256').update(JSON.stringify(b.sheets)).digest('hex')
function geometry(m){
 let n=0
 for(const b of Object.values(m.sheets)){
  const count=b.pos.length/3
  assert.equal(b.nor.length,3*count);assert.equal(b.col.length,3*count)
  assert.equal(b.tex.length,2*count);assert.equal(b.ind.length%3,0)
  for(const key of ['nor','tex','pos','col'])assert(b[key].every(Number.isFinite))
  for(const k of b.ind)assert(Number.isInteger(k)&&k>=0&&k<count)
  n+=b.ind.length/3
 }
 return n
}
let triangles=0
for(const p of list){
 const plot=bedAt(p.x,p.z)
 assert.equal(plot[0],p.id,p.id)
 assert(dist(p,{x:plot[1],z:plot[2]})<.051,p.id+' profile')
 const make=()=>{
  const m=new Model()
  microMeadow(m,w,Math.floor(p.x/20),Math.floor(p.z/20),20)
  return m
 }
 const a=make(),b=make()
 assert.equal(digest(a),digest(b),'unstable meadow '+p.id)
 triangles+=geometry(a)
}
const rock=new Model(),rand=rng(431)
for(let i=0;i<70;i++)limestone(rock.mat('rock'),i,.053,.1*i,.22+i*.02,rand)
assert(geometry(rock)>2000)
const sizes=[]
for(let k=0;k<4;k++)for(let i=0;i<2;i++){
 const t=mediumTree(k,i),a=geometry(t)
 assert(a>=65&&a<440,k+' tree budget '+a)
 assert.equal(digest(t),digest(mediumTree(k,i)))
 sizes.push(a)
}
assert(canopyRadius(95)>210&&canopyRadius(36)===36)
console.log('PASS ecology',{districts:regions.length,triangles,trees:sizes})

const start={x:0,z:0},goal={x:7,z:0}
const fixture={
 floor:()=>0,path:()=>null,
 walkable:(x,z,r=.17)=>!(x>2.63-r&&x<4.46+r&&Math.abs(z)<1.2+r)
}
assert(!clearLine(fixture,start,goal))
const detour=localWalk(fixture,start,goal)
assert(detour?.length>7&&detour.points.length>=2)
assert.deepEqual(detour,localWalk(fixture,start,goal),'unstable path')
let prev=start
for(const p of detour.points){assert(clearLine(fixture,prev,p));prev=p}
assert.equal(localWalk({...fixture,walkable:(x)=>x<2.26||x>4.5},start,goal),null)
assert.equal(localWalk({...fixture,floor:x=>x>=3?2:0},start,goal),null)
assert.equal(localWalk(fixture,start,{x:79,z:0}),null)
// A new barrier or a tangent-only slide must never trap auto-walk.
const stuck=new LocalGuide(fixture)
assert(stuck.set(start,goal))
let ok=true
for(let i=0;i<180&&ok;i++)ok=stuck.watch(start,1/60,1.55)
assert(!ok&&stuck.replanned)
const countObstacles=()=>[...w.obstacles.cells.values()].reduce((n,a)=>n+a.length,0)
const saved=countObstacles()
const layer=heritage(w,R.mats)
R.scene.add(layer)
assert(layer.children.length>=8)
const added=countObstacles()-saved
const stats=[]
ex.goPoint(southGate.x,southGate.z,'walk',0);ex.setFollow(true)
assert(ex.startGallery())
const t=ex.route.model
for(let d=0;d<=t.length;d+=.1){
 const p=t.at(d)
 assert(w.walkable(p.x,p.z),'blocked by heritage at '+d)
}
ex.stopRoute()
for(const [from,to] of [[0,13],[12,31],[31,47],[123,134],[215,225],[257,270]]){
 const a=t.at(from),b=t.at(to)
 ex.goPoint(a.x,a.z,'walk',0);ex.setFollow(true)
 const mark=performance.now()
 ex.target=ex.guide.set(ex.p,b)
 const elapsed=performance.now()-mark
 if(!ex.target){
  stats.push([from,to,'no local path']);continue
 }
 const n=ex.guide.points.length,expanded=ex.guide.expanded
 let i=0
 for(;i<2700&&ex.target;i++){
  ex.tick(1/60,i/60)
  assert(w.walkable(ex.p.x,ex.p.z),'invalid step '+from+' '+i)
 }
 assert(i<2700,'walk loop')
 assert(dist(ex.p,b)<.36,from+' → '+to+' finish '+dist(ex.p,b))
 stats.push([from,to,n,expanded,+elapsed.toFixed(2)])
}
assert(stats.filter(a=>typeof a[2]==='number').length===6)
const avoidance=[]
for(const [x,z] of [[-1081.4815058355161,1869.5189265410822],[-1075.958494164484,1870.5410734589177],[-1088.5,1864.1]]){
 const a={x,z:z+2.1},b={x,z:z-2.1}
 assert(!clearLine(w,a,b))
 ex.goPoint(a.x,a.z,'walk',0);ex.setFollow(true)
 ex.target=ex.guide.set(ex.p,b)
 assert(ex.target)
 const points=ex.guide.points.length,expanded=ex.guide.expanded
 assert(points>=2&&expanded>0)
 let i=0
 for(;i<480&&ex.target;i++){
  ex.tick(1/60,i/60)
  assert(w.walkable(ex.p.x,ex.p.z))
 }
 const error=dist(ex.p,b)
 assert(i<480&&error<.103)
 avoidance.push([points,expanded,i,+error.toFixed(4)])
}
console.log('PASS physical detours around both Wuzhuang pillars and a tree',avoidance)
console.log('PASS user walk',{detour:detour.points.length,added,stats})
ex.goPoint(southGate.x,southGate.z,'walk',0)
ex.setFollow(true);ex.follow.gate();ex.updateCamera(0)
assert(ex.inFollow)
const lens=()=>ex.displayCamera.userData.character.clone().project(ex.displayCamera)
assert(lens().y<-.11&&lens().y>-.61,'gate framing '+lens().toArray())
for(const aspect of [.47,1.16,1.78,2.22]){
 R.camera.aspect=aspect
 for(const mode of ['tele','ortho']){
  ex.follow.projection=mode
  for(let i=0;i<13;i++){
   ex.follow.orbit(123,(i%2===0?-140:170))
   ex.follow.zoom(i<6?-240:197)
   for(let j=0;j<27;j++)ex.tick(1/30,j/30)
   const p=lens()
   assert(Math.abs(p.x)<.12&&Math.abs(p.y)<.17&&p.z>-1&&p.z<1,'lost subject '+p.toArray())
   assert(ex.follow.pitch>=-75*rad-.00001&&ex.follow.pitch<=-32.5*rad+.00001)
   assert(ex.follow.liveSpan>=5.7&&ex.follow.liveSpan<=(ex.follow.classic?37:61))
   assert(ex.displayCamera.projectionMatrix.elements.every(Number.isFinite))
  }
 }
}
ex.follow.releaseEntry();ex.follow.north();for(let j=0;j<44;j++)ex.tick(.031,12+j*.031)
assert(Math.abs(turn(ex.follow.yaw,0))<.001)
ex.follow.orbit(-296,0);ex.updateCamera(0)
const base={...ex.p}
ex.keys.add('KeyW')
for(let n=0;n<13;n++)ex.tick(1/30,n/30)
assert(ex.p.x-base.x>.52&&Math.abs(ex.p.z-base.z)<.017,'rotated controls')
ex.keys.clear()
ex.toggleView();assert(!ex.inFollow&&ex.third)
ex.toggleView();assert(!ex.inFollow&&!ex.third)
// Same returned boom must not overshoot a wall following a rapid orbit.
const tunnel={ground:()=>0,floor:()=>0,collision:()=>false,building:(_x,z)=>z>=1.635?{y:0,h:3}:null}
const cam=ex.shoulder
cam.reset()
let lens3=cam.solve(tunnel,{x:0,z:0},0,0,-.1,0)
assert(lens3.blocked&&lens3.z>1.56&&lens3.z<1.635)
const oldArm=lens3.arm
lens3=cam.solve(tunnel,{x:0,z:0},0,Math.PI,-.1,.017)
assert(!lens3.blocked&&lens3.arm>oldArm&&lens3.arm<oldArm+.31)
for(let t=0;t<120;t++)lens3=cam.solve(tunnel,{x:0,z:0},0,Math.PI,-.1,.017)
assert(lens3.arm>4.07)
lens3=cam.solve(tunnel,{x:0,z:0},0,0,-.1,.017)
assert(lens3.blocked&&lens3.z<1.635)
console.log('PASS chase: clearance bracket, immediate retract and damped release')
console.log('PASS follow: 104 orbits across 4 aspect ratios, both projections, north, relative controls, ground camera')
layer.userData.disposeHeritage()
assert.equal(countObstacles(),saved)
assert(!layer.parent)
console.log('PASS reversible heritage lifecycle')


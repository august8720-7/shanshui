import assert from 'node:assert/strict'
import {model} from '../scripts/studio.mjs'
import {places} from '../src/places.js'
import {suBridges} from '../src/focus.js'
import {deck} from '../src/world.js'
import {hypot,bearing,parallel} from '../src/math.js'
const {ex,w,R}=model()
const errors=[]
const near=(a,b,e=.02)=>Math.abs(a-b)<e
function check(a,s){if(!a)errors.push(s)}
function valid(mode,x,z){return mode==='boat'?w.navigable(x,z,4.05):w.walkable(x,z)}
const keyboard=(key,duration=1/2)=>{
 ex.keys.add(key)
 for(let i=0;i<duration*30;i++)ex.tick(1/30,i/30)
 ex.keys.delete(key)
}
for(const p of places){
 const {id}=p
 assert(ex.goto(id),id)
 const {x,z}=ex.p
 check(valid(ex.mode,x,z),'Bad start '+id)
 check(near(x,p.x)&&near(z,p.z),'Shifted '+id+' '+x+' '+z)
 check(ex.currentArea().id===p.id,'Area mismatch '+id+' • '+ex.currentArea().title)
 ex.toggleView();ex.tick(.06,5)
 check([...R.camera.position].every(Number.isFinite),'Bad camera '+id)
 ex.toggleView();ex.tick(.06,5)
 keyboard('KeyW')
 check(valid(ex.mode,ex.p.x,ex.p.z),'Moved outside '+id)
 ex.goto(id)
 ex.viewAir()
 keyboard('KeyW')
 check(ex.pivot.z<120,'Air heading')
 ex.switch(p.mode||'walk')
 check(near(x,ex.p.x)&&near(z,ex.p.z),'Did not resume '+id)
 if(['lei','peaks','wushan'].includes(id)){
  ex.towerView(id);ex.tick(.1,9)
  check(ex.deckView?.id===id&&R.camera.position.y>60,'deck view '+id)
  ex.viewAir();ex.switch('walk')
  check(valid('walk',ex.p.x,ex.p.z),'Air return '+id)
  ex.towerView(id);ex.leaveDeck()
  check(ex.currentArea().id===p.id,'Return from '+id)
 }
 if(id==='su'||id==='yuhu'||id==='chang'||p.mode==='boat'){
  ex.switch('boat')
  check(ex.mode==='boat'&&valid(ex.mode,ex.p.x,ex.p.z),'Embark '+id)
  keyboard('KeyW',3)
  check(valid(ex.mode,ex.p.x,ex.p.z),'Boat '+id)
  ex.switch('walk')
  check(ex.mode==='walk'&&valid(ex.mode,ex.p.x,ex.p.z),'Return to shore '+id)
 }
}
check(ex.ten===10,'Visits '+ex.ten)
for(const p of w.suPaths.filter(p=>p.arch)){
 const {a,b,c}=p.arch,e=p.segments[0]
 let wall=100,grade=0
 for(let j=0;j<=200;j++){
  const q=c+a*(j/100-1)
  for(let offset=-4;offset<=4;offset+=1)assert.ok(w.lake(...parallel(e,q,offset)),p.name+' must span water')
  const delta=deck(p,q/p.len)+1.203-(b*Math.sqrt(Math.max(0,1-((q-c)/a)**2))-.055)
  wall=Math.min(delta,wall)
 }
 for(let k=1;k<=500;k++)grade=Math.max(grade,Math.abs(deck(p,k/500)-deck(p,(k-1)/500))*500/p.len)
 const [x,z]=parallel(e,c),target=ex.trips.su.stops.find(q=>q.name===p.name)
 assert.ok(wall>.561&&grade<=.274&&hypot(x-target.x,z-target.z)<.001,p.name+' geometry '+wall+' '+grade)
 console.log('Arch check',p.name,(a*2).toFixed(2),'m, max grade',grade.toFixed(3))
}
assert.deepEqual(ex.trips.su.stops.map(q=>q.name),suBridges)
assert.deepEqual(ex.trips.bridges.stops.map(q=>q.name),suBridges)
for(const [id,t] of Object.entries(ex.trips)){
 if(['loop','cove','lake'].includes(id)){
  const a=t.at(0),b=t.at(t.length)
  assert(hypot(a.x-b.x,a.z-b.z)<.001,'Was not a loop: '+id)
 }
 let bad=[],total=0,prev,idx=-1
 for(let i=0;i<=Math.ceil(t.length/.175);i++){
  const d=Math.min(i*.175,t.length),{x,z}=t.at(d)
  if(!valid(t.mode,x,z))bad.push([d,x,z,w.collision(x,z)?.kind])
  if(prev)total+=hypot(x-prev.x,z-prev.z)
  prev={x,z}
 }
 console.log(id,Math.round(total)+'m',t.stops?.map(s=>s.name+'@'+s.d.toFixed(1)),bad.length,'blocked',bad.slice(0,1))
 check(bad.length===0,'Route '+id+' blocked')
 ex.startRoute(id)
 for(const s of t.stops||[]){
  check(s.d>idx&&s.d>=0&&s.d<=t.length,'Stop order '+id+s.name)
  idx=s.d
  ex.seek(s.d)
  ex.tick(0,32)
  check(hypot(ex.p.x-s.x,ex.p.z-s.z)<6,'Wrong stop '+id+s.name)
 }
 ex.seek(0)
 ex.route.factor=8
 let i=0
 for(;i<20000&&ex.route;i++){
  ex.tick(1/30,33+i/30)
  if(!valid(t.mode,ex.p.x,ex.p.z)){errors.push('Route runtime '+id);break}
 }
 check(i<20000,'Finish '+id)
}
ex.goto('su')
ex.click(640,610)
for(let i=0;i<120;i++)ex.tick(1/30,160+i/30)
check(hypot(ex.p.x+824.95,ex.p.z+125.8)>1,'Click to walk')
ex.goto('yuhu');ex.switch('boat');ex.viewAir();ex.rotate(15,5);ex.pan(42,33);ex.zoom(-340)
check(Number.isFinite(R.camera.position.z),'Air camera')
assert.deepEqual(errors,[])
console.log('PASS',places.length,'named stops,',ex.ten,'classic scenes,',Object.keys(ex.trips).length,'routes, mode and navigation tests')

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {Walkers} from '../src/visitors.js'
import {places} from '../src/places.js'
import {Procession} from '../src/dot03-figures.js'
import {rng} from '../src/math.js'
const {w,R}=model(),people=new Walkers(w,R.mats)
const park=JSON.parse(readFileSync('authoring/field/Park01/field.json'))
const list=[...places,...Object.values(park.parts).map(p=>p.place).filter(Boolean)]
assert.equal(list.length,31)
const u={lightDir:{value:new T.Vector3()},night:{value:0}}
const ink=new Procession(u),r=rng(3174)
const totals={poses:0,figures:0,checks:0,charted:0,max:0,count:0,bytes:ink.pixels.byteLength,congested:0}
assert.equal(totals.bytes,16384)
function probe(x,z,id){
 const j=Math.floor((x-ink.bounds.x)/2),k=Math.floor((z-ink.bounds.y)/2)
 assert(j>=0&&k>=0&&j<64&&k<64)
 const i=(k*64+j)*4,b=ink.pixels
 assert(b[i]===255||[b[i],b[i+1],b[i+2],b[i+3]].includes(id))
 totals.checks++
}
for(const a of list)for(const el of [17,19,38])for(const t of [0,13.5,88.01]){
 const eye={x:a.x,y:5,z:a.z}
 people.update(eye,t,eye)
 const angle=r(-3.15,3.15)
 const dir=u.lightDir.value
 dir.set(Math.cos(angle),Math.tan(el*Math.PI/180),Math.sin(angle)).normalize()
 ink.update(people,eye,u,95)
 const entries=people.occupied.filter(e=>(e.q.x-eye.x)**2+(e.q.z-eye.z)**2<=53**2)
 assert.equal(ink.bounds.w,entries.length)
 totals.poses++
 totals.figures+=entries.length;totals.max=Math.max(totals.max,entries.length)
 if(entries.length)totals.charted++
 const shared=ink.busy
 if(shared)totals.congested+=shared
 for(const [i,e] of entries.entries()){
  const x0=e.q.x,z0=e.q.z
  const origin=ink.rows[i*5]
  assert.deepEqual(origin.toArray(),[x0,e.floor,z0,e.scale])
  assert(Number.isFinite(x0)&&Number.isFinite(z0))
  for(let m=1;m<5;m++){
   const row=ink.rows[i*5+m].toArray()
   assert(row.every(Number.isFinite))
   // Extremes on slopes: nearest valid cell must either list the actor
   // or use the overflow path. This is independent of raster filtering.
   for(const k of [0,2])for(const dh of [-.679,0,.679])for(const s of [-.36,.36]){
    probe(x0+row[k]-dh*ink.ray.x+s,z0+row[k+1]-dh*ink.ray.y-s,i+1)
   }
  }
 }
 ink.update(people,eye,u,56);assert.equal(ink.bounds.w,0)
 u.night.value=1;ink.update(people,eye,u,95);assert.equal(ink.bounds.w,0)
 u.night.value=0
}
// Place five actors into one chart tile as a deliberate overflow test.
// This is a synthetic chart experiment only, not the sampling above.
const trunk=people.pool[0]
trunk.root.visible=true;trunk.root.position.set(0,0,0)
people.occupied=Array.from({length:5},()=>({q:{x:0,z:0},floor:0,slot:0,scale:1}))
ink.update(people,{x:0,z:0},u,95);assert.ok(ink.busy>0)
assert.equal(ink.pixels[(32*64+32)*4],255)
ink.enabled=false;ink.update(people,{x:0,z:0},u,95);assert.equal(ink.bounds.w,0)
ink.dispose();assert.equal(ink.bounds.w,0)
assert(totals.max<=12&&totals.figures>0)
console.log('PASS passer rigs, chart coverage, overflow and graceful fallback',totals)


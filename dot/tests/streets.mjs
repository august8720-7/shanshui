import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {city} from '../src/city.js'
import {streetStyle} from '../src/dot03-streets.js'
import {countHosts} from '../src/dot03-crown.js'
import {places} from '../src/places.js'
import {Walkers} from '../src/visitors.js'
import {dist} from '../src/math.js'
const {w,R}=model()
const walls=w.houses.filter(a=>!a.feature)
const fp=JSON.stringify(walls.map(a=>[a.f,a.x,a.z,a.h,a.role,a.y]))
for(const h of walls){
 const small=h.role===1||h.role===2
 const pair=[streetStyle(h,small),streetStyle(h,small)]
 assert.deepEqual(...pair)
 assert(pair[0].facing>=0&&pair[0].family<9)
}
const before=performance.now()
const blocks=city(w,R.mats)
const elapsed=performance.now()-before
const counts=blocks.userData.streets
assert.equal(counts.profiles,walls.length)
assert.equal(counts.crowns,countHosts)
assert(counts.modern>150&&counts.roofs>200&&counts.courts>310)
assert.deepEqual(JSON.stringify(walls.map(a=>[a.f,a.x,a.z,a.h,a.role,a.y])),fp)
let triangles=0,gpu=0
blocks.traverse(o=>{
 if(!o.isMesh)return
 const g=o.geometry,attrs=g.attributes,n=attrs.position.count
 assert.equal(attrs.uv.count,n);assert.equal(attrs.color.count,n)
 for(const a of Object.values(attrs)){
  assert(a.array.every(Number.isFinite))
  gpu+=a.array.byteLength
 }
 assert(g.index.array.every(i=>i>=0&&i<n))
 triangles+=g.index.count/3;gpu+=g.index.array.byteLength
})
console.log('PASS city facades; original footprints untouched',{...counts,triangles,MiB:+(gpu/1048576).toFixed(2),ms:+elapsed.toFixed(0)})
const people=new Walkers(w,R.mats)
const m=new Map()
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const totals=[]
let maximum=0,low=Infinity,checked=0
for(const a of places){
 const p={x:a.x,z:a.z,y:w.floor(a.x,a.z)}
 for(let k=0;k<9;k++){
  const t=13.5+k*.35
  people.update(p,t,p)
  const now=people.occupied
  assert(now.length<=12)
  maximum=Math.max(maximum,now.length)
  for(const e of now){
   assert(w.walkable(e.q.x,e.q.z))
   assert.notEqual(w.path(e.q.x,e.q.z)?.p.type,1)
   assert(Math.abs(people.pool[e.slot].root.scale.x-e.scale)<.0001)
   const visual=[e.slot%7,e.scale]
   if(m.has(e.r.id))assert.deepEqual(m.get(e.r.id),visual)
   m.set(e.r.id,visual)
   for(const f of now)if(e!==f)assert(gap(e.q,f.q)>.62)
   low=Math.min(low,dist(e.q,p));checked++
  }
  if(k===0)totals.push(now.length)
 }
}
assert(low>.68&&checked>500)
console.log('PASS visitors keep their appearance, avoid roads, player and each other',{totals,maximum,low,checked})


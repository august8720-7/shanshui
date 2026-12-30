import assert from 'node:assert/strict'
import {model} from '../scripts/studio.mjs'
import {plantRoom,furnitureMasks} from '../src/dot03-prune.js'
import {liveMasks} from '../src/dot03-steward.js'
import {createHash} from 'node:crypto'
const {w,R}=model(true)
const native=[w.contacts.size,w.paths.length,w.obstacles.cells.size,w.trees.length]
function leafHash(){
 const h=createHash('sha256')
 R.scene.traverse(m=>{
  if(!m.geometry?.index||!['foliage','leaves'].includes(m.name))return
  h.update(m.geometry.index.array)
 })
 return h.digest('hex')
}
const orig=leafHash()
const clean=plantRoom(w,R.scene)
const stations=clean.all.filter(q=>q.name==='seat')
const lights=clean.all.filter(q=>q.name==='lamppost')
assert.equal(stations.length,115);assert.equal(lights.length,128)
let total=0
const nearest=stations.toSorted((s,t)=>Math.hypot(s.x+678.64,s.z-432.36)-Math.hypot(t.x+678.64,t.z-432.36))[0]
for(const seat of clean.all){
 const {x,z,u,root}=seat
 const group=furnitureMasks(w,{x,z})
 assert(group.includes(seat))
 assert(liveMasks(w,seat).includes(seat))
 assert(seat.obstacle(x,z,.01))
 assert(seat.obstacle(x+u.x*.91,z+u.z*.91,.01)===(seat.name==='seat'))
 assert.equal(seat.obstacle(x+u.z*.86,z-u.x*.86,.01),false)
 const v=root.visible;root.visible=false;assert(!furnitureMasks(w,seat).includes(seat));root.visible=v
}
for(const {m,g,filtered} of clean.edits){
 assert.equal(m.geometry,filtered)
 assert.equal(g.attributes.position,filtered.attributes.position)
 const a=g.index.array,b=filtered.index.array
 assert.equal(b.length%3,0)
 assert(b.length<a.length)
 let i=0
 for(const q of a)if(b[i]===q)i++
 assert.equal(i,b.length)
 total+=(a.length-b.length)/3
}
if(total)assert.notEqual(leafHash(),orig)
const sun=leafHash()
clean.dispose();clean.dispose()
assert.equal(leafHash(),orig);assert.deepEqual(furnitureMasks(w,nearest),[])
const second=plantRoom(w,R.scene)
assert.equal(leafHash(),sun)
const third=plantRoom(w,R.scene)
second.dispose()
assert.equal(leafHash(),sun)
assert.equal(third.pruned,clean.pruned)
third.dispose()
assert.equal(leafHash(),orig)
assert.deepEqual(native,[w.contacts.size,w.paths.length,w.obstacles.cells.size,w.trees.length])
console.log(JSON.stringify({seats:stations.length,lights:lights.length,scanned:clean.scanned,pruned:clean.pruned,meshes:clean.edits.length,total,nearest:[nearest.x,nearest.z],original:orig,filtered:sun}))


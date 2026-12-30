import assert from 'node:assert/strict'
import * as T from 'three'
import fs from 'node:fs'
import {model} from '../scripts/studio.mjs'
import {Herbarium} from '../src/dot03-herbarium.js'
import {places} from '../src/places.js'
const {R,w}=model(),f=new Herbarium(w,R.mats)
const more=Object.values(JSON.parse(fs.readFileSync('authoring/field/Park01/field.json')).parts).map(x=>x.place).filter(Boolean)
const sites=[...places,...more,{x:-1079.15,z:1872.9,id:'gate'}]
const totals={},probes=new Set(),trees=new Set()
const p=new T.Vector3(),trans=new T.Matrix4()
let maxH=-1,minH=10,peak=0,miss=0,tris=0,maxTiles=0,verts=0
for(const q of sites){
 for(const tag of ['winter','summer','spring']){
  f.update(q,tag,95)
  assert(!f.root.visible)
 }
 f.update(q,'autumn',95)
 const snapshot=JSON.stringify(f.active)
 f.update(q,'autumn',95,false,true)
 assert.equal(JSON.stringify(f.active),snapshot)
 let work=0
 for(const [k,o] of f.prototypes.entries()){
  const g=o.geometry.getAttribute('position'),refs=f.active.filter(a=>a.kind===k)
  assert.equal(refs.length,o.count)
  work+=o.geometry.index.count/3*o.count
  for(const [i,a] of refs.entries()){
   const path=w.paths[a.path],t=a.tree
   assert(!t.hidden&&t.kind!==2&&w.trees.includes(t))
   if(probes.has(a))continue
   probes.add(a);trees.add(a.tree)
   assert(Math.hypot(a.x-t.x,a.z-t.z)<10.3)
   assert([0,2].includes(path.type))
   o.getMatrixAt(i,trans)
   for(let m=0;m<g.count;m++){
    p.fromBufferAttribute(g,m).applyMatrix4(trans)
    const v=w.path(p.x,p.z)
    assert(v.p===path&&v.h===0&&!w.lake(p.x,p.z))
    const h=p.y-w.ground(p.x,p.z)-(path.type===2?.081:.06)
    minH=Math.min(minH,h);maxH=Math.max(maxH,h);verts++
    if(h<.00005||h>.024)miss++
   }
  }
 }
 peak=Math.max(peak,f.active.length);maxTiles=Math.max(maxTiles,f.cache.size)
 tris=Math.max(tris,work)
 totals[q.id]=[f.active.length,f.skipped]
 f.update(q,'autumn',40)
 assert(!f.root.visible)
 f.update(q,'autumn',95,true)
 assert(!f.root.visible)
}
let count=0
for(const o of f.prototypes)o.geometry.addEventListener('dispose',()=>count++)
f.dispose()
assert.equal(count,3);assert.equal(f.cache.size,0)
console.log(JSON.stringify({totals,probes:probes.size,trees:trees.size,peak,tris,minH,maxH,maxTiles,verts,miss},null,2))
assert.equal(miss,0);assert(totals.gate[0]>20)
assert(peak<=768&&maxTiles<=30&&tris<16384&&verts>5000)
console.log('PASS folded leaves, terrain contact, original path, seasonal admission, cleanup')

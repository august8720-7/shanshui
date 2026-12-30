// Numerical bounds on the same fetch and tree functions used in the game.
// No claims about survey, weather forecast, or hardware performance.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {MeshBasicMaterial} from 'three'
import {decode} from '../src/world.js'
import {lakeFetch,breezeAt} from '../src/dot05-breeze.js'
import {crownStretch05,splitWillow05} from '../src/dot05-silhouette.js'
import {mediumTree,willowCurtain} from '../src/dot03-canopy.js'
import {treeAt} from '../src/dot03-nursery.js'
import {itineraries} from '../src/places.js'
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex')
const sane={lake:(x,z)=>x>=-984&&x<984&&z>=-52&&z<52}
const test=lakeFetch(sane,384)
const lee=breezeAt(test,-920,0),wake=breezeAt(test,920,0),middle=breezeAt(test,0,0)
assert(lee[0]+.13<lee[1]);assert(wake[1]+.13<wake[0]);assert(middle[2]>.33)
assert.deepEqual(breezeAt(test,0,143),[0,0,0,0])
const raw=fs.readFileSync('public/lake.bin')
const w=decode(raw),geometry=shape(w),tests=[]
function shape(w){
 return hash(JSON.stringify({water:w.water,paths:w.paths.map(p=>[p.f,p.type,p.rise,p.name]),trees:w.trees,structures:w.houses.map(h=>[h.f,h.h,h.name])}))
}
for(const n of [256,384]){
 const at=performance.now(),a=lakeFetch(w,n),cpu=+(performance.now()-at).toFixed(2),b=lakeFetch(w,n)
 assert.equal(hash(a.pixels),hash(b.pixels));assert(a.wet>n*n*.026);assert(a.calm>17);assert(a.exposed>70)
 assert.deepEqual(breezeAt(a,-3061,-3061),[0,0,0,0]);assert.equal(a.pixels.length,n*n*4)
 assert.equal(a.wet,a.pixels.filter((v,i)=>i%4===3&&v===255).length)
 tests.push({n,gridMetres:a.step,wet:a.wet,sheltered:a.calm,exposed:a.exposed,bytes:a.pixels.length,sha:hash(a.pixels),timingNodeMs:cpu})
}
assert.equal(shape(w),geometry);assert.equal(hash(fs.readFileSync('public/lake.bin')),hash(raw))
const rootScales=w.trees.map(crownStretch05)
assert(rootScales.every(v=>v.every(k=>k>.8199&&k<1.181)))
assert.deepEqual(rootScales,w.trees.map(crownStretch05));assert.equal(itineraries.length,7)
function info(m){
 const meshes=m.build(Object.fromEntries(['bark','foliage','spray','needles','leaves','rock','trunk'].map(x=>[x,new MeshBasicMaterial()])),'纯几何自测',false).children
 const list={}
 for(const o of meshes){
  const a=o.geometry,l=a.getAttribute('position'),verts=l.array
  assert(verts.every(Number.isFinite))
  assert(a.index.array.every(i=>i<l.count))
  a.computeBoundingBox()
  list[o.name]={faces:a.index.count/3,min:a.boundingBox.min.toArray(),max:a.boundingBox.max.toArray(),
   pos:hash(new Uint8Array(verts.buffer)),idx:hash(new Uint8Array(a.index.array.buffer))}
 }
 return list
}
const trees=[]
for(let j=0;j<4;j++){
 const prev=info(treeAt(1,j,false).body),next=info(treeAt(1,j,true).body)
 for(const k of Object.keys(prev).filter(k=>k!=='spray'))assert.deepEqual(prev[k],next[k],k+' changed outside willow branch')
 assert(next.spray.faces>=prev.spray.faces&&next.spray.faces<prev.spray.faces*1.56)
 assert(next.spray.min[1]>=prev.spray.min[1]-.067)
 assert.deepEqual(next,info(treeAt(1,j,true).body))
 trees.push({variant:j,original:prev.spray.faces,split:next.spray.faces})
}
for(let j=0;j<2;j++){
 const prev=info(mediumTree(1,j,false)),next=info(mediumTree(1,j,true))
 for(const k of Object.keys(prev).filter(k=>k!=='spray'))assert.deepEqual(prev[k],next[k],k+' changed outside medium willow')
 assert.equal(next.spray.faces,2*prev.spray.faces)
}
const report={waterWorldHash:hash(raw),unchangedLiveTerrainAndTreeAnchors:w.trees.length,waterModel:'directional fictional exposure from exact original mask; no measured bathymetry or meteorology',synthetic:{lee,wake,middle},tests,scaleRanges:[0,1,2].map(i=>[Math.min(...rootScales.map(v=>v[i])),Math.max(...rootScales.map(v=>v[i]))]),trees,itineraries:itineraries.map(o=>o.id)}
console.log(JSON.stringify(report,null,2))

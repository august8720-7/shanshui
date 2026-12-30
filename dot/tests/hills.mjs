import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {places} from '../src/places.js'
import {HillGarden,hillCell} from '../src/dot03-thicket.js'
import fs from 'node:fs'
const {w,R}=model()
const hills=new HillGarden(w,R.mats)
const sites=[...places,...Object.values(JSON.parse(fs.readFileSync('authoring/field/Park01/field.json')).parts).map(d=>d.place).filter(Boolean)]
const report={pass:true,profiles:{},total:0,trees:0,epiliths:0,peak:0}
const tree=w.trees.length
const anchors=new Set(w.trees.map(t=>[t.key,t.x,t.z].join('/')))
for(const p of sites){
 hills.update(p,95,false,true)
 const a=hills.total,t=hills.triangles
 report.profiles[p.id]=[a,t]
 let total=0
 for(const g of hills.types)total+=g.count
 assert.equal(total,a)
 const i=Math.floor(p.x/32),j=Math.floor(p.z/32)
 assert.deepEqual(hillCell(w,i,j),hillCell(w,i,j))
 for(const cell of hills.cache.values())if(cell.at===hills.serial)for(const u of cell.all){
  if(u.base!=null){
   assert(anchors.has([u.base,u.x,u.z].join('/')))
   report.trees++
  }else{
   assert(!w.path(u.x,u.z,false,-1.86)&&!w.hardscape(u.x,u.z)&&!w.lake(u.x,u.z))
   if(u.stone)report.epiliths++
  }
  assert(!w.path(u.x,u.z))
  report.total++
 }
 report.peak=Math.max(t,report.peak)
 assert(a<=1230)
 hills.update(p,56)
 assert(hills.total<=355)
 hills.update(p,40)
 assert(!hills.root.visible)
}
assert.equal(w.trees.length,tree)
assert(report.profiles.bao[0]>400&&report.trees>32&&report.peak<210000)
hills.dispose();assert(!hills.root.parent)
console.log(JSON.stringify(report))

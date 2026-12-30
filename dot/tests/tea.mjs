import {strict as assert} from 'node:assert'
import * as T from 'three'
import fs from 'node:fs'
import {model} from '../scripts/studio.mjs'
import {gardens,Understory} from '../src/gardens.js'
import {focus} from '../src/focus.js'
import {teaBush,Tea} from '../src/dot03-tea.js'
import {places} from '../src/places.js'
import {heritage} from '../field/dot03-heritage/index.js'
const {R,w}=model()
const park=JSON.parse(fs.readFileSync('authoring/field/Park01/field.json'))
const sites=[...places,...Object.values(park.parts).map(p=>p.place).filter(Boolean)]
const scene=new T.Scene()
const meadows=new Understory(w,R.mats)
const kit=heritage(w,R.mats)
scene.add(kit,focus(w,R.mats,true),gardens(w,R.mats),meadows.root)
const group=new Tea(w,scene,R.mats,meadows)
const base=[]
for(let k=0;k<4;k++){
 const data=teaBush(k).sheets.leaves
 assert(data.ind.length/3<2000&&data.ind.length/3>1500)
 assert(data.ind.every(i=>i>=0&&i<data.pos.length/3))
 assert(data.nor.every(Number.isFinite))
 assert(data.pos.every(v=>Math.abs(v)<1.72))
 base.push(data.ind.length/3)
}
const report={base,indexed:group.indexed,peak:0,plants:0,poses:0}
assert(group.indexed>20)
const copies=[]
for(const detail of [95,74,56,40,36])for(const p of sites){
 const cam={x:p.x,z:p.z,y:w.floor(p.x,p.z)+1.5}
 meadows.update(cam,true)
 group.update(cam,detail)
 assert.equal(group.root.visible,detail>40)
 if(detail<=40){assert.equal(group.used,0);continue}
 for(const o of group.draw)if(o.visible){
  assert(o.count<=36&&o.geometry.getAttribute('xhBotany'))
  assert(Number.isFinite(o.boundingSphere.radius))
 }
 const n=group.draw.reduce((s,o,i)=>s+o.count*base[i],0)
 report.peak=Math.max(report.peak,n);report.plants+=group.used;report.poses++
 assert(n<69000)
 if(detail===95)copies.push([p.id,n])
}
assert(report.plants>30)
group.dispose()
assert(!group.root.parent)
kit.userData.disposeHeritage()
meadows.dispose()
console.log(JSON.stringify({pass:true,...report,copies}))

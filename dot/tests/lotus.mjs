import {strict as assert} from 'node:assert'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {regions} from '../src/dot03-botany.js'
import {gardens} from '../src/gardens.js'
import {PondSeasons} from '../src/dot03-lotus.js'
const {w,R}=model()
const g=gardens(w,R.mats)
const bank=new PondSeasons(g,R.mats)
assert.equal(bank.catalog.total,26936)
const loc=new Set()
for(const part of bank.catalog.bank.values())for(const p of part)loc.add(p.x+'/'+p.z)
let stems=0,evals=0,peak=0,high=0,anchors=0
const m=new T.Matrix4(),sight={}
for(const [id,x,z] of [...regions,['quyuan',-1441.44,-743.3]]){
 for(const detail of [36,40,56,74,95])for(const season of ['summer','spring','autumn','winter']){
  const p={x,z}
  bank.update(p,season,detail)
  const old=bank.rebuilds
  bank.update(p,season,detail)
  assert.equal(bank.rebuilds,old)
  high=Math.max(high,bank.stems)
  peak=Math.max(peak,bank.triangles)
  if(id==='quyuan'&&detail===95)sight[season]=[bank.stems,bank.triangles]
  if(bank.stems>0)stems+=bank.stems
  assert(bank.stems<=1258)
  for(const o of bank.root.children){
   if(!o.visible)continue
   assert(o.name.includes(season))
   assert(o.geometry.attributes.position.array.every(Number.isFinite))
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m)
    assert(m.determinant()>.13)
    assert(loc.has(m.elements[12]+'/'+m.elements[14]));anchors++
   }
  }
  evals++
 }
}
for(const season of ['summer','spring','autumn','winter'])assert(sight[season][0]>12)
const original=g.getObjectByName('荷塘')
const n=original.children.length
assert(n>0)
bank.update({x:0,z:0},'summer',95,true)
assert(!bank.root.visible)
bank.dispose()
assert.equal(original.children.length,n)
console.log('PASS four seasons on inherited centres, stable catalog and disposal',{evals,total:bank.catalog.total,pieces:bank.catalog.pieces,stems,anchors,peak,high,sight})


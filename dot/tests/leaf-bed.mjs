import {strict as assert} from 'node:assert'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {places} from '../src/places.js'
import {Herbarium} from '../src/dot03-herbarium.js'
import {heritage} from '../field/dot03-heritage/index.js'
import {dot02Yuhu} from '../field/dot02-yuhu/index.js'
const {w,R}=model()
const h=heritage(w,R.mats),y=dot02Yuhu(w,R.mats)
const plant=new Herbarium(w,R.mats,[h,y])
const meshes=[],seen=new Set()
for(const g of [h,y])g.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&['slab','heritageSlab'].includes(o.userData.key)){o.material.side=T.DoubleSide;meshes.push(o)}})
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.01899)
const stats={faces:plant.bed.faces,tiles:plant.bed.cells,mesh:meshes.length,check:0,positive:0,maxError:0,raised:{},maxLift:0}
for(const site of places.filter(a=>['su','bai','wuzhuang'].includes(a.id))){
 plant.update(site,'autumn',96)
 for(const v of plant.active){
  if(seen.has(v))continue
  seen.add(v)
  const p=w.paths[v.path]
  const base=w.ground(v.x,v.z)+(p.type===2?.081:.06)
  if(v.raised>.001){
   stats.raised[p.id]=(stats.raised[p.id]||0)+1
   stats.maxLift=Math.max(stats.maxLift,v.raised)
  }
  if(stats.check>64&&!v.raised)continue
  const height=plant.bed.top(v.x,v.z,base)
  ray.ray.origin.set(v.x,base+.019,v.z)
  const top=ray.intersectObjects(meshes,false)[0]
  const lift=top?top.point.y-base:0
  stats.maxError=Math.max(stats.maxError,Math.abs(height-lift))
  if(height>.001)stats.positive++
  stats.check++
  assert(v.y>base+lift+.00218)
 }
}
console.log(stats)
assert(stats.maxError<.00002&&stats.positive>4)
assert(stats.raised[138]&&stats.raised[133]&&stats.raised[3568])
assert(stats.faces<150000)
plant.dispose()
const plain=new Herbarium(w,R.mats)
assert.equal(plain.bed.faces,0);plain.dispose()
console.log('PASS attached course heights, ray tests and detached case.')


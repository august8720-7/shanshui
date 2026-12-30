/** Exercise the original slot export and posed-instance path on real saved files.
 * Each temporary .blend and GLB is new. The bundled files and active.json are inputs.
 */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import {Matrix4,Vector3} from 'three'
import {read,active,root,sceneFile,job,ensureTemp,catalog,label,partFile} from '../pipeline/common.mjs'
import {statistics} from '../pipeline/publish.mjs'
import {hash} from '../extensions/hash.mjs'
import {inspectGLB} from '../src/model-format.js'
import {ContactLayer,contactData} from '../src/contacts.js'
import {placed,relativePose} from './placements.mjs'
const tag=label(process.argv[2]||'Park01')
const folder=path.join(root,'authoring/field',tag)
const temp=fs.mkdtempSync(path.join(ensureTemp(),'pose-'))
const file=k=>path.join(temp,k)
const doc=read(path.join(folder,'field.json'))
const id='su-stele',source=partFile(id,doc.links[id].variant)
const shot=sceneFile(doc.scene)
const sha=()=>[hash(active),hash(source),hash(shot)]
const old=sha()
const [x,y,z]=catalog.slots[id].anchor
const eq=(a,b)=>assert(Math.abs(a-b)<.00001,a+' vs '+b)
const rows=[[0,-1,0,x+1],[1,0,0,y-2],[0,0,1,z+.75],[0,0,0,1]]
const original=[[1,0,0,Math.fround(x)],[0,1,0,Math.fround(y)],[0,0,1,Math.fround(z)],[0,0,0,1]]
const biased=[[0,-1,0,x+1],[1,.4,0,y-2],[0,0,1,z+.75],[0,0,0,1]]
const pivoted=[[0,-1,0,x],[0,0,-1,y],[1,0,0,z],[0,0,0,1]]
const collapsed=structuredClone(rows)
collapsed[0][1]=0
assert.throws(()=>relativePose(id,collapsed))
assert.throws(()=>relativePose(id,biased))
assert(relativePose(id,original).equals(new Matrix4()))
const raw=fs.readFileSync(path.join(folder,doc.assets[id].near.path))
assert.equal(placed(raw,id,original),raw)
const blob=data=>data.subarray(20+data.readUInt32LE(12))
const dst=file('ContactTest.blend')
job('../field/multiple_test.py',{out:dst},source)
const first=hash(dst)
for(const exporter of ['../field/export_local.py',...(process.argv.includes('--base')?['export.py']:[])]){
 let farNear=null
 for(const level of ['near','far']){
  const out=file((exporter==='export.py'?'main-':'field-')+level+'.glb')
  job(exporter,{id,level,out},dst)
  const data=fs.readFileSync(out)
  assert.throws(()=>placed(data,id,pivoted))
  const moved=placed(data,id,rows)
  assert.deepEqual(blob(moved),blob(data))
  const spec=inspectGLB(moved,id)
  const scene=spec.scenes[spec.scene||0]
  assert.equal(scene.nodes.length,1)
  const parent=spec.nodes[scene.nodes[0]]
  const point=new Vector3(2,3,-4).applyMatrix4(new Matrix4().fromArray(parent.matrix))
  eq(point.x,-3);eq(point.y,3.75);eq(point.z,0)
  const nav=contactData(spec,id)
  const layer=new ContactLayer(id,nav)
  assert.equal(nav.posts.length,7)
  assert.equal(nav.floors.length,2)
  eq(layer.height(x,-y+1),z+1.)
  assert(layer.obstacle(x-2,-y+4,.03))
  assert(!layer.obstacle(x,-y,.03))
  const stats=statistics(id,moved)
  if(farNear)assert.deepEqual(stats.navigation,farNear)
  else farNear=stats.navigation
  assert.equal(statistics(id,data).triangles,stats.triangles)
  assert.equal(hash(dst),first)
 }
 console.log('PASS',exporter,'ENU, axis conversion, 90° rotation, unchanged BIN and 7 colliders in 2 LODs')
}
assert.equal(Object.keys(doc.parts).length,6)
for(const [key,spec] of Object.entries(doc.parts)){
 const row=doc.assets[key]
 assert.deepEqual(row.near.navigation,row.far.navigation)
 assert.equal(row.near.navigation.posts,spec.objects.XH_BLOCK)
 for(const entry of [row.near,row.far]){
  const p=path.join(folder,entry.path)
  assert.equal(hash(p),entry.sha256)
 }
}
assert.deepEqual(sha(),old)
console.log('PASS saved assembly, artist work and active selection unchanged. Optional QA output',temp)

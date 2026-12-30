// Node 24+, root of an extracted source project. Memory-only and offline.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const project=new URL('../../',import.meta.url)
registerHooks({resolve(id,ctx,next){return ['three','earcut','fflate'].includes(id)?{url:new URL('dot/vendor/'+id+'.js',project).href,shortCircuit:true}:next(id,ctx)}})
const {ShaderMaterial,Texture}=await import('three')
const {decode}=await import('../../src/world.js')
const {heritage}=await import('../dot03-heritage/index.js')
const {monuments}=await import('../../src/districts.js')
const {paths}=await import('../../src/landscape.js')
const {prepareFocus}=await import('../../src/focus.js')
const {baseVS,baseFS}=await import('../../src/shaders.js')
const {materialTypes}=await import('../../src/renderer.js')
const {bridgeFinish05,currentBridge05,bridge05Version,deckProfiles}=await import('./index.js')
const read=f=>readFileSync(new URL(f,project))
const w=decode(read('public/lake.bin'));prepareFocus(w)
const uniforms={tex:{value:new Texture()},grainTex:{value:new Texture()},night:{value:0},lodEye:{value:[]}}
const mats=Object.fromEntries([...Object.keys(materialTypes),'plaque'].map(k=>[k,new ShaderMaterial({name:k,vertexShader:baseVS,fragmentShader:baseFS,uniforms})]))
const root=paths(w,mats,true)
const details=process.argv.includes('--exposed')?heritage(w,mats):null
const scopes=[root,...(details?[details]:[])]
const opts=details?{w,heritage:details}:{}

let oldFree=0
for(const t of [...Object.values(mats),...Object.values(uniforms).map(u=>u.value)])t?.addEventListener?.('dispose',()=>oldFree++)
const before=()=>{
 const h=createHash('sha256')
 let total=0
 for(const r of scopes)r.traverse(o=>{
  h.update(JSON.stringify([o.name,o.matrix.elements,o.visible,o.userData,o.layers.mask]))
  if(!o.isMesh)return
  total++
  for(const d of Object.values(o.geometry.attributes).concat(o.geometry.index))h.update(d.array)
 })
 h.update(JSON.stringify([total,w.paths.map(({id,w,f,rise,name,arch,type})=>[id,w,f,rise,name,arch,type]),[...w.obstacles.cells],w.contacts.size]))
 return h.digest('hex')
}
const sha=before(),a=bridgeFinish05(root,opts)
console.log('MOUNT',a.rows,a.skipped)
assert.equal(a.version,bridge05Version)
assert.equal(a.rows.filter(r=>r.source==='base').length,deckProfiles.length)
if(details)assert(a.rows.filter(r=>r.source==='exposed').length>=8)
assert.deepEqual(a.skipped,[])
assert.equal(before(),sha)
const changes=[],oldByMesh=new Map()
for(const r of scopes)r.traverse(o=>{if(o.material?.userData.bridge05)changes.push(o)})
fileIdentity()
function fileIdentity(){if(details){
 a.setEnabled(false)
 for(const m of changes)oldByMesh.set(m,m.material)
 a.setEnabled(true)
}else for(const m of changes)oldByMesh.set(m,mats[m.userData.key])}

assert.equal(changes.length,a.rows.length)
let disposeCount=0
for(const mesh of changes){
 assert.equal(mesh.material.uniforms.night,uniforms.night)
 assert.equal(mesh.material.uniforms.grainTex,uniforms.grainTex)
 assert.equal(mesh.material.vertexShader,baseVS)
 assert.notEqual(mesh.material.fragmentShader,baseFS)
 mesh.material.addEventListener('dispose',()=>disposeCount++)
}
a.setEnabled(false)
assert(changes.every(o=>o.material===oldByMesh.get(o)))
a.setEnabled(true)
assert(changes.every(o=>o.material.userData.bridge05))
assert.equal(before(),sha)
assert.strictEqual(a,bridgeFinish05(root))
const custom=new ShaderMaterial()
changes[0].material=custom
a.dispose();a.dispose()
assert.equal(oldFree,0)
assert.equal(currentBridge05(root),undefined)
assert.equal(changes[0].material,custom)
changes[0].material=oldByMesh.get(changes[0])
assert(changes.every(o=>o.material===oldByMesh.get(o)))
assert.equal(disposeCount,a.rows.length)
const moved=root.getObjectByName(deckProfiles[0][1])
moved.rotation.y=.002
const mark=bridgeFinish05(root,{...opts,enabled:false})
assert(mark.skipped.some(r=>r.why==='moved procedural deck'))
assert(!mark.enabled);assert(changes.every(o=>o.material===oldByMesh.get(o)))
mark.dispose();moved.rotation.y=0
assert.equal(before(),sha)
const snapshot=JSON.parse(read('authoring/field/Park01/field.json'))
let glbs=0
for(const a of Object.values(snapshot.assets))for(const p of [a.near,a.far]){
 assert.equal(createHash('sha256').update(read('authoring/field/Park01/'+p.path)).digest('hex'),p.sha256)
 glbs++
}
console.log('PASS',JSON.stringify({bridge05Version,unchangedGeometryWorld:sha,paths:a.rows.length,disposed:disposeCount,oldFree,glbs}))


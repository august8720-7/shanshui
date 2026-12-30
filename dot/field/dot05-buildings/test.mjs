// Node 24+, project root. No npm install, network, writes or renderer.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
const base=new URL('../../',import.meta.url)
registerHooks({resolve(id,context,next){
 if(['three','fflate','earcut'].includes(id))return {url:new URL('dot/vendor/'+id+'.js',base).href,shortCircuit:true}
 return next(id,context)
}})
const {ShaderMaterial,Texture}=await import('three')
const {decode}=await import('../../src/world.js')
const {monuments}=await import('../../src/districts.js')
const {prepareFocus,focus}=await import('../../src/focus.js')
const {baseVS,baseFS}=await import('../../src/shaders.js')
const {finish05,currentFinish05,stoneSites}=await import('./index.js')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const read=rel=>readFileSync(new URL(rel,base))
const lake=read('public/lake.bin')
const w=decode(lake)
prepareFocus(w)
const {materialTypes}=await import('../../src/renderer.js')
const keys=[...Object.keys(materialTypes),'plaque']
const shared={grainTex:{value:new Texture()},night:{value:0}}
const mats=Object.fromEntries(keys.map(k=>[k,new ShaderMaterial({name:k,vertexShader:baseVS,fragmentShader:baseFS,uniforms:shared})]))
let sharedDisposals=0
for(const m of Object.values(mats))m.addEventListener('dispose',()=>sharedDisposals++)
shared.grainTex.value.addEventListener('dispose',()=>sharedDisposals++)
const foyer=focus(w,mats,true)
const root=monuments(w,mats)
const groups=root.children.length
const sample=group=>{
 const hash=createHash('sha256')
 group.traverse(o=>{
  if(!o.isMesh||o.userData?.finish05Overlay)return
  hash.update(JSON.stringify([o.name,o.userData,[...o.position.toArray()],o.layers.mask]))
  for(const p of Object.values(o.geometry.attributes))hash.update(p.array)
  hash.update(o.geometry.index.array)
 })
 return hash.digest('hex')
}
const sceneBefore=sample(root),foyerBefore=sample(foyer)
const snapshot=()=>hash(JSON.stringify([w.contacts.size,[...w.obstacles.cells.entries()],w.paths.map(({id,w,f,rise,name,arch,type})=>[id,w,f,rise,name,arch,type]),w.coast,w.rings,w.jetties,w.houses]))
const worldBefore=snapshot()
const a=finish05(w,root,{mats,focus:foyer,ends:process.argv.includes('--fallback-ends')})
assert(a&&a.rows.length>=stoneSites.length*2)
assert.deepEqual(a.skipped,[])
for(const s of stoneSites)assert.deepEqual(a.rows.filter(x=>x.object===s[1]).map(r=>r.key).filter(k=>['slab','marble'].includes(k)).sort(),['marble','slab'])
assert.strictEqual(currentFinish05(root),a)
assert.strictEqual(finish05(w,root),a)
assert.equal(sample(root),sceneBefore)
assert.equal(sample(foyer),foyerBefore)
assert.equal(snapshot(),worldBefore)
const applied=[]
for(const r of [root,foyer])r.traverse(o=>{if(o.isMesh&&o.material.userData.finish05)applied.push(o)})
assert.equal(applied.length,a.rows.filter(r=>!r.geometry).length)
const d=[]
for(const o of applied){
 assert.equal(o.material.uniforms.night,shared.night)
 assert.equal(o.material.uniforms.grainTex,shared.grainTex)
 assert.notEqual(o.material.fragmentShader,baseFS)
 assert.equal(o.material.vertexShader,baseVS)
 assert.equal(o.material.side,mats[o.userData.key].side)
 assert.equal(o.material.polygonOffset,mats[o.userData.key].polygonOffset)
 o.material.addEventListener('dispose',()=>d.push(o))
}
const over=[]
for(const r of [root,foyer])r.traverse(o=>{if(o.isGroup&&o.userData.finish05Overlay)over.push(o)})
const detachedTriangles=over.flatMap(o=>o.children).reduce((n,m)=>n+m.geometry.index.count/3,0)
let geometriesReleased=0
for(const o of over)for(const m of o.children)m.geometry.addEventListener('dispose',()=>geometriesReleased++)
a.setEnabled(false)
assert(over.every(o=>!o.visible))
assert(applied.every(o=>o.material===mats[o.userData.key]))
a.setEnabled(true)
assert(over.every(o=>o.visible))
assert(applied.every(o=>o.material!==mats[o.userData.key]))
const foreign=applied[0],ours=foreign.material,replacement=new ShaderMaterial()
foreign.material=replacement
a.dispose();a.dispose()
assert.equal(foreign.material,replacement)
foreign.material=mats[foreign.userData.key]
assert.equal(d.length,applied.length)
assert.equal(sharedDisposals,0)
assert(over.every(o=>!o.parent))
assert.equal(geometriesReleased,over.flatMap(o=>o.children).length)
assert.equal(currentFinish05(root),undefined)
assert.equal(snapshot(),worldBefore)
assert.equal(sample(root),sceneBefore)
assert.equal(sample(foyer),foyerBefore)
const moved=root.getObjectByName(stoneSites[0][1])
moved.position.x=.005
const skip=finish05(w,root,{roof:false,weathering:false,ends:false,edges:false})
assert(!skip.rows.some(r=>r.object===moved.name))
assert(skip.skipped.some(x=>x.reason==='changed host pivot'))
skip.dispose()
moved.position.x=0
const one=finish05(w,root,{paving:false,roof:false,weathering:false,edges:false,ends:false})
assert(!one.rows.length)
one.dispose()
const reference=JSON.parse(read('authoring/field/Park01/field.json'))
let preserved=0
for(const [id,asset] of Object.entries(reference.assets)){
 for(const r of [asset.near,asset.far]){
  assert.equal(hash(read('authoring/field/Park01/'+r.path)),r.sha256,id)
  preserved++
 }
}
const eaves=a.rows.filter(x=>x.key==='tileEnd'),ends=a.rows.filter(x=>x.key==='threshold')
assert.equal(eaves.length,process.argv.includes('--fallback-ends')?18:0)
assert(ends.some(x=>x.tag==='hu'))
assert(eaves.every(x=>x.minHeight>=2.17&&x.maxOut<.0871))
assert(ends.every(x=>x.maxReach<.425))
const ridges=a.rows.filter(x=>x.key==='ridge')
assert.equal(ridges.length,2);assert(ridges.every(r=>r.snap<.004&&r.maxRise<.79))
const payload={version:a.version,eaves,ends,ridges,detachedTriangles,geometriesReleased,terrainHash:hash(lake),solidGeometry:sceneBefore,world:worldBefore,applied:applied.length,originalGlb:preserved,originalMeshes:groups,ownedDisposal:d.length,sharedDisposals,movedHostSkipped:true}
console.log(JSON.stringify(payload,null,2))


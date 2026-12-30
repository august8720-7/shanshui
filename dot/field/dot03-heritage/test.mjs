// Run directly with Node 24+ from an extracted editable WestLake project.
// No package install, build step, network, browser, filesystem writes or GPU.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const base=new URL('../../',import.meta.url)
registerHooks({resolve(id,context,next){
 if(['three','fflate','earcut'].includes(id))return {url:new URL('dot/vendor/'+id+'.js',base).href,shortCircuit:true}
 return next(id,context)
}})
const T=await import('three')
const {decode}=await import('../../src/world.js')
const {edgeDist}=await import('../../src/math.js')
const {Explorer}=await import('../../src/explore.js')
const {places,itineraries}=await import('../../src/places.js')
const {prepareFocus}=await import('../../src/focus.js')
const {heritage,layers}=await import('./index.js')
const {known}=await import('./hosts.js')
const {plates}=await import('./stone.js')
const read=name=>readFileSync(new URL(name,base))
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const worldBytes=read('public/lake.bin')
const w=decode(worldBytes);prepareFocus(w)
const park=JSON.parse(read('authoring/field/Park01/field.json'))
const list=[...places,...Object.values(park.parts).map(p=>p.place).filter(Boolean)]
const ids=list.map(p=>p.id)
const disabled=Object.fromEntries(ids.map(id=>[id,false]))
assert.equal(ids.length,31)
assert.equal(itineraries.length,7)
assert.deepEqual(layers.map(([key])=>key).sort(),[...ids].sort())
assert.deepEqual(Object.keys(known).sort(),Object.keys(park.assets).sort())
let glbs=0
for(const [id,asset] of Object.entries(park.assets)){
 assert.deepEqual(known[id],[asset.near.sha256,asset.far.sha256])
 for(const v of [asset.near,asset.far]){
  assert.equal(hash(read('authoring/field/Park01/'+v.path)),v.sha256,id)
  glbs++
 }
}
const snapshot=()=>hash(JSON.stringify([
 w.paths.map(({id,w,f,rise,name,arch,type})=>[id,w,f,rise,name,arch,type]),
 w.trees,w.houses,w.coast,w.rings,w.jetties,[...w.obstacles.cells],w.contacts.size
]))
const toHash=root=>{
 const h=createHash('sha256')
 root.traverse(o=>{
  if(!o.isMesh)return
  h.update(o.name)
  h.update(JSON.stringify([o.userData.range,...o.position.toArray()]))
  for(const attr of [o.geometry.index,...Object.values(o.geometry.attributes),o.instanceMatrix])if(attr)h.update(attr.array)
 })
 return h.digest('hex')
}
const before=snapshot()
const mats={}
for(const id of ['beam','plain','marble','lantern','stone','wall','slab','rock','roof'])mats[id]=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:{season:{value:1},night:{value:.12},tex:{value:new T.Texture()}}
})
let foreignDisposals=0
for(const mat of Object.values(mats)){
 mat.addEventListener('dispose',()=>foreignDisposals++)
 mat.uniforms.tex.value.addEventListener('dispose',()=>foreignDisposals++)
}
const placeState=()=>list.map(({x,z})=>[w.walkable(x,z),w.floor(x,z),w.navigable(x,z)])
const initial=placeState()
const entries=new Map(),opts={refined:()=>({entries})}
const start=performance.now(),kit=heritage(w,mats,opts)
const elapsed=performance.now()-start
const scene=new T.Scene();scene.add(kit);scene.updateMatrixWorld(true)
assert.deepEqual(placeState(),initial,'An authored arrival changed')
assert.equal(kit.children.length,31)
assert.deepEqual(kit.userData.unmatched,[])
const controls=[],summary={},materials=new Set(),geometries=new Set(),batches=new Set()
const total={meshes:0,stored:0,expanded:0,bytes:0}
const dynamic={geometry:0,instances:0,material:0,texture:0}
const poses=new T.Matrix4()
for(const part of kit.children){
 const key=part.userData.detailId
 const site=list.find(p=>p.id===key)
 const at=new T.Vector3(site.x,1.12,site.z)
 const row={stored:0,expanded:0,bytes:0,meshes:0,nearestBounds:Infinity}
 part.traverse(o=>{
  if(o.userData.fitTo)controls.push(o)
  if(!o.isMesh)return
  const g=o.geometry,m=o.material,p=g.attributes.position
  assert.ok(!geometries.has(g))
  geometries.add(g)
  g.addEventListener('dispose',()=>dynamic.geometry++)
  materials.add(m)
  row.meshes++
  assert.ok(o.userData.range>=30&&o.userData.range<=650,key+' / LOD')
  assert.ok(g.index.count>0&&g.index.count%3===0)
  assert.ok(g.index.array.every(i=>i>=0&&i<p.count),key+' / triangles')
  assert.ok(g.boundingSphere.radius>.001)
  assert.ok(o.position.toArray().every(Number.isFinite))
  row.stored+=g.index.count/3;row.expanded+=g.index.count/3*(o.count||1)
  row.bytes+=g.index.array.byteLength
  for(const attr of Object.values(g.attributes)){
   assert.ok(attr.array.every(Number.isFinite),key+' / nonfinite')
   assert.equal(attr.count,p.count)
   row.bytes+=attr.array.byteLength
  }
  if(o.isInstancedMesh){
   batches.add(o)
   o.addEventListener('dispose',()=>dynamic.instances++)
   row.bytes+=o.instanceMatrix.array.byteLength
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,poses)
    assert.ok(poses.elements.every(Number.isFinite))
    assert.ok(Math.abs(poses.determinant()-1)<.0001,key+' / non-rigid transform')
   }
  }
  const bounds=new T.Box3().setFromObject(o)
  row.nearestBounds=Math.min(row.nearestBounds,bounds.distanceToPoint(at))
  assert.ok(bounds.min.x>-2780&&bounds.max.x<2010&&bounds.min.z>-2310&&bounds.max.z<2190,key+' / outside West Lake')
  assert.ok(bounds.min.y>-6&&bounds.max.y<380,key+' / elevation')
  if(o.userData.key==='heritageContact'){
   assert.equal(o.layers.mask&2,0)
   assert.equal(o.renderOrder,4)
   assert.equal(m.depthWrite,false)
   assert.equal(m.uniforms.night,mats.plain.uniforms.night)
  }
 })
 for(const name of Object.keys(total))total[name]+=row[name]
 assert.ok(row.stored>150,key+' / empty')
 assert.ok(row.nearestBounds<100,key+' / misplaced')
 summary[key]=row
}
assert.ok(total.stored<620000&&total.expanded<1600000&&total.bytes<55*1024*1024,'Review geometry budget')
const owned=[...materials].filter(m=>!Object.values(mats).includes(m))
assert.equal(owned.length,2)
for(const m of owned)m.addEventListener('dispose',()=>dynamic.material++)
const stone=owned.find(mat=>mat.uniforms.relief)
assert.ok(stone&&stone.uniforms.season===mats.marble.uniforms.season)
const atlas=plates(),stoneHashes={}
for(const [key,data] of [['tex',atlas.kiln],['relief',atlas.relief]]){
 const tex=stone.uniforms[key].value
 tex.addEventListener('dispose',()=>dynamic.texture++)
 assert.equal(tex.image.width,atlas.width);assert.equal(tex.image.height,atlas.height)
 stoneHashes[key]=hash(tex.image.data)
 assert.equal(stoneHashes[key],hash(data))
}
const {certifyEditor,examine}=await import('./test-editor.mjs')
const detail=examine(kit)
const geoHash=toHash(kit)
const depth=process.argv.includes('--depth')?(await import('./test-projection.mjs')).checkProjection(w,kit):undefined
const staticFaces=process.argv.includes('--details')?(await import('./test-static.mjs')).auditStatic(kit):undefined
if(staticFaces)assert.equal(staticFaces.expanded,total.expanded)
const guarded=[...new Set(controls.map(g=>g.userData.fitTo))].sort()
assert.deepEqual(guarded,Object.keys(known).sort())
for(const part of controls){
 const id=part.userData.fitTo
 assert.equal(part.visible,!id.startsWith('field-'))
 entries.set(id,{active:{sha256:'unknown-replacement'}})
 assert.equal(part.visible,false,id+' / new artist mesh has priority')
 for(const sha256 of known[id]){
  entries.set(id,{active:{sha256}})
  assert.equal(part.visible,true)
  part.visible=false; assert.equal(part.visible,false);part.visible=true
 }
 entries.delete(id)
}
// Obstacle clearance, ownership, and hot-replacement behaviour.
const detailObstacles=()=>new Set([...w.obstacles.cells.values()].flat().filter(a=>a.kind==='dot03-heritage'))
const proxies=kit.userData.heritageProxies
const count=proxies.reduce((acc,p)=>{acc[p.id]=(acc[p.id]??0)+1;return acc},{})
assert.deepEqual(count,{lotus:7,willow:6,ruan:40})
const originals=detailObstacles()
assert.equal(originals.size,proxies.length)
const clearance={site:Infinity,pavement:Infinity,bank:Infinity,obstacle:Infinity}
for(const {x,z,r,id} of proxies){
 assert.equal(w.collision(x,z,false,.01)?.id,id)
 assert.equal(w.walkable(x,z),false)
 assert.ok(!w.lake(x,z)&&!w.building(x,z)&&!w.building(x,z,true))
 for(const p of list)clearance.site=Math.min(clearance.site,Math.hypot(x-p.x,z-p.z)-r)
 for(const e of w.pathIndex.at(x,z))clearance.pavement=Math.min(clearance.pavement,edgeDist(e,x,z)-e.path.w/2-r)
 for(const obj of w.obstacles.at(x,z)){
  if(obj.removed||originals.has(obj))continue
  clearance.obstacle=Math.min(clearance.obstacle,Math.hypot(x-obj.x,z-obj.z)-r-obj.r)
 }
 clearance.bank=Math.min(clearance.bank,w.bankDist(x,z)-r)
}
assert.ok(clearance.pavement>.58&&clearance.site>1.5&&clearance.bank>.31&&clearance.obstacle>.167)
const fallback=new T.MeshBasicMaterial(),actors=new Proxy({},{get:()=>fallback})
const ex=new Explorer(w,{scene:new T.Scene(),camera:new T.PerspectiveCamera(),mats:actors,classicPlayer:true})
assert.equal(Object.keys(ex.trips).length,7)
const routes={}
for(const r of Object.values(ex.trips)){
 const n=Math.ceil(r.length/.25)
 let gap=Infinity
 for(let i=0;i<=n;i++){
  const p=r.at(r.length*i/n)
  for(const b of proxies)gap=Math.min(gap,Math.hypot(p.x-b.x,p.z-b.z)-b.r)
 }
 routes[r.id]={samples:n+1,nearest:gap}
 assert.ok(gap>(r.mode==='boat'?1.65:.22)+.25,r.id+' / tour clearance')
}
const {certifySweep}=await import('./test-clearance.mjs')
const swept=certifySweep(w,kit,ex,list)
assert.equal(swept.triangles,total.expanded)
const arch=(await import('./test-vaults.mjs')).certifyArches(w,kit,mats,disabled)
const cedar=(await import('./test-cedar.mjs')).certifyCedar(w,mats,disabled)
const flourishes=(await import('./test-flourishes.mjs')).certifyFlourishes(w,kit,mats,disabled)
const faces=process.argv.includes('--faces')?
 (await import('./test-fit.mjs')).certifyFaces(kit,park,read):null
const after=snapshot()
const clone=heritage(w,mats,{...opts,plates:false})
assert.equal(snapshot(),after)
assert.deepEqual(detailObstacles(),originals)
assert.deepEqual(clone.userData.heritageProxies,proxies)
assert.equal(toHash(clone),geoHash)
clone.traverse(o=>{if(['heritageTrim','heritageSlab'].includes(o.userData.key))assert.equal(o.material,mats.marble)})
kit.userData.disposeHeritage()
kit.userData.disposeHeritage()
assert.deepEqual(dynamic,{geometry:geometries.size,instances:batches.size,material:2,texture:2})
assert.equal(kit.parent,null)
assert.deepEqual(detailObstacles(),originals)
assert.equal(snapshot(),after)
for(const {x,z,id} of proxies)assert.equal(w.collision(x,z,false,.01)?.id,id)
clone.userData.disposeHeritage();clone.userData.disposeHeritage()
assert.equal(snapshot(),before)
assert.equal(detailObstacles().size,0)
const empty=heritage(w,mats,disabled)
assert.equal(empty.children.length,0)
empty.userData.disposeHeritage()
const solo=heritage(w,mats,{...disabled,lotus:true,willow:true,ruan:true,plates:false,collisions:false})
assert.ok(solo.children.every(p=>p.children.length>0))
assert.equal(solo.userData.heritageProxies.length,0)
assert.equal(snapshot(),before)
solo.userData.disposeHeritage()
// A custom artist component is not tied to the original asset hash.
const one=m=>m.solid.tri([0,0,0],[1,0,0],[0,0,1],0xe0d0a0)
const override=heritage(w,mats,{...disabled,stele:(_,m)=>one(m),su:true,plates:false,
 fittings:{'su-suolan':false,'su-yingbo':one},refined:()=>({entries})})
let replaced=0
override.traverse(o=>{
 assert.ok(!o.userData.fitTo?.match(/^su-(stele|suolan|yingbo)$/))
 if(o.isMesh&&o.geometry.index.count===3)replaced++
})
assert.equal(replaced,2)
override.userData.disposeHeritage()
assert.equal(foreignDisposals,0)
assert.equal(snapshot(),before)
const {certifyRoads}=await import('./test-roads.mjs')
const roads=certifyRoads(w,list)
const roadFit=process.argv.includes('--road-fit')?(await import('./test-road-fit.mjs')).certifyRoadFit(w):undefined
assert.equal(snapshot(),before)
const editor=certifyEditor(w,mats,disabled,snapshot)
assert.equal(foreignDisposals,0)
assert.equal(snapshot(),before)
const furniture=process.argv.includes('--furniture')?
 (await import('./test-furniture.mjs')).certifyFurniture(worldBytes):null
const report={pass:true,depth,staticFaces,arch,cedar,flourishes,furniture,faces,swept,roads,roadFit,editor,detail,park:park.tag,sourceWorld:hash(worldBytes),glbs,sites:list.length,guarded,
 geometry:geoHash,stoneHashes,total,proxies:count,clearance,routes,dynamic,buildMS:Math.round(elapsed)}
if(process.argv.includes('--details'))report.layers=summary
console.log(JSON.stringify(report,null,2))

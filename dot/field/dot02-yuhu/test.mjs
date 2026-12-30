import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const base=new URL('../../',import.meta.url)
registerHooks({resolve(id,context,next){
 if(['three','fflate','earcut'].includes(id))return {url:new URL('dot/vendor/'+id+'.js',base).href,shortCircuit:true}
 return next(id,context)
}})
const {decode}=await import('../../src/world.js')
const {prepareFocus}=await import('../../src/focus.js')
const {MeshBasicMaterial}=await import('three')
const {dot02Yuhu}=await import('./index.js')
const w=decode(readFileSync(new URL('public/lake.bin',base)))
prepareFocus(w)
const keys=['plain','slab','beam','leaves','petals','blades','foliage','rock','lantern']
const mats=Object.fromEntries(keys.map(k=>[k,new MeshBasicMaterial()]))
mats.plain.uniforms={night:{value:0},season:{value:0}}
const digest=buf=>createHash('sha256').update(buf).digest('hex')
const before=()=>digest(JSON.stringify([
 w.paths.map(({id,f,w,rise,type})=>[id,f,w,rise,type]),w.trees,w.coast,
 [...w.obstacles.cells.entries()],w.contacts.size
]))
const common=before()
const kit=dot02Yuhu(w,mats),names=['gate','garden','bank','gallery']
assert.deepEqual(kit.children.map(c=>c.userData.detailId),names)
assert.equal(dot02Yuhu(w,mats,Object.fromEntries(names.map(k=>[k,false]))).children.length,0)
const unique=dot02Yuhu(w,mats,{gate:(w,m)=>m.solid.tri([0,0,0],[1,0,0],[0,0,1],0xe0d0a0),garden:false,bank:false,gallery:false})
assert.equal(unique.children[0].children[0].geometry.index.count,3)
const geometryHash=group=>{
 const h=createHash('sha256')
 group.traverse(o=>{
  if(!o.geometry)return
  for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)])h.update(a.array)
 })
 return h.digest('hex')
}
const hashed=geometryHash(kit)
assert.equal(hashed,geometryHash(dot02Yuhu(w,mats)))
const climate=[]
kit.traverse(o=>{if(o.userData.dot02Summer)climate.push(o)})
assert.ok(climate.length>0)
for(const value of [0,1,2,3,0]){
 mats.plain.uniforms.season.value=value
 assert.ok(climate.every(group=>group.visible===(value===0)))
}
let triangles=0,draws=0,lowestLamp=100,highPavement=0
const collisions={}
for(const parent of kit.children){
 const id=parent.userData.detailId
 let count=0,n=0
 parent.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,p=g.attributes.position
  const key=o.userData.key
  count+=g.index.count/3
  n++
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  assert.ok(g.index.array.every(i=>i>=0&&i<p.count))
  assert.ok(g.boundingSphere.radius>0)
  assert.ok(o.userData.range>=100)
  if(key==='dot02Contact'){
   assert.equal(o.material.depthWrite,false)
   assert.equal(o.layers.mask&2,0)
  }
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   assert.ok(x>-1135&&x< -925&&z>1707&&z<1885&&y>-.45&&y<12)
   if(key==='dot02Contact')continue
   const relief=y-w.ground(x,z)
   if(id==='gate'&&key==='slab')highPavement=Math.max(highPavement,relief-.06)
   if(id==='gallery'&&key==='lantern')lowestLamp=Math.min(lowestLamp,y-w.floor(x,z))
   if(relief<.12||relief>5.15)continue
   const axis=w.path(x,z,false,0)
   if(!axis||axis.p.type===1||axis.r<axis.p.w/2-(axis.p.type===5?.99:.64))continue
   const d=y-w.floor(x,z)
   if(d>.095&&d<1.93)collisions[id+' '+key]=(collisions[id+' '+key]||0)+1
  }
 })
 draws+=n;triangles+=count
 console.log(id,count,'triangles',n,'merged meshes')
}
assert.ok(highPavement>.009&&highPavement<.012,'pavement must conform to DEM')
assert.ok(lowestLamp>2.08,'lamp body overhead')
assert.deepEqual(collisions,{})
assert.ok(triangles<128000&&draws<=60)
assert.equal(before(),common)
let disposed=0,freed=0
for(const m of Object.values(mats))m.addEventListener('dispose',()=>freed++)
kit.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++))
kit.userData.disposeDot02()
assert.equal(disposed,draws)
assert.equal(freed,0)
console.log('PASS: deterministic meshes, replace/disable/dispose, floor and centerline clearances, seasons, unchanged paths/trees/coast/obstacles')
console.log(JSON.stringify({triangles,draws,highestAddedPavingMm:+(highPavement*1000).toFixed(2),lampBodyClearanceM:+lowestLamp.toFixed(2),geometrySHA256:hashed}))


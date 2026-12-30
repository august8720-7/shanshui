// Synthetic regression for static collision slices; not a real navigation claim.
import {staticSurface} from '../source/h-collision-index.mjs'
import {lookClearance,stagedWalk,choiceNear} from '../source/h-locomotion.mjs'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const T=await import(new URL('../../dot/node_modules/three/build/three.module.js',import.meta.url))
const out=resolve(import.meta.dirname,'../.build/collision-h.json'),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
const box=new T.Mesh(new T.BoxGeometry(11,7.0,.08,45,35,2),mat)
box.position.set(8630,336,-608)
box.rotation.set(.15,.46,.06);box.updateMatrixWorld(true)
const surface=staticSurface(T,box)
assert(surface&&surface.triangleCount>3000)
let seed=914876242
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const R=[]
for(let j=0;j<7500;j++){
 const ray=new T.Ray(new T.Vector3(8623+rand()*14,329+rand()*14,-616+rand()*16),new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize())
 const length=.08+rand()*30
 R.push({ray,length})
}
const rc=new T.Raycaster()
let t=performance.now()
const original=R.map(({ray,length})=>{rc.ray.copy(ray);rc.near=.001;rc.far=length;return !!rc.intersectObject(box,false).length})
const bruteMs=performance.now()-t
t=performance.now()
const accelerated=R.map(q=>surface.crosses(q.ray,q.length))
const indexMs=performance.now()-t
let same=0,hits=0
for(let i=0;i<R.length;i++){if(original[i])hits++;if(original[i]===accelerated[i])same++}
assert.equal(same,R.length)
// Validate the actual contact as well as the yes/no occlusion query. Reject
// a subset of front faces to force a search beyond the closest triangle.
const point=new T.Vector3(),nearestCases={tested:0,hits:0,behind:0,maxDelta:0}
const accept=(a,b,c)=>(a+b+c)%5!==0
for(const {ray,length} of R){
  rc.ray.copy(ray);rc.near=0;rc.far=length
  const all=rc.intersectObject(box,false)
  const expected=all.find(({face:f})=>accept(f.a,f.b,f.c))
  const found=surface.nearest(ray,length,accept,point)
  assert.equal(found,!!expected)
  nearestCases.tested++
  if(!found)continue
  if(all[0]!==expected)nearestCases.behind++
  nearestCases.hits++
  const delta=point.distanceTo(expected.point)
  assert(delta<1e-7,'contact position diverged by '+delta)
  nearestCases.maxDelta=Math.max(nearestCases.maxDelta,delta)
}
assert(nearestCases.behind>0)
console.log('Nearest filtered contact',nearestCases)
const scale=x=>Math.round(x*1000)/1000
// Stress the dense window/rail case with more triangles than the old cap.
// Include rotated, non-uniform scale, back faces, partial draws and glass.
const largeCases=[]
const heavy=new T.BoxGeometry(12,9,3,200,135,3)
const mats=heavy.groups.map((g,n)=>new T.MeshBasicMaterial({
  side:T.DoubleSide,transparent:n===4,opacity:n===4?.71:1,visible:n!==3
}))
const facade=new T.Mesh(heavy,mats)
facade.position.set(-2265.8,1351.2,564.9);facade.rotation.set(.15,.62,.21)
facade.scale.set(1.2,.9,1.1);facade.updateMatrixWorld(true)
for(const variant of ['grouped','opaque','drawRange','nonindexed']){
  if(variant==='opaque'){mats[4].opacity=.75;mats[3].visible=true}
  if(variant==='drawRange')heavy.setDrawRange(1500,heavy.index.count-2100)
  if(variant==='nonindexed'){
    facade.geometry=heavy.toNonIndexed()
    facade.position.x+=.4;facade.updateMatrixWorld(true)
  }
  const begin=performance.now(),acc=staticSurface(T,facade)
  const buildMs=scale(performance.now()-begin)
  assert.ok(acc);assert.equal(staticSurface(T,facade),acc)
  if(variant==='opaque')assert.ok(acc.triangleCount>109272)
  let hits=0,bruteMs=0,indexMs=0
  const trials=240
  for(let n=0;n<trials;n++){
    const start=facade.position.clone().add(new T.Vector3(rand()*24-12,rand()*23-11,rand()*26-13))
    const target=facade.position.clone().add(new T.Vector3(rand()*11-5,rand()*6-3,rand()*2-1))
    rc.set(start,target.sub(start).normalize());rc.near=.001;rc.far=rand()*30
    const time=performance.now()
    const ok=rc.intersectObject(facade,false).some(hit=>{
      const m=mats[hit.face.materialIndex]
      return m.visible&&(!m.transparent||m.opacity>.73)
    })
    const t1=performance.now()
    const match=acc.crosses(rc.ray,rc.far)
    const t2=performance.now()
    if(ok)hits++
    bruteMs+=t1-time;indexMs+=t2-t1
    assert.equal(match,ok,variant+' probe '+n)
  }
  largeCases.push({variant,triangles:acc.triangleCount,trials,hits,buildMs,typedBytes:acc.bytes,
    bruteMs:scale(bruteMs),indexMs:scale(indexMs)})
}
console.log('Large meshes',largeCases)
const sites={sights:new T.Group(),hotels:new T.Group()},cable={group:new T.Group()},height=(x,z)=>0
const wall=new T.Mesh(new T.BoxGeometry(.08,1.65,5,4,6,12),mat)
wall.position.set(.35,.866,0);sites.sights.add(wall)
const clearance=lookClearance({T,height,sites,cable})
const model=(x,z)=>({position:new T.Vector3(x,0,z),rotation:{y:0},visible:true,userData:{pose(){}}})
const actor=model(-1.35,0),far=model(1.35,0),near=model(-2.75,0)
assert.equal(choiceNear({actor,visitors:[far],clear:clearance})??null,null)
assert.ok(choiceNear({actor,visitors:[near],clear:clearance}))
assert.equal(clearance(-.32,0,0),true)
assert.equal(clearance(.058,0,0),false)
const roof=new T.Mesh(new T.BoxGeometry(3.9,.22,3.9,12,2,12),mat)
roof.position.set(10,4,10);sites.sights.add(roof)
const roofClearance=lookClearance({T,height,sites,cable})
assert.equal(roofClearance(10,10,0),false)
assert.equal(roofClearance(14,10,0),true)
const clips=[]
for(const angle of [-.42,-.23,0,.21,.56])for(const step of [.015,.027,.04,.065]){
 const a=model(-1.35,-.52),walk=stagedWalk({actor:a,height,clear:clearance})
 walk.plant({x:a.position.x,z:a.position.z},{extent:6,heading:Math.PI*.5})
 let final=a.position.clone(),frames=0
 for(let t=0;t<1.85;t+=step){
    walk.update(step,{x:Math.cos(angle),z:Math.sin(angle),boost:true})
    final.copy(a.position);frames++
    assert.ok(a.position.x<.044,'torso intersects wall')
    assert.equal(a.position.y,0)
 }
 clips.push({angle,step,frames,x:scale(final.x),z:scale(final.z)})
}
mkdirSync(resolve(out,'..'),{recursive:true})
writeFileSync(out,JSON.stringify({scope:'synthetic collision and exact ray comparison; not mountain observations',rays:R.length,impactHits:hits,match:same,nearestCases,triangles:surface.triangleCount,indexMs:scale(indexMs),bruteMs:scale(bruteMs),largeCases,bodyTests:clips,thinWall:{across:false,sameSide:true},roof:{under:false,outside:true}},null,2)+'\n')
console.log('Surface rays',same+'/'+R.length,'hits',hits,'collision movements',clips.length,'brute',scale(bruteMs),'ms,index',scale(indexMs),'ms')


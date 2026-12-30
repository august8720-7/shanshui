// CPU-only validation: run through test.mjs, never as part of the scene.
import assert from 'node:assert/strict'
import * as T from 'three'
import {baseVS,baseFS} from '../../src/shaders.js'
import {heritage,replaceHeritage} from './index.js'
import {insertProxies} from './kit.js'
import {checkPins,pins} from './anchors.js'
import {finish} from './finish.js'
import {secondaryIds} from './secondary.js'
import {pavilions} from '../../src/architecture.js'

function countBytes(g){
 return [g.index,...Object.values(g.attributes)].reduce((total,a)=>total+a.array.byteLength,0)
}
function isDegenerate(pos,idx,j){
 const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3
 const u=pos[b]-pos[a],v=pos[b+1]-pos[a+1],t=pos[b+2]-pos[a+2]
 const U=pos[c]-pos[a],V=pos[c+1]-pos[a+1],T=pos[c+2]-pos[a+2]
 return (v*T-t*V)**2+(t*U-u*T)**2+(u*V-v*U)**2<=1e-24
}
function assertParity(a,b,entry){
 const sa=a.index.array,sb=b.index.array
 const attr=(g,k)=>g.attributes[k].array
 const pos=attr(a,'position'),normal=attr(a,'normal'),col=attr(a,'color'),UV=attr(a,'uv')
 const P=attr(b,'position'),N=attr(b,'normal'),C=attr(b,'color'),U=attr(b,'uv')
 const dose=N instanceof Int16Array?32767:1,pixel=U instanceof Uint16Array?65535:1
 let f=0
 for(let i=0;i<sa.length;i+=3){
  if(isDegenerate(pos,sa,i)){entry.removed++;continue}
  for(let j=0;j<3;j++){
   const u=sa[i+j],v=sb[f++]
   for(let k=0;k<3;k++){
    if(pos[u*3+k]!==P[v*3+k])throw Error('Position drift')
    if(col[u*3+k]!==C[v*3+k])throw Error('Pigment index drift')
    entry.normal=Math.max(entry.normal,Math.abs(normal[3*u+k]-N[3*v+k]/dose))
   }
   for(let k=0;k<2;k++)entry.uv=Math.max(entry.uv,Math.abs(UV[2*u+k]-U[2*v+k]/pixel))
  }
 }
 assert.equal(f,sb.length)
 entry.bytesBefore+=countBytes(a);entry.bytesAfter+=countBytes(b)
 entry.triangles+=f/3
}
function pieces(root){
 const arr=[]
 root.traverse(o=>{if(o.isMesh)arr.push(o)})
 return arr
}
export function examine(kit){
 const found=new Set()
 kit.traverse(o=>{
  if(o.isGroup&&o.name.includes(' / side:'))found.add(o.name.split(' / side:').pop())
 })
 assert.deepEqual([...found].sort(),[...secondaryIds].sort())
 const report={}
 for(const part of kit.children){
  const payload=pieces(part).filter(m=>m.geometry.userData.heritageCuts?.length)
  if(!payload.length)continue
  const entry={batches:payload.length,bands:0,near:0,at150m:0,at260m:0}
  for(const obj of payload){
   const g=obj.geometry,n=g.index.count
   const sphere=g.boundingSphere.clone().applyMatrix4(obj.matrixWorld)
   const spans=g.userData.heritageCuts
   entry.bands+=spans.length
   function at(d){
    const p=sphere.center.clone();p.x+=sphere.radius+d
    obj.onBeforeRender(null,null,{position:p})
    const size=g.drawRange.count
    obj.onAfterRender()
    assert.equal(g.drawRange.count,n)
    assert.ok(size%3===0&&size<=n)
    return size
   }
   let limit=Infinity
   for(const row of spans){
    assert.ok(row.distance<limit)
    assert.equal(at(row.distance+.001),row.offset)
    assert.ok(at(row.distance-.001)>row.offset)
    limit=row.distance
   }
   const k=obj.count||1
   assert.equal(at(0),n)
   entry.near+=k*n/3;entry.at150m+=k*at(150)/3;entry.at260m+=k*at(260)/3
  }
  assert.ok(entry.near>entry.at150m&&entry.at150m>=entry.at260m)
  if(['lei','wushan'].includes(part.userData.detailId))assert.ok(entry.at150m>entry.at260m)
  report[part.userData.detailId]=entry
 }
 assert.ok(report.lei&&report.wushan)
 return {secondary:found.size,sourcePavilions:pavilions.length,tiers:report}
}

export function certifyEditor(w,mats,disabled,snapshot){
 const initial=snapshot(),scene=new T.Scene()
 const modified=Object.create(w)
 modified.paths=[...w.paths];modified.coast=[...w.coast];modified.houses=[...w.houses]
 modified.paths[121]={...w.paths[121],w:w.paths[121].w+.105}
 modified.coast[1439]={...w.coast[1439],z:w.coast[1439].z-.5}
 modified.houses[258]={...w.houses[258],h:w.houses[258].h+3}
 assert.deepEqual(checkPins(modified).sort(),['c1439','h258','p121'])
 const safe=heritage(modified,mats,{...disabled,duan:true,fountain:true,island:true,plates:false})
 assert.deepEqual(safe.userData.unmatched.sort(),['c1439','h258','p121'])
 const bridge=safe.children.find(p=>p.userData.detailId==='duan')
 assert.ok(!pieces(bridge).some(o=>o.userData.key==='heritageSlab'))
 safe.userData.disposeHeritage()
 // Tempering and weather uniforms must remain shared between quality swaps.
 const shader=new T.ShaderMaterial({vertexShader:baseVS,fragmentShader:baseFS,
   uniforms:{night:{value:0},grainTex:{value:new T.Texture()}}})
 const patina=finish(shader,{}),matte=finish(shader,{lustre:false})
 assert.equal(finish(shader,{finish:false}),null)
 assert.ok(patina?.fragmentShader.includes('float copper=xhCraft.x'))
 assert.ok(matte?.fragmentShader.includes('xhCraft')&&!matte.fragmentShader.includes('float copper=xhCraft.x'))
 assert.equal(patina.uniforms.night,shader.uniforms.night)
 assert.equal(patina.uniforms.grainTex,shader.uniforms.grainTex)
 assert.equal(shader.fragmentShader,baseFS)
 patina.dispose();matte.dispose()
 // Invalid artist geometry and invalid blocking radii must leave the last
 // attached study exactly as it was, not a detached no-longer-pickable group.
 const old=heritage(w,mats,{...disabled,willow:true,plates:false})
 old.visible=false;scene.add(old)
 const hash=snapshot()
 assert.throws(()=>replaceHeritage(new T.Group(),w,mats,disabled))
 assert.throws(()=>replaceHeritage(old,w,mats,{...disabled,willow:true,ruan(){throw Error('bad artist pass')}}),/bad artist pass/)
 assert.throws(()=>replaceHeritage(old,w,mats,{...disabled,willow:(_,m,place)=>place(1,5,Infinity)}),RangeError)
 assert.equal(scene.children[0],old);assert.equal(snapshot(),hash)
 const next=replaceHeritage(old,w,mats,{...disabled,willow:true,plates:false})
 assert.equal(scene.children[0],next);assert.equal(next.visible,false)
 assert.equal(snapshot(),hash)
 old.userData.disposeHeritage();next.userData.disposeHeritage()
 assert.equal(snapshot(),initial);assert.equal(scene.children.length,0)
 // This injected fault fires after the spatial index has accepted two rows.
 const index=new w.obstacles.constructor(w.obstacles.size),put=index.put.bind(index)
 let calls=0
 index.put=(...args)=>{put(...args);if(++calls===2)throw Error('injected failure')}
 const stage={obstacles:index},list=[{id:'a',x:-20,z:3,r:3},{id:'b',x:40,z:4,r:1}]
 assert.throws(()=>insertProxies(stage,list),/injected failure/)
 assert.equal(index.cells.size,0)
 const release=insertProxies(stage,list)
 assert.ok(index.cells.size>0)
 release();release();assert.equal(index.cells.size,0)
 // Compression must retain all nondegenerate faces and every position and
 // painted seam, within the signed-normal and normalized-UV rounding limit.
 const entry={triangles:0,normal:0,uv:0,removed:0,bytesBefore:0,bytesAfter:0}
 const subset={...disabled,lei:true,wushan:true,stele:true,wuzhuang:true,'field-gate':true,
   plates:false,collisions:false}
 const packed=heritage(w,mats,subset)
 const raw=heritage(w,mats,{...subset,compact:false})
 const after=pieces(packed),before=pieces(raw)
 assert.equal(after.length,before.length)
 for(let i=0;i<before.length;i++){
  assert.equal(after[i].name,before[i].name)
  assertParity(before[i].geometry,after[i].geometry,entry)
 }
 assert.ok(entry.normal<=.5/32767+.00000001&&entry.uv<=.5/65535+.00000001)
 assert.ok(entry.bytesAfter<entry.bytesBefore)
 packed.userData.disposeHeritage();raw.userData.disposeHeritage()
 const manual=heritage(w,{...mats,plain:shader},{...disabled,stele:(_,m)=>m.solid.box(0,0,0,1,1,1,0xbb8844)})
 const own=pieces(manual)[0]
 assert.equal(own.material,shader)
 assert.ok(own.geometry.attributes.normal.array instanceof Float32Array)
 manual.userData.disposeHeritage();shader.uniforms.grainTex.value.dispose();shader.dispose()
 assert.equal(snapshot(),initial)
 return {packing:entry,anchors:Object.values(pins).flat().length,rollback:true,changedSources:3,isolatedMaterials:true}
}

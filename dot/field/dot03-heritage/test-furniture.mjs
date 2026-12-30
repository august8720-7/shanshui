// Live browser geometry inspection. Read vertex colours and transformed
// positions from native meshes. Check each added fitting separately after
// baking and GPU instancing, not just its placement metadata.
// A light requires its emitter's true north pole; a seat requires all eight
// of the original 12 mm-radius metal bolt rings. No rendering mutation.
export function inspectFurniture(scene){
 const work=scene.getObjectByName('湖上造物 · Dot03')
 if(!work)throw Error('Native fittings not enabled')
 const fixtures=[]
 work.traverse(o=>{if(o.userData.heritageAnchors)fixtures.push({
  key:o.userData.fittingId,...o.userData.heritageAnchors
 })})
 // A tiny auxiliary index of actual accessory vertices, transformed
 // through the same packed positions as the renderer. Do not require a
 // global THREE, so this function also works in a live WebGL smoke test.
 const pins=new Map(),crowns=new Map()
 const sprites=new Map(),screws=new Map(),key=(x,z)=>Math.floor(x)*8192+Math.floor(z)
 const append=(dst,x,y,z)=>{
  const k=key(x,z)
  if(!dst.has(k))dst.set(k,[])
  dst.get(k).push({x,y,z})
 }
 let trimmed=0
 work.traverse(group=>{
  if(!group.userData.heritageAnchors)return
  group.traverse(o=>{
   if(!o.isMesh)return
   trimmed++
   const g=o.geometry.attributes,P=g.position.array,C=g.color.array
   const I=o.instanceMatrix?.array,W=o.matrixWorld.elements
   for(let i=0;i<C.length;i+=3){
    const key=C[i]*65536+256*C[i+1]+C[i+2]
    if(![0x815230,0x75603d,0x746948,0x795b37].includes(key))continue
    const p=P[i],q=P[i+1],r=P[i+2]
    for(let k=0;k<(I?o.count:1);k++){
     const a=16*k
     const x=I?I[a]*p+I[a+4]*q+I[a+8]*r+I[a+12]:p
     const y=I?I[a+1]*p+I[a+5]*q+I[a+9]*r+I[a+13]:q
     const z=I?I[a+2]*p+I[a+6]*q+I[a+10]*r+I[a+14]:r
     append(key===0x815230?pins:crowns,
      W[0]*x+W[4]*y+W[8]*z+W[12],W[1]*x+W[5]*y+W[9]*z+W[13],W[2]*x+W[6]*y+W[10]*z+W[14])
    }
   }
  })
 })
 let sources=0,vertexCount=0
 for(let root of scene.children){
  if(root===work)continue
  root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!['plain','lantern'].includes(o.userData.key))return
   const attr=o.geometry.attributes
   if(!attr.color||!attr.position||attr.color.itemSize!==3||attr.position.itemSize!==3)return
   if(attr.color.isInterleavedBufferAttribute||attr.position.isInterleavedBufferAttribute)return
   const p=attr.position.array,c=attr.color.array
   if(!(c instanceof Uint8Array))return
   const t=o.matrixWorld.elements
   sources++;vertexCount+=p.length/3
   for(let i=0;i<c.length;i+=3){
    if(c[i]!==255&&c[i]!==105)continue
    const code=c[i]*65536+256*c[i+1]+c[i+2]
    if(code!==0xffedbb&&code!==0x695746)continue
    const a=p[i],b=p[i+1],d=p[i+2]
    append(code===0xffedbb?sprites:screws,
     t[0]*a+t[4]*b+t[8]*d+t[12],t[1]*a+t[5]*b+t[9]*d+t[13],t[2]*a+t[6]*b+t[10]*d+t[14])
   }
  })
 }
 function nearby(dst,x,y,z,r){
  let deviation=Infinity
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const points=dst.get(key(x+i,z+j))
   if(!points)continue
   for(const p of points){
    const a=Math.abs(p.y-y),b=Math.abs(Math.hypot(p.x-x,p.z-z)-r)
    deviation=Math.min(deviation,Math.hypot(a,b))
   }
  }
  return deviation
 }
 const report={sources,vertexCount,trimmed,crowns:0,tips:0,lights:0,seats:0,bolts:0,maximumError:0,misses:[],groups:{}}
 const check=(key,kind,x,y,z,delta)=>{
  if(delta>.0015)report.misses.push({key,kind,x,y,z,delta})
  else report.maximumError=Math.max(report.maximumError,delta)
 }
 for(const {key,lights,seats}of fixtures){
  report.groups[key]={lights:lights.length,seats:seats.length}
  for(const [x,y,z,h]of lights){
   report.lights++
   for(let k=0;k<10;k++){
    const a=k*Math.PI/5
    const X=x-Math.cos(a)*.061,Z=z+Math.sin(a)*.061
    check(key,'crown',X,y+h+.515,Z,nearby(crowns,X,y+h+.515,Z,0))
    report.crowns++
   }
   check(key,'light',x,y,z,nearby(sprites,x,y+h+.474,z,0))
  }
  for(const [x,y,z,a]of seats){
   report.seats++
   for(const side of [-1,1])for(let j=0;j<2;j++)for(const u of [.936,.948]){
    const v=-.263-j*.015+.0265,X=x+side*u*Math.cos(a)-v*Math.sin(a),Z=z+side*u*Math.sin(a)+v*Math.cos(a)
    const Y=y+.681+j*.135-.043
    check(key,'inlay',X,Y,Z,nearby(pins,X,Y,Z,0))
    report.tips++
   }
   for(const u of [-.81,.81])for(let i=0;i<4;i++){
    const v=i*.128-.19,A=x+u*Math.cos(a)-v*Math.sin(a),B=z+u*Math.sin(a)+v*Math.cos(a)
    const delta=nearby(screws,A,y+.493,B,.012)
    check(key,'bolt',A,y+.493,B,delta)
    report.bolts++
   }
  }
 }
 return report
}

import assert from 'node:assert/strict'
import * as T from 'three'
import {decode} from '../../src/world.js'
import {focus,prepareFocus} from '../../src/focus.js'
import {monuments} from '../../src/districts.js'
import {gardens} from '../../src/gardens.js'
import {heritage,layers} from './index.js'

// Exercise the three original host generators, including their own placement
// tests, then read the unmodified emitters and bolt circles from world space.
// A separate world prevents these authors' normal registration mutations
// from leaking into the remaining tests, or into the editor.
export function certifyFurniture(bytes){
 const w=decode(bytes);prepareFocus(w)
 const scene=new T.Scene(),material=new T.MeshBasicMaterial()
 const src=new Proxy({},{get:()=>material})
 scene.add(focus(w,src,true),monuments(w,src),gardens(w,src))
 const off=Object.fromEntries(layers.map(([id])=>[id,false]))
 for(const id of ['yuhu','fountain','lei','bell','peaks','su','bai','chang'])off[id]=true
 const opts={...off,finish:false,plates:false,collisions:false}
 const mats=Object.fromEntries(['plain','beam','marble','stone','wall','slab','rock','roof','lantern'].map(key=>[key,material]))
 const kit=heritage(w,mats,opts)
 scene.add(kit)
 scene.updateMatrixWorld(true)
 const report=inspectFurniture(scene)
 kit.userData.disposeHeritage()
 const bare=heritage(w,mats,{...opts,furniture:false})
 bare.traverse(o=>assert.ok(!o.userData.heritageAnchors))
 bare.userData.disposeHeritage()
 scene.traverse(o=>o.geometry?.dispose())
 scene.clear()
 material.dispose()
 assert.equal(Object.keys(report.groups).length,18)
 assert.equal(report.lights,128)
 assert.equal(report.seats,115)
 assert.equal(report.bolts,920)
 assert.equal(report.crowns,1280)
 assert.equal(report.tips,920)
 assert.deepEqual(report.misses.slice(0,5),[],'See test-furniture.mjs: original lamp/bench positions changed')
 return report
}

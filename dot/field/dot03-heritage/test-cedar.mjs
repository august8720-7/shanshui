// Test both the polygon construction and the optional Cedar shader. Uses
// the plain material shipped by this project, not a remote WebGL service.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {baseVS,baseFS} from '../../src/shaders.js'
import {cedar,cedarUV,cypressMaterial} from './cedar.js'
import {platformPlan,area} from './platform.js'
import {heritage} from './index.js'
import {checkPins} from './anchors.js'

export function certifyCedar(w,mats,disabled){
 const frame=platformPlan(w)
 assert.ok(frame)
 const {field,ring,panels,normals,toWorld}=frame
 const total=area(ring),inside=area(field),cover=panels.reduce((n,row)=>n+row.size,0)
 assert.ok(total>inside&&inside>cover&&cover>inside*.962)
 let clearance=Infinity,centres=0
 const rows=new Map()
 for(const p of panels){
  const {ring:poly,uv,l,h,low,high}=p
  assert.ok(poly.length>=3&&area(poly)>0&&l<h&&low<high)
  assert.ok(!rows.has(low)||rows.get(low)<=l)
  rows.set(low,h)
  let a=0,b=0
  for(const [u,v]of poly){
   for(let i=0;i<ring.length;i++){
    const [x,y]=ring[i],[s,t]=normals[i]
    clearance=Math.min(clearance,s*(u-x)+t*(v-y))
   }
   assert.ok(u>=l-1e-6&&u<=h+1e-6&&v>=low-1e-6&&v<=high+1e-6)
   assert.ok(uv([u,v]).every(k=>k>=0&&k<=1))
   a+=u;b+=v
  }
  const [x,,z]=toWorld(a/poly.length,b/poly.length)
  assert.ok(w.building(x,z,true)?.jetty)
  centres++
 }
 assert.ok(clearance>.164999)
 const bad=Object.create(w)
 bad.jetties=w.jetties.map(f=>f.slice())
 bad.jetties[0][2]+=.002
 assert.equal(platformPlan(bad),null)
 assert.deepEqual(checkPins(bad),['j0'])
 const atlas=cedar(),h=buffer=>createHash('sha256').update(buffer).digest('hex')
 assert.deepEqual([atlas.width,atlas.height],[512,384])
 assert.equal(h(atlas.data),h(cedar().data))
 assert.notEqual(h(atlas.data),h(cedar(539).data))
 assert.ok(cedarUV(7,.91,.1).every(k=>k>=0&&k<=1))
 const parent=new T.ShaderMaterial({vertexShader:baseVS,fragmentShader:baseFS,
  side:T.DoubleSide,uniforms:{...mats.plain.uniforms,grainTex:{value:new T.Texture()}}})
 for(const options of [{finish:false},{plates:false}])assert.equal(cypressMaterial(parent,options).material,parent)
 const matte=cypressMaterial(parent,{lustre:false})
 assert.ok(!matte.material.fragmentShader.includes('ceR=reflect'))
 matte.dispose()
 const optics={...mats,plain:parent}
 const scene=heritage(w,optics,{...disabled,fountain:true,su:true,collisions:false})
 const materials=new Set()
 let count=0
 scene.traverse(o=>{if(o.isMesh&&o.userData.key==='heritageCedar'){
  count++;materials.add(o.material)
 }})
 assert.ok(count>2)
 assert.equal(materials.size,1)
 const [timber]=materials,texture=timber.uniforms.ceSwatch.value
 assert.notEqual(timber,parent)
 assert.ok(timber.fragmentShader.includes('ceR=reflect'))
 assert.equal(timber.uniforms.night,parent.uniforms.night)
 assert.equal(h(texture.image.data),h(atlas.data))
 assert.equal(parent.fragmentShader,baseFS)
 const release={timber:0,texture:0,parent:0}
 for(const [key,obj]of Object.entries({timber,texture,parent}))obj.addEventListener('dispose',()=>release[key]++)
 scene.userData.disposeHeritage();scene.userData.disposeHeritage()
 assert.deepEqual(release,{timber:1,texture:1,parent:0})
 const muted=heritage(w,optics,{...disabled,fountain:true,su:true,collisions:false,wax:false,platform:false})
 muted.traverse(o=>{
  assert.notEqual(o.userData.key,'heritageCedar')
  assert.notEqual(o.userData.fittingId,'quay:0')
 })
 muted.userData.disposeHeritage()
 parent.uniforms.grainTex.value.dispose();parent.dispose()
 return {total,inside,cover,clearance,centres,rows:rows.size,hash:h(atlas.data),batches:count}
}

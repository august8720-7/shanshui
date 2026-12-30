// Called from test.mjs so the inherited vendor hooks are resolved identically
// on Windows, in Node's offline project CLI, and in the staging copy.
import assert from 'node:assert/strict'
import {Vector3,ShaderMaterial,Group} from 'three'
import {deckPoint} from '../../src/landscape.js'
import {baseVS,baseFS} from '../../src/shaders.js'
import {paintedStripe} from './stripe.js'

export function certifyRoads(w,places){
 const root=new Group()
 const eye=new Vector3()
 const native=new ShaderMaterial({uniforms:{lodEye:{value:eye}},vertexShader:baseVS,fragmentShader:baseFS})
 const mats={plain:native}
 assert.equal(paintedStripe(w,mats,deckPoint,false),null)
 assert.equal(paintedStripe(w,mats,undefined),null)
 assert.equal(paintedStripe(w,{plain:{isShaderMaterial:true,fragmentShader:'void main(){}'}},deckPoint),null)
 const paint=paintedStripe(w,mats,deckPoint)
 assert.ok(paint,'Shader was not compatible with the optional line pass')
 let roads=0,length=0,spans=0
 for(const p of w.paths){
  if(p.type!==1||p.w<7.5)continue
  roads++
  for(const e of p.segments){
   const hill=w.ground(e.x,e.z)>1.16||w.ground(e.bx,e.bz)>1.16
   const n=Math.ceil(e.len/(hill?3.45:13))
   length+=e.len
   spans+=n
   for(let i=0;i<n;i++)assert.equal(paint.span(e,e.len*i/n,e.len*(i+1)/n),true)
  }
 }
 const obj=paint.install(root),m=obj.material,g=obj.geometry
 assert.equal(root.children.length,1)
 assert.equal(m.transparent,true);assert.equal(m.forceSinglePass,true)
 assert.equal(m.depthWrite,false)
 assert.ok(!obj.layers.isEnabled(1))
 assert.equal(m.uniforms.lodEye,native.uniforms.lodEye)
 assert.notEqual(m,native)
 assert.throws(()=>paint.install(root))
 assert.throws(()=>paint.span(w.paths[14].segments[0],0,1))
 assert.equal(obj.userData.paint.spans,spans)
 assert.ok(Math.abs(obj.userData.paint.length-length)<1e-5)
 const index=g.index.array,source=index.slice(),pos=g.attributes.position.array
 const step=g.attributes.position.count+1
 assert.ok(Number.isSafeInteger(step**3))
 const signature=(arr,i)=>(arr[i]*step+arr[i+1])*step+arr[i+2]
 const tri=[]
 for(let j=0;j<index.length;j+=3){
  const a=3*source[j],b=3*source[j+1],c=3*source[j+2]
  const x=Math.min(pos[a],pos[b],pos[c])
  const z=Math.min(pos[a+2],pos[b+2],pos[c+2])
  const X=Math.max(pos[a],pos[b],pos[c])
  const Z=Math.max(pos[a+2],pos[b+2],pos[c+2])
  assert.ok(Number.isFinite(x+z+X+Z))
  tri.push({x,z,X,Z,key:signature(source,j)})
 }
 const count=[]
 let eligible=0
 function verify(x,z){
  eye.set(x,0,z);obj.onBeforeRender()
  const n=g.drawRange.count
  assert.equal(n%3,0)
  const active=new Set()
  for(let k=0;k<n;k+=3)active.add(signature(index,k))
  for(const row of tri){
   const dx=Math.max(0,row.x-x,x-row.X),dz=Math.max(0,row.z-z,z-row.Z)
   if(dx*dx+dz*dz>720**2)continue
   eligible++
   assert.ok(active.has(row.key),'A live painted edge was clipped within its shader reach.')
  }
  return n/3
 }
 for(const {x,z} of places)count.push(verify(x,z))
 // Both sides of the 96 m grid tie; an absent camera must never punch holes.
 for(const a of [1,-1])for(const b of [1,-1])for(const d of [-.0001,.0001])verify(1104*a+d,1872*b-d)
 assert.equal(verify(24000,24000),0)
 obj.position.x=1;obj.updateMatrixWorld();obj.onBeforeRender()
 assert.equal(g.drawRange.count,source.length)
 let materials=0,buffers=0,foreign=0
 m.addEventListener('dispose',()=>materials++)
 g.addEventListener('dispose',()=>buffers++)
 native.addEventListener('dispose',()=>foreign++)
 obj.userData.disposePaint();obj.userData.disposePaint()
 assert.equal(materials,1);assert.equal(buffers,1);assert.equal(foreign,0)
 assert.equal(root.children.length,0)
 native.dispose()
 return {roads,spans,length,width:.172,batches:1,fullTriangles:source.length/3,
  liveAt31:{min:Math.min(...count),max:Math.max(...count),mean:Math.round(count.reduce((n,v)=>n+v,0)/count.length)},
  tiles:obj.userData.paint.tiles,eligible}
}

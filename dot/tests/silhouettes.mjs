import assert from 'node:assert/strict'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {frameArrival,portraits} from '../src/dot03-arrivals.js'
const {w,R,ex}=model()
R.scene.updateMatrixWorld(true)
const v=new T.Vector3()
const shots=[.35,.40,390/844,320/568,.62,.68,.73,.81,.835,.86,.885,.9,.92,.98,1.0,1.066,1.2,1.54,1.6,1.778,2.17,2.45]
let probes=0,aim=0
for(const [id,name] of Object.entries({wushan:'城隍阁',bao:'保俶塔',lei:'雷峰塔'})){
 const obj=R.scene.getObjectByName(name)
 const geom=[]
 obj.traverse(m=>{
  if(!m.geometry)return
  const p=m.geometry.attributes.position
  for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(m.matrixWorld);geom.push(v.clone())}
 })
 const worst={x:[0],y:[0]}
 for(const lens of ['tele','ortho']){
  R.camera.aspect=1.6
  ex.goto(id);ex.setFollow(true)
  ex.follow.projection=lens
  frameArrival(ex)
  for(const aspect of shots){
   R.camera.aspect=aspect
   ex.updateCamera(0)
   const c=ex.displayCamera
   const pc=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
   const player=new T.Vector3(ex.p.x,w.floor(ex.p.x,ex.p.z),ex.p.z)
   const ndc=player.clone().project(c)
   assert(Math.abs(ndc.x)<.67&&Math.abs(ndc.y)<.68)
   const point=ndc.clone().unproject(c)
   const d=player.distanceTo(point)
   assert(d<.0001)
   aim=Math.max(aim,d)
   const rect=new T.Box3()
   probes+=geom.length
   for(const q of geom)rect.expandByPoint(v.copy(q).applyMatrix4(pc))
   for(const k of ['x','y']){
    const n=Math.max(Math.abs(rect.min[k]),Math.abs(rect.max[k]))
    if(n>worst[k][0])worst[k]=[n,aspect,lens]
   }
  }
 }
 console.log(id,geom.length,JSON.stringify(worst))
 assert(worst.x[0]<.945&&worst.y[0]<.952,id)
}

console.log('PASS 3 tower silhouettes, 2 lenses ×',shots.length,'aspects, all',probes,'authored vertices, worst unprojection',aim)
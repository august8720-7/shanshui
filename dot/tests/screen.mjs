import {HillGarden} from '../src/dot03-thicket.js'
import {strict as assert} from 'node:assert'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {TreeScreen} from '../src/dot03-screen.js'
import {Groves} from '../src/trees.js'
import {regions} from '../src/dot03-botany.js'
const {w,R}=model()
const groves=new Groves(w,R.mats),scene=new T.Scene()
groves.hills=new HillGarden(w,R.mats)
scene.add(groves.root,groves.hills.root)
let frame=0,tested=0
const before=scene.onBeforeRender=()=>{frame++},after=scene.onAfterRender=()=>{frame--}
const screen=new TreeScreen(scene,groves)
const matrix=new T.Matrix4(),s=new T.Sphere()
for(const [,X,Z] of regions){
 const eye=new T.Vector3(X,w.floor(X,Z)+1.65,Z)
 groves.update(eye,95)
 groves.hills.update(eye,95)
 groves.root.updateMatrixWorld()
 for(let pass=0;pass<4;pass++){
  const c=pass<2?new T.PerspectiveCamera(53,1.6,.15,11800):new T.OrthographicCamera(-22,22,16,-16,.21,370)
  if(pass===2)c.layers.set(1)
  c.position.set(X-13*pass,pass===1?-eye.y:eye.y+12*pass,Z+1.5*pass)
  c.lookAt(X,eye.y,Z-7)
  c.updateMatrixWorld()
  const state=[...groves.root.children,...groves.hills.root.children].map(m=>[m,m.instanceMatrix,m.count,m.visible])
  scene.onBeforeRender(null,scene,c,null)
  assert.equal(frame,1)
  for(const [m,source,count,visible] of state){
   if(!visible||!c.layers.test(m.layers))continue
   let j=0
   for(let i=0;i<count;i++){
    matrix.fromArray(source.array,i*16)
    s.copy(m.geometry.boundingSphere).applyMatrix4(matrix)
    const take=m.visible&&j<m.count&&m.instanceMatrix.getComponent(j,12)===source.getComponent(i,12)&&m.instanceMatrix.getComponent(j,14)===source.getComponent(i,14)
    if(screen.planes.intersectsSphere(s)){assert(take,'culled visible '+m.name);tested++}
    if(take)j++
   }
   assert.equal(m.visible?m.count:0,j)
  }
  scene.onAfterRender(null,scene,c)
  assert.equal(frame,0)
  for(const [m,a,n,v]of state){
   assert.equal(m.instanceMatrix,a);assert.equal(m.count,n);assert.equal(m.visible,v)
  }
 }
}
assert(screen.info.selected<screen.info.instances*.5)
assert(tested>5000)
screen.dispose()
assert.equal(scene.onBeforeRender,before);assert.equal(scene.onAfterRender,after)
console.log('PASS 31 per-pass tree-frustum checks; every visible part preserved',{...screen.info,tested})


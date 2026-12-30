import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {Wildlife} from '../src/wildlife.js'
import {Matrix4,Vector3} from 'three'
const {w,R}=model(),shoal=new Wildlife(w,R).pond
const matrix=new Matrix4(),pos=new Vector3(),eye={x:-602.65,y:4.07,z:1298.15}
let top=-Infinity,count=0,sizes=[]
const capacity=shoal.pools.map(a=>a.instanceMatrix.count)
for(const m of shoal.pools){
 const g=m.xhForms.full,n=g.attributes.position.count
 assert(g.index.array.every(k=>k<n))
 assert(g.attributes.position.array.every(Number.isFinite))
 const triangles=g.index.count/3
 assert(triangles>850&&triangles<3800)
 sizes.push(triangles)
}
for(let t=0;t<20;t++){
 shoal.update(eye,t*.73)
 for(const [idx,m] of shoal.pools.entries()){
  const points=m.geometry.attributes.position
  assert(m.count<=capacity[idx])
  for(let j=0;j<m.count;j++){
   m.getMatrixAt(j,matrix)
   for(let k=0;k<points.count;k+=9){
    pos.fromBufferAttribute(points,k).applyMatrix4(matrix)
    top=Math.max(top,pos.y)
   }
   count++
  }
 }
}
assert(top<-.005)
shoal.update({x:-568,z:1295,y:3},13.5)
for(const m of shoal.pools)assert(m.geometry===m.xhForms.simple)
shoal.update(eye,13.5)
for(const m of shoal.pools)assert(m.geometry===m.xhForms.full)
console.log('PASS koi bodies, fin extents, submerged envelope and near/far switching',{sizes,count,top})


// Read assembled platform vertices; check their masks and heel support
// independently of the authored descriptors and without a WebGL context.
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {model} from '../scripts/studio.mjs'
import {trackLandings,landingMasks,shoeLevel} from '../src/dot03-landings.js'
import {liveMasks} from '../src/dot03-steward.js'
import {Understory} from '../src/gardens.js'
const {w,R}=model(true)
const old=[w.contacts.size,w.paths.length,w.obstacles.cells.size,w.trees.length]
const table=trackLandings(w,R.scene)
const probe=table.all.find(s=>s.label.includes('慕才'))
assert(table.all.length>=24&&probe)
let largest=0,points=0,steps=0,raised=0,under=0,unclaimed=0
const by=[],q=new Vector3(),index=new Map()
for(const d of table.all){
 const {x,y,z,root,cap}=d
 root.updateWorldMatrix(true,true)
 const stone=root.children.filter(m=>m.name==='stone')
 assert.ok(stone.length)
 const mask=landingMasks(w,d)
 assert(mask.includes(d))
 assert(liveMasks(w,d).includes(d))
 assert(!landingMasks(w,{x:x+165,z}).includes(d))
 const pointcloud=[]
 for(const mesh of stone){
  const pos=mesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   q.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
   if(Math.abs(q.y-y)<.00045)pointcloud.push(q.clone())
  }
 }
 for(const p of cap){
  let min=Infinity
  for(const u of pointcloud)min=Math.min(min,u.distanceTo(p))
  largest=Math.max(largest,min)
  assert.ok(min<.00021,root.name+' '+min)
  assert(Math.abs(d.distance(p.x,p.z))<.000001)
  points++
 }
 const orig=w.floor(x,z)
 let high=0,mx=-Infinity
 for(let ix=-32;ix<=32;ix++)for(let iz=-32;iz<=32;iz++){
  const a=x+ix*d.limit/27,b=z+iz*d.limit/27,old=w.floor(a,b),h=shoeLevel(w,a,b,old)
  assert.equal(w.floor(a,b),old)
  if(d.distance(a,b)<=0){
   assert(d.obstacle(a,b,.2))
   if(h>old){
    assert(Math.abs(h-y)<.000001);raised++;high++
    mx=Math.max(mx,h-old)
   }
  }
  assert.ok(h>=old&&h<=old+.222001)
  steps++
 }
 by.push([root.name,high,Math.max(0,mx)])
 assert.equal(shoeLevel(w,x,z,y-.045),y)
 root.visible=false
 assert.equal(shoeLevel(w,x,z,y-.045),y-.045)
 assert(!landingMasks(w,d).includes(d));root.visible=true
 w.contacts.set('test-seat',{height:()=>y-.005})
 assert.equal(shoeLevel(w,x,z,y-.045),y-.045)
 w.contacts.delete('test-seat')
 assert.equal(w.floor(x,z),orig)
}
// Count the potential understory intrusion triangles on the actual authored
// 20 m batches, before/after application of the geometric footprint test.
const seed=new Understory(w,R.mats)
for(const d of table.all){
 const h=d.limit+.5
 for(let i=Math.floor((d.x-h)/20);i<=Math.floor((d.x+h)/20);i++)
 for(let j=Math.floor((d.z-h)/20);j<=Math.floor((d.z+h)/20);j++){
  const key=i+':'+j
  if(!index.has(key))index.set(key,seed.create(i,j))
  for(const part of index.get(key).children){
   const g=part.geometry,a=g.attributes.position.array,ix=g.index.array
   for(let k=0;k<ix.length;k+=3){
    const u=ix[k]*3,v=ix[k+1]*3,p=ix[k+2]*3
    const x=(a[u]+a[v]+a[p])/3,z=(a[u+2]+a[v+2]+a[p+2])/3
    if((x-d.x)**2+(z-d.z)**2>d.limit**2||d.distance(x,z)>0)continue
    if(Math.max(a[u+1],a[v+1],a[p+1])<=d.y)continue
    under++
    if(!d.obstacle(x,z,.36))unclaimed++
   }
  }
 }
}
assert.equal(unclaimed,0)
assert.ok(under&&raised)
table.dispose()
assert.deepEqual(landingMasks(w,probe),[])
assert.deepEqual(old,[w.contacts.size,w.paths.length,w.obstacles.cells.size,w.trees.length])
console.log(JSON.stringify({count:table.all.length,largest,points,steps,raised,under,unclaimed,by},null,2))


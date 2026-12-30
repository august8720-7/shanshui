import {strict as assert} from 'node:assert'
import * as T from 'three'
import crypto from 'node:crypto'
import {model} from '../scripts/studio.mjs'
import {Understory} from '../src/gardens.js'
import {WashMap} from '../src/dot03-wash.js'
import {Model} from '../src/mesh.js'
import {regions} from '../src/dot03-botany.js'
import {littoral} from '../src/dot03-estuary.js'
const {w,R}=model()
const hash=d=>crypto.createHash('sha256').update(d).digest('hex')
let count=0,feet=0,hi=0,lo=0,basins=0,largest=0,mem=0
const g0=w.coast.length,path0=w.paths?.length,pass0=w.contacts.size
for(const [id,X,Z] of regions){
 const i=Math.floor(X/20),j=Math.floor(Z/20)
 for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
  const m=new Model(),touch=[]
  littoral(m,w,i+k,j+l,20,touch)
  assert.equal(touch.length%4,0)
  for(const b of Object.values(m.sheets)){
   const n=b.pos.length/3
   assert.equal(b.col.length,n*3);assert.equal(b.tex.length,n*2)
   assert.equal(b.nor.length,n*3)
   assert(b.pos.every(Number.isFinite));assert(b.tex.every(Number.isFinite))
   assert(b.nor.every(Number.isFinite));assert(b.col.every(Number.isFinite))
   assert(b.ind.every(i=>i>=0&&i<n))
   count+=b.ind.length/3
  }
  for(let n=0;n<touch.length;n+=4){
   const a=touch[n],b=touch[n+1]
   assert(w.lake(a,b),'outside '+id)
   assert(!w.path(a,b,true,-.64),'overlap '+id)
   assert([1,2].includes(touch[n+3]))
   feet++;if(touch[n+3]===1)basins++
  }
 }
}
assert(count>60000&&feet>1000&&basins>80)
const U={},wash=new WashMap(U),under=new Understory(w,R.mats)
function read(eye){
 under.update(eye);wash.update(w,under,eye)
 assert(under.pool.size<=25)
 const bytes=wash.bytes.slice()
 let mem0=0
 under.root.traverse(o=>{
  if(!o.isMesh)return
  for(const a of Object.values(o.geometry.attributes))mem0+=a.array.byteLength
  mem0+=o.geometry.index.array.byteLength
 })
 mem=Math.max(mem,mem0)
 largest=Math.max(largest,under.root.children.length)
 return bytes
}
const A=new T.Vector3(-602,2,1298)
const a=read(A)
assert.equal(wash.passes,1)
read(A);assert.equal(wash.passes,1)
const B=A.clone();B.x+=8
const b=read(B)
assert.equal(wash.passes,2)
// Camera movement must not shift world-space contact samples.
// Ignore outside padding which is never sampled at full weight.
for(let i=70;i<307;i++)for(let j=50;j<320;j++){
 const u=(j*384+i)*4,v=(j*384+i-64)*4
 for(let k=0;k<3;k++){
  hi=Math.max(hi,Math.abs(a[u+k]-b[v+k]));if(a[u+k]>0)lo++
 }
}
assert.equal(hi,0);assert(lo>300)
for(const [,X,Z] of regions.filter((_,i)=>i%3===0)){
 const eye=new T.Vector3(X,2,Z)
 read(eye)
}
assert.equal(hash(a),hash(read(A)))
read(new T.Vector3(-600,360,1298));assert.equal(U.xhBankBounds.value.w,0)
read(A);assert.equal(U.xhBankBounds.value.w,1)
assert.equal(w.coast.length,g0);assert.equal(w.paths?.length,path0);assert.equal(w.contacts.size,pass0)
wash.dispose()
assert.equal(U.xhBankBounds.value.w,0)
console.log('PASS local banks: deterministic, no WALK footprint changes', {profiles:regions.length,tiles:regions.length*9,count,feet,basins,hi,lo,largest,mem})

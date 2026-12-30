import {strict as assert} from 'node:assert'
import crypto from 'node:crypto'
import {treeAt} from '../src/dot03-nursery.js'
import {camphor,cypress,willowLeaf} from '../src/dot03-paint.js'
import {surface} from '../src/textures.js'
import {createCanvas} from '@napi-rs/canvas'
globalThis.document={createElement:()=>createCanvas(1,1)}
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex')
const profiles=[]
for(let kind=0;kind<4;kind++)for(let j=0;j<(kind<2?4:2);j++){
 const model=treeAt(kind,j),copy=treeAt(kind,j)
 assert.equal(sha(JSON.stringify(model)),sha(JSON.stringify(copy)))
 const stats={kind,j,body:0,close:0,height:0,radius:0}
 for(const [part,m] of Object.entries(model))for(const [tag,b] of Object.entries(m.sheets)){
  const N=b.pos.length
  assert.equal(b.nor.length,N);assert.equal(b.tex.length,N*2/3);assert.equal(b.col.length,N)
  assert(b.nor.every(Number.isFinite)&&b.pos.every(Number.isFinite)&&b.tex.every(Number.isFinite))
  assert(b.ind.every(i=>i>=0&&i<N/3))
  for(let i=0;i<N;i+=3){
   const [x,y,z]=b.pos.slice(i,i+3),norm=Math.hypot(...b.nor.slice(i,i+3))
   assert(norm>.25&&norm<1.7,'normal '+tag)
   stats.height=Math.max(stats.height,y);stats.radius=Math.max(stats.radius,Math.hypot(x,z))
  }
  stats[part]+=b.ind.length/3
 }
 assert(stats.height>8&&stats.height<12)
 assert(stats.radius<9.8)
 assert(stats.body<=4100&&stats.close<=7450)
 profiles.push(stats)
}
for(const factory of [camphor,willowLeaf,cypress]){
 const c=factory(surface).image,w=c.width,h=c.height,bytes=c.getContext('2d').getImageData(0,0,w,h).data
 let cover=0,edge=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  if(bytes[(j*w+i)*4+3]<81)continue
  cover++
  if(i<4||i>w-5)edge++
 }
 assert(!edge&&cover>.25*w*h&&cover<.56*w*h)
}
console.log('PASS generated tree envelopes and independent crowns',{trees:profiles.length,forms:profiles.map(k=>[k.kind,k.j,k.body,k.close]),minHeight:Math.min(...profiles.map(k=>k.height)),maxHeight:Math.max(...profiles.map(k=>k.height)),maxRadius:Math.max(...profiles.map(k=>k.radius))})


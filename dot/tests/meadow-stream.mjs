import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {loadImage} from '@napi-rs/canvas'
import * as T from 'three'
import {model} from '../scripts/studio.mjs'
import {insertProxies} from '../field/dot03-heritage/kit.js'
import {Glen} from '../src/dot03-glen.js'
import {installPavingMask,isPaved,floorPaint} from '../src/dot03-soil.js'
import {regions} from '../src/dot03-botany.js'
import {WashMap} from '../src/dot03-wash.js'
import {approach,southGate} from '../src/dot02-walk.js'
// Use the staged adapter and the real source in one Node process; do not
// monkeypatch the build or write staged files back to the production tree.
const adapter=readFileSync(new URL('../field/gardens.js',import.meta.url),'utf8')
 .replaceAll('./gardens-r2.js',new URL('../src/gardens.js',import.meta.url).href)
 .replace('./dot03-steward.js',new URL('../src/dot03-steward.js',import.meta.url).href)
const {Understory}=await import('data:text/javascript;base64,'+Buffer.from(adapter).toString('base64'))
const {w,ex,R}=model()
const image=await loadImage('public/materials/cover.png')
const mask=installPavingMask(w,{image})
const tex=floorPaint()
assert.equal(tex.image.width,768);assert.equal(tex.image.height,768);tex.dispose()
const vegetation=new Understory(w,R.mats),ring=vegetation.ring
const wet=new WashMap({})
const tour=approach(w,ex.trips.yuhu,southGate)
assert(tour)
let peakActive=0,peakIdle=0,peakBytes=0,interactive=0,empty=0
let blocked=0,frames=0,rows=0
const eyeAt=p=>new T.Vector3(p.x,w.floor(p.x,p.z)+1.7,p.z)
const stamp=(g,F)=>{
 for(const a of Object.values(g.attributes))F.update(a.array)
 F.update(g.index.array)
}
const hash=()=>{
 const F=createHash('sha256')
 for(const [key,item] of [...vegetation.pool.entries()].sort((a,b)=>a[0]-b[0])){
  F.update(String(key))
  item.traverse(o=>{if(o.geometry)stamp(o.geometry,F)})
 }
 return F.digest('hex')
}
const visit=(a,full=false)=>{
 vegetation.update(a,full)
 wet.update(w,vegetation,a)
 const i=Math.floor(a.x/20),j=Math.floor(a.z/20)
 assert(vegetation.pool.has(i*32768+j))
 assert.equal(vegetation.pool.size,vegetation.root.children.length)
 if(full)assert.equal(vegetation.pool.size,25)
 peakActive=Math.max(peakActive,vegetation.pool.size)
 peakIdle=Math.max(peakIdle,ring.staged.size)
 peakBytes=Math.max(peakBytes,ring.cacheBytes)
 assert(ring.cacheBytes<=ring.cacheLimit&&ring.cacheBytes>=0)
 assert(ring.staged.size<=12)
 for(const [k,g] of ring.staged){assert.equal(g.parent,null);assert(!vegetation.pool.has(k))}
 for(const obj of vegetation.pool.values()){
  const cell=obj.userData.cell
  if(Math.abs(i-cell[0])<=1&&Math.abs(j-cell[1])<=1)rows++
 }
 frames++
}
const start=eyeAt(southGate)
visit(start,true)
const h0=hash(),water0=Buffer.from(wet.bytes)
for(let pass=0;pass<2;pass++)for(let k=0;k<=748;k++){
 const s=tour.at((pass?748-k:k)/748*tour.length),a=eyeAt(s)
 visit(a)
 interactive=Math.max(interactive,ring.lastBuilt)
 assert(ring.lastBuilt<=2)
 if(!ring.lastBuilt)empty++
}
visit(start,true)
assert.equal(hash(),h0)
assert.deepEqual(Buffer.from(wet.bytes),water0)
assert(ring.reused>0&&peakActive===25&&peakIdle>0&&peakBytes>0)
const piece=[...vegetation.pool.values()].find(p=>p.children.some(o=>o.name==='leaves'))
const g=piece.children.find(o=>o.name==='leaves').geometry
const anchor=g.attributes.position.array
const ref=new Uint32Array(g.index.array)
const release=insertProxies(w,[{id:'test-garden',x:anchor[0],z:anchor[2],r:1.5}])
visit(start,true)
assert(vegetation.masked>0)
blocked=vegetation.masked
assert(g.drawRange.count<g.index.count)
release()
visit(start,true)
assert.equal(vegetation.masked,0)
assert.deepEqual(new Uint32Array(g.index.array),ref)
assert.equal(hash(),h0)
vegetation.dispose()
wet.dispose()
assert.equal(vegetation.pool.size,0);assert.equal(ring.cacheBytes,0)
console.log('PASS sliding grass ring, lease release, unaltered wet map and exact revisit',{frames,rows,peakActive,peakIdle,peakBytes,interactive,empty,built:ring.built,dropped:ring.dropped,reused:ring.reused,masked:blocked})
const glen=new Glen(w,R.mats)
let total=0,peak=0,cells=0,tris=0,steep=0
const m=new T.Matrix4()
for(const [id,x,z] of [...regions,...regions.slice(0,1)]){
 const eye=new T.Vector3(x,w.floor(x,z)+1.7,z)
 glen.update(eye,95,false,true)
 cells=Math.max(cells,glen.cache.size)
 total+=glen.total
 peak=Math.max(peak,glen.total)
 if(['wuzhuang','bao','lei','peaks','wushan'].includes(id)&&glen.total>40)steep++
 assert.equal(glen.overflow,0)
 let count=0
 for(const group of glen.prototypes){
  for(const mesh of group.items){
   if(!mesh.visible)continue
   count+=mesh.geometry.index.count/3*mesh.count
   assert(mesh.geometry.attributes.xhBotany)
   for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,m)
    const [u,y,v]=m.elements.slice(12,15)
    assert(Number.isFinite(y))
    assert(!w.path(u,v,false,-1.153))
    assert(!isPaved(w,u,v))
    assert(!w.hardscape(u,v))
    assert(!w.lake(u,v))
   }
  }
 }
 tris=Math.max(tris,count)
}
assert(steep>=5)
assert(mask.usable);assert(mask.cache.size<=128)
assert(cells<=243)
glen.dispose()
console.log('PASS all 31 slopes, active at five upland approaches, no ground footprint violations or pool overflow',{total,peak,cells,tris,steep,cache:mask.cache.size})

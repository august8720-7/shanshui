import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {createHash} from 'node:crypto'
import {decode} from '../src/world.js'
import {cityGlow,CityLight} from '../src/dot03-firmament.js'
const w=decode(fs.readFileSync('public/lake.bin'))
const fingerprint=()=>createHash('sha256').update(JSON.stringify([w.info.paths,w.info.houses])).digest('hex')
const a=fingerprint(),u={},r=new CityLight(u)
assert.equal(u.xhWindows.value,null)
for(const [h,n] of [[173,0],[100,1],[0,1],[4000,.63]])r.update(w,h,n,true)
assert.equal(u.xhWindows.value,null)
for(const size of [1024,1536]){
 const start=Date.now(),{pixels,edge,counts}=cityGlow(w,size)
 assert.equal(size,edge)
 assert.equal(pixels.length,size*size*2)
 for(const t of Object.values(counts))assert(t>0)
 const cpu=Date.now()-start
 r.update(w,211,1,size===1024)
 assert(r.handle&&r.handle===u.xhWindows.value)
 assert.equal(r.handle.format,T.RGFormat)
 assert(u.xhDusk.value>0&&u.xhDusk.value<.5)
 assert.deepEqual(pixels,r.handle.image.data)
 const t=r.handle
 let gone=0
 t.addEventListener('dispose',()=>gone++)
 r.update(w,3700,1,size!==1024)
 assert.equal(r.handle,t);assert.equal(u.xhDusk.value,1)
 r.update(w,20,0)
 assert.equal(u.xhDusk.value,0)
 let active=0,bright=0,peak=0
 for(let j=0;j<pixels.length;j+=2){
  const amt=pixels[j]+pixels[j+1]
  if(!amt)continue
  if(amt>=180)bright++
  if(amt>=40)active++
  peak=Math.max(peak,amt)
 }
 assert(active>10000&&active<edge*edge*.16&&peak<=510)
 const at=(x,z)=>{
  const i=Math.floor(edge*(.5+x/6144)),j=Math.floor(edge*(.5+z/6144))
  return pixels[(i+j*edge)*2]+pixels[(i+j*edge)*2+1]
 }
 let deck=0,hits=0,open=0,tested=0
 for(const p of w.paths){
  if(![2,3].includes(p.type)||!p.name)continue
  for(const e of p.segments){
   if(p.type===2){deck++;if(at(e.x,e.z)>3)hits++}
  }
 }
 assert(hits>.78*deck)
 for(let i=100;i<415;i+=11)for(let j=-326;j<40;j+=11){tested++;if(at(i,j))open++}
 assert.equal(open,0)
 r.dispose();r.dispose();assert.equal(gone,1)
 assert.equal(u.xhWindows.value,null)
 console.log({size,cpu,counts,active,bright,peak,hits,deck,tested,open})
}
assert.equal(a,fingerprint())
console.log('PASS city lights: aerial only; no changed data, no light in tested central lake, anchors retained, stable buffers and cleanup')


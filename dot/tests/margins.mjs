import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {places} from '../src/places.js'
import {WalkMargins,kerbPatch} from '../src/dot03-margins.js'
import fs from 'node:fs'
const {w,R,ex}=model()
const P=JSON.parse(fs.readFileSync('authoring/field/Park01/field.json'))
const sites=[...places,...Object.values(P.parts).map(p=>p.place).filter(Boolean)]
const m=new WalkMargins(w,R.mats)
let high=0,memory=0,stacks=0,faces=0,height=-1,total=0,cross=0,seen=0
const vis=new Set(),paths=new Set(),sitesAll={}
const route=JSON.stringify(w.routes)
for(const p of sites){
 m.update(p,95,false,true)
 assert(!m.pending)
 high=Math.max(high,m.stones);memory=Math.max(memory,m.resident);stacks=Math.max(stacks,m.draws);faces=Math.max(faces,m.faces)
 sitesAll[p.id]=[m.stones,m.faces]
 for(const a of m.cache.values()){
  if(a.age!==m.serial||vis.has(a.key))continue
  vis.add(a.key)
  if(!a.obj)continue
  const patch=kerbPatch(w,a.i,a.j,t=>{
   paths.add(t.path);seen++
   assert(w.paths[t.path].type===0)
   assert(!w.lake(t.x,t.z))
  })
  assert.equal(patch.stones,a.stones)
  const g=a.obj.geometry
  const v=g.attributes.position.array
  for(let i=0;i<v.length;i+=3){
   const x=v[i],z=v[i+2],level=w.ground(x,z),dy=v[i+1]-level
   assert(Number.isFinite(dy));total++
   height=Math.max(height,dy)
   if(dy>.091||dy<-.05)cross++
  }
 }
 m.update(p,40);assert(!m.root.visible)
}
m.update(sites[2],95)
let steps=0
while(m.pending){m.update(sites[2],95);assert(++steps<22)}
assert.equal(m.faces,sitesAll[sites[2].id][1])
assert.equal(route,JSON.stringify(w.routes))
assert.equal(Object.keys(ex.trips).length,7)
m.dispose();assert.equal(m.cache.size,0)
console.log(JSON.stringify({sites:sitesAll,high,memory,stacks,faces,height,cross,seen,paths:paths.size,tiles:vis.size,total,steps},null,2))
assert.equal(cross,0)
assert(memory<10*1048576&&faces<85000)
assert(seen>4500)


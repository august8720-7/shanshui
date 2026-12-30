import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {decode} from '../src/world.js'
import {prepareFocus} from '../src/focus.js'
import {crownHost,dressCrown,countHosts} from '../src/dot03-crown.js'
import {Model} from '../src/mesh.js'
import {enclosure} from '../src/city.js'
import {streetStyle} from '../src/dot03-streets.js'
import {pointIn} from '../src/math.js'
const w=decode(fs.readFileSync('public/lake.bin'));prepareFocus(w)
const tally={},districts=new Set()
let visits=0,checks=0,triangles=0,unstable=0
for(const [id,house] of w.houses.entries()){
 const crown=crownHost(house)
 if(!crown)continue
 assert(id!==258&&!house.arcade&&!house.feature)
 const {f}=house
 const shape=enclosure(f)
 const local=house.role===1||house.role===2
 const original=JSON.stringify(house)
 const spec={crown,shape,local,house,top:house.y+house.h,st:streetStyle(house,local)}
 const {x,z,a}=shape,c=Math.cos(a),s=Math.sin(a)
 const m=new Model()
 const style=dressCrown(m,spec,(t,q,y,width,depth,height)=>{
  assert(height>0&&y>=-.04)
  for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
   const u=t+(i/12-.5)*width,v=q+(j/12-.5)*depth
   assert(pointIn(f,x+c*u-s*v,z+s*u+c*v))
   checks++
  }
 })
 for(const b of Object.values(m.sheets)){
  assert(b.pos.every(Number.isFinite))
  triangles+=b.ind.length/3
  for(let j=1;j<b.pos.length;j+=3)assert(b.pos[j]>spec.top-.74&&b.pos[j]<spec.top+6.65)
 }
 assert(style)
 assert.equal(JSON.stringify(house),original)
 assert(!dressCrown(new Model(),{...spec,house:{...house,f:house.f.map((p,i)=>i?p:p+.53)}}))
 assert(!crownHost({...house,h:house.h+1}))
 unstable++
 tally[style]=(tally[style]||0)+1
 visits++
 districts.add(crown.site)
}
assert.equal(visits,countHosts)
assert(districts.size>=9)
console.log('PASS support roof bands, no ground geometry or attachment to changed hosts',{visits,unstable,checks,triangles,tally,districts:[...districts]})


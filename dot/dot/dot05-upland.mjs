import fs from "node:fs"
// Stage test: actual source World / model, no network, no GPU. Compare
// total and vertices using the streaming rules employed by a high scene.
import assert from 'node:assert/strict'
import * as T from 'three'
import {createHash} from 'node:crypto'
import {model} from '../scripts/studio.mjs'
import {HillGarden,hillCell} from '../src/dot03-thicket.js'
import {places} from '../src/places.js'
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const {R,w}=model()
const sites=[...places,...Object.values(JSON.parse(fs.readFileSync('authoring/field/Park01/field.json')).parts).map(a=>a.place).filter(Boolean)]
const field=()=>hash({trees:w.trees,paths:w.paths.map(p=>[p.f,p.len,p.type,p.name]),coast:w.coast})
const start=field(),large=[new HillGarden(w,R.mats,false),new HillGarden(w,R.mats,true)]
let patchSamples=0
const tally={}
for(const id of ['bao','lei','wushan','bell','peaks','yue','lang','field-gate','su','hu']){
 const site=sites.find(a=>a.id===id);assert(site,id)
 const {x,z}=site,i=Math.floor(x/32),j=Math.floor(z/32),active=[]
 for(let p=i-5;p<=i+5;p++)for(let q=j-5;q<=j+5;q++){
  const a=hillCell(w,p,q,true),b=hillCell(w,p,q,true)
  assert.equal(hash(a),hash(b))
  for(const r of a){
   if(!r.dot05)continue
   assert.equal(r.stone,false);assert(!w.path(r.x,r.z,false,-3.03),id)
   assert(!w.hardscape(r.x,r.z)&&!w.collision(r.x,r.z,false,.82)&&!w.lake(r.x,r.z))
   assert(r.y<=w.ground(r.x,r.z)&&r.y>=w.ground(r.x,r.z)-.1191)
   assert(r.width<=1.955&&r.height<1.06)
   active.push([r.x,r.y,r.z])
  }
 }
 patchSamples+=active.length
 const P=new T.Vector3(x,w.ground(x,z)+4,z)
 for(const g of large)g.update(P,95,false,true)
 assert(large[1].total<=1230)
 const pairs=large.map(g=>[g.total,g.triangles,g.types.map(m=>m.count)])
 tally[id]={patches:active.length,variants:pairs}
}
assert.equal(field(),start)
assert(patchSamples>10)
assert(tally.bao.patches>40&&tally.lei.patches>40&&tally.wushan.patches>40)
for(const g of large)g.dispose()
console.log(JSON.stringify({terrain:'unchanged',scope:'Ten original landmark focus neighborhoods; this is not a visual comparison or FPS benchmark',streamingPoints:patchSamples,tally},null,2))

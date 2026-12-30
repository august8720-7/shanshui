import {strict as assert} from 'node:assert'
import {model} from '../scripts/studio.mjs'
import {places} from '../src/places.js'
import {WeatheredLedge,stratum} from '../src/dot03-ledge.js'
import fs from 'node:fs'
const {w,R}=model()
const F=JSON.parse(fs.readFileSync('authoring/field/Park01/field.json'))
const sites=[...places,...Object.values(F.parts).map(p=>p.place).filter(Boolean)]
const rock=new WeatheredLedge(w,R.mats)
const stats={camera:{},vertices:0,max:0,lo:99,near:0,maxFaces:0,maxBytes:0,cells:0}
const old=JSON.stringify(w.routes),done=new Set()
for(const p of sites){
 rock.update(p,95,false,true)
 stats.camera[p.id]=[rock.pieces,rock.draws,rock.faces]
 for(const a of rock.cache.values()){
  if(!a.draw?.visible||done.has(a.key))continue
  done.add(a.key);stats.cells++
  const raw=stratum(w,a.i,a.j)
  assert.deepEqual(a.stamps,raw.stamps)
  const V=a.draw.geometry.attributes.position.array
  for(let j=0;j<V.length;j+=3){
   const x=V[j],z=V[j+2],h=V[j+1]-w.ground(x,z)
   assert(Number.isFinite(h))
   stats.max=Math.max(stats.max,h);stats.lo=Math.min(stats.lo,h)
   if(w.path(x,z,false,-.06)||w.lake(x,z)||w.courtyard?.(x,z))stats.near++
   stats.vertices++
  }
 }
 stats.maxFaces=Math.max(stats.maxFaces,rock.faces)
 stats.maxBytes=Math.max(stats.maxBytes,rock.bytes)
 rock.update(p,40)
 assert(!rock.root.visible)
}
console.log(JSON.stringify(stats,null,2))
assert(stats.camera.bao[0]>30)
assert(stats.max<.105&&stats.lo>-.03&&stats.maxBytes<8*1048576)
assert.equal(stats.near,0)
assert.equal(old,JSON.stringify(w.routes))
rock.dispose();assert.equal(rock.cache.size,0)


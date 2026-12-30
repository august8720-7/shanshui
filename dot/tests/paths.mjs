import {decode} from '../src/world.js'
import {prepareFocus,focus,suBridges} from '../src/focus.js'
import {onLine} from '../src/math.js'
import fs from 'node:fs'
const w=decode(fs.readFileSync('public/lake.bin'))
prepareFocus(w)
for(const [k,path] of Object.entries(w.routes)){
 let broken=[]
 for(let d=0;d<path[0].total;d+=.16){
  const {x,z}=onLine(path,d)
  if(!w.walkable(x,z)){
   const prev=broken.at(-1)
   if(prev&&d-prev.end<.2)prev.end=d
   else broken.push({d,end:d,x,z,cause:w.collision(x,z)||w.building(x,z)?.name||'water'})
  }
 }
 console.log(k,path[0].total,broken.length,broken.slice(0,9))
}
console.log(suBridges.map(name=>{let p=w.paths.find(p=>p.name===name),{x,z,dir}=onLine(p.segments,p.len*.5);return [name,x,z,dir*180/Math.PI]}))

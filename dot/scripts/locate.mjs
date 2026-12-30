import fs from 'node:fs'
import {decode} from '../src/world.js'
import {prepareFocus} from '../src/focus.js'
import {edgeDist,along,hypot,pointIn} from '../src/math.js'
const w=decode(fs.readFileSync('public/lake.bin'))
prepareFocus(w)
const numbers=process.argv.slice(2).map(Number)
for(let i=0;i<numbers.length;i+=3){
 const [x,z,R=10]=numbers.slice(i)
 const close=q=>hypot(q.x-x,q.z-z)<R
 console.log('\n@',x,z,'radius',R,'m',w.ground(x,z))
 const paths=w.paths.filter(p=>p.segments.some(e=>edgeDist(e,x,z)<R))
 for(const {type,w,len,name,f,segments} of paths){
  const data=segments.filter(e=>edgeDist(e,x,z)<R)
  console.log(name,type,w,len.toFixed(1),data.map(e=>[e.x.toFixed(2),e.z.toFixed(2),(Math.atan2(e.dx,-e.dz)*180/Math.PI).toFixed(1)].join(',')).join('  '),'end',data.at(-1).bx,data.at(-1).bz)
 }
 for (const t of w.trees.filter(close))console.log('tree',t.key,t.x.toFixed(1),t.z.toFixed(1),t.kind,t.h.toFixed(1))
 for(const a of w.houses.filter(close))console.log('house',a.name,a.role,a.x.toFixed(1),a.z.toFixed(1),a.h)
}

import {readFileSync} from 'node:fs'
import path from 'node:path'
import {decode} from '../src/world.js'
import {prepareFocus} from '../src/focus.js'
import {deckPoint} from '../src/landscape.js'
import {catalog,root,hash,partFile,ensure,newTarget,job} from './common.mjs'
// Capture the same mitered post centres used by the real-time path. Use double
// precision until we reach the local origin in the independent study.
export function galleryStudy(starter,variant){
 const id='yuhu-jihong',source=ensure(partFile(id,starter)),out=partFile(id,variant)
 newTarget(out)
 const before=hash(source)
 const w=decode(readFileSync(path.join(root,'public','lake.bin')))
 prepareFocus(w)
 const [E,N,H]=catalog.slots[id].anchor
 const spans=[]
 for(const [j,e] of w.ji.segments.entries()){
  if(j===4)continue
  const point=(d,side=0)=>{
   const [x,y,z]=deckPoint(w,e,e.len*d,side*1.52)
   return [x-E,-z-N,y-H]
  }
  const n=Math.max(2,Math.round(e.len/3.31))
  spans.push({index:j,center:point(.5),length:e.len+1.9,axis:[e.dx,-e.dz,0],
   sides:[-1,1].map(side=>Array.from({length:n+1},(_,i)=>point(i/n,side)))})
 }
 job('gallery.py',{out,id,variant,spans},source)
 if(hash(source)!==before)throw Error('输入文件发生变化')
 return job('audit.py',{id},out)
}

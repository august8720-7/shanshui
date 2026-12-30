// Validate decal placement against triangles from the actual landscape pass.
// Each test ray is evaluated in project space before GPU Float32 conversion.
import assert from 'node:assert/strict'
import {deckPoint} from '../../src/landscape.js'
import {Batch} from '../../src/mesh.js'
import {pave} from '../../src/paving.js'
import {placeMark} from './stripe.js'
function ordinate(g,x,z){
 const p=g.pos,idx=g.ind
 let min=Infinity,max=-Infinity
 for(let j=0;j<idx.length;j+=3){
  const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2]
  const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2],D=u*t-v*s
  if(Math.abs(D)<1e-10)continue
  const w=x-p[a],h=z-p[a+2],U=(w*t-h*s)/D,V=(h*u-w*v)/D
  if(U<-1e-6||V<-1e-6||U+V>1.000001)continue
  const y=p[a+1]+U*(p[b+1]-p[a+1])+V*(p[c+1]-p[a+1])
  if(y<min)min=y
  if(y>max)max=y
 }
 return min===Infinity?null:[min,max]
}
export function certifyRoadFit(w){
 const flagged=new Map(),pos=new Map()
 const stats={spans:0,profiles:[0,0,0],sample:0,unresolved:0,misfit:0,priorBelow:0,priorHigh:0,priorMax:0,newMax:0,examples:[]}
 for(const p of w.paths){
  if(p.type!==1||p.w<7.5)continue
  for(const e of p.segments){
   const hill=w.ground(e.x,e.z)>1.16||w.ground(e.bx,e.bz)>1.16
   const steps=Math.ceil(e.len/(hill?3.45:13))
   const S=p.w*.5
   for(let j=0;j<steps;j++){
    const d=e.len*j/steps,D=e.len*(j+1)/steps
    const road=new Batch(),paint=new Batch(),prior=new Batch()
    const a=deckPoint(w,e,d,-S),b=deckPoint(w,e,d,S),c=deckPoint(w,e,D,S),f=deckPoint(w,e,D,-S)
    if(hill)pave(w,road,a,b,c,f,0xc4d6e4)
    else road.quad(a,b,c,f,0xc4d6e4)
    const old=(u,v)=>deckPoint(w,e,u,v,.009)
    pave(w,prior,old(d,-.925),old(D,-.925),old(D,.925),old(d,.925),0xd6bb6a)
    const profile=placeMark(w,paint,deckPoint,e,d,D)
    stats.profiles[profile]++
    stats.spans++
    for(const t of [.05,.26,.5,.75,.95])for(const offset of [-.069,0,.069]){
     const [x,,z]=deckPoint(w,e,d+(D-d)*t,offset)
     const surface=ordinate(road,x,z),newY=ordinate(paint,x,z),oldY=ordinate(prior,x,z)
     stats.sample++
     if(!surface||!newY||surface[1]-surface[0]>1e-5){
      stats.unresolved++
      if(stats.examples.length<8)stats.examples.push([p.id,j,x,z,'nonmanifold',surface,newY])
      continue
     }
     if(oldY){
      const prev=oldY[0]-surface[0]
      if(prev<0||prev>.027){
       flagged.set(p.id,(flagged.get(p.id)||0)+1)
       const before=pos.get(p.id)
       if(!before||Math.abs(prev-.009)>Math.abs(before.prior-.009))pos.set(p.id,{path:p.id,section:p.segments.indexOf(e),d:d+(D-d)*t,x,z,prior:prev})
      }
      stats.priorBelow+=Number(prev<0)
      stats.priorHigh+=Number(prev>.027)
      stats.priorMax=Math.max(stats.priorMax,Math.abs(prev-.009))
     }
     const diff=Math.abs(newY[0]-surface[0]-.009)
     stats.newMax=Math.max(stats.newMax,diff)
     if(diff>2e-5){
      stats.misfit++
      if(stats.examples.length<8)stats.examples.push([p.id,j,x,z,'fit',profile,diff])
     }
    }
   }
  }
 }
 stats.changedPaths=flagged.size
 stats.revisit=[...pos.values()].map(item=>({...item,affectedRays:flagged.get(item.path)})).sort((a,b)=>b.affectedRays-a.affectedRays||a.path-b.path).slice(0,12)
 assert.equal(stats.spans,16173)
 assert.equal(stats.sample,stats.spans*15)
 assert.equal(stats.misfit,0)
 assert.equal(stats.unresolved,0)
 assert.ok(stats.newMax<=2e-5)
 return stats
}

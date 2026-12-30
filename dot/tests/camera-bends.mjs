// Continuous DDA vs a dense reference; real shoulder rig on both bends.
// Compare the final app to itself with the art direction switched off;
// do not present this as a Dot02 comparison or performance data.
import {strict as assert} from 'node:assert'
import {ex,w,R,proof,hosts} from './field-fixture.mjs'
import {corridors} from '../src/dot03-pockets.js'
import {rng} from '../src/math.js'
const r=rng(808)
const q={rays:0,blocked:0,exact:0,checks:0,inside:0,passes:0,frames:0,prior:0,priorHide:0,hide:0,drop:0,priorDrop:0,minimum:10,rows:[]}
for(const lobby of corridors){
 const [x,z]=lobby.origin,y=lobby.sight.base
 for(let h=0;h<144;h++){
  const a=x+r(-1,lobby.w*lobby.step+1),b=y+r(-.4,6.85),c=z+r(-1,lobby.h*lobby.step+1)
  const angle=r(0,6.283),dx=Math.cos(angle),dz=Math.sin(angle),dy=r(-.6,.4)
  const span=r(.57,4.7)
  const d=proof.firstScreen(a,b,c,dx,dy,dz,span)
  const inside=t=>proof.screen(a+t*dx,b+t*dy,c+t*dz)
  q.rays++
  if(Number.isFinite(d)){
   assert(d>=0&&d<=span)
   q.blocked++
   if(inside(Math.min(span,d+1e-7)))q.exact++
  }
  for(let j=0;j<=950;j++){
   const t=span*j/950
   q.checks++
   if(!inside(t))continue
   assert.ok(d<=t+1e-7,'missed occupied cell')
   break
  }
 }
}
assert(q.blocked>0&&q.blocked===q.exact)
for(const [id,at,exit] of [['loop',6464,6478],['yuhu',514,532]]){
 const s=ex.trips[id],esc=s.escort,cap=s.arcade
 assert(esc&&cap)
 const host=id==='loop'?'xiling':'yuhu-east',prior=hosts.get(host)
 const key=s.toDistance(id==='loop'?6469.5:522.45)
 assert(Math.abs(esc(key))>.1)
 hosts.set(host,{active:{sha256:'replaced'}})
 assert.equal(esc(key),0)
 assert.equal(cap(key),Infinity)
 hosts.set(host,prior)
 for(const aspect of [1.6,390/844]){
  R.camera.aspect=aspect
  for(const speed of [0,1.66,3.32,s.speed,6.64,13.28]){
   const row={id,speed,aspect}
   for(const active of [false,true]){
    s.escort=active?esc:null;s.arcade=active?cap:null
    const start=s.toDistance(at),end=s.toDistance(exit)
    ex.setFollow(false);ex.startRoute(id);ex.route.playing=speed>0
    ex.route.pace=speed;ex.toggleView();ex.seek(start)
    let frames=0,hide=0,inside=0,drop=0,minimum=10,last=4.08,d=start
    for(let j=0;ex.route&&d<end&&j<1800;j++){
     const dt=1/40
     if(speed)ex.advance(dt)
     else{d+=.052;ex.seek(d)}
     ex.updateCamera(speed?dt:0)
     d=ex.route.d
     const a=ex.shoulder.arm,pt=R.camera.position
     if(proof.screen(pt.x,pt.y,pt.z))inside++
     if(a<=1.14)hide++
     drop=Math.max(drop,last-a);last=a
     minimum=Math.min(minimum,a)
     frames++
    }
    assert(d>=end)
    if(active){
     q.frames+=frames;q.hide+=hide;q.inside+=inside
     q.drop=Math.max(drop,q.drop);q.minimum=Math.min(minimum,q.minimum)
     assert.equal(inside,0);assert.equal(hide,0)
     assert.equal(row.before.frames,frames)
    }else{
     q.prior+=frames;q.priorHide+=hide;q.priorDrop=Math.max(drop,q.priorDrop)
    }
    row[active?'after':'before']={frames,hide,inside,minimum,drop}
   }
   q.rows.push(row);q.passes++
  }
 }
 s.escort=esc;s.arcade=cap
}
assert(q.priorHide>0)
assert(q.drop<.4)
assert(q.minimum>1.57)
if(process.argv.includes('--full'))console.log(JSON.stringify(q,null,2))
else console.log('PASS signed turn sweep & DDA',{...q,rows:q.rows.length})


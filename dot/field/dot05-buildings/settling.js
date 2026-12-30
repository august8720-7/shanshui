// Human-made slabs become a thin bed at the end of existing paths. The
// furthest tip is < .41m from the backdrop end; this is not another trail,
// bridge, scenic entrance, elevation adjustment or collider.
import {Model} from '../../src/mesh.js'
import {conform} from '../../src/paving.js'
import {parallel,rng,shade} from '../../src/math.js'
import {atPath} from '../dot03-heritage/anchors.js'

export const terminators=Object.freeze([
 ['hu',3561,'start',.369,0xa5a596],
 ['bao',3556,'start',.263,0xa29f8c],
 ['bell',3557,'start',.218,0xb0aa95],
 ['peaks',3558,'start',.281,0xa49e8d],
 ['wushan',3560,'start',.37,0x9ca197],
 ['lei',3553,'start',.345,0xa6a38b],
 ['yue',3559,'end',.263,0xaba592],
 ['wuzhuang',1498,'end',.229,0xb1ae9c],
 ['court',3568,'start',.253,0xaaa899]
].map(Object.freeze))

export function settlePath(w,id,index,at,depth,tint,mats){
 const p=atPath(w,index)
 if(!p||p.type!==0||p.w<1.55||depth>.41)return null
 const entry=at==='start'
 const e=entry?p.segments[0]:p.segments.at(-1)
 const offset=entry?0:e.len,sign=entry?-1:1
 const base=(d,v)=>{
  const [x,z]=parallel(e,offset+sign*d,v)
  return [x,0,z]
 }
 const legal=([x,,z],inside=false)=>{
  if(w.lake(x,z)||w.bankDist(x,z)<.32||w.building(x,z)||w.collision(x,z,false,.05))return false
  const probe=w.path(x,z)
  if(probe&&probe.p!==p)return false
  if(!inside&&w.courtyard?.(x,z))return false
  return true
 }
 const count=Math.ceil(p.w/.57),model=new Model(),b=model.mat('stone'),random=rng(56191+index*857)
 let blocks=0,chips=0
 for(let i=0;i<count;i++){
  const v=(i/count-.5)*p.w+.019,V=((i+1)/count-.5)*p.w-.019
  let chip=0
  const reach=depth*random(.53,.93)*(i===0||i===count-1?.624:1)
  const A=base(-.028,v),B=base(-.028,V),C=base(reach*random(.67,.98),V-random(.011,.04)),D=base(reach*random(.73,1.03),v+random(.012,.046))
  if(![A,B].every(x=>legal(x,true))||![C,D].every(x=>legal(x)))continue
  if(Math.abs(w.ground(A[0],A[2])-w.ground(C[0],C[2]))>.135)continue
  const warm=shade(tint,random(.912,1.08))
  conform(w,b,[A,B,C,D],[0,.02,.34,.02,.34,.26,0,.26],warm,[.058,.058,.015,.012])
  blocks++
  const mid=(v+V)*.5,pad=(V-v)*.17
  if(i%3===1&&reach>.11){
   const rim=reach+.022
   const poly=[base(rim,mid-pad),base(rim-.022,mid+pad),base(rim+.04,mid+pad*.6),base(rim+.047,mid-pad*.61)]
   if(poly.every(q=>legal(q))){
    conform(w,b,poly,[.22,.11,.29,.11,.29,.17,.22,.17],shade(warm,.881),[.01,.011,.008,.007])
    chips++
   }
  }
 }
 if(!blocks)return null
 const root=model.build(mats,'控料石收口 · '+id,false)
 root.userData.finish05Overlay=true
 root.traverse(o=>{
  if(!o.isMesh)return
  o.userData.finish05Overlay=true
  o.userData.range=99
 })
 return {object:root,blocks,chips,index,id,maxReach:depth+.052}
}


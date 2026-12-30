import {plantFoot} from '../../dot/src/dot03-person.js'
import {counterRoll} from '../../dot/src/dot03-pause.js'
import {mix,clamp,smooth} from './routes.mjs'

// Project each point against the actual line of the nose. On a turn the
// ends of a tread are not perpendicular to the next run of steps.
function floorAt(e,index,x,z){
 if(e.id==='court'){
   if(x>8396.018)return 300.364
   if(x<=8390)return 302.935
   const local=8396.018-x,n=Math.floor(local/.375)
   const lip=local-n*.375<.0115?.0275:.0005
   return 300.38+(clamp(n,0,15)+.5)*2.57/16-lip
 }
 if(e.id==='arcade')return 302.935
 const v=e.pts
 let i=index
 while(i>0&&i>index-3&&(x-v[i].x)*v[i].v<(z-v[i].z)*v[i].u)i--
 while(i<v.length-2&&i<index+3&&(x-v[i+1].x)*v[i+1].v>(z-v[i+1].z)*v[i+1].u)i++
 const a=v[i],b=v[i+1],h=b.y-a.y
 const nose=t=>(x-mix(a.x,b.x,t))*mix(a.v,b.v,t)-(z-mix(a.z,b.z,t))*mix(a.u,b.u,t)
 if(!a.treads){
   const left=nose(0),right=nose(1)
   return a.y+h*clamp(left/(left-right||1))
 }
 let low=0,high=a.treads
 while(high-low>1){
   const n=(low+high)>>1
   if(nose(n/a.treads)>=-Math.sign(h)*.0089)low=n
   else high=n
 }
 return a.y+h*(low+.5)/a.treads
}

const soles=new WeakMap()
function profile(shoe){
 const g=shoe.children[0].geometry
 if(soles.has(g))return soles.get(g)
 const p=g.attributes.position,points=[],seen=new Set()
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(y>-.029)continue
   const id=x.toFixed(4)+'/'+y.toFixed(4)+'/'+z.toFixed(4)
   if(!seen.has(id)){points.push([x,y,z]);seen.add(id)}
 }
 soles.set(g,points)
 return points
}

// Advance the swing between two actual treads. Choose a stable contact
// near the middle of a tread rather than interpolating through its riser.
export function onSteps(rig,g,c,trip,run,strength,dt){
 const {p,floor,heading}=g,e=c.edge
 const coach=e.stop?.edge.mode==='bus'
 if(!coach&&e.mode!=='trail'&&e.id!=='court'&&e.id!=='arcade')return
 const v=e.pts
 const pads=[trip.graph.at(e.a).pad,trip.graph.at(e.b).pad].filter(q=>q&&Math.hypot(q.x-p.x,q.z-p.z)<3.6)
 if(e.mode==='trail'&&!pads.length&&!v[p.i].treads&&!v[p.i-1]?.treads&&!v[p.i+1]?.treads)return
 const {stride:phase,stepLength:distance}=trip
 const breathing=rig.torso.position.y-rig.legs[0].leg.position.y+rig.samples[0].foot.shift
 const sn=Math.sin(heading),cs=Math.cos(heading)
 const ground=(x,z)=>{
   if(coach){
     const a=e.stop,u=(x-a.center[0])*Math.cos(a.yaw)+(z-a.center[2])*Math.sin(a.yaw)
     const curb=u>3.911&&u<4.239?.158:
       u>4.568&&u<5.019&&!a.high?.14:
       u>=3.94?.107:u>=3.465&&u<3.687?.059:0
     return a.center[1]+(u<1.26?.247:curb)
   }
   let y=floorAt(e,p.i,x,z)
   for(const q of pads)if(Math.hypot(x-q.x,z-q.z)<=q.skirt+.004)y=Math.max(y,q.y+.01)
   return y
 }
 // On very short treads, keep the weight over the ball of the foot.
 // A level boot projected straight through a steep flight spans three
 // or four risers, forcing even an idle visitor into a deep crouch.
 const steep=smooth((Math.abs(p.grade)-.68)/.594)
 const uphill=Math.sign(p.grade)
 const lean=steep*uphill
 const contact=.539-.143*run
 let hip=mix(.876,.843-.017*Math.cos(2*phase)+.007*run,strength)+.153*steep
 for(const [i,{side}] of rig.legs.entries()){
   const q=rig.samples[i],ft=q.foot
   const k=phase/(Math.PI*2)+(side<0?.5:0),u=k-Math.floor(k)
   const swing=clamp((u-contact)/(1-contact)),amp=Math.sin(swing*Math.PI)
   const turn=Math.cos(ft.turn),sway=Math.sin(ft.turn)
   const points=profile(rig.legs[i].shoe)
   function under(f,pitch){
     const ct=Math.cos(pitch),st=Math.sin(pitch)
     let surface=-Infinity
     for(let j=0;j<points.length;j++){
       const [x,y,z]=points[j]
       const alongZ=z*turn-x*sway
       const along=f-alongZ*ct-y*st
       const width=side*.091+ft.across+x*turn+z*sway
       const h=ground(p.x+cs*width+sn*along,p.z+sn*width-cs*along)
       surface=Math.max(surface,h-floor-y*ct+alongZ*st)
     }
     return surface
   }
   function target(span){
     const d=c.d+c.sign*(span+.051)
     const t=e.at(d),a=v[t.i],b=v[t.i+1]
     let f=span/Math.hypot(1,g.grade)
     if(a.treads){
       const delta=(Math.floor(t.t*a.treads)+.5)/a.treads
       const x=mix(a.x,b.x,delta),z=mix(a.z,b.z,delta)
       const center=(x-p.x)*sn-(z-p.z)*cs-.051
       f+=clamp(center-f,-.151,.151)
     }
     const shift=uphill>0?-.153:.039
     f=mix(ft.forward,shift,steep)+strength*f*(1-.46*steep)
     return {f,h:under(f,.451*lean)}
   }
   const behind=distance*(contact*.5-u)
   const a=target(behind),b=swing?target(behind+distance):a
   const phaseTurn=swing+clamp(.365*(a.h-b.h),-.185,.185)*amp
   let f=mix(a.f,b.f,smooth(phaseTurn))
   const rate=smooth(swing)
   const pitch=.451*lean+.093*Math.sin(2*Math.PI*swing)*strength
   const lift=strength*(.121+.068*run+.024*Math.min(1,Math.abs(g.grade)*1.4))*amp**1.33
   let support=under(f,pitch)
   let rest=Math.max(support,mix(a.h,b.h,rate)+lift)
   // A toe that is still below the next riser must finish lifting before
   // it can advance. Never delay the player or rotate the path with it.
   const old=rig.legs[i].lastPlant
   if(old&&e===old.e&&Math.abs(c.d-old.d)<.372&&dt>0){
     const high=old.y-floor+dt*Math.max(3.71,trip.velocity*2.62)
     const low=old.y-floor-dt*Math.max(3.71,trip.velocity*2.67)
     if(support>high){
       const from=(old.x-p.x)*sn-(old.z-p.z)*cs
       if(Math.abs(from-f)<.224&&Math.abs(from)<.54&&under(from,pitch)<=high){
         let l=from,h=f
         for(let n=0;n<5;n++){
           const mid=(l+h)*.5
           if(under(mid,pitch)>high)h=mid
           else l=mid
         }
         f=l;support=under(f,pitch)
       }
     }
     rest=Math.max(support,clamp(rest,low,high))
   }
   const width=side*.091+ft.across
   rig.legs[i].lastPlant={e,d:c.d,y:floor+rest,x:p.x+sn*f+cs*width,z:p.z-cs*f+sn*width}
   q.pitch=pitch;q.f=f
   q.rest=rest
   hip=Math.min(hip,q.rest-ft.shift+Math.sqrt(Math.max(.008,.8319**2-q.f*q.f-q.dx*q.dx)))
 }
 rig.torso.position.y=hip+breathing
 rig.torso.updateMatrix()
 for(const [i,{leg,shin,shoe,joint}] of rig.legs.entries()){
   const q=rig.samples[i],y=hip+q.foot.shift,drop=y-q.rest
   const roll=Math.atan2(q.dx,drop)
   const pose=plantFoot(q,q.rest+Math.hypot(drop,q.dx))
   leg.position.y=y
   leg.rotation.set(pose.thigh,0,roll,'ZXY');shin.rotation.x=pose.knee
   counterRoll(shoe,roll,q.foot.turn,pose)
   joint()
 }
}

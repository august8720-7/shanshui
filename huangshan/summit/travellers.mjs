import {onSteps} from './footing.mjs'
// Both places use the same character proportions, garment meshes and foot solve.
import {traveller} from '../../dot/src/dot03-person.js'
import {garment} from '../../dot/src/dot03-tailor.js'
import {outings} from '../../dot/desktop/outings.js'
import {hemJoint} from '../../dot/src/dot03-seam.js'
import {cadence,motionFor} from './gait.mjs'
import {T,vec,blot,rng} from './craft.mjs'
import {walkable,clamp,turn,mix,gap,smooth} from './routes.mjs'
import {foot} from './trail.mjs'
export function hikers(scene,mats,journey,vehicles){
 const kit={plain:mats.plain,traveller:mats.cloth}
 const person=traveller(kit,motionFor(()=>journey.stepLength)),body=person.root
 body.name='山间旅人'
 body.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=o.receiveShadow=true
   const info=o.geometry.userData.outfit
   if(info?.piece){o.geometry.dispose();o.geometry=garment(info.piece,'autumn',info.side)}
 })
 const shadow=blot(scene,1.112,.434)
 const contacts=person.legs.map(({shoe})=>({shoe,matte:blot(scene,.466,.692)}))
 const plant=vec()
 scene.add(body)
 const ground={heading:0,look:0,breath:0,p:{x:0,z:0},floor:0}
 ground.w={floor(x,z){
   const c=journey.current
   const front=(x-ground.p.x)*Math.sin(ground.heading)-(z-ground.p.z)*Math.cos(ground.heading)
   return foot(c.edge,c.d+front*c.sign*Math.hypot(1,ground.grade))
 }}
 const company=visitors(scene,kit,journey)
 let prev,step=0,sway=0,facing
 function frame(p,dt,time,view){
   const c=journey.current,e=c.edge
   body.visible=shadow.visible=walkable(e)&&!view
   if(body.visible){
     const walk=journey.velocity>.05
     const k=1-Math.exp(-dt*13)
     const dist=prev?Math.hypot(p.x-prev.x,p.z-prev.z):0
     const grade=clamp(p.grade,-.46,.46)
     facing=facing==null||dist>10?p.heading:facing+turn(facing,p.heading)*k
     step=mix(step,walk||dist>.002?1:0,k)
     sway=mix(sway,journey.run*.67,k)
     const y=e.stop?foot(e,c.d):p.y
     Object.assign(ground,{p,floor:y,heading:facing,look:p.heading,breath:time*1.56,grade})
     person.pose(journey.stride,step,sway,grade,ground)
     onSteps(person,ground,c,journey,sway,step,dt)
     person.torso.rotation.x-=.096*clamp(grade,.0,.532)*step
     body.position.set(p.x,y+.009,p.z);body.rotation.set(0,-facing,0,'YXZ')
     shadow.position.set(p.x,foot(e,c.d)+.025,p.z)
     shadow.rotation.set(-Math.PI/2+Math.atan(grade),-facing,0,'YXZ')
   }
   for(const {shoe,matte} of contacts){
     matte.visible=shadow.visible
     if(!matte.visible)continue
     shoe.localToWorld(plant.set(0,-.059,-.047))
     const y=ground.w.floor(plant.x,plant.z)
     matte.position.set(plant.x,y+.018,plant.z)
     matte.rotation.set(-Math.PI/2,-facing,0,'YXZ')
     matte.scale.x=.56
     matte.material.opacity=.763*(1-smooth((plant.y-y-.015)/.23))
   }
   if(e.mode==='lift'&&!view&&vehicles.gondola.visible){
     const car=vehicles.gondola
     const yaw=-car.rotation.y+(c.sign>0?-.72:Math.PI+.49)+.39*Math.sin(time*.21)+.136*Math.cos(time*.37)
     facing=facing==null||!prev||gap(p,prev)>11?yaw:facing+turn(facing,yaw)*(1-Math.exp(-3.14*dt))
     body.visible=true;step=0;sway=0
     body.position.copy(car.position);body.position.y+=.028
     body.rotation.set(0,-facing,car.rotation.z,'YXZ')
     person.pose(journey.stride,0,0,0,{w:{floor:()=>0},floor:0,p:{x:0,z:0},heading:facing,look:yaw+.65*Math.sin(time*.483),breath:time*1.47})
   }else if(e.mode==='bus'&&!view){
     const bus=vehicles.bus
     if(bus.visible){
       body.visible=true;step=0;sway=0
       const yaw=-bus.rotation.y
       facing=facing==null?yaw:facing+turn(facing,yaw)*(1-Math.exp(-3.8*dt))
       body.position.set(0,.219,.016).applyQuaternion(bus.quaternion).add(bus.position)
       body.rotation.set(0,-facing,0,'YXZ')
       person.pose(journey.stride,0,0,0,{w:{floor:()=>0},floor:0,p:{x:0,z:0},heading:facing,look:yaw+.47*Math.sin(time*.53),breath:time*1.48})
     }
   }else body.rotation.z=0
   company(p,time,dt,view);prev=p
 }
 return {frame,body}
}

// Build from the lake's wardrobe without editing its archived rig. The
// hip seam alone needs a private geometry and a fresh bind after fitting.
function dressed(mats,solver,make){
 const actor=traveller(mats,solver)
 const put=(node,id,side=1)=>{
   const mesh=node.children[0]
   mesh.geometry.dispose()
   mesh.geometry=make(id,side);mesh.material=mats.plain
   mesh.castShadow=mesh.receiveShadow=true
 }
 put(actor.torso,'chest');put(actor.head,'face')
 for(const {upper,forearm,side} of actor.arms){put(upper,'arm',side);put(forearm,'hand',side)}
 for(const leg of actor.legs){
   put(leg.leg,'leg',leg.side);put(leg.shin,'shin',leg.side);put(leg.shoe,'shoe',leg.side)
   leg.joint=hemJoint(leg.leg,actor.torso)
 }
 return actor
}
function visitors(scene,mats,trip){
 const crowd=new T.Group();crowd.name='同行游客';scene.add(crowd)
 const fit=outings({season:'autumn'}),pool=[],slots=new Map()
 function borrow(){
   if(pool.length)return pool.pop()
   let stride=1.36
   const rig=fit(mats,motionFor(()=>stride),dressed,slots.size%21)
   const {root}=rig
   root.name='山中游人';root.visible=false
   const shadow=blot(crowd,1.17,.59)
   crowd.add(root)
   const walker={root,shadow,rig,step:0,pace:n=>stride=n}
   walker.world={floor(x,z){
     const {e,d,heading,position,grade}=walker
     if(!e)return position.y-.009
     const shift=Math.sin(heading)*(x-position.x)-Math.cos(heading)*(z-position.z)
     return foot(e,d+shift/Math.hypot(1,grade))
   }}
   return walker
 }
 // Lane coordinates are stored in metres. A held visitor turns, then sets
 // off in the opposite direction; neither the player nor the camera moves.
 const roads=trip.graph.opened.filter(e=>walkable(e)&&e.mode!=='platform'&&e.length>12)
 const plans=[]
 function lane(e,lo,hi,side,person,rate,start){
   const span=hi-lo,rest=2.15+person%4,walk=span/rate
   const id=32+plans.length
   plans.push({id,e,lo,hi,side,person,rate,start,span,walk:walk+.6,rest:rest+(id*2.367)%2.1})
 }
 for(const [i,e] of roads.entries()){
   if(e.id==='court')continue
   const r=rng(2269+i*97),unit=e.mode==='trail'?72:e.mode==='approach'?29:36
   for(let j=0;j<e.length/unit;j++){
     const lo=j*unit+2,hi=Math.min(e.length-2.3,(j+1)*unit-.8)
     if(hi-lo<7)continue
     const style=(3*i+j+1)%16,side=(style%2?1:-1)*Math.min(e.width*.5-.35,r(.5,1.6))
     lane(e,lo,hi,side,style,r(.73,1.28),r(0,80))
   }
 }
 const east=trip.graph.byId.get('court'),arcade=trip.graph.byId.get('arcade')
 for(const [i,s,rate,delay] of [[1,2.43,1.29,5],[4,-2.9,.97,8.35],[7,-1.57,1.1,6.9],[3,1.52,1.05,27]])lane(east,1,14.82,s,i,rate,delay)
 for(const [i,s,rate,delay] of [[9,1.87,1.13,18],[0,-1.52,.91,47],[11,.87,1.35,84],[6,-.8,1.16,101]])lane(arcade,4,129,s,i,rate,delay)
 const rows=[]
 const glances=[
   [8396.94,300.38,-613,2.85,6],[8403.21,300.38,-626.54,1.19,2],[8403.94,300.38,-625.76,-1.73,5],
   [8399.41,300.38,-627.46,-1.93,0],[8377.3,302.95,-618.62,-.83,12],[8378.16,302.95,-618.44,-1.84,15],
   [8380.2,302.95,-605.1,2.84,4],[8380.6,302.95,-605.84,-.34,9],[8387.9,302.95,-542.36,-1.36,14],
   [8388.35,302.95,-541.56,-2.89,2],[8278.9,301.2,-365.4,2.2,10]
 ]
 for(const stop of trip.graph.docks){
   if(stop.high||stop.edge.mode!=='bus')continue
   const pair=stop.id==='south-stop'
   const group=pair?[[5.69,-2.934,-1.69,9],[6.125,-2.384,-2.79,3],[8.17,2.184,-.71,0],[5.459,6.72,-2.071,6]]:
     [[5.68,-4.22,-.721,8],[7.332,1.826,-2.266,2],[6.522,2.566,1.004,5],[6.158,8.641,-2.217,13]]
   for(const [u,v,a,i] of group){
     const [x,z,y]=stop.at(u,v,.107)
     glances.push([x,y,z,stop.yaw+a,i])
   }
 }
 let active=[]
 let quadrant=0,elapsed=0
 function move(p,t){
   const key=Math.round(p.x/33)+Math.round(p.z/33)*2560
   if(key!==quadrant){
     quadrant=key
     active=plans.filter(q=>q.e.pts.some(v=>v.d>=q.lo-1&&v.d<=q.hi+1&&Math.abs(v.x-p.x)<119&&Math.abs(v.z-p.z)<119))
   }
   rows.length=0
   for(const [id,[x,y,z,direction,i]] of glances.entries()){
     if(Math.abs(p.x-x)>65||Math.abs(p.z-z)>65)continue
     rows.push({id,x,y,z,heading:direction+Math.sin(t*.68+i)*.17,i,walk:0,score:Math.hypot(x-p.x,z-p.z),grade:0,speed:0})
   }
   for(const q of active){
     const {e,lo,hi,rate,side,walk,person:i,start,rest}=q
     const duration=walk+rest
     const a=(start+t)%(duration*2),r=a%duration
     const sign=a<duration?1:-1
     const elapsed=Math.min(walk,r)
     const covered=elapsed<.6?elapsed**2/1.2:elapsed>walk-.6?walk-.6-(walk-elapsed)**2/1.2:elapsed-.3
     const d=sign>0?lo+rate*covered:hi-rate*covered
     const pt=path(e,d,side),dist=gap(p,pt)
     if(dist>74||e.id==='busStop'&&d>e.length-20||['to-jade','to-cloud'].includes(e.id)&&d>e.length-14.5)continue
     let target=side
     if(dist>5.2)q.yield=0
     const mobility=e.id==='court'?3.16:e.mode==='platform'?.77:e.width*.5-.261
     if(dist<4.52){
       const across=(p.x-pt.x)*Math.cos(pt.heading)+(p.z-pt.z)*Math.sin(pt.heading)+side
       if(!q.yield&&Math.abs(across-side)<.85){
         const dir=side>=across?1:-1
         const lean=side+dir*(.82-Math.abs(side-across))
         q.yield=Math.abs(lean)<mobility?lean:clamp(across-dir*.85,-mobility,mobility)
       }
       if(q.yield)target=mix(side,q.yield,smooth((4.52-dist)/2.72))
     }
     const v=path(e,d,clamp(target,-mobility,mobility))
     const rot=smooth((r-walk-rest*.64)/(rest*.32))
     const speed=clamp(Math.min(elapsed,walk-elapsed)/.6)
     const around=.56*Math.sin(r*1.73)*(1-speed)
     rows.push({...v,id:q.id,d,e,sign,tangent:v.heading,y:v.y,i,walk:speed,score:dist,heading:v.heading+(sign<0?Math.PI:0)+rot*Math.PI+around,grade:clamp(v.grade*sign,-.39,.39),speed:rate*speed})
   }
 }
 function path(e,d,side){
   const v=e.at(d)
   const a=e.at(d-.83),b=e.at(d+.83)
   v.heading=Math.atan2(b.x-a.x,a.z-b.z)
   v.grade=(b.y-a.y)/Math.max(.001,gap(a,b))
   v.x+=Math.cos(v.heading)*side;v.z+=Math.sin(v.heading)*side
   return v
 }
 return (p,time,dt,view)=>{
   crowd.visible=!view
   if(!crowd.visible)return
   elapsed+=dt
   move(p,elapsed)
   rows.sort((a,b)=>a.score-b.score)
   const kept=new Set(rows.slice(0,19).map(q=>q.id))
   for(const [id,q] of slots)if(!kept.has(id)){
     q.root.visible=q.shadow.visible=false;slots.delete(id);pool.push(q)
   }
   const visible=[]
   for(const q of rows){
     if(!kept.has(q.id))break
     let h=slots.get(q.id)
     if(!h){
       h=borrow()
       const start=q.i%7
       let look=start
       for(let i=0;i<7;i++){
         look=(start+3*i)%7
         if(!visible.some(v=>v.look===look&&gap(q,v.position)<6.4))break
       }
       h.look=look;h.step=q.id*3.855
       h.size=.882+.165*(.5+.5*Math.sin(457.391*q.id))
       h.root.scale.setScalar(h.size)
       h.event={r:{id:q.id},neighbor:{look},scale:h.size}
       slots.set(q.id,h)
     }
     const {root,shadow,rig}=h
     const replace=gap(root.position,q)>5||!root.visible
     const k=replace?1:1-Math.exp(-dt*13)
     root.visible=true
     const pos=root.position
     pos.x=mix(pos.x,q.x,k);pos.z=mix(pos.z,q.z,k);pos.y=mix(pos.y,q.y+.009,k)
     // Separate shoulders without changing progress or hiding a visitor.
     for(const v of visible){
       const d=gap(pos,v.position)
       if(d>.547||Math.abs(v.position.y-pos.y)>.67||d<.001)continue
       const push=.547-d
       pos.x+=(pos.x-v.position.x)*push/d;pos.z+=(pos.z-v.position.z)*push/d
     }
     root.rotation.y+=turn(root.rotation.y,-q.heading)*(replace?1:1-Math.exp(-dt*8.5))
     const stride=cadence(q.speed,q.grade).stride
     h.pace(stride);h.step+=q.speed*dt*Math.PI*2/(stride*h.size)
     Object.assign(h,{position:pos,grade:q.grade,e:q.e,d:q.d,heading:q.tangent??q.heading})
     Object.assign(h.event,{q:pos,floor:pos.y-.009,yaw:-root.rotation.y})
     const footing=rig.outing(h.event,h.world,time)
     rig.pose(h.step,q.walk,0,q.grade,footing)
     shadow.visible=true;shadow.position.copy(pos);shadow.position.y=q.e?foot(q.e,q.d)+.02:pos.y+.014
     shadow.rotation.set(-Math.PI/2+Math.atan(q.grade),root.rotation.y,0,'YXZ')
     visible.push(h)
   }
 }
}

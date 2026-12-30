import {onLine} from '../math.js'
import {districts} from './cast.js'
const pi=Math.PI,two=2*pi
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
const between=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const square=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2
const seed=(o,f,l)=>({x:o.at[0]+Math.sin(o.yaw)*f+Math.cos(o.yaw)*l,z:o.at[1]-Math.cos(o.yaw)*f+Math.sin(o.yaw)*l})
const mix=(v,n,r,t)=>n+(v-n)*Math.exp(-r*t)
const pathSnapshot=(w,q)=>w.path(q.x,q.z)

function safe(w,q,doors=[],allowGrass=true){
 if(!w.walkable(q.x,q.z,.28)||w.building(q.x,q.z))return false
 if(doors.some(b=>square(q,b.land)<2.6))return false
 const p=pathSnapshot(w,q)
 if(p&&(p.p.type===1||p.r<.18)||!allowGrass&&!p)return false
 return Number.isFinite(w.floor(q.x,q.z))
}
function footroom(w,q,doors){
 if(!safe(w,q,doors))return false
 const y=w.floor(q.x,q.z)
 for(const [dx,dz] of [[-.38,0],[.38,0],[0,-.38],[0,.38]]){
  const p={x:q.x+dx,z:q.z+dz}
  if(!w.walkable(p.x,p.z,.21)||Math.abs(w.floor(p.x,p.z)-y)>.25)return false
 }
 return true
}
function standBy(w,p,all,doors,near=1.45){
 const test=q=>footroom(w,q,doors)&&!all.some(a=>square(a.stand??a.q,q)<.93**2)
 if(test(p))return {x:p.x,z:p.z}
 for(let r=.29;r<=near;r+=.29)for(let i=0;i<12;i++){
  const a=i*.52359877559+r*.67
  const q={x:p.x+Math.cos(a)*r,z:p.z+Math.sin(a)*r}
  if(test(q))return q
 }
 return null
}
function laneBy(w,p,crowdIndex,doors){
 // Restrict every promenade extra to the same pre-existing pedestrian line;
 // grass has hosts only. Avoid high vehicular decks and narrow bridges.
 const offsets=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-2.3,2.3],[2.3,2.3],[-2.3,-2.3],[2.3,-2.3],[-4.2,0],[4.2,0],[0,-4.2],[0,4.2]]
 for(const [dx,dz] of offsets){
  const at=pathSnapshot(w,{x:p.x+dx,z:p.z+dz})
  if(!at||!at.p.segments.length||at.p.type===1||at.p.type===3&&at.p.w<4.9||at.p.w<1.74||at.p.rise>2.55)continue
  const origin=at.e.d+at.d,steps=at.p.segments,total=at.p.len
  const side=crowdIndex%2?1:-1
  const flank=Math.min(1.58,Math.max(.25,(at.p.w*.5-.48)*.48))
  const lateral=[flank*side,flank*side*.62,-flank*side,.35*side,0]
  for(const off of lateral){
   if(!safe(w,onLine(steps,origin,off),doors,false))continue
   let lo=origin,hi=origin
   for(let d=.39;d<=10.2&&origin-d>.2;d+=.39){
    if(!safe(w,onLine(steps,origin-d,off),doors,false))break
    lo=origin-d
   }
   for(let d=.39;d<=10.2&&origin+d<total-.2;d+=.39){
    if(!safe(w,onLine(steps,origin+d,off),doors,false))break
    hi=origin+d
   }
   if(hi-lo>=4.3)return {p:at.p,lo,hi,s:clamp(origin,lo+.51,hi-.51),o:off,home:off,max:flank,dir:side}
  }
 }
 return null
}
export function makeNeighborhoods(w,doors=[]){
 const all=[]
 for(const zone of districts){
  const found=[],origin={x:zone.at[0],z:zone.at[1]}
  if(zone.host){
   const q=standBy(w,zone.host,found,doors,2.0)
   if(q)found.push({kind:'host',nid:'host-'+zone.host.key,profile:zone.host,stand:q,q:{...q},yaw:bearing(q,origin),path:null,look:zone.host.look})
  }
  if(zone.pair){
   const p=seed(zone,...zone.pair)
   const a=standBy(w,p,found,doors,2.03)
   const b=a&&standBy(w,seed(zone,zone.pair[0]+.44,zone.pair[1]+(zone.pair[1]<0?-1.05:1.05)),[...found,{stand:a}],doors,1.12)
   if(a&&b&&between(a,b)<1.81){
    found.push({kind:'pair',nid:zone.key+'-a',stand:a,q:{...a},look:1,yaw:bearing(a,b),mate:b,actor:0})
    found.push({kind:'pair',nid:zone.key+'-b',stand:b,q:{...b},look:3,yaw:bearing(b,a),mate:a,actor:1})
   }
  }
  let walkers=0
  const add=(p,i)=>{
   if(walkers>=zone.walk)return
   const lane=laneBy(w,p,i,doors)
   if(!lane)return
   const q=onLine(lane.p.segments,lane.s,lane.o)
   if(found.some(a=>square(a.q,q)<1.028**2)||square(q,origin)>zone.spread**2)return
   const ahead=onLine(lane.p.segments,clamp(lane.s+lane.dir*.47,lane.lo,lane.hi),lane.o)
   found.push({kind:'walk',nid:zone.key+'-w'+i,look:(found.length+i)%7,lane,q,
    yaw:bearing(q,ahead),phase:(i%9+.5)*.44,gait:0,speed:0,pace:.73+(i%5)*.169})
   walkers++
  }
  for(let i=0;i<zone.walk;i++)add(seed(zone,3.8+i*2.53,((i*7)%9-4)*.89),i)
  // Some sightlines face water, not the footpath (e.g. the fish pond).
  // Search around the actual viewpoint instead of putting pedestrians on
  // the water, a narrow deck, or a decorative invisible straight segment.
  if(walkers<zone.walk){
   let i=24
   for(const radius of [7.3,11.8,16.4,20.5,24.5]){
    for(let j=0;j<11&&walkers<zone.walk;j++){
     const a=zone.yaw+(j/11+radius*.018)*two
     add({x:origin.x+radius*Math.sin(a),z:origin.z-radius*Math.cos(a)},i++)
    }
    if(walkers>=zone.walk)break
   }
  }
  for(const a of found){a.zone=zone.key;a.index=all.length+700;a.clock=-Infinity;all.push(a)}
 }
 return all
}
function sweep(w,q,n,doors,allowGrass){
 if(!safe(w,n,doors,allowGrass)||Math.abs(w.floor(n.x,n.z)-w.floor(q.x,q.z))>.23||
    w.passage?.crosses?.(q.x,q.z,n.x,n.z))return false
 return true
}
function fits(q,others,person,unit=.66){
 return (!person||square(person,q)>.72**2)&&!others.some(p=>square(p,q)<unit*unit)
}
function advanceStatic(a,w,others,person,h,doors){
 let aim=a.stand
 if(person&&square(person,aim)<1.16**2){
  const dx=aim.x-person.x,dz=aim.z-person.z,f=between(aim,person)
  const next={x:aim.x+dx*.36/Math.max(.11,f),z:aim.z+dz*.36/Math.max(.11,f)}
  if(safe(w,next,doors)&&fits(next,others,person))aim=next
 }
 const delta=between(aim,a.q),part=Math.min(1,h*.59/Math.max(.00001,delta))
 const next={x:a.q.x+(aim.x-a.q.x)*part,z:a.q.z+(aim.z-a.q.z)*part}
 if(sweep(w,a.q,next,doors,true)&&fits(next,others,person)){
  a.speed=between(a.q,next)/Math.max(.01,h);a.phase=(a.phase??0)+between(a.q,next);a.q=next
 }else a.speed=0
}
function advanceWalker(a,w,others,person,h,doors){
 const n=a.lane,len=n.hi-n.lo
 const edge=n.dir>0?n.hi-n.s:n.s-n.lo
 if(edge<.075&&a.speed<.20)n.dir*=-1
 const remaining=n.dir>0?n.hi-n.s:n.s-n.lo
 const target=Math.min(a.pace,.132+Math.sqrt(Math.max(0,remaining)*.98))
 const v=mix(a.speed,target,a.speed<target?4.4:8.1,h)
 let nextS=clamp(n.s+n.dir*h*v,n.lo,n.hi)
 let dir=person?(n.o>0?1:-1):Math.sign(n.home)
 if(!dir)dir=n.dir
 const lead=onLine(n.p.segments,clamp(nextS+1.18*n.dir,n.lo,n.hi),n.o)
 if(person&&square(person,lead)<1.39**2){
  const right=onLine(n.p.segments,nextS,n.o+.45)
  dir=square(right,person)>square(lead,person)?1:-1
 }
 const o1=clamp(n.o+dir*h*.84,-n.max,n.max)
 const reset=mix(n.o,n.home,3.3,h)
 const opts=[[nextS,reset],[nextS,o1],[nextS,clamp(n.o-dir*h*.89,-n.max,n.max)],[n.s,o1]]
 let speed=0
 for(const pair of opts){
  let [f,g]=pair,q=onLine(n.p.segments,f,g)
  const upper=h*1.86
  for(let i=0;i<3&&between(a.q,q)>upper+.000001;i++){
   const ratio=upper/Math.max(.00001,between(a.q,q))*.93
   f=n.s+(f-n.s)*ratio;g=n.o+(g-n.o)*ratio
   q=onLine(n.p.segments,f,g)
  }
  if(between(a.q,q)>upper+.00001)continue
  if(!sweep(w,a.q,q,doors,false)||!fits(q,others,person))continue
  const distance=between(a.q,q)
  const head=onLine(n.p.segments,clamp(f+n.dir*.39,n.lo,n.hi),g)
  if(square(q,head)>.016)a.yaw+=turn(a.yaw,bearing(q,head))*(1-Math.exp(-h*6.8))
  a.q=q;n.s=f;n.o=g;a.phase+=distance
  speed=distance/Math.max(.01,h)
  break
 }
 a.speed=mix(a.speed,speed,14,h)
}
export function stepNeighborhood(w,active,t,person,doors=[],looking=null){
 const direct=[]
 for(const a of active){
  const lapse=Number.isFinite(a.clock)?clamp(t-a.clock,0,.22):0
  a.clock=t
  const n=Math.max(1,Math.ceil(lapse/.038)),h=lapse/n
  for(let i=0;i<n;i++){
   const occupied=[...direct,...active.filter(b=>b!==a&&!direct.includes(b.q)).map(b=>b.q)]
   if(a.kind==='walk')advanceWalker(a,w,occupied,person,h,doors)
   else {
    advanceStatic(a,w,occupied,person,h,doors)
    const face=a.kind==='pair'?a.mate:looking?.id===a.nid&&looking.person?looking.person:null
    if(face)a.yaw+=turn(a.yaw,bearing(a.q,face))*(1-Math.exp(-h*6.3))
   }
  }
  direct.push(a.q)
 }
 return active
}
const props=(api,R)=>{
 if(!api.Model)return {}
 const kit={}
 for(const name of ['book','camera','glass']){
  const m=new api.Model(),s=m.solid
  if(name==='book'){
   s.box(.008,-.05,.005,.163,.23,.023,0x846041)
   s.box(.011,-.05,-.008,.141,.203,.012,0xf1e2bc)
   for(let i=0;i<4;i++)s.box(.024,-.052-i*.021,-.016,.077,.003,.002,0x8c9581)
  }else if(name==='camera'){
   s.box(0,-.047,0,.123,.085,.066,0x292e2c)
   s.tube([.004,-.052,-.028],[.004,-.052,-.086],.036,.033,0x425956,10,true)
   s.orb(.004,-.052,-.085,.025,.025,.008,0x668381,10,5)
  }else{
   for(const x of [-.024,.024]){
    s.tube([x,-.048,.016],[x,-.06,-.061],.023,.019,0x1f302a,10)
    s.orb(x,-.06,-.06,.017,.017,.004,0x6c9b80,9,4)
   }
  }
  kit[name]=m.build(R.mats,'过客物件 · '+name)
 }
 return kit
}
function actionPose(h,a,t,social){
 const d=social?.gesture(a,t)
 let lift=d?.lift??0,nod=d?.nod??0
 if(!d&&a.kind==='pair'){
  // A small uncued exchange: one makes a gesture, then the other nods.
  // Reciprocal timing is not the same phase applied to both people.
  const cycle=(t*.71+(a.index%11)*.33)%12
  if(cycle>3+a.actor*1.6&&cycle<4+a.actor*1.6)lift=Math.sin(pi*(cycle-3-a.actor*1.6))*.63
  if(Math.abs(cycle-(a.actor?3.88:5.42))<.4)nod=.10*Math.cos((cycle-(a.actor?3.88:5.42))*pi/.8)
 }
 if(a.profile&&!d)lift*=.22
 if(lift){
  const arm=h.arms[1]
  arm.upper.rotation.x+=.64*lift
  arm.upper.rotation.z+=.29*lift
  arm.forearm.rotation.x+=1.12*lift
  arm.forearm.rotation.z+=.12*lift
 }
 if(nod)h.torso.rotation.x+=nod*.25
 if(a.profile?.prop==='book'&&!lift){
  const arm=h.arms[0]
  arm.upper.rotation.x+=.39;arm.forearm.rotation.x+=.48
  arm.upper.rotation.z-=.093
 }
}

export function mountNeighbors(game,api){
 const {people,R,w}=game
 if(!api?.gathering||!api?.updateWalker||!api?.groundSlope||!api?.strideLength)return null
 const doors=game.night.shore?.activeBerths??[]
 const all=makeNeighborhoods(w,doors),physicalProps=props(api,R)
 const original=people.update,oldShadow=people.shadow
 // Articulated ground-material silhouettes still use the original 12
 // slots. The extra people get this same lighter contact shadow.
 const shadow=new oldShadow.constructor(oldShadow.geometry,oldShadow.material,people.pool.length)
 shadow.name='西湖过客 · 鞋底接触';shadow.count=0
 shadow.renderOrder=oldShadow.renderOrder;shadow.frustumCulled=false
 shadow.instanceMatrix.setUsage(oldShadow.instanceMatrix.usage)
 people.root.remove(oldShadow);people.root.add(shadow);people.shadow=shadow
 let visible=[],localPeople=[],mainT=NaN
 const extraCache=new Map()
 people.update=function(position,t,person=null){
  if(position.y>=210||game.ex.mode==='air'){
   people.root.visible=false;people.occupied=[];visible=[];localPeople=[];shadow.count=0;return
  }
  people.root.visible=true
  const nearest=all.filter(a=>square(a.q,position)<63**2)
   .sort((a,b)=>(a.kind==='host'?-30:0)+square(a.q,position)-(b.kind==='host'?-30:0)-square(b.q,position))
  const active=nearest.slice(0,R.mobile?11:15)
  const social=game.night.social
  stepNeighborhood(w,active,t,person,doors,social?.facing)
  const limit=R.quality==='eco'?13:R.mobile?15:R.soft?17:18,candidates=[]
  for(const a of active){
   if(!safe(w,a.q,doors)||person&&square(a.q,person)<.58**2||candidates.some(b=>square(a.q,b.q)<.612**2))continue
   candidates.push(a)
  }
  const reserved=new Set(),data=[],base=api.gathering(w,people.routes,position,t,person,Math.max(5,limit-candidates.length+1))
  for(const a of candidates){
   const look=a.look,slot=[look,look+7,look+14].find(k=>!reserved.has(k))??
    people.pool.findIndex((_,i)=>!reserved.has(i))
   if(slot<0)break
   reserved.add(slot)
   data.push({r:{id:a.index},q:a.q,d:a.phase??0,yaw:a.yaw,p:0,scale:1-(a.index%4)*.035,floor:w.floor(a.q.x,a.q.z),speed:a.speed??0,slot,neighbor:a})
  }
  for(const old of base){
   if(data.length>=limit)break
   if(data.some(d=>square(d.q,old.q)<.69**2))continue
   const look=old.slot%7
   const slot=[old.slot,look,look+7,look+14].find(i=>!reserved.has(i)&&i<people.pool.length)
   if(slot===undefined)continue
   reserved.add(slot)
   data.push({...old,slot})
  }
  for(const h of people.pool)h.root.visible=false
  for(const obj of extraCache.values())obj.visible=false
  for(let i=0;i<data.length;i++){
   const e=data[i],h=people.pool[e.slot]
   api.updateWalker(h,e,w,t,shadow,i,api.groundSlope,api.strideLength)
   if(e.neighbor){
    const a=e.neighbor
    actionPose(h,a,t,social)
    const prop=a.profile?.prop
    if(prop&&physicalProps[prop]){
     let accessory=extraCache.get(a.nid)
     if(!accessory){accessory=physicalProps[prop].clone(true);extraCache.set(a.nid,accessory)}
     if(accessory.parent!==h.arms[0].forearm)h.arms[0].forearm.add(accessory)
     accessory.position.set(-.016,-.177,-.045)
     accessory.rotation.set(.02,.05,.14)
     accessory.visible=true
    }
   }
  }
  if(data.length)shadow.instanceMatrix.needsUpdate=true
  shadow.count=data.length;people.occupied=data
  visible=data.filter(d=>d.neighbor?.kind==='host').map(d=>({...d,q:{...d.q}}))
  localPeople=data;mainT=t
 }
 return {
  all,get hosts(){return visible},get cast(){return localPeople},get drawnAt(){return mainT},
  restore(){people.update=original;people.root.remove(shadow);people.root.add(oldShadow);people.shadow=oldShadow;shadow.dispose?.()}
 }
}

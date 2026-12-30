// One traveller and one cursor. Camera and maps observe the same metres.
import {cadence} from './gait.mjs'
import {orientation} from './orientation.mjs'
import {gap,clamp,mix,smooth,bearing,walkable,entrances,locations,denied,named,title,lines} from './routes.mjs'

export function sideRoom(edge,d){
 if(!walkable(edge)||edge.stop)return 0
 if(edge.mode==='platform')return Math.min(edge.width*.5-.325,.712)
 const rim=Math.max(.135,edge.width*.5-.384)
 // Reserve shoulder space before a turn, never snap the actor sideways.
 if(edge.id==='court')return mix(3.1,1.692,smooth((d-10)/7.26))
 if(edge.id==='arcade')return mix(1.987,1.45,smooth((d-82)/18))
 return rim
}
export function pathPoint(edge,d,sign=1,offset=0){
 const p=edge.at(d)
 const span=edge.mode==='bus'?5:edge.mode==='lift'?7:Math.min(1.6,edge.length*.25)
 const a=edge.at(d-span),b=edge.at(d+span)
 p.heading=bearing(a,b)+(sign<0?Math.PI:0)
 p.grade=edge.stop?0:(b.y-a.y)*sign/(gap(a,b)||1)
 if(offset){
   offset=clamp(offset,-sideRoom(edge,d),sideRoom(edge,d))
   const w=smooth(Math.min(d,edge.length-d)/(edge.mode==='approach'?3:1.8))
   p.x+=Math.cos(p.heading)*offset*w;p.z+=Math.sin(p.heading)*offset*w
 }
 return p
}
// Contact points are 2.635 m ahead and 2.538 m behind the shuttle's
// centre. Solve one rigid axle plane from the two longitudinal samples.
// Over a crest, the road height at the midpoint is not the ride height.
export function axlePose(edge,d,sign){
 const front=2.635,rear=2.538,span=front+rear
 const a=edge.at(d+front*sign),b=edge.at(d-rear*sign)
 const angle=Math.asin(clamp((a.y-b.y)/span,-1,1))
 const height=(a.y*rear+b.y*front)/span+.017/Math.cos(angle)
 return {height,angle}
}
const leg=(edge,sign)=>({edge,sign,from:sign>0?edge.a:edge.b,to:sign>0?edge.b:edge.a})
const distanceToEnd=(edge,d,sign)=>sign>0?edge.length-d:d
const along=(v,sign)=>sign===1?v:v.toReversed()
const speedFor=e=>e.mode==='lift'?16:e.mode==='bus'?9:1.72
const price=(e,d)=>d/speedFor(e)

export function nearestPoint(edges,x,z,range=Infinity){
 let found=null,small=range*range
 for(const edge of edges){
   if(edge.limited)continue
   const pts=edge.pts
   for(let i=1;i<pts.length;i++){
     const a=pts[i-1],b=pts[i]
     const u=b.x-a.x,v=b.z-a.z
     const t=clamp(((x-a.x)*u+(z-a.z)*v)/(u*u+v*v||1))
     const dist=(a.x+u*t-x)**2+(a.z+v*t-z)**2
     if(dist<small){small=dist;found={edge,d:mix(a.d,b.d,t),gap:Math.sqrt(dist)}}
   }
 }
 return found
}
export const tours=[
 {name:'东海入山',end:'石笋矼',gate:'east',intro:'白亭站 · 东海索道 · 轩辕云道'},
 {name:'玉屏迎客',end:'迎客松',gate:'south',intro:'慈光阁站 · 玉屏索道 · 玉屏楼'},
 {name:'云谷寻松',end:'始信峰',gate:'south',intro:'云谷寺站 · 白鹅岭 · 黑虎松'},
 {name:'松谷登阶',end:'北海',gate:'north',intro:'北门登山步道 · 北海'},
 {name:'天海观云',end:'光明顶',gate:'east',intro:'东海索道 · 白鹅岭 · 光明顶'},
 {name:'西海望峰',end:'排云亭',gate:'north',intro:'松谷 · 狮林 · 排云亭'}
]
export const homeName=n=>title(n).replace('月台','')
function allowed(graph,key){
 return !denied.has(key)&&!!graph.at(key)?.links.length
}
export function placeIndex(g){
 const places=new Map()
 const special=new Map([['黄山东大门','东门前庭'],['黄山北大门','北门上客处'],['黄山南大门','南门上客处'],['慈光阁景交新站','慈光阁车场'],['温泉景区','温泉岔口']])
 const foot=g.opened.filter(e=>e.mode==='trail')
 const guard=new Set(['gate','lift','station','junction'])
 for(const pin of locations.values()){
   const {name,kind,xz:[x,z]}=pin
   const block=denied.get(name)
   const key=special.get(name)||name
   let target
   if(!block&&allowed(g,key))target={key,name}
   else if(!block&&!guard.has(kind)){
     const spot=nearestPoint(foot,x,z,62)
     if(spot)target={...spot,name}
   }
   if(target?.key)target.gap=gap(g.at(key),{x,z})
   const local=special.has(name)||name==='东门游客中心'
   places.set(name,{...pin,x,z,target,block,local})
 }
 for(const node of g.nodes.values()){
   const name=node.key
   if(!named(name)||places.has(name)||!allowed(g,name)||/(月台|吊厢|车位)$/.test(name)||Array.from(special.values()).slice(0,3).includes(name))continue
   places.set(name,{name,kind:'service',region:'沿途',x:node.x,z:node.z,xz:[node.x,node.z],target:{name,key:name},local:true})
 }
 // A search for a ropeway offers the corresponding journey, never a
 // teleport onto its cable. Closed lines receive a read-only record.
 for(const line of lines){
   const xz=line.xz[Math.floor(line.xz.length/2)]
   const destination=line.ends?.[1]||'石笋矼'
   const v=places.get(destination)
   places.set(line.name,{name:line.name,kind:'line',region:v?.region||'沿途',xz,x:xz[0],z:xz[1],
     aliases:line.kind==='lift'?['缆车',...line.ends]:['栈道','东海栈道'],target:denied.has(line.name)?null:v?.target,block:denied.get(line.name),destination,line})
 }
 return places
}
export function findPlan(g,current,goal){
 if(!goal||denied.has(goal.name)||goal.key&&!allowed(g,goal.key)||goal.edge?.limited)return null
 const {edge,d}=current
 if(!goal.key&&(!goal.edge||!g.opened.includes(goal.edge)||!Number.isFinite(goal.d)||goal.d<0||goal.d>goal.edge.length))return null
 let best=null
 function offer(parts){
   const steps=parts.filter(v=>Math.abs(v.end-v.start)>.00001)
   const length=steps.reduce((m,s)=>m+Math.abs(s.end-s.start),0)
   const time=steps.reduce((m,s)=>m+price(s.edge,Math.abs(s.end-s.start)),0)
   if(!best||time<best.time)best={steps,goal,length,time}
 }
 if(goal.edge===edge)offer([{...leg(edge,goal.d>=d?1:-1),start:d,end:goal.d}])
 for(const s of [1,-1]){
   const first={...leg(edge,s),start:d,end:s===1?edge.length:0}
   const options=goal.key?[{key:goal.key}]:[1,-1].map(i=>({key:i===1?goal.edge.a:goal.edge.b,last:{...leg(goal.edge,i),start:i===1?0:goal.edge.length,end:goal.d}}))
   for(const {key,last} of options){
     const joins=g.fastest(first.to,key)
     if(!joins)continue
     const parts=[first,...joins.map(v=>({...v,start:v.sign===1?0:v.edge.length,end:v.sign===1?v.edge.length:0}))]
     if(last)parts.push(last)
     offer(parts)
   }
 }
 return best
}
export function journey(graph){
 const index=placeIndex(graph),guide=orientation(graph)
 const listeners=new Set()
 let current=null,queue=[],goal=null,branch=null,reverse=false
 let blocked=false,distance=0,arrived='',pace=2,anim=0,velocity=0,doors=0
 const gates=new Map([['east','court'],['south','south-stop'],['north','north-stop']])
 const publicState={
   graph,index,guide,canStart,get current(){return current},get queue(){return queue},get goal(){return goal},get branch(){return branch},
   get arrived(){return arrived},get pace(){return pace},get velocity(){return velocity},get stride(){return anim},stepLength:1.38,run:0,
   get doors(){return doors},get distance(){return distance},auto:false,odometer:0,travelled:[],gate:'east',trip:'',
   get backing(){return reverse&&velocity>.001},get direction(){return current.sign*(state.backing?-1:1)},
   position:()=>pathPoint(current.edge,current.d,current.sign,current.offset),
   onChange:fn=>listeners.add(fn),start,restart,resume,plan,go,select,advance,reverse:flip,pause,stop,restore,snapshot,describe,
   setPace:n=>{pace=clamp(n,.5,24);notify('pace')},remaining,near:()=>reached(),choose,trail:()=>routeLine(),here:()=>currentLabel(),
   free:()=>!blocked,freeze:set=>{blocked=set}
 }
 const state=publicState
 function notify(event){for(const f of listeners)f(event)}
 function enter(edge,sign,d,offset=0){
   if(!edge||edge.limited)throw Error('restricted edge')
   doors=!walkable(edge)&&current?.edge.stop?.edge===edge?1:0
   current={edge,sign,d:clamp(d,0,edge.length),offset}
 }
 function start(which='east',destination){
   if(!gates.has(which))return false
   state.gate=which;state.auto=false;state.odometer=0;state.travelled=[]
   distance=anim=velocity=0;reverse=false;branch=null;arrived=''
   enter(graph.byId.get(gates.get(which)),1,0)
   queue=[];goal=null;state.trip=''
   if(!destination||!go(destination,false))go(entrances[which].default,false)
   notify('start');return true
 }
 function canStart(name){
   const q=index.get(name),p=q?.target
   if(!p||q.block||['line','vignette','trail'].includes(q.kind))return false
   if(p.edge)return walkable(p.edge)&&!p.edge.limited
   return !!graph.at(p.key)?.links.some(v=>walkable(v.edge))
 }
 function restart(name){
   const gate=Object.keys(entrances).find(k=>'黄山'+entrances[k].name===name)
   if(gate)return start(gate)
   const place=index.get(name),point=place?.target
   if(!canStart(name))return false
   const node=point.key&&graph.at(point.key)
   if(!node&&!point.edge)return false
   const link=node?.links.find(q=>q.edge.mode==='trail')||
     node?.links.find(q=>q.edge.stop)||node?.links.find(q=>walkable(q.edge))
   const edge=link?.edge||point.edge
   if(!edge||edge.limited||!walkable(edge))return false
   const sign=link?.sign??(point.d<edge.length*.5?1:-1)
   const d=link?(sign===1?0:edge.length):point.d
   if(!restore({gate:state.gate,id:edge.id,d,sign,offset:0,pace}))return false
   const exit=node?.links.find(q=>q.edge.id.endsWith('-exit'))?.edge
   const board=node?.links.find(q=>q.edge.stop?.edge.mode==='lift')?.edge
   const arrival=exit?({east:'石笋矼',yuping:'迎客松',yungu:'始信峰'})[exit.id.slice(0,-5)]:
     board&&!board.stop.high?board.stop.edge.upper.key.replace('月台',''):name==='北门登山步道'?'北海':''
   if(arrival)go(arrival,false)
   return true
 }
 function plan(target){
   if(typeof target==='string')target=index.get(target)?.target||(!denied.has(target)&&graph.at(target)?{name:target,key:target}:null)
   return target?findPlan(graph,current,target):null
 }
 function direct(s){
   if(s.edge===current.edge){
     if(s.sign!==current.sign)current.offset*=-1
     current.sign=s.sign
   }else{
     if(gap(state.position(),s.edge.at(s.start))>.06)throw Error('jump between sections')
     enter(s.edge,s.sign,s.start)
   }
 }
 function go(target,run=true){
   const p=plan(target)
   if(!p)return false
   queue=p.steps;goal={...p.goal,total:p.length};arrived='';branch=null;reverse=false
   state.auto=!!queue.length&&run
   if(queue.length)direct(queue[0])
   else arrived=homeName(goal.name)
   state.trip='';notify('plan');return true
 }
 function select(name,run=true){
   const tour=tours.find(t=>t.name===name)
   if(!tour||!go(tour.end,run))return false
   state.trip=name;notify('tour');return true
 }
 function flip(){
   const away=branch?-branch.dir:-current.sign
   if(current.sign!==away)current.offset*=-1
   current.sign=away;queue=[];goal=null;state.trip='';state.auto=false
   arrived='';branch=null;velocity=0;reverse=false;notify('reverse')
 }
 function pause(){state.auto=false;velocity=0;notify('pause')}
 function stop(){queue=[];goal=null;state.trip='';branch=null;arrived='';pause()}
 function resume(){
   if(branch)return false
   if(arrived){
     const next=continuation()
     if(next)return go(next,true)
     if(terminal())flip()
     arrived='';goal=null
   }
   state.auto=true;notify('resume');return true
 }
 function reached(){
   if(current.d<.015)return current.edge.a
   if(current.edge.length-current.d<.015)return current.edge.b
   return ''
 }
 function terminal(){
   const n=reached()
   if(!n||graph.at(n).links.length>1)return false
   const {edge,sign}=current
   return sign===1?n===edge.b:n===edge.a
 }
 function continuation(){
   const n=reached(),edge=current.edge
   if(!n)return ''
   const station=graph.at(n).links.find(q=>q.edge.stop)?.edge
   if(station&&station.stop.high===false&&station.stop.edge.mode==='lift'){
     const lift=station.stop.edge
     return edge===station?({east:'东门前庭',yuping:'南门上客处',yungu:'南门上客处'})[lift.id]:
       lift.upper.key.replace('月台','')
   }
   const upper=graph.at(n).links.find(q=>q.edge.id.endsWith('-exit'))?.edge
   if(upper){
     const id=upper.id.slice(0,-5)
     return edge===upper?({east:'石笋矼',yuping:'迎客松',yungu:'始信峰'})[id]:graph.byId.get(id).lower.key
   }
   if(n==='北门登山步道')return edge.id==='pine-walk'?'北海':'北门上客处'
   return ''
 }
 function remaining(){
   if(!queue.length)return arrived?0:distanceToEnd(current.edge,current.d,state.direction)
   return queue.reduce((m,v,j)=>m+Math.abs(v.end-(j?v.start:current.d)),0)
 }
 function choose(i,run=true){
   if(!branch||!branch.exits[i])return false
   const e=branch.exits[i]
   queue=[];goal=null;arrived='';state.trip='';branch=null;reverse=false
   enter(e.edge,e.sign,e.sign===1?0:e.edge.length)
   state.auto=run;notify('fork');return true
 }
 function freeNext(dir){
   const n=dir===1?current.edge.b:current.edge.a
   const exits=graph.at(n).links.filter(q=>q.edge!==current.edge)
   if(exits.length===1){
     const next=exits[0]
     enter(next.edge,next.sign*(dir===current.sign?1:-1),next.sign===1?0:next.edge.length)
     notify('section')
     return true
   }
   state.auto=false;velocity=0
   if(exits.length){branch={n,exits:guide.exits(current.edge,current.d,dir,exits),dir};notify('junction')}
   else{arrived=title(n);notify('end')}
   return false
 }
 function advance(dt,axis=0,side=0,boost=false){
   if(blocked)return
   if(axis||side){
     if(state.auto){state.auto=false;notify('manual')}
     if(arrived){arrived='';goal=null;state.trip='';notify('manual')}
   }
   if(branch){
     if(axis<0&&branch.dir===current.sign||axis>0&&branch.dir!==current.sign)branch=null
     else{velocity=0;return}
   }
   if(axis<0&&queue.length){queue=[];goal=null;state.trip='';notify('manual')}
   const sign=axis<0?-1:axis>0||state.auto?1:0
   if(!sign&&!side){velocity=0;return}
   if(sign)reverse=sign<0
   let left=clamp(dt,0,.1)
   let step=0
   for(let i=0;left>.0000001&&i<12;i++){
     const {edge,d}=current,dir=current.sign*sign
     const boarding=edge.mode==='lift'||edge.mode==='bus'
     const chance=sign<0?0:queue.length
     const end=chance?queue[0].end:dir>0?edge.length:0
     const active=state.auto?pace:1
     const station=d<=.00001?edge.lower:d>=edge.length-.00001?edge.upper:null
     if(station&&sign){
       const opening=dir===(station.high?1:-1)
       const goal=opening?1:0
       const delay=Math.min(left,Math.abs(goal-doors)*.86)
       if(delay>.0000001){
         doors=clamp(doors+(opening?1:-1)*delay/.86)
         left-=delay
         if(left<.0000001)break
       }
       doors=goal
     }
     const rail=edge.mode==='lift'
     const destination=distanceToEnd(edge,d,dir)
     let rate
     if(boarding){
       let dist=Math.min(edge.lower?d:Infinity,edge.upper?edge.length-d:Infinity)
       if(rail&&edge.corner!=null)dist=Math.min(dist,Math.abs(d-edge.corner)*1.24)
       const cruise=speedFor(edge)*Math.min(active,rail?4.9:3.5)
       const approach=mix(1.24,Math.min(cruise,rail?4.9:4.2),smooth(dist/13))
       rate=mix(approach,cruise,smooth((dist-6)/(rail?97:45)))
       if(!rail){
         const junction=edge.apronStart?d:edge.apronEnd?edge.length-d:Infinity
         const brake=1.67+2.32*smooth(junction/6.5)
         rate=mix(Math.min(rate,brake),rate,smooth((junction-5.5)/24))
       }
     }else{
       const max=edge.stop?1.52:edge.mode==='platform'?3.62:edge.id==='court'?5.52:Infinity
       rate=Math.min(max,(boost&&!state.auto?4.5:1.72)*active)
       if(chance&&queue[1]?.edge.stop)rate=Math.min(rate,1.69+smooth(destination/8)*5.21)
     }
     const delta=sign?Math.min(rate*left,Math.abs(end-d)):0,used=sign?delta/rate:left
     if(walkable(edge)){
       const line=sideRoom(edge,d+dir*delta)
       current.offset=clamp(current.offset+side*used*(boost?3.4:1.64),-line,line)
       if(state.auto)current.offset*=Math.exp(-used*3)
       const a=edge.at(d-.718),b=edge.at(d+.718)
       const slope=(b.y-a.y)/(gap(a,b)||1)
       const gait=cadence(rate,slope,!!edge.stop)
       state.stepLength=gait.stride;state.run=gait.run
       // Accelerated sightseeing advances the clock, but a visible pose
       // should not alias between the two feet at extreme view speeds.
       const stepDistance=Math.min(delta,5.47*used)
       anim+=(stepDistance*sign+Math.abs(side)*used)*Math.PI*2/gait.stride
     }
     current.d+=dir*delta;distance+=delta;state.odometer+=delta;step+=delta;left-=used
     const ink=state.travelled.at(-1)
     if(!ink||distance-ink.s>=(boarding?12:2.6)){
       state.travelled.push({...edge.at(current.d),s:distance})
       if(state.travelled.length>1400)state.travelled.splice(0,160)
     }
     if(!sign||Math.abs(end-current.d)>.00001)break
     current.d=end
     if(chance){
       queue.shift()
       if(queue.length){direct(queue[0]);notify('section');continue}
       state.auto=false;arrived=homeName(goal.name)
       if(goal.key==='温泉岔口'&&current.edge.id==='spring'){
         arrived='';goal=null;freeNext(dir)
       }else notify('arrive')
       break
     }
     if(!freeNext(dir))break
   }
   velocity=step/(dt||1)
 }
 function routeLine(){
   const active=queue.length?queue:[{edge:current.edge,sign:state.direction,start:current.d,end:state.direction===1?current.edge.length:0}]
   return active.map((q,i)=>{
     const start=i?q.start:current.d
     return {mode:q.edge.mode,illustration:q.edge.illustration,path:[q.edge.at(start),...along(q.edge.pts,q.sign).filter(p=>q.sign*(p.d-start)>0&&q.sign*(q.end-p.d)>0),q.edge.at(q.end)]}
   })
 }
 function currentLabel(){
   const {edge,d}=current
   return guide.locate(edge,d,state.direction)
 }
 function describe(){
   const {edge,d}=current,sign=state.direction
   let near=distanceToEnd(edge,d,sign),via=guide.signpost(edge,sign)
   const dist=remaining(),next=continuation()
   if(edge.corner&&sign*(edge.corner-d)>0){
     near=Math.abs(edge.corner-d);via='九天峰转角站'
   }
   if(queue.length){
     near=0
     for(let i=0;i<queue.length;i++){
       const part=queue[i],from=i?part.start:current.d
       const kink=part.edge.corner
       if(kink&&part.sign*(kink-from)>.01&&part.sign*(part.end-kink)>0){
         near+=Math.abs(kink-from);via='九天峰转角站';break
       }
       near+=Math.abs(part.end-from)
       if(i===queue.length-1){via=title(goal.name);break}
       const skip=part.edge.stop||/(月台|吊厢|车位)$/.test(part.to)
       if(!skip&&(named(part.to)||graph.at(part.to).links.length>2)){
         via=guide.signpost(part.edge,part.sign);break
       }
     }
   }
   const target=arrived?next||'沿步道前行':title(goal?.name)||via
   const label=currentLabel()
   const region=guide.nearby(edge.at(d)).region||'黄山'
   const from=guide.next(edge,-sign).name
   const toward=guide.next(edge,sign)
   const corridor=edge.mode==='lift'?{from:title(sign>0?edge.a:edge.b),to:title(sign>0?edge.b:edge.a)}:null
   let node
   if(edge.corner&&Math.abs(edge.corner-d)<near+.02&&sign*(edge.corner-d)>0)node=graph.byId.get('east').at(edge.corner)
   if(!node&&queue.length){
     let span=0
     for(let j=0;j<queue.length;j++){
       const q=queue[j];span+=Math.abs(q.end-(j?q.start:d))
       if(span+.001>=near){node=q.edge.at(q.end);break}
     }
   }
   if(!node)node=graph.at(sign>0?edge.b:edge.a)
   const dead=!!arrived&&terminal()
   const closed=dead&&(denied.has(reached())||graph.edges.some(s=>s.limited&&(s.a===reached()||s.b===reached())))
   return {name:label,dead,closed,region,target:title(target),next,via,near,dist,from,to:toward.name,node,corridor,
     ratio:goal&&goal.total?1-dist/goal.total:0,reverse}
 }
 function snapshot(){
   return {gate:state.gate,id:current.edge.id,d:current.d,sign:current.sign,offset:current.offset,goal:goal?{name:goal.name,key:goal.key,id:goal.edge?.id,d:goal.d,total:goal.total}:null,
     trip:state.trip,doors,odo:state.odometer,pace,arrived,branch:branch?.dir}
 }
 function restore(v){
   if(!v||!gates.has(v.gate)||![1,-1].includes(v.sign)||![v.d,v.offset].every(Number.isFinite))return false
   const e=graph.byId.get(v.id)
   if(!e||e.limited||v.d<0||v.d>e.length||Math.abs(v.offset)>e.width*.5)return false
   state.travelled=[];distance=Number.isFinite(v.odo)?Math.max(0,v.odo):0;velocity=0;anim=0;reverse=false
   const room=sideRoom(e,v.d)
   enter(e,v.sign,v.d,clamp(v.offset,-room,room));state.gate=v.gate;state.odometer=Number.isFinite(v.odo)?v.odo:0
   stop()
   if(v.goal){
     const q=v.goal
     if(q.key&&graph.at(q.key)&&!denied.has(q.name))go({key:q.key,name:q.name||q.key},false)
     else if(graph.byId.get(q.id)&&Number.isFinite(q.d))go({edge:graph.byId.get(q.id),d:q.d,name:q.name},false)
     if(goal&&Number.isFinite(q.total))goal.total=Math.max(goal.total,q.total)
   }
   doors=walkable(e)||!Number.isFinite(v.doors)||!reached()?0:clamp(v.doors)
   pace=[.5,1,2,4,8,16,24].includes(v.pace)?v.pace:2
   if(!goal&&v.arrived&&reached())arrived=homeName(reached())
   if(!goal&&reached()&&[1,-1].includes(v.branch)){
     const n=v.branch===1?e.b:e.a
     if(n===reached()&&graph.at(n).links.length>2)freeNext(v.branch)
   }
   if(v.trip&&tours.some(t=>t.name===v.trip))state.trip=v.trip
   notify('start')
   return true
 }
 start()
 return state
}

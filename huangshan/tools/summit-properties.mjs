// Finite checks of the new player. Closure expectations come from the
// archived release, not from an exported controller flag.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {motionFor,cadence} from '../summit/gait.mjs'
import {sampler} from '../summit/relief.mjs'
import {network,walkable,denied,clamp} from '../summit/routes.mjs'
import {journey,pathPoint,sideRoom,tours,axlePose} from '../summit/journey.mjs'
import {proximity} from '../summit/proximity.mjs'
import {readEntry} from '../summit/bookmark.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const out=path.join(root,'.build',process.argv[2]||'summit-probe')
fs.mkdirSync(out,{recursive:true})
const raw=name=>fs.readFileSync(path.join(root,'play',name))
const issued=JSON.parse(raw('scenic-local-data.json')),field=raw('terrain-grid.bin')
const height=sampler(new Float32Array(field.buffer,field.byteOffset,field.byteLength/4))
const graph=network(height)
Object.assign(graph,proximity(graph))
const trip=journey(graph)
const key=e=>[e.a,e.b,e.way].join('|')
const legal=new Map(issued.paths.map(p=>[key(p),!p.limited]))
const report={seed:8426,nodes:graph.nodes.size,edges:graph.edges.length,active:graph.opened.length,removed:[],issues:[],walks:[],transfers:[],pairs:0,accepted:0,checks:0,segments:0,forbidden:0,reverse:0,forks:0,stops:0,boundaries:[],coverage:[],input:0,closed:[]}
function strideSamples(){
 let count=0,high=0,step=1.4
 const solve=motionFor(()=>step)
 for(const speed of [0,.9,1.72,2.1,3.44,4.5,8,27.52])for(const slope of [-.46,-.19,0,.12,.46]){
   const {stride,run}=cadence(speed,slope)
   step=stride
   for(const side of [-1,1])for(let k=-180;k<=180;k++){
     const q=solve(k*Math.PI/90,speed?1:0,run,side,slope)
     assert(Object.values(q).every(Number.isFinite),'Nonfinite hip or joint angle')
     high=Math.max(high,q.hip);count++
   }
 }
 report.poses={count,high}
}
let state=report.seed
const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
const pick=arr=>arr[Math.min(arr.length-1,Math.floor(random()*arr.length))]
const norm=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)
function check(truth,...context){
 report.checks++
 if(!truth){
   if(report.issues.length<75)report.issues.push(context)
   report.errors=(report.errors||0)+1
 }
}
const inside=(edge,d,sign=1,offset=0)=>trip.restore({gate:'east',id:edge.id,d,sign,offset})
function physical(){
 const model=graph.edges.filter(e=>e.mode==='trail')
 assert.equal(legal.size,182);assert.equal(model.length,legal.size)
 let maxEndpoint=0,minClear=Infinity
 for(const e of graph.edges){
   const slopeMax=e.pts.slice(1).reduce((m,p,i)=>Math.max(m,Math.abs(p.y-e.pts[i].y)/(p.d-e.pts[i].d)),0)
   if(!e.limited)check(slopeMax<=.91,'step profile',e.id,slopeMax)
   const aliases=graph.at(e.a).links.some(s=>s.edge===e)&&graph.at(e.b).links.some(s=>s.edge===e)
   for(const [n,d] of [[e.a,0],[e.b,e.length]])maxEndpoint=Math.max(maxEndpoint,norm(e.at(d),graph.at(n)))
   if(e.mode==='trail'){
     check(aliases===legal.get(key(e))&&e.limited===!legal.get(key(e)),'original',key(e))
     if(!legal.get(key(e))){
       report.forbidden++
       for(const t of [0,.00001,.133,.5,.9,.999999,1])for(const sign of [-1,1]){
         check(!inside(e,e.length*t,sign),'closed restore',e.id,t)
         check(!trip.plan({edge:e,d:e.length*t,name:'沿途选点'}),'closed target',e.id)
         check(!readEntry(trip,'#path='+e.id+'&m='+t*e.length),'closed link',e.id)
       }
       check(!readEntry(trip,'#walk='+[e.a,e.b].join(',')),'closed walk',key(e))
     }
   }
   if(e.mode==='lift'){
     for(let d=.03;d<=e.length;d+=.31){
       const q=pathPoint(e,d)
       for(const t of [0,4.8]){
         const clear=q.y-height(q.x+Math.cos(q.heading)*t,q.z+Math.sin(q.heading)*t)
         minClear=Math.min(minClear,clear)
         check(clear>.377,'lift ground',e.id,d,t,clear)
       }
     }
   }
 }
 check(maxEndpoint<.00001,'3D endpoint mismatch',maxEndpoint)
 report.maxEndpoint=maxEndpoint;report.cableMin=minClear
 assert.equal(report.forbidden,42)
 for(const p of issued.points.filter(q=>q.closed)){
   check(!trip.restart(p.name)&&!trip.plan(p.name)&&!readEntry(trip,'#place='+p.name),'closed place',p.name)
   report.closed.push(p.name)
 }
 for(const l of issued.lifts){
   const has=graph.opened.find(e=>e.label===l.name)
   check(!!has===!l.limited,'line',l.name)
   if(l.limited)check(!readEntry(trip,'#ride='+l.name+'&at=.5'),'closed ride',l.name)
 }
 check(!trip.start('west'),'west gate')
 const gates=['east','south','north']
 for(const g of gates){
   check(trip.start(g),'gate',g)
   const options=[...trip.index].filter(([n,q])=>q.target&&trip.plan(q.target)).length
   report.coverage.push({gate:g,options})
 }
 for(const q of trip.index.values()){
   const offered=trip.canStart(q.name)
   check(trip.restart(q.name)===offered,'invisible start',q.name,offered)
 }
}
function allPairs(){
 for(const a of graph.nodes.keys())for(const b of graph.nodes.keys()){
   if(a===b)continue
   report.pairs++
   const steps=graph.fastest(a,b)
   if(!steps)continue
   report.accepted++
   let cursor=a
   for(const step of steps){
     const e=step.edge
     check(step.from===cursor&&step.to===(step.sign>0?e.b:e.a)&&!e.limited,'bad direction',a,b,e.id)
     if(e.mode==='trail')check(legal.get(key(e)),'restricted',a,b,e.id)
     cursor=step.to;report.segments++
   }
   check(cursor===b,'end',a,b)
 }
}
function invariants(){
 for(const e of graph.opened){
  for(const dir of [-1,1]){
   for(const t of [0,.0001,.19,.47,.86,.99999,1]){
     const d=e.length*t,off=sideRoom(e,d)*(random()-.5)*2
     check(inside(e,d,dir,off),'restore',e.id,dir,d)
     const initial=trip.position()
     trip.reverse()
     check(norm(initial,trip.position())<.000001,'reverse',e.id,t)
     trip.reverse()
     check(norm(initial,trip.position())<.000001,'twice',e.id,t)
     trip.freeze(true);trip.advance(.0983,1,1,true);trip.freeze(false)
     check(norm(initial,trip.position())<.000001,'paused',e.id,t)
     report.reverse++
   }
   const at=dir===1?e.b:e.a,node=graph.at(at)
   for(const backwards of [false,true])for(const pace of [1,2,4,8,16,24]){
     const sign=dir*(backwards?-1:1),d=dir>0?e.length-.101:.101
     check(inside(e,clamp(d,0,e.length),sign),'inside',e.id)
     trip.setPace(pace)
     if(!backwards)trip.resume()
     const axis=backwards?-1:0
     const step=()=>trip.advance(.087,axis,0,pace>1)
     for(let k=0;k<34&&!trip.branch&&!trip.arrived&&trip.current.edge===e;k++)step()
     if(node.links.length>2){
       report.forks++
       check(trip.branch?.n===at&&!trip.auto&&norm(node,trip.position())<1e-5,'over fork',at,e.id,pace,backwards)
       const branch=trip.snapshot()
       check(trip.restore(branch)&&trip.branch?.n===at,'restore fork',e.id)
       trip.reverse();trip.resume();trip.advance(Math.min(.071,e.length/(1.72*pace*2)))
       check(!trip.branch&&trip.current.edge===e&&norm(node,trip.position())>.00001,'reverse fork',at,e.id,pace,backwards)
     }else if(node.links.length===1){
       report.stops++
       check(!!trip.arrived&&!trip.auto&&trip.current.edge===e,'terminal',at,e.id)
       if(denied.has(at)&&!report.boundaries.includes(at))report.boundaries.push(at)
       if(!backwards){
         trip.resume();trip.advance(Math.min(.071,e.length/(1.72*pace*2)))
         check(trip.current.edge===e&&norm(node,trip.position())>1e-6,'dead return',at,e.id)
       }
     }else check(trip.current.edge!==e||trip.arrived,'through',at,e.id,backwards)
   }
  }
 }
}
function contact(){
 const {current:c}=trip
 const v=c.edge,p=trip.position()
 check(!v.limited&&c.d>=0&&c.d<=v.length&&Math.abs(c.offset)<=sideRoom(v,c.d)+1e-6,'invalid state',v.id,c.d,c.offset)
 check([p.x,p.y,p.z,p.heading].every(Number.isFinite),'number',v.id,c.d)
 if(c.edge.id==='court'||c.edge.id==='arcade'){
    for(let j=-4;j<=4;j++){
      const x=8384.1,z=-620+j*3.07
      const clearance=Math.hypot(Math.max(0,Math.abs(p.x-x)-.365),Math.max(0,Math.abs(p.z-z)-.37))
      check(clearance>.283,'column',c.d,c.offset,j,clearance)
    }
 }
}
function simulate(label,offset=0){
 const goal=trip.goal?.name
 const duration=trip.goal?.total||0
 let ticks=0,max=0,maxWalk=0,last=trip.current.edge.id
 const visited=[last]
 while(trip.auto&&ticks++<135000){
   const p=trip.position(),prev=trip.current.edge,t=trip.odometer
   const dt=.003+random()*.088
   trip.advance(dt)
   const q=trip.position(),step=norm(p,q),moved=trip.odometer-t
   check(step<=(moved+.00002),'jump',prev.id,trip.current.edge.id,moved,step)
   check(moved<=dt*78.401,'speed',moved,dt)
   max=Math.max(step,max)
   if(walkable(prev)&&walkable(trip.current.edge))maxWalk=Math.max(maxWalk,step)
   if(last!==trip.current.edge.id){last=trip.current.edge.id;visited.push(last)}
   contact()
 }
 check(trip.arrived&&!trip.auto,'no arrival',label,ticks,trip.branch?.n)
 report.walks.push({label,goal,metres:duration,ticks,visited,max,maxWalk,next:trip.describe().next})
}
function routes(){
 for(const route of tours){
   trip.start(route.gate)
   trip.setPace(16)
   check(trip.select(route.name),'tour',route.name)
   simulate(route.name)
 }
 for(const e of graph.opened.filter(e=>e.mode==='lift')){
   const bottom=e.lower.key,top=e.upper.key.replace('月台','')
   for(const [start,to] of [[bottom,top],[top,bottom]]){
     check(trip.restart(start)&&trip.go(to),'stops',start,to)
     trip.setPace(8);simulate(start+'至'+to)
     check(trip.describe().next!==start,'returns to same station',start,to)
     report.transfers.push({start,to,at:trip.here(),next:trip.describe().next})
   }
 }
 for(const d of [-1,1])for(const fast of [false,true]){
   trip.start('east')
   for(let i=0;i<15000&&trip.current.edge.id==='court';i++){
     trip.advance(1/60,1,d,fast);contact()
   }
 }
}
// Sample the longitudinal tyre contact line on each road, including
// splice vertices and platform ends. The earlier centre sample is also
// retained as a numerical control, not as an actual captured frame.
function tyreContact(){
 const stats=report.axles={positions:0,contacts:0,max:0,control:0,largestRise:0,minClearance:Infinity,body:0,roads:[]}
 for(const e of graph.opened.filter(row=>row.mode==='bus')){
   stats.roads.push(e.id)
   const lengths=new Set(e.pts.map(p=>p.d))
   for(let n=0;n<e.length;n+=.56)lengths.add(n)
   for(const d of lengths)for(const side of [-1,1]){
     const {height,angle}=axlePose(e,d,side)
     const grade=pathPoint(e,d,side).grade
     const center=e.at(d).y
     const plane=height-.017/Math.cos(angle)
     const delta=Math.abs(center-plane)
     stats.largestRise=Math.max(stats.largestRise,delta)
     stats.positions++
     for(const axle of [-2.538,2.635]){
       const y=e.at(d+side*axle).y
       const error=Math.abs(plane+axle*Math.sin(angle)-y)
       const control=Math.abs(center+axle*Math.sin(Math.atan(grade))-y)
       check(error<1e-7&&Math.abs(angle)<.53,'axle elevation',e.id,d,side,axle,error,angle)
       stats.max=Math.max(stats.max,error)
       stats.control=Math.max(stats.control,control)
       stats.contacts++
     }
     // Check the low centre door step and the underside between wheels,
     // along the represented centreline. This is not a lateral mesh test.
     for(const x of [-3.96,-3.32,-2.12,-1.38,-.67,-.38,0,.38,.67,1.38,2.12,3.32,3.96]){
       const h=Math.abs(x)<.681?.1085:.3
       const floor=height+x*Math.sin(angle)+h*Math.cos(angle)
       const clearance=floor-e.at(d+x*side).y
       stats.minClearance=Math.min(stats.minClearance,clearance);stats.body++
       check(clearance>0,'underside',e.id,d,side,x,clearance)
     }
   }
 }
 assert.equal(stats.roads.length,4)
}
function randomActions(){
 for(let q=0;q<550;q++){
   const start=pick(graph.opened)
   inside(start,random()*start.length,pick([-1,1]))
   for(let j=0;j<169;j++){
     const opt=random()
     if(opt<.006)trip.reverse()
     else if(opt<.012)trip.resume()
     else if(opt<.015)trip.pause()
     else if(opt<.018)trip.restore(trip.snapshot())
     else if(opt<.024&&trip.branch)trip.choose(0,true)
     else if(opt<.04)trip.setPace(pick([1,4,16,24]))
     const before=trip.position()
     const dt=.001+random()*.099
     trip.advance(dt,pick([-1,0,1,1,0]),pick([-1,0,0,1]),random()>.55)
     check(norm(before,trip.position())<8.06,'jump random',trip.current.edge.id,dt)
     contact();report.input++
   }
 }
}
try{
 strideSamples();physical();tyreContact();allPairs();invariants();routes();randomActions()
 console.log(JSON.stringify({...report,walks:undefined,issues:report.issues.slice(0,4)}))
 assert.equal(report.issues.length,0)
}finally{
 fs.writeFileSync(path.join(out,'limits.json'),JSON.stringify(report,null,2))
}

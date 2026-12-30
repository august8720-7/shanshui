// Build a second path oracle without consuming the game's adjacency lists
// or its planner. Measure routing weights, not real-world travelling time.
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {sampler} from '../summit/relief.mjs'
import {network} from '../summit/routes.mjs'
import {journey} from '../summit/journey.mjs'
import {readEntry} from '../summit/bookmark.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const [tag]=process.argv.slice(2)
assert(/^[\w-]+$/.test(tag))
const dest=path.join(root,'.build',tag)
fs.mkdirSync(dest)
const read=name=>fs.readFileSync(path.join(root,'play',name))
const source=JSON.parse(read('scenic-local-data.json')),data=read('terrain-grid.bin')
const g=network(sampler(new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)))
const session=journey(g)
const summary={modes:[],probes:0,routable:0,transport:0,sections:0,declined:0,worstSeam:0,worstWeight:0,urls:0,manual:[],passed:false}
const way=e=>[e.way,e.a,e.b].join('|')
const original=new Map(source.paths.map(e=>[way(e),!e.limited]))
const extensions={
 approach:['busStop','court','arcade','garden','forest','pine-walk','to-cloud','to-jade'],
 platform:['south-stop','north-stop','jade-stop','cloud-stop','pine-stop','entry',
    ...['yuping','yungu','east'].flatMap(id=>[id+'-board',id+'-exit',id+'-door'])],
 lift:['east','yungu','yuping'],bus:['spring','pinebus','ciguang','cloudbus']
}
const permitted=new Set()
for(const e of g.edges){
 if(e.mode==='trail'){
   assert(original.has(way(e)))
   if(original.get(way(e)))permitted.add(e)
 }else{
   assert(extensions[e.mode]?.includes(e.id),'unreviewed approach '+e.id)
   permitted.add(e)
 }
}
assert.equal(permitted.size,170)
for(const e of g.edges)assert.equal(g.opened.includes(e),permitted.has(e))
const names=[...g.nodes.keys()],n=names.length
const ix=new Map(names.map((s,i)=>[s,i]))
const ride=e=>e.mode==='bus'||e.mode==='lift'
const speed=e=>e.mode==='bus'?9:e.mode==='lift'?16:1.72
function distanceTable(foot){
 const d=Array.from({length:n},(_,i)=>{
   const row=new Float64Array(n).fill(Infinity)
   row[i]=0
   return row
 })
 for(const e of permitted){
   if(foot&&ride(e))continue
   const a=ix.get(e.a),b=ix.get(e.b)
   d[a][b]=d[b][a]=Math.min(d[a][b],e.length/speed(e))
 }
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){
   const head=d[i][k]
   if(!Number.isFinite(head))continue
   for(let j=0;j<n;j++){
     const through=head+d[k][j]
     if(through<d[i][j])d[i][j]=through
   }
 }
 return (a,b)=>d[ix.get(a)][ix.get(b)]
}
function match(actual,expected,a,b){
 const delta=Math.abs(actual-expected)
 assert(delta<1e-6,JSON.stringify({a,b,actual,expected}))
 summary.worstWeight=Math.max(summary.worstWeight,delta)
}
function exhaustive(foot){
 const w=distanceTable(foot)
 const row={onFoot:foot,pairs:0,yes:0,no:0,identity:0}
 for(const a of names)for(const b of names){
   const steps=g.fastest(a,b,foot),expected=w(a,b)
   if(a===b){assert.deepEqual(steps,[]);row.identity++;continue}
   row.pairs++
   assert.equal(steps!=null,Number.isFinite(expected),a+' '+b)
   if(!steps){row.no++;continue}
   row.yes++
   let value=0,current=a
   for(const q of steps){
     const e=q.edge
     assert(permitted.has(e)&&(!foot||!ride(e)))
     assert.equal(current,q.sign===1?e.a:e.b)
     current=q.sign===1?e.b:e.a
     value+=e.length/speed(e)
   }
   assert.equal(b,current)
   match(value,expected,a,b)
 }
 summary.modes.push(row)
 return w
}
function seam(u,v,name){
 const dist=Math.hypot(u.x-v.x,u.y-v.y,u.z-v.z)
 assert(dist<=.000011,'seam '+name+' '+dist)
 summary.worstSeam=Math.max(dist,summary.worstSeam)
}
function offsets(e,d){
 return [[e.a,d/speed(e)],[e.b,(e.length-d)/speed(e)]]
}
function approach(weight){
 for(const edge of permitted)for(const frac of [0,.317,.864,1]){
   const d=edge.length*frac
   assert(session.restore({id:edge.id,d,offset:0,sign:1,gate:'east'}))
   const entry=offsets(edge,d)
   for(const pick of session.index.values()){
     summary.probes++
     const target=pick.target
     // The map uses the actual target rather than attempting to interpret
     // an off-route display name as a network node.
     if(!target){summary.declined++;continue}
     const plan=session.plan(target)
     let best=edge===target.edge?Math.abs(d-target.d)/speed(edge):Infinity
     const end=target.edge?offsets(target.edge,target.d):[[target.key,0]]
     for(const [a,x] of entry)for(const [b,y] of end)best=Math.min(best,x+y+weight(a,b))
     assert.equal(!!plan,Number.isFinite(best),edge.id+' '+frac+' '+pick.name)
     if(!plan){summary.declined++;continue}
     summary.routable++
     if(plan.steps.some(x=>ride(x.edge)))summary.transport++
     let p=edge.at(d),value=0
     for(const q of plan.steps){
       assert(permitted.has(q.edge))
       assert(Math.sign(q.end-q.start)===q.sign)
       assert(q.start>=0&&q.end>=0&&Math.max(q.start,q.end)<=q.edge.length)
       seam(p,q.edge.at(q.start),pick.name)
       p=q.edge.at(q.end)
       value+=Math.abs(q.end-q.start)/speed(q.edge)
       summary.sections++
     }
     seam(p,target.edge?target.edge.at(target.d):g.at(target.key),pick.name)
     match(value,best,edge.id,pick.name)
   }
 }
}
function trial(){
 const malformed=['#start=west','#place=一线天','#ride=太平索道&at=.5','#ride=西海地轨&at=0',
  '#ride=east&at=NaN','#ride=yungu&at=-.01','#ride=yuping&at=1.0000001','#walk=东门前庭,未知',
  '#path=east&m=7&side=99','#path=__proto__&m=12','#path=undefined&m=0']
 for(const e of g.edges){
   const values=['-1','Infinity','NaN',e.length+1.01]
   for(const m of values)malformed.push('#path='+e.id+'&m='+m)
 }
 for(const fragment of malformed){
   assert(!readEntry(session,fragment),fragment)
   summary.urls++
 }
 // Advance exactly as the input driver does, with no selected destination
 // beyond the first boarding stop. Record the path back to the entrance.
 for(const dt of [1/15,1/24,1/30,1/60,1/120,.0999]){
   session.start('east')
   const log=[]
   for(const sign of [1,-1]){
     if(sign<0)session.reverse()
     let done=false
     for(let i=0;i<200000;i++){
       const old=session.position()
       const entry=session.current.edge
       session.advance(dt,1,0,i%238<=123)
       const {edge,d}=session.current
       if(log.at(-1)!==edge.id)log.push(edge.id)
       const pt=session.position()
       const step=Math.hypot(pt.x-old.x,pt.y-old.y,pt.z-old.z)
       assert(step<=dt*Math.max(4.5,speed(entry),speed(edge))+.0001)
       assert(!session.auto&&!session.branch&&permitted.has(edge))
       if((sign===1&&edge.id==='east'&&d>=26)||(sign===-1&&edge.id==='court'&&d<22)){done=true;break}
     }
     assert(done)
   }
   assert.deepEqual(log,['court','arcade','garden','forest','entry','east-board','east','east-board','entry','forest','garden','arcade','court'])
   summary.manual.push({dt,metres:session.odometer,log})
 }
}
try{
 const w=exhaustive(false)
 exhaustive(true)
 trial()
 approach(w)
 assert.equal(summary.probes,summary.declined+summary.routable)
 summary.passed=true
 console.log('PASS',JSON.stringify({...summary,manual:summary.manual.length}))
}catch(e){summary.failure=e.stack;throw e}
finally{fs.writeFileSync(path.join(dest,'routing.json'),JSON.stringify(summary,null,2))}

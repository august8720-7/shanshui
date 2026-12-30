// Reproduce issues seen in contiguous player captures. Individual
// screenshots are not evidence of continuity. Observe the full gesture.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport,mooredBoat}=require('./desktop-view.cjs')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const report={viewport,errors:[],checks:[]}
const save=()=>fs.writeFileSync(path.join(dir,'flow.json'),JSON.stringify(report,null,2))
function begin(kind){
 const hs=kind==='summit'
 const stats={kind,samples:0,actors:{},states:[],switches:0,rays:0,covered:0,maxCovered:0,hidden:0}
 let last=null,rayState=null,start=null,handle=0,since=performance.now(),prior=null
 let lastBoat=null
 const step=t=>{
   stats.samples++
   if(document.hidden)stats.hidden++
   if(hs){
     const {clear,camera,network}=__hs
     const chest=network.person.position.clone()
     chest.y+=1.03
     const dir=camera.getWorldDirection(chest.clone())
     const eye=chest.clone().addScaledVector(dir,-51)
     const hit=clear.obscured(eye,chest)
     if(hit){
       start??=t
       stats.covered++
       stats.maxCovered=Math.max(stats.maxCovered,t-start)
     }else start=null
     const angle=Math.atan2(-dir.x,-dir.z)
     if(prior!==null)stats.maxTurn=Math.max(stats.maxTurn||0,Math.abs(Math.atan2(Math.sin(angle-prior),Math.cos(angle-prior))))
     prior=angle
   }else{
     const {night,ex,people,R,w}=dev
     if(kind==='gate'){
       for(const a of night.people.all){
         const gap=Math.hypot(a.q.x-ex.p.x,a.q.z-ex.p.z)
         if(gap>2.44)continue
         const row=stats.actors[a.nid]??={min:gap,samples:0,lost:0}
         row.min=Math.min(row.min,gap);row.samples++
         if(!people.occupied.some(v=>v.neighbor===a))row.lost++
       }
     }else if(kind==='arcade'){
       const c=ex.displayCamera,u=c.userData.character
       const v=c.position.clone().sub(u).normalize()
       const visible=Number.isFinite(w.passage.firstScreen(u.x,u.y,u.z,v.x,v.y,v.z,13))
       if(rayState!==null&&rayState!==visible)stats.rays++
       rayState=visible
       if(last!==null&&last!==R.revealWalk)stats.switches++
       if(R.revealWalk)stats.covered++
       last=R.revealWalk
       const gap=Math.hypot(ex.p.x-stats.x,ex.p.z-stats.z)
       if(Number.isFinite(gap))stats.drift=Math.max(stats.drift||0,gap)
       else{stats.x=ex.p.x;stats.z=ex.p.z}
     }else{
       const control=night.shore.transfer
       const phase=control?(control.goingAboard?'boarding':'landing'):ex.mode
       const {position,visible}=ex.pilot.root
       const current={t,phase,x:position.x,y:position.y,z:position.z}
       if(!visible)stats.invisible=(stats.invisible||0)+1
       if(lastBoat&&control?.goingAboard&&control.fraction<.64){
         const travel=Math.hypot(current.x-lastBoat.x,current.z-lastBoat.z)
         stats.earlyExtra=Math.max(stats.earlyExtra||0,travel-.0017*(t-lastBoat.t))
         const d=control.d,u=(current.x-d.x)*d.nx+(current.z-d.z)*d.nz
         if(u>.56){
           stats.landChecks=(stats.landChecks||0)+1
           if(!w.walkable(current.x,current.z,.20))stats.offPath=(stats.offPath||0)+1
         }
       }
       if(lastBoat&&lastBoat.phase!==phase){
         const gap=t-lastBoat.t
         const horizontal=Math.hypot(current.x-lastBoat.x,current.z-lastBoat.z)
         const step={from:lastBoat.phase,to:phase,gap,horizontal,vertical:current.y-lastBoat.y}
         stats.transitions??=[]
         stats.transitions.push(step)
       }
       lastBoat=current
       const cue=document.querySelector('#wl-dock-cue'),tip=document.querySelector('#tip').textContent
       const title=cue.hidden?'':cue.querySelector('strong').textContent
       const state=[title,tip,night.shore.state,ex.mode].join('/')
       if(state!==last)stats.states.push({at:+(t-since).toFixed(2),title,tip,mode:ex.mode,phase:night.shore.state})
       last=state
     }
   }
   handle=requestAnimationFrame(step)
 }
 handle=requestAnimationFrame(step)
 window.finishGesture=()=>{cancelAnimationFrame(handle);return stats}
}
// Use an isolated document for the mock controls, the live measured world
// and the exact controller served to players. This exercises transfers, not
// input hit-testing. The real pointer and walk are checked in the main page.
async function berths(){
 const {mountShore}=await import('/src/wl-night/shore.js')
 const {w,night}=parent.dev
 const result={selected:0,rejected:[],far:0,invalid:0,phases:0,maxRatio:0,perDock:{},unsafe:[]}
 const noop=()=>{}
 for(const d of night.shore.activeBerths){
   let n=0
   for(const [u,v] of [[2.38,0],[2.806,-.113],[2.9,.7],[3.9,-.85],[1.8,1.4],[1.2,-.6],[.51,0],[.46,.22]]){
     const p={x:d.x+d.nx*u+d.nz*v,z:d.z+d.nz*u-d.nx*v}
     if(!w.walkable(p.x,p.z,.21)){result.invalid++;continue}
     const ex={p,mode:'walk',speed:0,yaw:d.angle,bodyDir:d.angle,velocity:0,keys:new Set(),stick:{x:0,y:0},
       follow:{yaw:d.angle,orbitYaw:d.angle,orbitGoal:d.angle,span:30,liveSpan:30,pitch:-.6,clearance:{reset:noop},trail:{cancel:noop}},
       pilot:{root:{position:{clone:()=>({})}}},avatar:{root:{}},pick:()=>d.float,currentArea:()=>d,
       guide:{clear:noop},response:{reset:noop},emit:noop,updateCamera:noop,stopRoute:noop,checkVisits:noop}
     const game={w,ex,R:{},ui:{},night:{},time:0}
     const shore=mountShore(game)
     shore.tick(1/60,0)
     const parked=shore.moored?.d.id
     ex.pick=()=>({x:d.float.x+5,z:d.float.z})
     if(shore.click(0,0)||shore.state!=='idle')throw Error('远离小船的落点仍可上船')
     result.far++
     ex.pick=()=>d.float
     if(parked!==d.id||!shore.click(0,0)){
       result.rejected.push({id:d.id,u,v,parked})
       if(shore.state!=='idle'||ex.mode!=='walk')throw Error('未获准登船时状态改变')
       continue
     }
     let x=p.x,z=p.z,i=0
     while(shore.state==='step'&&i++<1600){
       const dt=[1/30,1/120,.007,1/60,.036][i%5]
       game.time+=dt;shore.tick(dt,game.time)
       if(ex.mode==='boat')break
       const ratio=Math.hypot(p.x-x,p.z-z)/dt
       const axis=(p.x-d.x)*d.nx+(p.z-d.z)*d.nz
       if(axis>.56&&!w.walkable(p.x,p.z,.20))result.unsafe.push({id:d.id,u,v,i,axis})
       result.maxRatio=Math.max(result.maxRatio,ratio)
       x=p.x;z=p.z;result.phases++
     }
     if(ex.mode!=='boat'||shore.state!=='idle'||!w.navigable(p.x,p.z,.1))throw Error('未到船内 '+d.id)
     n++;result.selected++
   }
   result.perDock[d.id]=n
 }
 return result
}
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(-410))})
 p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
 const click=s=>p.locator(s).click({timeout:10000}),key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t)
 const shot=k=>p.screenshot({path:path.join(dir,k+'.jpg'),type:'jpeg',quality:95})
 const end=async()=>{
   const data=await p.evaluate(()=>window.finishGesture())
   report.checks.push(data);save()
   assert(data.samples>40&&data.hidden===0,data.kind+' insufficient sampling')
   assert.deepEqual(report.errors,[])
   console.log(data.kind,data.samples,data.maxCovered,data.switches,data.rays)
   return data
 }
 const drag=async(x,y,count)=>{
   await p.mouse.move(640,360);await p.mouse.down()
   await p.mouse.move(x,y,{steps:count});await p.mouse.up()
 }
 try{
   if(!process.argv.includes('--lake')){
   await p.goto('http://127.0.0.1:8125/huangshan/?dev=1#place=光明顶')
   await p.waitForFunction(()=>window.__hs&&document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival').hidden,null,{timeout:95000})
   await wait(940)
   await p.evaluate(begin,'summit')
   await drag(1190,376,122);await wait(610);await shot('summit')
   await drag(90,344,74);await wait(610)
   const hill=await end()
   assert(hill.maxCovered<240,'山庄持续遮挡人物')
   await click('#hsPortfolio')
   }else await p.goto('http://127.0.0.1:8125/')
   await click('a[data-place="westlake"]')
   await p.waitForFunction(()=>window.dev?.night?.shore&&document.body.dataset.ready==='true',null,{timeout:95000})
   const visit=async id=>{await key('m');await click('#list [data-place="'+id+'"]');await wait(1610)}
   for(const n of [0,1,2]){
     if(n)await visit('wuzhuang')
     await wait(n?400+n*800:1000)
     await p.evaluate(begin,'gate')
     await p.keyboard.down('w');await wait(4120);await p.keyboard.up('w')
     const gate=await end()
     const actors=Object.values(gate.actors)
     assert(actors.length>0)
     assert(actors.every(a=>a.lost===0),'近身游客消失 '+n)
   }
   await visit('lang')
   await p.evaluate(begin,'arcade')
   await drag(852,552,65);await wait(700);await shot('arcade')
   await p.mouse.move(852,552);await p.mouse.down()
   await p.mouse.move(640,360,{steps:80});await p.mouse.up();await wait(610)
   const hall=await end()
   assert(hall.rays>=2&&hall.switches===0&&hall.covered===hall.samples&&hall.drift<.005,'西廊遮挡跳变')
   await visit('chang')
   await p.evaluate(begin,'boat')
   await wait(210)
   await mooredBoat(p)
   await p.waitForFunction(()=>dev.ex.mode==='boat'&&dev.night.shore.state==='idle',null,{timeout:15000})
   const origin=await p.evaluate(()=>({...dev.ex.p}))
   await p.keyboard.down('s')
   await p.waitForFunction(o=>Math.hypot(dev.ex.p.x-o.x,dev.ex.p.z-o.z)>4,origin,{timeout:12000})
   await p.keyboard.up('s');await wait(280);await shot('away')
   await p.keyboard.down('w')
   await p.waitForFunction(()=>dev.night.shore.state==='step',null,{timeout:15000})
   await wait(1250);await shot('land')
   await p.waitForFunction(()=>dev.ex.mode==='walk'&&dev.night.shore.state==='idle',null,{timeout:15000})
   await wait(700);await p.keyboard.up('w')
   const {states,transitions,invisible,earlyExtra,landChecks,offPath}=await end()
   assert.deepEqual(transitions.map(t=>t.to),['boarding','boat','landing','walk'])
   assert(!invisible&&transitions.every(t=>t.horizontal<.15&&Math.abs(t.vertical)<.1),'船岸交接位置突然跳变')
   assert(transitions[0].horizontal<=.015+.002*transitions[0].gap,'点船后第一步超出行走速度')
   assert(earlyExtra<.035&&landChecks>6&&!offPath,'登船前段不连续或偏离可走区域')
   const i=states.findIndex(q=>q.title==='已登船')
   const next=states.slice(i+1).find(q=>q.title!=='已登船')
   assert(i>=0&&next&&next.at-states[i].at>=950,'离岸操作提示过短')
   const crossing=states.filter(q=>q.title==='正在上岸')
   assert(crossing.length&&crossing.every(q=>q.tip.includes('上岸')&&!q.tip.includes('倒船')))
   assert(states.at(-1).mode==='walk'&&!states.at(-1).tip.includes('倒船'))
   const sandbox=await p.evaluateHandle(()=>{
     const f=document.createElement('iframe')
     f.hidden=true
     document.body.append(f)
     f.contentDocument.body.append(Object.assign(f.contentDocument.createElement('div'),{id:'hud'}))
     return f
   })
   report.berths=await (await sandbox.asElement().contentFrame()).evaluate(berths)
   const {perDock,unsafe,maxRatio}=report.berths
   assert.equal(Object.keys(perDock).length,20)
   assert(Object.values(perDock).every(n=>n>0))
   assert.deepEqual(unsafe,[])
   assert(maxRatio<=1.6901,'踏步水平移动过快')
   assert.deepEqual(report.errors,[])
   report.pass=true
 }catch(e){report.failure=e.message;await shot('failed').catch(()=>{});throw e}
 finally{save();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

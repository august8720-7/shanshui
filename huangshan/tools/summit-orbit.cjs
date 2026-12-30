// Drag a real orbit with the mouse. A continuous uncut area of an invisible
// player is different from losing a small part of a shoe behind a handrail.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const inspect=require('./subject-probe.cjs')
const [tag,n='20',...only]=process.argv.slice(2)
const count=Number(n)
assert(count>=8&&count<=96&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag),file=k=>path.join(dir,k)
fs.mkdirSync(dir)
const base='http://127.0.0.1:8125/huangshan/?debug=1#'
const sites={
 gate:'start=east',corner:'path=arcade&m=102.7',arch:'path=entry&m=16',
 platform:'path=entry&m=31',turn:'path=t12&m=540.7&way=-',cliff:'path=t12&m=672&way=-',
 needle:'place=石笋矼',cave:'place=鳌鱼洞',temple:'place=排云型旅',
 walls:'path=t14&m=40.8',summit:'place=光明顶',hotel:'place=北海宾馆',
 pine:'place=迎客松',north:'place=北门登山步道',south:'start=south',northGate:'start=north',
 conflict:'path=t106&m=17.34',jade:'path=yuping-exit&m=7.1',cloud:'path=to-cloud&m=21.36'
}
const issues=[],errors=[],rows=[],summary=[]
const write=()=>fs.writeFileSync(file('coverage.json'),JSON.stringify({viewport,count,issues,rows,summary,errors},null,1))
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 try{
   const p=await b.newPage({viewport})
   p.on('pageerror',e=>errors.push(e.stack.slice(-1486)))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-1126))})
   await p.goto(base+'start=east')
   await p.waitForFunction(()=>window.trek&&document.body.dataset.ready==='true',null,{timeout:68000})
   const wait=t=>p.waitForTimeout(t)
   for(const [id,fragment] of Object.entries(sites)){
     if(only.length&&!only.includes(id))continue
     await p.goto(base+fragment,{waitUntil:'commit'})
     await wait(762)
     await p.keyboard.press('0')
     await wait(662)
     if(!await p.evaluate(()=>document.getElementById('hud').classList.contains('quiet')))await p.keyboard.press('u')
     const start=await p.evaluate(()=>trek.trip.position())
     const first=rows.length
     for(let j=0;j<count;j++){
       const d=Math.round(2*Math.PI*200*(j+1)/count)-Math.round(2*Math.PI*200*j/count)
       await p.mouse.move(938,538);await p.mouse.down()
       await p.mouse.move(938+d,538,{steps:5});await p.mouse.up()
       await wait(485)
       let sample=await p.evaluate(inspect)
       const initial=sample.ratio
       if(initial<.38){
         await wait(630)
         sample=await p.evaluate(inspect)
       }
       assert(sample.isolated.total>0,'no model '+id)
       const bad=sample.ratio<.165||sample.visible.height<24
       const drift=Math.hypot(sample.pos[0]-start.x,sample.pos[1]-start.z,sample.pos[2]-start.y)
       if(bad||drift>1e-6)issues.push({id,j,drift,ratio:sample.ratio})
       if(sample.ratio<.58||j%Math.max(1,Math.floor(count/4))===0){
         sample.image=id+'-'+j+'.jpg'
         await p.screenshot({path:file(sample.image),type:'jpeg',quality:94})
       }
       rows.push({site:id,angle:j*360/count,initial,...sample})
     }
     const list=rows.slice(first)
     const detail={id,count,mean:list.reduce((sum,q)=>sum+q.ratio,0)/count,min:Math.min(...list.map(q=>q.ratio)),
       height:Math.min(...list.map(q=>q.visible.height)),review:list.filter(r=>r.ratio<.58).length}
     console.log(id,count,detail.mean.toFixed(3),detail.min.toFixed(3),detail.height,detail.review,issues.length)
     summary.push(detail);write()
   }
   assert(!errors.length)
   assert.deepEqual(issues,[])
 }finally{write();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

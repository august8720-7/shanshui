// Repeatable interleaving of real controls. Respect text focus, and verify
// movement stops after release on the two maps without injecting any position.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {chromium}=require('../../dot/node_modules/playwright')
const [tag,length='42']=process.argv.slice(2).filter(s=>s!=='--lake')
assert(tag&&/^[\w-]+$/.test(tag))
const folder=path.join(__dirname,'../.build',tag)
fs.mkdirSync(folder,{recursive:true})
let seed=304259
const report={seed,rounds:[],errors:[]}
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const save=()=>fs.writeFileSync(path.join(folder,'interleaving.json'),JSON.stringify(report,null,1))
async function main(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1440,height:810}})
 const wait=t=>p.waitForTimeout(t),press=k=>p.keyboard.press(k)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-480))})
 try{
   for(const site of process.argv.includes('--lake')?['lake']:['mountain','lake']){
     const hs=site==='mountain'
     if(!hs)await p.addInitScript(()=>{
       if(location.port==='8124'&&!localStorage.getItem('westlake-h-folds-v1'))
         localStorage.setItem('westlake-h-folds-v1','["rain","shadow","paddle"]')
     })
     await p.goto(hs?'http://127.0.0.1:8125/huangshan/?dev=1#walk=十八罗汉峰站,石笋矼&d=1342.42':'http://127.0.0.1:8124/?suite=1')
     await p.waitForFunction(h=>h?window.__hs&&document.documentElement.dataset.details==='ready':window.dev&&document.body.dataset.ready==='true',hs,{timeout:95000})
     await wait(600)
     const state=()=>p.evaluate(h=>{
       if(h){
         const {route,network,renderer,graph}=__hs,c=route.cursor
         return {d:c.d,meters:c.route.length,point:network.person.position.toArray(),
           stage:document.querySelector('#simple25').dataset.stage,modal:document.querySelector('dialog[open]')?.id||'',
           closed:c.route._roads.some(x=>graph.closed(x)),auto:document.querySelector('#hsAuto').getAttribute('aria-pressed')==='true',
           geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures}
       }
       const {ex,ui,w,R}=dev
       return {stage:ex.mode,point:[ex.p.x,ex.p.z],held:[...ex.keys],modal:ui.modal||document.querySelector('dialog[open]')?.id||'',
         valid:ex.mode==='walk'&&w.walkable(ex.p.x,ex.p.z,.15),geometry:R.gl.info.memory.geometries,textures:R.gl.info.memory.textures,
         stamps:JSON.parse(localStorage.getItem('westlake-h-folds-v1')||'[]')}
     },hs)
     const expected=await state()
     const recipes=[
       ['o','Escape'],['o','w','s','a','d','Escape'],['h','Escape'],['m','Escape'],
       ['v','ArrowRight','u','u','Escape'],['u','u'],['o','o'],['v','w','o','m','Escape'],
       ['look','0'],['m','Escape','o','Escape'],['h','Escape','u','u'],['v','ArrowLeft','0','Escape']
     ]
     for(let i=0;i<Number(length);i++){
       const keys=i<recipes.length?recipes[i]:recipes[Math.floor(random()*recipes.length)]
       const start=await state()
       for(const key of keys){
         if(key==='look'){
           await p.mouse.move(620,382);await p.mouse.down()
           await p.mouse.move(480+Math.round(random()*443),310+Math.round(random()*170),{steps:9});await p.mouse.up()
           await p.mouse.wheel(0,Math.round(random()*240-120))
         }else await press(key)
         await wait(65+Math.floor(random()*89))
       }
       await wait(450)
       const after=await state()
       const delta=Math.hypot(...after.point.map((a,i)=>a-start.point[i]))
       const row={site,i,keys,delta,after};report.rounds.push(row);save()
       if(i%10===0)console.log(site,i,keys,delta)
       assert.equal(after.stage,expected.stage,JSON.stringify(row))
       assert.equal(after.modal,'',JSON.stringify(row))
       if(hs){
         assert(!after.closed&&!after.auto)
         assert(Math.abs(after.d-expected.d)<.02&&after.d<=after.meters)
       }else{
         assert.deepEqual(after.held,[])
         assert.deepEqual(expected.stamps,['rain','shadow','paddle'])
         assert.deepEqual(after.stamps,expected.stamps)
         assert(after.valid)
       }
       assert(delta<.13,JSON.stringify(row))
       assert.deepEqual(report.errors,[])
     }
     if(hs){
       await p.keyboard.down('Shift')
       await p.click('#hsAuto')
       await p.waitForTimeout(95)
       await p.keyboard.up('Shift')
       // A map is a temporary pause in both scenes. Only a walk that was
       // already running resumes. It must still stop at the unchosen fork.
       await press('m');await wait(290)
       const onMap=await state()
       assert.equal(onMap.modal,'simpleAtlasDialog')
       assert.equal(onMap.auto,false)
       await wait(510)
       assert(Math.abs((await state()).d-onMap.d)<.035)
       await press('Escape')
       await p.waitForSelector('#hsNearDialog[open]',{timeout:18000})
       await wait(250)
       const hold=await state();await wait(800)
       assert.equal(hold.auto,false);assert(Math.abs((await state()).d-hold.d)<.035)
       const fork=await p.evaluate(()=>__hs.route.cursor.route.stops.find(s=>s.name==='路口006').d)
       assert(Math.abs(hold.d-fork)<=.002)
       await press('Escape');await wait(460)
       assert.equal((await state()).auto,false)
       await p.click('#hsTurn');await wait(800)
       assert(Math.hypot(...(await state()).point.map((a,i)=>a-hold.point[i]))<.15)
       report.fork={onMap,hold,fork,reversed:await state()}
     }
   }
   report.pass=true
 }catch(e){
   report.errors.push(e.message)
   await p.screenshot({path:path.join(folder,'failure.jpg'),quality:93,type:'jpeg'}).catch(()=>{})
   throw e
 }finally{save();await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

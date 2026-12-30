// Real keyboard and pointer sequences, including repeats while a different
// panel owns focus. The browser can only enter the map's public controls.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {viewport}=require('./desktop-view.cjs')
const [tag,count='44']=process.argv.slice(2)
assert(/^[\w-]+$/.test(tag)&&Number(count)>0)
const out=path.join(__dirname,'../.build',tag);fs.mkdirSync(out)
const file=name=>path.join(out,name)
const seed=70241
let state=seed
function choose(list){state=Math.imul(state,1664525)+1013904223>>>0;return list[Math.floor(state/4294967296*list.length)]}
const report={seed,viewport,runs:[],errors:[],actions:0,pass:false}
const write=()=>fs.writeFileSync(file('actions.json'),JSON.stringify(report,null,1))
const checkError=(p)=>{
 p.on('response',r=>{if(r.status()>=400)report.errors.push([r.status(),r.url()])})
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-820))})
 p.on('pageerror',e=>report.errors.push(e.message))
}
function stateOfScene(){
 const {trip,view,ui,camera,people}=trek
 const p=trip.position()
 let valid=true
 people.body.traverse(o=>{if(o.visible&&o.matrixWorld.elements.some(n=>!Number.isFinite(n)))valid=false})
 return {
   xyz:[p.x,p.y,p.z],branch:trip.branch?.n,auto:trip.auto,frozen:!trip.free(),modal:ui.paused,
   quiet:document.getElementById('hud').classList.contains('quiet'),
   valid:valid&&camera.matrixWorld.elements.every(Number.isFinite)&&!trip.current.edge.limited,
   here:trip.here(),edge:trip.current.edge.id,d:trip.current.d,pace:trip.pace,
   mode:view.mode,buttons:document.querySelectorAll('dialog[open]').length
 }
}
async function run(){
 const b=await chromium.launch({headless:true,channel:'msedge',args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 checkError(p)
 const wait=t=>p.waitForTimeout(t),press=k=>p.keyboard.press(k)
 const base='http://127.0.0.1:8125/huangshan/?debug=1'
 const links=['start=east','path=entry&m=23','ride=east&at=.538','walk=十八罗汉峰站,石笋矼&d=415','path=t12&m=2&way=-','path=spring&m=2822','place=西海饭店','place=迎客松']
 const keys=['m','h','o','v','r','0','u','Escape','Escape','Space','ArrowUp','ArrowLeft','ArrowRight','ArrowDown','a','w','s','d','-','=']
 const log=()=>p.evaluate(stateOfScene)
 try{
   await p.goto(base)
   await p.waitForFunction(()=>window.trek&&document.body?.dataset.ready==='true',null,{timeout:62000})
   await wait(613)
   for(let n=0;n<Number(count);n++){
     const fragment=links[n%links.length]
     await p.goto(base+'#'+fragment,{waitUntil:'commit'})
     await wait(341)
     await p.locator('#mountain').focus()
     const before=await log()
     const held=choose(['w','s','Shift','a','ArrowUp','d'])
     const row={n,fragment,before,held,keys:[]}
     report.runs.push(row)
     await p.keyboard.down(held)
     for(let j=0;j<15;j++){
       const key=choose(keys)
       row.keys.push(key)
       if(j===8){
         await p.keyboard.up(held)
         await p.mouse.move(898,475)
         await p.mouse.down();await p.mouse.move(947,502,{steps:4});await p.mouse.up()
         await p.mouse.wheel(0,choose([113,-137]))
       }
       if(j%6===0){
         await p.keyboard.down(key);await p.keyboard.down(key);await p.keyboard.up(key)
       }else await press(key)
       report.actions++
       await wait(choose([4,9,17,31,49]))
     }
     await p.keyboard.up(held);await wait(75)
     const during=row.during=await log()
     assert(during.valid&&during.buttons<=1)
     if(during.modal)assert(during.frozen)
     for(let i=0;i<6;i++)await press('Escape')
     await wait(317)
     const recovered=row.recovered=await log()
     assert(!recovered.frozen&&!recovered.buttons&&!recovered.quiet&&!recovered.auto&&!recovered.mode&&recovered.valid)
     await press('m');await p.waitForSelector('#atlas[open] #paper[data-player-visible=true]',{timeout:2500})
     await press('Escape');await wait(145)
     const prior=await log()
     await p.keyboard.down('w');await wait(251);await p.keyboard.up('w')
     const step=row.step=await log()
     assert(step.valid&&!step.frozen)
     if(step.d===prior.d&&step.edge===prior.edge){
       await p.keyboard.down('s');await wait(448);await p.keyboard.up('s')
       row.other=await log()
       assert(row.other.d!==prior.d||row.other.edge!==prior.edge||row.other.branch||row.other.valid&&await p.evaluate(()=>trek.trip.doors>0))
     }
     write()
     if(n%8===0)console.log(n,recovered.here,recovered.mode,recovered.valid,report.actions)
     assert.deepEqual(report.errors,[])
   }
   report.pass=true
 }catch(e){
   report.failure=e.stack
   await p.screenshot({path:file('failure.jpg'),type:'jpeg',quality:96}).catch(()=>{})
   throw e
 }finally{write();await b.close()}
 console.log('PASS',report.actions)
}
run().catch(e=>{console.error(e);process.exitCode=1})

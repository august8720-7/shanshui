// Real, uncut trip from the desktop launcher. Only visible controls are
// used for movement. The filming version adds timestamped frames.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const record=require('./capture.cjs')
const [tag,route='east',...args]=process.argv.slice(2)
const capture=args.includes('--film'),raw=args.includes('--raw')
const dir=path.resolve(__dirname,'../.build',tag),file=n=>path.join(dir,n)
fs.mkdirSync(dir)
const scripts={
 east:{title:'东海入山',labels:['东大门','沿廊','过街连廊','白亭山径','候车台','白亭站','东海索道','九天峰','十八罗汉峰站','轩辕云道','石笋矼']},
 cloud:{gate:'南大门',title:'云谷寻松',labels:['南大门','汤泉路','云谷寺方向','云谷寺车场','云谷寺','云谷索道','白鹅岭站','始信峰']},
 jade:{gate:'南大门',title:'玉屏迎客',labels:['南大门','汤泉路','慈光阁方向','慈光阁车场','慈光阁','玉屏索道','玉屏站','迎客松']},
 north:{gate:'北大门',title:'松谷登阶',labels:['北大门','松谷方向','松谷车场','北门登山步道','北海']}
}
const plan=scripts[route],name=plan.title
const checks=[],events=[],issues=[]
const report={viewport,capture,route,name,started:new Date().toISOString(),events,checks,issues,done:false}
const save=()=>fs.writeFileSync(file('journey.json'),JSON.stringify(report,null,2))
const base='http://127.0.0.1:8125/'
async function run(){
 const b=await chromium.launch({headless:true,channel:'msedge',args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 const movie=capture?await record(p,dir,issues,args.includes('--draft')?2:1):null
 const wait=t=>p.waitForTimeout(t)
 const press=key=>p.keyboard.press(key)
 const click=sel=>p.locator(sel).click({timeout:7500})
 const check=async(label,grab=true)=>{
   const value=await p.evaluate(()=>({label:document.querySelector('#here')?.textContent,ms:performance.now(),hash:decodeURI(location.hash),
     target:document.querySelector('#aim')?.textContent,remaining:document.querySelector('#remain')?.textContent,
     style:document.querySelector('#pace')?.textContent,playing:document.querySelector('#travel')?.innerText}))
   const stamp=Date.now()
   checks.push({label,stamp,...value,step:label})
   console.log(label,value.label,value.target,value.remaining,value.style)
   if(grab)await p.screenshot({path:file(label+'.jpg'),type:'jpeg',quality:95})
   save()
 }
 const section=async(n,text,ms=1000)=>{
   await p.waitForFunction(({text,whole})=>{
     const name=document.querySelector('#here')?.textContent
     return whole?name===text:name?.includes(text)
   },{text,whole:n==='step-in'},{timeout:342000})
   movie?.log(n);await wait(ms)
   await check(n)
 }
 const pace=async n=>{
   for(let i=0;i<6;i++){
     if(parseInt(await p.locator('#pace').textContent())===n)return
     const old=await p.locator('#pace').textContent()
     await click('#pace')
     await p.waitForFunction(previous=>document.querySelector('#pace')?.textContent!==previous,old,{timeout:3100})
   }
   throw Error('No speed '+n)
 }
 const log=async event=>{
   movie?.log(event);events.push({event,stamp:Date.now()})
   if(!args.includes('--clock'))return
   if(event==='depart'){
     // Local, read-only observation. Submitting a frame and receiving a
     // screencast JPEG are different events and may have different gaps.
     await p.evaluate(()=>{
       let last=performance.now(),id=0
       const timeline={origin:performance.timeOrigin,begin:last,rows:[],slow:[],hidden:0}
       const observer=new PerformanceObserver(events=>{
         for(const e of events.getEntries())timeline.slow.push([e.startTime,e.duration])
       })
       observer.observe({type:'longtask'})
       const observe=()=>{
         const now=performance.now(),gap=now-last
         const rare=gap>49
         timeline.rows.push([+(now-timeline.begin).toFixed(2),+gap.toFixed(2),
           rare?document.getElementById('here').textContent:null])
         if(document.hidden)timeline.hidden++
         last=now;id=requestAnimationFrame(observe)
       }
       id=requestAnimationFrame(observe)
       window.stopTripClock=()=>{
         observer.disconnect();cancelAnimationFrame(id)
         timeline.end=performance.now()
         return timeline
       }
     })
   }
   if(event==='finish'){
     const t=await p.evaluate(()=>window.stopTripClock())
     const slow=t.rows.filter(q=>q[1]>50)
     report.observation={seconds:(t.end-t.begin)/1000,callbacks:t.rows.length,
       over50:slow.length,largest:Math.max(...t.rows.map(q=>q[1])),tasks:t.slow.length,hidden:t.hidden}
     fs.writeFileSync(file('observation.json'),JSON.stringify(t))
   }
 }
 p.on('pageerror',e=>issues.push(e.stack.slice(0,800)))
 p.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url()])})
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(-1200))})
 function monitor(){
   return p.exposeFunction('observedLocation',(text,stamp)=>{
     events.push({label:text,time:stamp})
     console.log('[进度]',text)
     save()
   })
 }
 try{
   await p.goto(base)
   await wait(680)
   await check('gallery')
   await movie?.start('gallery')
   await wait(1070);await click('a[data-place="huangshan"]')
   await p.waitForFunction(()=>document.body?.dataset.ready==='true',null,{timeout:120000})
   await monitor()
   await p.evaluate(()=>{
     const el=document.getElementById('here')
     if(!el||document.body.classList.contains('paper-only'))throw Error('No 3D scene')
     const read=()=>window.observedLocation(el.textContent,performance.now())
     new MutationObserver(read).observe(el,{childList:true,subtree:true})
     read()
   })
   await wait(919)
   await check('doorway')
   await log('entrance')
   if(plan.gate){
     await press('m');await click('#gateTab')
     await click('button[data-name="'+plan.gate+'"]');await wait(440)
     await click('#depart');await wait(1150)
     await check('start')
   }
   await wait(810);await press('m');await wait(1142)
   await check('all')
   await click('#findHere');await wait(1160);await check('near')
   await click('button[data-tab="routes"]')
   await click('button[data-name="'+name+'"]');await wait(1093)
   await check('preview')
   await click('#depart');await wait(264)
   await log('depart')
   if(route==='east'){
     await section('arcade','沿廊',883)
     await pace(8);await wait(2667)
     await check('arcade-mid')
     await section('garden','过街连廊',177)
     await pace(4);await section('bridge','白亭山径',3111)
     await pace(2)
     await section('station','候车台',3011);await wait(3433)
     await check('sculpture')
     await section('step-in','白亭站',606)
     await section('lift','东海索道',1635)
     await pace(8);await wait(7745);await check('lift-slope')
     await wait(20811);await log('above')
     await check('valley')
     await press('m');await wait(810);await check('moving-map')
     await click('#localMap');await wait(830);await check('moving-near')
     await press('Escape')
     await section('bend','九天峰',1669)
     await section('step-out','十八罗汉峰站',1254)
     await pace(2)
     await section('trestle','轩辕云道',2434)
     await press('u');await wait(1780);await check('trestle-clear');await press('u')
     await pace(8);await wait(15527);await log('mountain');await check('above-stair')
     await wait(23500);await check('rock')
     await pace(16)
   }else{
     await section('coach',route==='north'?'松谷方向':'汤泉路',967)
     await pace(16)
     if(route!=='north')await section('junction',route==='cloud'?'云谷寺方向':'慈光阁方向',633)
     await section('unload',route==='north'?'松谷车场':route==='cloud'?'云谷寺车场':'慈光阁车场',823)
     if(route!=='north'){
       await section('ride',route==='cloud'?'云谷索道':'玉屏索道',6506)
       await section('summit',route==='cloud'?'白鹅岭站':'玉屏站',790)
     }else await section('summit','北门登山步道',2156)
   }
   await p.waitForFunction(()=>document.querySelector('#aim')?.innerText.startsWith('已到'),null,{timeout:360000})
   await wait(941);await log('finish')
   await check('arrival')
   assert((await p.locator('#aim').textContent()).includes(plan.labels.at(-1)))
   await press('m');await wait(650);await check('destination')
   await press('Escape');await wait(317)
   if(route==='east'){
     await click('#frontView');await wait(1720)
     assert((await p.locator('#gallery').inputValue()).includes('石笋矼'))
     await check('arrival-vista')
     await press('Escape');await wait(643)
   }
   await press('v');await wait(1750);await check('clouds')
   await press('ArrowRight');await wait(1510);await check('pine')
   await press('ArrowRight');await wait(1960);await check('canyon')
   await press('Escape');await wait(815);await check('resume')
   await click('#hud .suite');await p.waitForSelector('a[data-place="huangshan"]')
   await wait(1384);await check('back')
   report.notSeen=plan.labels.filter(s=>!events.some(e=>e.label?.includes(s)))
   assert.deepEqual(report.notSeen,[])
   assert.deepEqual(issues,[])
   report.done=true;report.finished=new Date().toISOString()
 }catch(e){
   console.error(e)
   issues.push(e.message)
   await check('failure').catch(()=>{})
   throw e
 }finally{
   await movie?.close()
   save();await b.close()
 }
 if(capture&&!raw)await require('./film.cjs')(dir,'tour.mp4',30)
 console.log('PASS',route,events.length,checks.length,'checkpoints')
}
run().catch(()=>process.exitCode=1)

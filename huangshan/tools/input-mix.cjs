// Play from the catalogue, without debug links or writes to game state.
// Each burst deliberately leaves menus unmatched and releases movement into
// a different UI. Verify a usable exit, a safe position and the next input.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const [tag,count='24',initial='9122743']=process.argv.slice(2).filter(s=>s!=='--lake')
const runs=Number(count)
assert(tag&&/^[\w-]+$/.test(tag)&&Number.isInteger(runs)&&runs>0)
const dir=path.resolve(__dirname,'../.build',tag)
fs.mkdirSync(dir)
let seed=Number(initial)>>>0
const pick=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0,Math.floor(seed/4294967296*n))
const log={viewport,seed,perScene:runs,bursts:[],stamps:[],errors:[]}
const write=()=>fs.writeFileSync(path.join(dir,'mix.json'),JSON.stringify(log,null,1))
async function main(){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await browser.newPage({viewport})
 const wait=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k)
 const click=s=>p.locator(s).click({timeout:9000})
 const ready=()=>p.waitForFunction(()=>document.body?.dataset.ready==='true'&&!!window.dev?.night?.shore,null,{timeout:95000})
 const shot=n=>p.screenshot({path:path.join(dir,n+'.jpg'),quality:94,type:'jpeg'})
 p.on('pageerror',e=>log.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')log.errors.push(m.text().slice(-470))})
 p.on('response',r=>{if(r.status()>=400)log.errors.push(r.status()+' '+r.url())})
 const snapshot=h=>p.evaluate(hill=>{
   const el=s=>document.querySelector(s)
   const focus=document.activeElement
   const common={focus:focus.id||focus.tagName,dialog:el('dialog[open]')?.id||''}
   if(hill){
     const root=el('#simple25'),seek=el('#hsWalkSeek')
     return {...common,place:el('#simplePlaceName').textContent,stage:root.dataset.stage,
       quiet:root.hasAttribute('data-quiet'),at:+seek.value,limit:+seek.max,auto:el('#hsAuto').getAttribute('aria-pressed')==='true'}
   }
   const {ex,w,ui,night}=dev
   const [x,z]=[ex.p.x,ex.p.z]
   return {...common,stage:ex.mode,at:[x,z],quiet:ui.hide,modal:ui.modal,held:[...ex.keys],
     valid:ex.mode==='boat'?w.navigable(x,z,.1):ex.mode==='walk'&&w.walkable(x,z,.15),
     phase:night.shore.state,stamps:el('#wl-story-archive').getAttribute('aria-label')}
 },h)
 const stamp=async name=>{
   await p.waitForSelector('#wl-story-archive:not([hidden])',{timeout:9500})
   const state=await snapshot(false)
   log.stamps.push({name,...state})
   assert.match(state.stamps,/已收录\s*1\s*片/)
 }
 const suite='http://127.0.0.1:8125/'
 const enterLake=async()=>{await click('a[href="./westlake/"]');await ready();await wait(730)}
 async function slowAtlas(){
   // Only delay delivery. Use the unmodified local file, real control
   // events and a fresh profile. The player can close before the map loads.
   const url='**/huangshan/public-map.mjs',gate=Promise.withResolvers()
   const control='#simpleAtlasDialog',map=p.frameLocator('#simpleAtlasFrame iframe')
   const stats=log.atlas={}
   await p.route(url,async r=>{await gate.promise;await r.continue()},{times:1})
   try{
     const request=p.waitForRequest(url,{timeout:6000})
     await key('m');await request
     stats.loading=await p.locator('#simpleAtlasFrame').evaluate(el=>getComputedStyle(el,'::after').content)
     await shot('opening')
     assert.match(stats.loading,/正在载入全山地图/)
     await click(control+' [data-dismiss]')
     await p.waitForSelector(control,{state:'hidden',timeout:4000})
     stats.early=await snapshot(true)
   }finally{gate.resolve()}
   await p.waitForSelector(control+'[data-atlas-ready=true]',{state:'attached',timeout:9000})
   stats.late=await snapshot(true)
   assert(!stats.late.dialog&&stats.late.focus!=='IFRAME')
   for(const method of ['m','Escape','button']){
     await key('m');await map.locator('#jumpHere').waitFor({timeout:5800})
     assert.equal(await p.locator('#simpleAtlasFrame').evaluate(el=>getComputedStyle(el,'::after').content),'none')
     await map.locator('#zoomIn').click({timeout:3300})
     const inside=await snapshot(true)
     assert.equal(inside.focus,'IFRAME')
     if(method==='button')await click(control+' [data-dismiss]')
     else await key(method)
     await p.waitForSelector(control,{state:'hidden',timeout:4000})
     const back=await snapshot(true)
     await p.keyboard.down('w');await wait(510);await p.keyboard.up('w');await wait(310)
     const walked=await snapshot(true)
     stats[method]={inside,back,walked};write()
     assert(!walked.dialog&&walked.focus!=='IFRAME'&&walked.at>back.at+.02,'movement after '+method)
   }
   await shot('keyboard')
 }
 async function check(scene){
   const h=scene==='trail',boat=scene==='boat'
   const expected=boat?'boat':'walk'
   const choices=['m','h','u','v','o','Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','0','Tab','wheel']
   for(let round=0;round<runs;round++){
     const held=round%2?'w':'s'
     const keys=[['m','v','u','o','h','Escape'][round%6]]
     while(keys.length<14)keys.push(choices[pick(choices.length)])
     const row={scene,round,held,keys,delays:keys.map(()=>10+pick(67)),before:await snapshot(h)}
     log.bursts.push(row);write()
     await p.keyboard.down(held)
     try{
       for(const [i,k] of keys.entries()){
         if(k==='wheel')await p.mouse.wheel(0,round%2?98:-93)
         else await key(k)
         if(i===6)await p.keyboard.up(held)
         await wait(row.delays[i])
       }
     }finally{await p.keyboard.up(held)}
     row.interrupted=await snapshot(h)
     for(let n=0;n<4;n++){await key('Escape');await wait(90)}
     await wait(460)
     const q=row.back=await snapshot(h)
     write()
     assert(!q.dialog&&!q.quiet&&!q.modal&&q.stage===expected,scene+' still in a layer '+round)
     if(h)assert(!q.auto&&Number.isFinite(q.at)&&q.at>=0&&q.at<=q.limit,'invalid walk')
     else assert(!q.held.length&&q.valid&&q.phase==='idle'&&q.stamps===log.stamps[0].stamps,'invalid lake state')
     await key('h')
     const help=h?'#simpleHelpDialog[open]':'#help-layer'
     await p.waitForSelector(help,{timeout:2800})
     await key('Escape');await p.waitForSelector(help,{state:'hidden',timeout:2800})
     await wait(120)
     const after=row.recovered=await snapshot(h)
     assert(!after.dialog&&!after.modal&&after.stage===expected)
     if(h)assert(Math.abs(q.at-after.at)<.04,'walk input is still active')
     assert.deepEqual(log.errors,[])
     if(round%8===0)console.log(scene,round,after.stage)
   }
   await shot(scene);write()
 }
 try{
   await p.goto(suite)
   if(!process.argv.includes('--lake')){
   await click('a[href="./huangshan/"]')
   await p.waitForFunction(()=>document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival')?.hidden,null,{timeout:95000})
   await click('#hsNearby');await p.fill('#hsSearch','迎客松')
   await click('#hsNearRows [data-point="迎客松"]');await wait(850);await click('#simplePrimary')
   await p.waitForSelector('#simple25[data-stage=walk]');await wait(1050)
   await slowAtlas()
   await check('trail')
   await click('#hsPortfolio');await p.waitForURL(suite)
   }
   await enterLake()
   await p.keyboard.down('w');await wait(520);await p.keyboard.up('w')
   await p.waitForSelector('#wl-story-prompt:not([hidden])',{timeout:7000})
   await key('e');await wait(1500);await click('#wl-story-take');await wait(850);await click('#wl-story-back')
   await stamp('earned');await check('shore')
   await key('m');await click('#list [data-place="moon"]');await wait(1700)
   await stamp('changed');await check('boat')
   await p.reload();await ready();await stamp('refreshed')
   await click('#suite-return');await p.waitForURL(suite)
   await enterLake();await stamp('reentered')
   await click('#wl-story-archive')
   await p.waitForSelector('#wl-story-folds b',{timeout:5200})
   assert.deepEqual(await p.locator('#wl-story-folds b').allInnerTexts(),['瓦沿'])
   await shot('kept');await click('#wl-story-back');await click('#suite-return');await p.waitForURL(suite)
   assert.deepEqual(log.errors,[]);log.pass=true
   console.log('PASS',log.bursts.length,log.bursts.reduce((n,b)=>n+b.keys.length,0),log.stamps.length)
 }catch(e){log.failure=e.message;await shot('failed').catch(()=>{});throw e}
 finally{write();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

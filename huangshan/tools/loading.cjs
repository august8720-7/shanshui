// Measure from normal local navigation. Each pair starts a separate Edge
// process. Monitor page reveal and asset readiness separately from the first
// action that is accepted and actually produces a visible response.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const {reference,ports,url,hash}=require('./baseline.cjs')
const [tag,loops='3',...options]=process.argv.slice(2)
const ref=options.includes('--l4'),map=options.includes('--map')||ref
const scenes=options.filter(q=>q==='hs'||q==='lake')
const gallery=ports(ref).gallery
const control=map?'M':'U'
assert(/^[\w-]+$/.test(tag))
const folder=path.join(__dirname,'../.build',tag)
fs.mkdirSync(folder,{recursive:true})
const rows=[],errors=[]
async function one(site,round){
 const hs=site==='hs'
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 try{
  const p=await b.newPage({viewport})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  let click=0
  p.on('console',m=>{
    const value=m.text()
    if(m.type()==='error')errors.push(value.slice(-380))
    if(m.type()==='debug'&&value.startsWith('scene-start '))click=Number(value.slice(12))
  })
  await p.addInitScript(({port,map})=>{
    // timeOrigin and the event timestamps share the browser clock across
    // navigations, including the gallery's local 8125 -> 8124 redirect.
    document.addEventListener('click',e=>{
      if(e.target.closest('a[data-place]'))console.debug('scene-start '+(performance.timeOrigin+e.timeStamp))
    },{capture:true})
    if(location.pathname==='/'&&location.port===port)return
    performance.setResourceTimingBufferSize(1300)
    const stamp=window.loadingProbe={tasks:[]}
    new PerformanceObserver(list=>{
      for(const r of list.getEntries())stamp.tasks.push([Math.round(r.startTime),Math.round(r.duration)])
    }).observe({type:'longtask'})
    const hill=location.port===port
    const response=map?(hill?'#atlas[open],#simpleAtlasDialog[open]':'#list [data-place]'):(hill?'#hud.quiet,#simple25[data-quiet]':'#app.clean')
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const painted=async()=>{await frame();await frame();return performance.now()}
    async function complete(){
      if(hill){
        while(document.documentElement.dataset.details!=='ready'&&document.body?.dataset.ready!=='true')await frame()
      }else{
        const {refined,R}=window.dev
        await refined.ready
        // Observe the real streaming queue. Never force new work or pause
        // the engine with a dialog while waiting for the scene.
        while(refined.pending.size||R.streets?.pending)await frame()
        stamp.geometry=document.body.dataset.land||'built'
        stamp.models={bytes:refined.bytes,errors:refined.errors.slice(),frame:R.frame}
      }
      stamp.full=performance.now()
      stamp.frame=await painted()
    }
    const observer=new MutationObserver(()=>{
      if(!stamp.reveal&&(hill?document.querySelector('#welcome, #arrival')?.hidden:document.body?.dataset.ready==='true')){
        stamp.reveal=performance.now()
        complete().catch(e=>{stamp.failure=e.message})
      }
      const element=stamp.input&&!stamp.response&&document.querySelector(response)
      if(element&&(!map||element.getClientRects().length)){
        stamp.response=performance.now()
        observer.disconnect()
        painted().then(t=>stamp.painted=t)
      }
    })
    observer.observe(document,{subtree:true,childList:true,attributes:true})
    addEventListener('keydown',e=>{if(stamp.reveal&&!stamp.input&&e.code===(map?'KeyM':'KeyU'))stamp.input=e.timeStamp},true)
  },{port:String(gallery),map})
  for(const attempt of ['new-browser','return']){
    if(attempt==='new-browser')await p.goto(url(gallery)+'/')
    else await p.locator(hs?'#hud .suite, #hsPortfolio':'#suite-return').click()
    const href=hs?'huangshan':'westlake'
    await p.locator('a[href="./'+href+'/"]').waitFor()
    click=0
    await p.locator('a[href="./'+href+'/"]').click({timeout:12000})
    await p.waitForFunction(()=>!!window.loadingProbe?.reveal,null,{timeout:95000})
    await p.keyboard.press(control.toLowerCase())
    await p.waitForFunction(()=>window.loadingProbe.painted,null,{timeout:9000})
    await p.keyboard.press(map?'Escape':'u')
    await p.waitForFunction(()=>window.loadingProbe.frame||window.loadingProbe.failure,null,{timeout:68000})
    const row=await p.evaluate(()=>{
      const resources=performance.getEntriesByType('resource')
      const {tasks}=loadingProbe
      const view=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
      return {...loadingProbe,origin:performance.timeOrigin,buffer:[view.width,view.height],
        bytes:resources.reduce((v,r)=>v+r.transferSize,0),requests:resources.length,
        cached:resources.filter(r=>!r.transferSize&&r.decodedBodySize>0).length,
        longest:Math.max(0,...tasks.map(r=>r[1]))}
    })
    assert(!row.failure,row.failure)
    assert.deepEqual(row.buffer,[viewport.width,viewport.height])
    assert(click>0&&Math.abs(row.origin-click)<10000,'没有记录到作品集真实点击')
    const delay=row.origin-click
    const since=n=>Math.round(delay+row[n])
    Object.assign(row,{round,attempt,site,click,control,navigation:delay,revealed:since('reveal'),
      response:since('response'),inputFromClick:since('input'),reacted:since('painted'),
      fullFromClick:since('full'),frameFromClick:since('frame')})
    rows.push(row)
    console.log(round,attempt,site,row.revealed,row.response,row.fullFromClick,row.frameFromClick,row.geometry||'-')
    fs.writeFileSync(path.join(folder,'loading.json'),JSON.stringify({baseline:ref?hash:null,viewport,rows,errors},null,2))
    assert.deepEqual(row.models?.errors||[],[])
    assert(row.response>=row.revealed&&row.inputFromClick<=row.response&&row.reacted>=row.response)
    assert(row.frameFromClick>=row.fullFromClick&&row.fullFromClick>=row.revealed)
    await p.waitForTimeout(470)
    if(round===1)await p.screenshot({path:path.join(folder,site+'-'+attempt+'.jpg'),type:'jpeg',quality:91})
  }
 }finally{await b.close()}
}
async function main(){
 for(let i=1;i<=Number(loops);i++){
   for(const site of (i%2?['hs','lake']:['lake','hs']))if(!scenes.length||scenes.includes(site))await one(site,i)
 }
 assert.deepEqual(errors,[])
}
const run=ref?reference(main):main()
run.catch(e=>{console.error(e,errors);process.exitCode=1})

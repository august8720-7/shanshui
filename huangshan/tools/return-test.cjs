// Focus on transitions within the address debounce interval and key repeats
// spanning two different controls. Each row starts in a verified state.
const {chromium}=require('../../dot/node_modules/playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
async function examine(tag,brief=false,configure=null,only=''){
 assert(tag&&/^[\w-]+$/.test(tag))
 const dir=path.join(__dirname,'../.build',tag)
 fs.mkdirSync(dir,{recursive:true})
 const report={hill:[],lake:[],restricted:[],errors:[],issues:[]}
 const save=()=>fs.writeFileSync(path.join(dir,'returns.json'),JSON.stringify(report,null,2))
 const check=(ok,msg)=>{if(!ok){report.issues.push(msg);console.warn(msg)}}
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1440,height:810}})
 const press=k=>p.keyboard.press(k),wait=ms=>p.waitForTimeout(ms),click=s=>p.locator(s).click({timeout:6800})
 const enter=async()=>{
   await p.goto('about:blank')
   await p.goto('http://127.0.0.1:8125/huangshan/?dev=1#walk=十八罗汉峰站,石笋矼&d=95')
   await ready()
 }
 const ready=()=>p.waitForFunction(()=>window.__hs&&document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival').hidden,null,{timeout:95000})
 const hill=()=>p.evaluate(()=>{
   const {route,network}=__hs
   return {d:route.cursor.d,route:route.cursor.chosen,foot:network.person.position.toArray(),view:route.getViewH(),
     stage:document.querySelector('#simple25').dataset.stage,visible:network.person.visible,
     saved:Number(new URLSearchParams(location.hash.slice(1)).get('d'))}
 })
 const pick=async name=>{
   await click('#hsNearby');await p.locator('#hsSearch').fill(name)
   await click('#hsNearRows [data-point="'+name+'"]');await wait(360)
 }
 const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
 const lake=()=>p.evaluate(()=>{
   const {ex,night}=dev,r=ex.route
   return {id:r?.model.id??null,d:r?.d??0,playing:r?.playing??false,mode:ex.mode,air:night.air.active,
      held:[...ex.keys],point:[ex.p.x,ex.p.z],yaw:ex.yaw,eye:ex.displayCamera.position.toArray()}
 })
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-350))})
 try{
   if(configure)await configure(p)
   if(only!=='lake'){
    await enter()
    for(const delay of brief?[0]:[0,16,100,330,650,670]){
      // The range control is the input. Neither the location, controller
      // position, nor the saved route is set by the test.
      await wait(760)
      const seek=d=>p.locator('#hsWalkSeek').evaluate((e,d)=>{
        e.value=String(d);e.dispatchEvent(new Event('input',{bubbles:true}))
      },d)
      await seek(120)
      await p.waitForFunction(()=>Number(new URLSearchParams(location.hash.slice(1)).get('d'))===120,null,{timeout:4000})
      await p.mouse.move(580,344);await p.mouse.down()
      await p.mouse.move(682,376,{steps:5});await p.mouse.up()
      await p.mouse.wheel(0,92);await wait(115)
      await seek(540)
      const start=Date.now()
      if(delay)await wait(delay)
      await press('o');const actual=Date.now()-start
      await p.waitForSelector('#simple25[data-stage=overlook]')
      await wait(180);await press('Escape')
      const closed=Date.now()
      await p.waitForFunction(()=>document.querySelector('#simple25').dataset.stage==='walk',null,{timeout:3500})
      if(delay)await wait(700)
      const prior=await hill()
      const toReload=Date.now()-closed
      await p.reload();await ready();await wait(430)
      const current=await hill()
      report.hill.push({delay,actual,toReload,prior,current})
      check(Object.keys(prior.view).every(k=>Math.abs(prior.view[k]-current.view[k])<.001),'刷新后朝向、俯仰或缩放变化 '+delay)
      check(Math.abs(prior.d-540)<.02&&Math.abs(current.d-540)<.02&&prior.saved===540&&
        current.stage==='walk'&&current.route.join()===prior.route.join()&&distance(prior.foot,current.foot)<.10,
        '俯看后刷新丢失进度 '+delay+'ms '+[prior.d,prior.saved,current.d])
      save()
    }
    const names=['松谷站','黄山北大门','黄山西大门','丹霞站','西海大峡谷','一线天']
    for(const group of [...names.map(n=>[n]),['西海大峡谷','松谷站','黄山北大门']]){
      const origin=await hill()
      for(const name of group)await pick(name)
      const state=await hill()
      const button=await p.locator('#hsBackToPath').isVisible()
      const label=await p.locator('#simpleCaption').innerText()
      await press('Escape');await wait(630)
      const back=await hill()
      report.restricted.push({group,origin,state,label,button,back});save()
      const exact=back.stage==='walk'&&back.visible&&Math.abs(back.d-origin.d)<.02&&distance(origin.foot,back.foot)<.10&&
        back.route.join()===origin.route.join()&&Object.keys(origin.view).every(k=>Math.abs(back.view[k]-origin.view[k])<.003)
      check(button&&!state.visible&&exact,'受限地点返回失败 '+group.join('→'))
      if(!exact)await enter()
    }
   }
   if(only!=='hill'){
    await p.goto('http://127.0.0.1:8125/')
    await click('a[data-place="westlake"]')
    await p.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:93000})
    await wait(1000)
    const modes=brief?['paused']:['walk','paused','active','boat','water']
    for(const name of modes){
      const route=name!=='walk'&&name!=='boat',running=name==='active'
      if(route){
        await press('r');await click('#list [data-trip="'+(name==='water'?'bridges':'su')+'"]')
        await wait(1350)
        if(!running&&(await lake()).playing){await press('Space');await wait(610)}
      }else if(name==='boat'){
        await press('m');await click('#list [data-place="moon"]');await wait(1300)
      }
      const before=await lake()
      if(route)assert(before.id&&before.playing===running,'未进入指定游线 '+name+' '+JSON.stringify(before))
      if(name==='boat')assert.equal(before.mode,'boat')
      for(const key of brief?['w']:['w','ArrowDown','d']){
        const origin=await lake()
        await press('o');await p.waitForFunction(()=>dev.night.air.active,null,{timeout:3500})
        const air=await lake()
        await p.keyboard.down(key);await wait(270)
        await press('Escape');await wait(46)
        await p.keyboard.down(key);await wait(124)
        const restored=await lake()
        await p.keyboard.up(key);await wait(450)
        const after=await lake()
        const row={name,key,origin,air,restored,after}
        report.lake.push(row);save()
        const ok=[restored,after].every(v=>!v.air&&v.mode===origin.mode&&v.id===origin.id&&v.playing===origin.playing&&!v.held.length&&
          (running?v.d>=origin.d:Math.abs(v.d-origin.d)<.02&&distance(v.point,origin.point)<.06))
        check(ok,'俯看方向键残留 '+name+' '+key+' '+[origin.id,restored.id,after.id])
        if(!ok)break
      }
    }
   }
   assert.deepEqual(report.errors,[])
   assert.deepEqual(report.issues,[])
   report.pass=true
   console.log('PASS',report.hill.length,report.restricted.length,report.lake.length)
 }catch(e){
   report.failure=e.message
   await p.screenshot({type:'jpeg',path:path.join(dir,'last.jpg'),quality:91}).catch(()=>{})
   throw e
 }finally{save();await b.close()}
}
module.exports=examine
if(require.main===module)examine(process.argv[2],process.argv.includes('--short'),null,process.argv.includes('--lake')?'lake':'').catch(e=>{console.error(e);process.exitCode=1})

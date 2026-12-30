// Normal input throughout: start every visible itinerary through its actual
// Start button, interrupt it, return, and compare against the prior pose.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [tag,...modes]=process.argv.slice(2)
assert(tag&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const result={viewport,checks:[],errors:[],issues:[]}
const save=()=>fs.writeFileSync(path.join(dir,'routes.json'),JSON.stringify(result,null,2))
const compare=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 p.on('pageerror',e=>result.errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)result.errors.push(r.url())})
 p.on('console',e=>{if(e.type()==='error')result.errors.push(e.text().slice(-380))})
 const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t),click=s=>p.locator(s).click({timeout:8300})
 const shot=name=>p.screenshot({path:path.join(dir,name+'.jpg'),type:'jpeg',quality:90})
 const body=async()=>p.evaluate(()=>{
   const {ex,w,night}=dev,c=ex.displayCamera
   const {x,z}=ex.p,focus=document.activeElement
   return {id:ex.route?.model.id,mode:ex.mode,at:[x,z],camera:c.position.toArray(),yaw:ex.yaw,dir:ex.boatDir,
     ready:night.shore.state,routeD:ex.route?.d,playing:ex.route?.playing||false,area:document.querySelector('#area').innerText,
     focus:focus?.id,valid:ex.mode==='boat'?w.navigable(x,z,4.05):w.walkable(x,z,.17),
     back:document.querySelector('#lake-retrace:not([hidden])')?.innerText,held:[...ex.keys]}
 })
 const verify=(condition,title)=>{if(!condition)result.issues.push(title)}
 const map=async id=>{await key('m');await click('#list [data-place="'+id+'"]');await wait(1160)}
 const start=async id=>{await key('r');await click('#list [data-start="'+id+'"]');await wait(1210)}
 try{
   await p.goto('http://127.0.0.1:8125/')
   await click('a[data-place="westlake"]')
   await p.waitForFunction(()=>window.dev?.night?.shore&&document.body.dataset.ready==='true',null,{timeout:95000})
   await wait(1360)
   await key('r')
   const trips=await p.locator('#list [data-start]').evaluateAll(b=>b.map(e=>e.dataset.start))
   assert.equal(trips.length,7)
   await key('Escape');await wait(360)
   const origins=['wuzhuang','moon']
   for(const origin of origins){
    if(modes.length&&!modes.includes(origin))continue
    for(const [n,id] of trips.entries()){
      const label=origin+'-'+id
      await map(origin)
      if(n%2===1){
        await p.mouse.move(830,543);await p.mouse.down()
        await p.mouse.move(1036,592,{steps:21});await p.mouse.up()
        await p.mouse.wheel(0,-103);await wait(1250)
      }
      const a=await body()
      verify(a.valid&&!a.id&&!a.back&&a.ready==='idle',label+' 错误起点')
      await start(id)
      const travel=await body()
      verify(travel.id===id&&travel.playing,label+' 未按所选路线出发')
      if(n%3!==1){await key('Space');await wait(400)}
      const before=await body()
      if(n%2===0){
        await key('o');await p.waitForFunction(()=>dev.night.air.active,null,{timeout:5400})
        await wait(310);await key('Escape')
      }else{
        await key('m');await p.waitForSelector('#list [data-place]',{timeout:6000});await wait(310);await key('m')
      }
      await wait(640)
      const back=await body()
      verify(back.id===id&&back.playing===before.playing&&!back.held.length,label+' 查图丢失游线状态')
      verify(back.playing?back.routeD>before.routeD:Math.abs(back.routeD-before.routeD)<.02,label+' 查图前后里程不符')
      if(n%3===0){
        await p.keyboard.down('w');await wait(330);await p.keyboard.up('w')
      }else await key('Escape')
      await wait(700)
      const halt=await body()
      verify(!halt.id&&!halt.held.length&&halt.back?.includes(a.area),label+' 停止游览后没有返回入口')
      if(halt.back)await click('#lake-retrace')
      await wait(1220)
      const home=await body()
      const point=compare(a.at,home.at),eye=compare(a.camera,home.camera)
      verify(home.mode===a.mode&&home.valid&&point<.04&&home.ready==='idle'&&!home.back&&!home.held.length,label+' 没有回到原处')
      verify(eye<.12&&Math.abs(home.yaw-a.yaw)<.005,label+' 回程视角偏差 '+eye.toFixed(2))
      result.checks.push({label,a,travel,before,back,halt,home,point,eye})
      if(n===0||point>.04||eye>.12||!home.valid)await shot(label)
      console.log(label,'position',point.toFixed(3),'eye',eye.toFixed(3),'issues',result.issues.length)
      save()
    }
   }
   await map('moon');await start('lake');await key('Escape');await wait(560)
   const stop=await body()
   await map('ping')
   const alternate=await body()
   verify(stop.back&&!alternate.back&&alternate.mode==='walk'&&alternate.valid,'主动另选平湖秋月后残留原船位')
   result.changed={stop,alternate}
   assert.deepEqual(result.errors,[]);assert.deepEqual(result.issues,[])
   result.pass=true
 }catch(e){result.failure=e.message.slice(0,950);await shot('last').catch(()=>{});throw e}
 finally{save();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

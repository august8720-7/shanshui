// Normal controls and the real 3-D entry only. No debug camera, renderer
// overrides, UI editing, composite view or replacement sky.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const sharp=require('../../dot/node_modules/sharp')
const {chromium}=require('../../dot/node_modules/playwright')
const [tag,...flags]=process.argv.slice(2)
assert(/^[\w-]+$/.test(tag))
const cover=flags.includes('--cover')
const dir=path.join(__dirname,'../.build',tag),target=k=>path.join(dir,k)
fs.mkdirSync(dir)
const viewport=cover?{width:2560,height:1440}:{width:1920,height:1080}
const report={viewport,errors:[],frames:[],done:false}
async function run(){
 const base='http://127.0.0.1:8125/'
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 const wait=ms=>p.waitForTimeout(ms),press=k=>p.keyboard.press(k),click=q=>p.locator(q).click({timeout:6800})
 const snap=async(name,ms=1050)=>{
   await wait(ms)
   const meta=await p.evaluate(()=>{
     const m=document.querySelector('#mountain')
     const gallery=document.querySelector('#gallery')
     return {url:location.href,buffer:m?[m.width,m.height]:null,name:document.querySelector('#here')?.textContent,
       view:document.getElementById('vistaDock')?.hidden?'':gallery?.hidden?'俯看':gallery?.value,
       clean:document.getElementById('hud')?.classList.contains('quiet'),sky:document.querySelector('#sky')?.value}
   })
   if(meta.buffer)assert.deepEqual(meta.buffer,[viewport.width,viewport.height])
   assert.deepEqual(report.errors,[])
   const img=await p.screenshot({type:'png',path:target(name+'.png')})
   await sharp(img).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile(target(name+'.jpg'))
   console.log(name,meta.name,meta.view)
   report.frames.push({...meta,frame:name})
 }
 const ready=async()=>p.waitForFunction(()=>document.body?.dataset.ready==='true'&&document.getElementById('welcome')?.hidden,null,{timeout:83000})
 p.on('pageerror',e=>report.errors.push(e.stack.slice(-900)))
 p.on('response',r=>{if(r.status()>=400)report.errors.push([r.url(),r.status()])})
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-681))})
 try{
   await p.goto(base)
   if(!cover)await snap('gallery')
   await click('a[data-place=huangshan]');await ready()
   assert(!await p.evaluate(()=>document.body.classList.contains('paper-only')))
   if(!cover){
     await snap('east',529);await press('u');await snap('plaza',371);await press('u')
     await press('m');await snap('whole',501)
     await click('#localMap');await snap('court',386)
     await click('#layer');await snap('aerial-map',789);await click('#layer')
     await p.fill('#query','东海索道')
     await click('#pins [data-name="东海索道"]');await snap('line',372)
     await press('Escape');await press('o');await snap('birds-eye',420)
     await click('#all3d');await snap('summits',570);await press('Escape')
   }
   await press('v')
   await press('u')
   const names=['dawn','pine','canyon','arch','columns','crest','radome']
   assert.equal(await p.locator('#gallery option').count(),names.length)
   for(let i=0;i<names.length;i++){
     if(i)await press('ArrowRight')
     await wait(197)
     assert.equal(await p.locator('#gallery').evaluate(el=>el.selectedIndex),i)
     if(cover&&i!==2)continue
     await snap(names[i],1819)
     assert(report.frames.at(-1).clean)
   }
   if(cover){
     const meta=report.frames.at(-1)
     assert(meta.frame==='canyon'&&meta.view.includes('峰林'))
     await sharp(target('canyon.png')).webp({quality:92,effort:5,smartSubsample:true}).toFile(target('ridge.webp'))
   }else{
     await press('Escape')
     const stops=[
       ['eastern-road','path=arcade&m=20'],['bend','path=arcade&m=119'],['creek','path=forest&m=22.7'],
       ['hall','path=entry&m=15.6'],['cabin-door','path=entry&m=35.1'],['low','ride=东海索道&at=.029'],
       ['valley','ride=东海索道&at=.21'],['aerial','ride=东海索道&at=.461'],['junction','ride=东海索道&at=.722'],
       ['upper','path=east-exit&m=21.7'],['skyroad','path=t12&m=714&way=-'],['cliff','path=t12&m=1238&way=-'],
       ['rocks','place=石笋矼'],['station','place=光明顶'],['hotel','place=排云型旅'],['viewpoint','place=迎客松'],
       ['north','start=north'],['south','start=south'],['bus','path=cloudbus&m=1220'],['turnout','path=spring&m=2872']
     ]
     for(const [id,hash] of stops){
       await p.goto(base+'huangshan/#'+hash,{waitUntil:'commit'})
       await ready();await wait(527)
       assert(!await p.evaluate(()=>document.getElementById('notice').textContent.includes('不可用')),id)
       if(!await p.evaluate(()=>document.getElementById('hud').classList.contains('quiet')))await press('u')
       await snap(id,654)
       await press('u')
       if(id==='skyroad'){
         await press('m');await snap('here',414);await click('#findHere');await snap('local',416)
         await press('Escape')
       }
       if(id==='rocks'){
         await p.selectOption('#sky','dawn');await wait(628)
         await press('u');await snap('sunlit');await press('u')
         await p.selectOption('#sky','winter');await wait(566)
         await press('u');await snap('snow');await press('u')
         await p.selectOption('#sky','day')
       }
     }
   }
   report.done=true
 }finally{
   fs.writeFileSync(target('views.json'),JSON.stringify(report,null,2))
   await b.close()
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})

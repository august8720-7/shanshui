// Export native 1080p renderings via the same help menu, camera, weather,
// hide-interface and return controls available in either desktop scene.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('../../dot/node_modules/sharp')
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const [tag,site='both',size=String(viewport.width)]=process.argv.slice(2)
assert(/^[\w-]+$/.test(tag))
const folder=path.join(__dirname,'../.build',tag)
fs.mkdirSync(folder,{recursive:true})
const file=n=>path.join(folder,n)
const width=Number(size),height=Math.round(width*9/16)
const report={width,height,frames:[],errors:[]}
const base='http://127.0.0.1:8125/'
async function main(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-600))})
 p.on('response',r=>{if(r.status()>=400)report.errors.push([r.status(),r.url()])})
 const click=s=>p.locator(s).click({timeout:12000}),press=s=>p.keyboard.press(s),wait=t=>p.waitForTimeout(t)
 const take=async name=>{
   await wait(980)
   const info=await p.evaluate(()=>{
     const canvas=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
     return {buffer:[canvas.width,canvas.height],heading:document.querySelector('dialog[open] select')?.value,
       avatar:document.querySelector('#simple25')?.dataset.stage||window.dev?.ex?.mode,
       viewport:[innerWidth,innerHeight],pixelRatio:devicePixelRatio}
   })
   assert.deepEqual(info.buffer,[width,height],name+' actual drawing buffer is not native '+JSON.stringify(info))
   const png=await p.screenshot({timeout:35000,type:'png'})
   const meta=await sharp(png).metadata()
   assert.equal(meta.width,width);assert.equal(meta.height,height)
   const stats=await sharp(png).resize(320).greyscale().stats()
   assert(stats.channels[0].stdev>10)
   fs.writeFileSync(file(name+'.png'),png)
   await sharp(png).resize(1240).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(file(name+'.jpg'))
   report.frames.push({name,...info})
   console.log(name,info.buffer,info.heading)
 }
 try{
  await p.goto(base)
  if(site!=='lake'){
   await click('a[href="./huangshan/"]')
   await p.waitForFunction(()=>document.documentElement.dataset.details==='ready',null,{timeout:98000})
   await press('h');await click('#simpleHelpDialog [data-quality="fine"]');await press('Escape');await wait(1000)
   await press('u');await wait(2000);await take('east');await press('u')
   await press('v')
   for(const [i,key] of ['clouds','pine','canyon','bridge-rock','station'].entries()){
     if(i)await press('ArrowRight')
     await wait(850);await press('u');await take(key);await press('u')
     if(i===1||i===4){await click('#hsGolden');await wait(700);await press('u');await take(key+'-alternate');await press('u')}
   }
   await press('Escape');await wait(700)
   await click('#hsPortfolio');await p.waitForURL(base)
  }
  if(site!=='hs'){
   await click('a[href="./westlake/"]')
   await p.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:98000})
   await press('h');await click('#help-layer [data-quality="high"]')
   await press('Escape');await wait(1300)
   await press('v')
   for(const [i,key] of ['gate','bay','bridge','pagoda','ping','pavilion','su','gallery','bai','duan','tower','ruan','willow'].entries()){
     if(i)await press('ArrowRight')
     await wait(600)
     await press('u');await take(key);await press('u')
     if(key==='bay'||key==='pagoda'){
       await click('#lake-vista [data-time]');await wait(800);await press('u')
       await take(key+'-sunset');await press('u');await click('#lake-vista [data-time]')
     }
   }
   await press('Escape');await wait(850)
   await click('#suite-return');await p.waitForURL(base)
  }
  assert.deepEqual(report.errors,[])
 }catch(error){
  report.errors.push(error.message)
  await p.screenshot({path:file('failed.jpg'),type:'jpeg',quality:84}).catch(()=>{})
  throw error
 }finally{fs.writeFileSync(file('prints.json'),JSON.stringify(report,null,2));await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

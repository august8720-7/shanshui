// Exercise L4 through the loopback preview. No source, route or camera injection.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const output=path.resolve(__dirname,'../.build',process.argv[2]||'l4-check')
const suite='http://127.0.0.1:8125/',lake='http://127.0.0.1:8124/'
const events=[],errors=[],warnings=[]
const log=(test,data)=>{events.push({test,data});console.log(test,JSON.stringify(data))}
const diff=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
async function run(){
 fs.mkdirSync(output,{recursive:true})
 const browser=await chromium.launch({channel:'msedge',headless:true})
 const page=await browser.newPage({viewport:{width:1600,height:900}})
 const el=s=>page.locator(s),click=s=>el(s).click({timeout:8000}),press=k=>page.keyboard.press(k)
 const wait=t=>page.waitForTimeout(t)
 const shot=name=>page.screenshot({path:path.join(output,name+'.jpg'),type:'jpeg',quality:93})
 const view=()=>page.evaluate(()=>[...__hs.camera.position.toArray(),...__hs.ctrl.target.toArray(),__hs.camera.projectionMatrix.elements[5]])
 const drag=async()=>{await page.mouse.move(590,435);await page.mouse.down();await page.mouse.move(840,480,{steps:20});await page.mouse.up()}
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-420));if(m.type()==='warning'&&/WebGLProgram|预编译/.test(m.text()))warnings.push(m.text().slice(0,500))})
 // Simulate a host without internet but keep loopback services reachable.
 await page.addInitScript(()=>{
   Object.defineProperty(navigator,'onLine',{get:()=>false})
   const proto=CanvasRenderingContext2D.prototype
   const fill=proto.fillText,paint=proto.fillRect
   window.textBounds=[]
   proto.fillRect=function(...a){
     if(this.canvas.closest('.hsInset')&&a[2]===204&&a[3]===144)window.textBounds=[]
     return paint.apply(this,a)
   }
   proto.fillText=function(text,x,y,max){
     if(this.canvas.closest('.hsInset')){
       const width=Math.min(this.measureText(text).width,max||Infinity)
       window.textBounds.push({text,left:x,right:x+width,top:y-11,bottom:y+3})
     }
     return fill.apply(this,arguments)
   }
 })
 await page.route('**/*',r=>/^http:\/\/127\.0\.0\.1:812[45]\//.test(r.request().url())?r.continue():r.abort())
 const open=async opts=>{
   await page.goto('about:blank')
   await page.goto(suite+'huangshan/?dev=1#'+new URLSearchParams(opts),{timeout:90000})
   await page.waitForFunction(()=>document.querySelector('#arrival').dataset.state==='failed'||window.__hs&&document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival').hidden,null,{timeout:60000})
   assert(await page.evaluate(()=>document.querySelector('#arrival').hidden),'3D startup failed')
   await wait(1000)
 }
 async function checkLayer(name){
   const report=await page.evaluate(()=>{
     const {scene,land}=__hs
     const group=scene.getObjectByName('林下 · 地被和风化岩（示意）')
     const c=land.ground.material.uniforms.hsTile.value
     const sides=[0,0,0,0],totals={},full=[]
     for(const m of group.children){
       const type=m.name.slice(0,-1)
       if(m.count>=m.instanceMatrix.count)full.push(m.name)
       totals[type]=(totals[type]||0)+m.count
       if(type==='rock')for(let i=0;i<m.count;i++){
         const a=m.instanceMatrix.array
         const side=Number(a[i*16+12]>c.x)*2+Number(a[i*16+14]>c.y)
         sides[side]++
       }
     }
     const conflicts=[]
     for(const [i,a] of window.textBounds.entries())for(const b of window.textBounds.slice(i+1)){
       if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)conflicts.push([a.text,b.text])
     }
     const bytes=land.ground.material.uniforms.hsTouch.value.image.data.byteLength
     return {totals,full,sides,bytes,labels:window.textBounds.map(a=>a.text),conflicts}
   })
   log(name,report)
   assert.equal(report.bytes,1024*1024)
   assert.deepEqual(report.full,[])
   assert.deepEqual(report.conflicts,[])
   assert(report.labels.includes('↑ 北'))
   if(name!=='east'){assert(report.totals.rock>1251);assert(Math.min(...report.sides)>90)}
   await shot(name)
 }
 try{
   const header=await page.request.get(lake+'NOTICE.txt')
   assert.match(header.headers()['content-type'],/charset=utf-8/i)
   if(!process.argv.includes('--lake')){
   for(const [name,place] of [['pine','迎客松'],['summit','光明顶'],['canyon','西海大峡谷'],['hotel','排云型旅'],['east',null]]){
     await open(place?{place}:{start:'east'})
     if(name==='hotel')assert.equal(await el('#hsAvatarMark').innerText(),'你')
     await checkLayer(name)
     const initial=await view()
     await click('#simpleReset');await wait(900)
     const untouched=diff(initial,await view())
     await drag();await page.mouse.wheel(0,150);await wait(720)
     assert(diff(initial,await view())>1)
     await press('0');await wait(1500)
     const afterZoom=diff(initial,await view())
     log('reset '+name,{untouched,afterZoom})
     assert(untouched<.12&&afterZoom<.12)
   }
   for(const [name,walk,d] of [['steps','排云型旅,丹霞峰',120],['trail','十八罗汉峰站,石笋矼',530]]){
     await open({walk,d});await checkLayer(name)
   }
   await press('o');await wait(750)
   const xy=()=>page.evaluate(()=>{const p=__hs.ctrl.target;return [p.x,p.z]})
   const changes={}
   for (const key of ['w','a','s','d','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']){
     const start=await xy();await press(key);await wait(460)
     const end=await xy()
     changes[key]=end.map((n,i)=>Math.round(n-start[i]))
     assert(diff(start,end)>20,key)
   }
   log('map-pan',changes)
   await page.mouse.wheel(0,-328);await wait(600);await press('Escape')
   await page.waitForSelector('#simple25[data-stage=walk]')
   const stale=await page.evaluate(()=>document.querySelectorAll('#hsOverPins button:not([hidden])').length)
   assert.equal(stale,0)
   const oldPins=await page.evaluate(async()=>{
     window.dispatchEvent(new KeyboardEvent('keydown',{key:'o',bubbles:true}))
     const pins=document.querySelector('#hsOverPins')
     const old=pins.querySelectorAll('button:not([hidden])').length
     await new Promise(requestAnimationFrame)
     return old
   })
   assert.equal(oldPins,0)
   await press('Escape');await page.waitForSelector('#simple25[data-stage=walk]')
   await press('o');await click('#hsOverPins [data-point="排云型旅"]')
   await page.waitForSelector('#simple25[data-stage=place]')
   log('on reopen',{stale,place:await el('#simplePlaceName').textContent()})
   await open({walk:'十八罗汉峰站,石笋矼',d:0})
   const position=()=>page.evaluate(()=>__hs.network.person.position.toArray())
   const start=await position()
   await click('#hsTurn');await wait(700)
   const rev=await page.evaluate(()=>__hs.route.cursor.chosen)
   assert.equal(rev[1],'十八罗汉峰站')
   assert(diff(start,await position())<.1)
   await click('#hsTurn');await wait(500)
   assert(diff(start,await position())<.1)
   log('turn at zero',rev)
   // Compare the pine shader's uniform and the actor in the rendered view,
   // after the game has finished the current camera update.
   await page.evaluate(()=>{
     const {renderer,camera,network,scene}=__hs
     const draw=renderer.render
     window.pineSamples=[]
     renderer.render=function(s,c,...args){
       const value=draw.call(this,s,c,...args)
       if(s===scene&&c===camera&&!this.getRenderTarget()){
         const pine=scene.getObjectByName('林下 · 地被和风化岩（示意）').children.find(m=>m.name.startsWith('pine')&&m.count)
         const uniform=pine&&renderer.properties.get(pine.material)?.uniforms?.hsAvatar?.value
         if(uniform){
           const pt=network.person.position.clone()
           pt.y+=.95
           window.pineSamples.push(pt.applyMatrix4(c.matrixWorldInverse).distanceTo(uniform))
         }
       }
       return value
     }
   })
   await drag();await wait(300)
   const delta=await page.evaluate(()=>[window.pineSamples.length,Math.max(...window.pineSamples)])
   log('pine alignment',delta)
   assert(delta[0]>5&&delta[1]<.001)
   }
   for(const uri of [suite+'westlake/',lake+'index.html?suite=1']){
     await page.goto(uri)
     await page.waitForFunction(()=>window.dev?.night?.shore&&document.body.dataset.ready==='true',null,{timeout:90000})
     await el('#suite-return').waitFor()
     await press('u');await wait(520)
     assert(await el('#suite-return').isHidden())
     await shot(uri.includes('index')?'index-clean':'clean')
     await press('u');await wait(520)
     assert(await el('#suite-return').isVisible())
     await click('#suite-return')
     await page.waitForURL(suite)
     log('return',uri)
   }
   assert.deepEqual(errors,[]);assert.deepEqual(warnings,[])
   log('PASS',true)
 }catch(e){
   errors.push(e.message);console.error(e,errors.slice(0,4),warnings.slice(0,2));await shot('failure')
   process.exitCode=1
 }finally{
   fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({events,errors,warnings},null,2))
   await browser.close()
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})

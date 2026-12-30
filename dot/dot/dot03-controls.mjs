// Input integration test on the production render loop. No injected game
// step, synthetic Events, raster rewrite, animation freeze or state setters.
// studio=live leaves built-in motion adaptation on; exposes diagnostics only.
import {start} from '../tests/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {BASE='http://127.0.0.1:3000/',TOUCH='0',OUT='QA03/controls',Q='eco',W,H}=process.env
const touch=TOUCH==='1',off=BASE.startsWith('file:')
const width=+(W||(touch?390:1280)),height=+(H||(touch?844:720))
const {page,browser}=await start(width,height,{hasTouch:touch})
const errors=[],stages=[],requests=[],touchIds=new Map()
mkdirSync(OUT,{recursive:true})
const write=()=>writeFileSync(OUT+'/report.json',JSON.stringify({off,touch,quality:Q,width,height,errors,stages,requests},null,2))
page.setDefaultTimeout(100000)
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url())){requests.push(new URL(r.url()).pathname);if(off)errors.push('external request')}})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,225))})
page.on('requestfailed',r=>errors.push(r.url().slice(0,95)))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const state=async kind=>{
 const t=await page.evaluate(()=>{
  const {ex,ui,R,time}=dev,pad=document.querySelector('#joystick')
  return {
   x:ex.p.x,z:ex.p.z,time,keys:[...ex.keys],stick:[ex.stick.x,ex.stick.y],orbit:ex.follow.orbitGoal,zoom:ex.follow.span,
   target:!!ex.target,tracking:ex.inFollow,mode:ex.mode,modal:ui.modal,paused:ex.route?!ex.route.playing:null,
   pad:pad.querySelector('i').style.transform,lens:R.canvas.dataset.lens,
   body:ex.bodyDir,gl:R.canvas.getContext('webgl2').getError(),
   hud:document.querySelector('#hud').inert,
   status:document.querySelector('[data-act="view"]').innerText.replaceAll('\n',' '),
   size:[R.canvas.width,R.canvas.height]
  }
 })
 stages.push({kind,...t});console.log(kind,t.stick.map(x=>x.toFixed(2)),t.zoom.toFixed(3),t.orbit.toFixed(3),t.modal)
 write()
 assert.equal(t.gl,0)
 return t
}
const sel=a=>'[data-act="'+a+'"]'
const click=async a=>{
 if(touch)await page.locator(sel(a)).first().tap()
 else await page.locator(sel(a)).first().click()
}
const clean=t=>{assert.equal(t.stick[0],0);assert.equal(t.stick[1],0);assert.deepEqual(t.keys,[]);assert.equal(t.pad,'');assert(!t.target)}
const shot=async tag=>{if(process.env.SHOTS==='1')await page.screenshot({path:OUT+'/'+tag+'.jpg',quality:95})}
const moved=async a=>page.waitForFunction(([x,z])=>Math.hypot(dev.ex.p.x-x,dev.ex.p.z-z)>.13,[a.x,a.z])
try{
 if(off)await page.context().setOffline(true)
 await page.goto(BASE+'?view=gate&camera=25d&time=afternoon&season=autumn&quality='+Q+'&studio=live',{waitUntil:'load'})
 await page.waitForSelector('body[data-ready=true]')
 await page.evaluate(()=>document.fonts.ready)
 const first=await state('initial')
 assert(first.tracking&&first.mode==='walk')
 await shot('entry')
 if(touch){
  const c=await page.context().newCDPSession(page)
  const point=(id,x,y)=>({x:Math.round(x),y:Math.round(y),id,force:.84,radiusX:3,radiusY:3})
  async function send(type,...pts){
   // CDP expects the lifted contacts on touchEnd, unlike the DOM
   // TouchList. Passing an empty list cancels/ends the entire gesture.
   const lifted=type==='touchEnd'?pts.map(i=>touchIds.get(i)):[]
   if(type==='touchCancel')touchIds.clear()
   else if(type==='touchEnd')pts.forEach(i=>touchIds.delete(i))
   else pts.forEach(p=>touchIds.set(p.id,p))
   const touchPoints=type==='touchEnd'?lifted:[...touchIds.values()]
   await c.send('Input.dispatchTouchEvent',{type,touchPoints})
  }
  const b=await page.locator('#joystick').boundingBox()
  assert(b&&b.width>0)
  const x=b.x+.5*b.width,y=b.y+.5*b.height,r=.288*b.width
  const deskX=width*(width>640?.52:.43),deskY=height*.44
  const space=await page.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[deskX,deskY])
  assert.equal(space,'lake')
  await send('touchStart',point(1,x,y))
  await send('touchMove',point(1,x,y-r))
  const a=await state('forward');assert(a.stick[1]>.83)
  await send('touchStart',point(2,deskX,deskY))
  await send('touchMove',point(2,deskX+47,deskY-10))
  await moved(first)
  const t=await state('orbit + forward')
  assert(Math.abs(t.orbit-first.orbit)>.12&&t.stick[1]>.83&&!t.target)
  await send('touchStart',point(3,deskX+103,deskY+55))
  await send('touchMove',point(3,deskX+130,deskY+102))
  const p=await state('pinch + forward')
  assert(p.zoom<t.zoom*.935&&p.stick[1]>.83&&!p.target)
  await send('touchEnd',3)
  await send('touchMove',point(2,deskX-11,deskY-3))
  const f=await state('return to one-finger orbit')
  assert(Math.abs(f.orbit-p.orbit)>.12&&!f.target&&f.stick[1]>.83)
  await send('touchEnd',2)
  await send('touchStart',point(4,x-19,y+21))
  await send('touchEnd',4)
  const owner=await state('second pad finger released')
  assert(owner.stick[1]>.83&&Math.abs(owner.stick[0])<.05)
  await send('touchCancel',1)
  clean(await state('OS cancel'))
  await shot('after-orbit')
  await send('touchStart',point(5,x,y-r))
  await page.keyboard.press('m')
  await page.waitForFunction(()=>dev.ui.modal==='map')
  const paused=await state('touch held then map')
  assert(paused.hud&&paused.modal==='map');clean(paused)
  await page.keyboard.press('Escape')
  await send('touchMove',point(5,x+25,y))
  await send('touchEnd',5)
  clean(await state('orphaned finger cannot restart'))
 }else{
  await page.keyboard.down('w')
  await page.keyboard.down('e')
  await moved(first)
  const b=await state('keyboard movement + orbit')
  assert(b.keys.includes('KeyW')&&b.keys.includes('KeyE'))
  assert(Math.abs(b.orbit-first.orbit)>.028)
  await page.mouse.move(width*.5,height*.34)
  await page.mouse.wheel(0,-172)
  await page.waitForFunction(s=>dev.ex.follow.span<s-1,b.zoom)
  const c=await state('wheel + movement')
  assert(!c.target)
  await page.keyboard.press('m')
  await page.waitForFunction(()=>dev.ui.modal==='map')
  const paused=await state('open map while walking');clean(paused);assert(paused.hud)
  await page.keyboard.up('e');await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  clean(await state('close map'))
  await page.mouse.move(width*.5,height*.36)
  await page.mouse.down()
  await page.mouse.move(width*.5-81,height*.31)
  await page.mouse.up()
  const q=await state('drag instead of tap')
  assert(Math.abs(q.orbit-c.orbit)>.24&&!q.target)
  await shot('after-orbit')
 }
 await click('view')
 await page.waitForFunction(()=>document.querySelector('#lake').dataset.lens==='shoulder')
 const rear=await state('shoulder')
 assert(!rear.tracking&&rear.mode==='walk');clean(rear)
 await click('follow25')
 await page.waitForFunction(()=>document.querySelector('#lake').dataset.lens==='high')
 const restored=await state('back to 2.5D')
 assert(restored.tracking&&restored.mode==='walk');clean(restored)
 assert(dist(rear,restored)<.01)
 assert.deepEqual(errors,[])
 console.log('PASS',touch?'multi-touch':'mouse + keys',stages.length,'states')
}finally{write();await browser.close()}

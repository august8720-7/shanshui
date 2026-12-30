// Exercise the real map, controller, visible time rail and active renderer.
// ?studio=live exposes read-only telemetry to this script. It never sets
// game variables or replaces RAF. Only pointer / keyboard / taps act.
import {start} from '../tests/browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {BASE=pathToFileURL(resolve('exports/WestLake-Dot03.html')).href,OUT='QA03/route-ux',PLAN='bridges,su',TOUCH='0',W,H}=process.env
const plan=PLAN.split(','),touch=TOUCH==='1',off=BASE.startsWith('file:')
const width=+(W||touch&&390||896),height=+(H||touch&&844||560)
const {page,browser}=await start(width,height,{hasTouch:touch})
const report={off,touch,plan,width,height,errors:[],steps:[],done:[]}
mkdirSync(OUT,{recursive:true})
const save=()=>writeFileSync(OUT+'/report.json',JSON.stringify(report,null,2))
const fire=key=>touch?page.locator(key).first().tap():page.locator(key).first().click()
const shot=label=>page.screenshot({path:OUT+'/'+label+'.jpg',quality:95})
page.on('pageerror',e=>report.errors.push(e.message))
page.on('requestfailed',r=>report.errors.push(r.url().slice(0,148)))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,200))})
page.on('request',r=>{if(off&&/^https?:/.test(r.url()))report.errors.push('external')})
page.setDefaultTimeout(90000)
const stage=async(id,what)=>{
 const x=await page.evaluate(()=>{
  const {ex,R}=dev,r=ex.route,s=r?.model
  const $=t=>document.querySelector(t)
  const a=$('#position')
  const rect=a.getBoundingClientRect()
  const vv=$('.voyage').getBoundingClientRect()
  return {
   route:s?.id,title:$('#route-name').textContent,mode:ex.mode,view:R.canvas.dataset.lens,
   gl:R.canvas.getContext('webgl2').getError(),distance:r?.d,total:s?.length,pace:r?.pace,
   rate:r?.factor,human:r?.human,dragging:!!r?.dragging,playing:!!r?.playing,
   highlight:$('#stops [aria-current="step"]')?.textContent||'',
   closest:(s?.stops||[]).reduce((p,q)=>Math.abs(q.d-r.d)<p.delta?{name:q.name,delta:Math.abs(q.d-r.d)}:p,{name:'',delta:1e8}),
   current:$('#area').textContent,remaining:$('#remaining').textContent,
   speed:$('#speed').innerText,bar:a.value,preview:$('.route-peek').hidden?'':$('.route-peek').textContent,
   ticks:$('.route-ticks').children.length,markers:$('#stops').children.length,
   aria:a.getAttribute('aria-valuetext'),range:[rect.x,rect.width,rect.y+rect.height/2],
   overflow:Math.max(0,-vv.x,vv.right-innerWidth,vv.bottom-innerHeight),
   path:s?[ex.p.x-s.at(r.d).x,ex.p.z-s.at(r.d).z]:[]
  }
 })
 report.steps.push({id,what,...x});save()
 console.log(id,what,x.view,x.bar,x.remaining,x.preview)
 assert.equal(x.route,id);assert.equal(x.gl,0);assert.equal(x.overflow,0)
 assert.equal(x.view,x.mode==='boat'?'boat':'high')
 if(x.mode==='walk')assert.equal(x.pace,1.66)
 assert(x.aria.includes(x.title),x.aria)
 if(id==='bridges'&&what!=='selected'){
  assert.equal(x.highlight,x.closest.delta<65?x.closest.name:'')
  if(x.highlight){assert(x.current.includes(x.highlight));assert(x.aria.includes(x.highlight))}
 }
 assert(Math.hypot(...x.path)<.005)
 assert.match(x.remaining,/^(余 )?[\d:]+$|^已抵达$/)
 assert.deepEqual(report.errors,[])
 return x
}
try{
 if(off)await page.context().setOffline(true)
 await page.goto(BASE+'?view=gate&camera=25d&time=afternoon&season=autumn&quality=eco&studio=live',{waitUntil:'load'})
 await page.waitForSelector('body[data-ready=true]')
 for(const [j,id] of plan.entries()){
  if(touch){
   await fire('#map-btn')
   await fire('[data-tab="trips"]')
  }else await page.keyboard.press('r')
  const select='#list [data-start="'+id+'"]'
  await page.waitForSelector(select)
  assert.equal(await page.locator('#list [data-start]').count(),7)
  const summary=await page.locator(select).evaluate(e=>e.parentElement.innerText)
  assert.match(summary,/可快进/)
  await fire(select)
  await page.waitForFunction(id=>dev.ex.route?.model.id===id&&dev.ex.route.d>.01&&document.querySelector('#map-layer').hidden&&document.querySelector('#lake').dataset.lens===(dev.ex.mode==='walk'?'high':'boat'),id)
  const first=await stage(id,'selected')
  assert(first.playing&&first.rate===1&&first.speed==='1×')
  const [x,w,y]=first.range
  if(touch){
   await page.touchscreen.tap(x+w*.44,y)
  }else{
   await page.mouse.move(x+w*.28,y)
   await page.mouse.down()
   await page.mouse.move(x+w*.44,y)
   const held=await stage(id,'held')
   assert(held.dragging&&held.playing)
   assert(held.preview.includes('·'))
   if(!j)await shot('hold-'+id)
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const still=await stage(id,'still')
   assert.equal(still.distance,held.distance)
   await page.mouse.up()
  }
  await fire('#speed')
  const passed=await stage(id,'speed')
  assert(!passed.dragging&&passed.rate===2&&passed.speed==='2×')
  assert(passed.distance/passed.total>.39&&passed.distance/passed.total<.52)
  if(touch)await fire('[data-act="pause"]')
  else await page.keyboard.press('Space')
  await page.waitForFunction(()=>dev.ex.route&&!dev.ex.route.playing)
  const paused=await stage(id,'paused')
  assert(!paused.playing)
  await shot(id)
  report.done.push(id);save()
 }
 assert.deepEqual(report.done,plan)
 assert.deepEqual(report.errors,[])
 console.log('PASS',report.done.join(' / '),report.steps.length,'chronological actions')
}finally{save();await browser.close()}

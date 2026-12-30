// Exercise actual map destinations in Park01. By default use the same UI.go()
// the map dispatches, then paint a single reproducible frame. INTERACT=1
// drives the rendered map buttons and the ordinary V control instead.
import {start} from '../tests/browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {portraits} from '../src/dot03-arrivals.js'
const {PLAN='',OUT='QA03/sights',BASE='http://127.0.0.1:3000/',W='1088',H='680',Q='high'}=process.env
const sample=PLAN?PLAN.split(','):Object.keys(portraits)
const actions=process.env.INTERACT==='1',touch=process.env.TOUCH==='1'
const off=BASE.startsWith('file:')
const buttons=actions||process.env.BUTTONS==='1',show=process.env.UI==='1'
fs.mkdirSync(OUT,{recursive:true})
const {browser,page}=await start(+W,+H,{hasTouch:touch})
page.setDefaultTimeout(160000)
const errors=[],report=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,225))})
page.on('requestfailed',r=>errors.push(r.url().slice(0,110)))
page.on('request',r=>{if(off&&/^https?:/.test(r.url()))errors.push('net:'+r.url().slice(0,90))})
const record=()=>fs.writeFileSync(OUT+'/report.json',JSON.stringify({sample,actions,buttons,errors,report},null,2))
const click=sel=>touch?page.locator(sel).first().tap():page.locator(sel).first().click()
try{
 if(off)await page.context().setOffline(true)
 await page.goto(BASE+'?view=gate&camera=25d&season=autumn&time=afternoon&quality='+Q+'&studio=1',{waitUntil:'load'})
 await page.waitForSelector('body[data-ready=true]')
 await page.evaluate(()=>document.fonts.ready)
 const keys=await page.evaluate(()=>{
  dev.ui.openMap('places')
  const list=[...document.querySelectorAll('#list [data-place]')].map(b=>b.dataset.place)
  dev.ui.close()
  return list
 })
 assert.deepEqual(keys.sort(),Object.keys(portraits).sort())
 for(const id of sample){
  if(buttons){
   await click('[data-act="map"]')
   await click('#list [data-place="'+id+'"]')
  }
  const result=await page.evaluate(async({id,actions})=>{
   const {R,ex,ui,refined}=dev
   if(!actions)ui.go(id)
   if(ex.focus.id!==id)throw new Error('go selected '+ex.focus.id+' instead of '+id)
   await refined.settle()
   dev.time=13.5
   dev.triggerFrame=false
   dev.frame(0,true)
   const b=document.querySelector('[data-act="view"]'),r=b.getBoundingClientRect()
   const pointer=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)?.closest('button')?.dataset.act
   const span=ex.follow.liveSpan,visit=ex.follow.visit?.id
   const raw=R.canvas.toDataURL('image/jpeg',.94)
   const lens=ex.displayCamera
   const active=[...refined.entries.values()].filter(e=>e.active).map(e=>e.id+'/'+e.active.level)
   return {id,label:b.innerText,mode:R.canvas.dataset.lens,pointer,span,visit,active,
    point:[ex.p.x,ex.p.z],eye:[...lens.position.toArray(),...lens.quaternion.toArray(),lens.fov??0],raw,gl:R.gl.getContext().getError(),stats:R.gl.info.render,errors:refined.errors}
  },{id,actions:buttons})
  fs.writeFileSync(OUT+'/'+id+'.jpg',Buffer.from(result.raw.split(',')[1],'base64'))
  if(show){
   result.ui=id+'-ui.jpg'
   await page.screenshot({path:OUT+'/'+result.ui,quality:95})
  }
  delete result.raw
  report.push(result);record()
  assert.equal(result.gl,0)
  assert.deepEqual(result.errors,[])
  assert.equal(result.mode,id==='moon'?'boat':'high',id+' '+result.mode)
  if(id!=='moon'){
   assert.equal(result.visit,id)
   assert.equal(result.pointer,'view')
   assert(result.label.includes(portraits[id][4]),id+' '+result.label)
  }
  if(actions&&id!=='moon'){
   if(!show)await page.screenshot({path:OUT+'/'+id+'-ui.jpg',quality:94})
   if(touch)await click('[data-act="view"]')
   else await page.keyboard.press('v')
   await page.waitForFunction(()=>document.getElementById('lake').dataset.lens==='eye')
   const eye=result.switched=await page.evaluate(()=>{
    const {R,ex}=dev
    return {point:[ex.p.x,ex.p.z],lens:[...R.camera.position.toArray(),...R.camera.quaternion.toArray(),R.camera.fov],first:!ex.inFollow&&!ex.third,gl:R.gl.getContext().getError()}
   })
   assert.deepEqual(eye.point,result.point)
   assert(eye.first)
   assert.equal(eye.gl,0)
   await page.screenshot({path:OUT+'/'+id+'-eye.jpg',quality:94})
   if(touch)await click('[data-act="follow25"]')
   else await page.keyboard.press('b')
   await page.waitForFunction(()=>document.getElementById('lake').dataset.lens==='high')
  }
  record()
  console.log(id,result.mode,result.label.replaceAll('\n','·'),result.stats.triangles)
 }
 assert.deepEqual(errors,[])
 console.log('PASS',report.length,'chosen destinations,',keys.length,'buttons')
}finally{
 record()
 await browser.close()
}

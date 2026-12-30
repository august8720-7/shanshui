// Check buttons on the real page at each viewport size. Coordinates are CSS
// pixels, including on a simulated touchscreen. No screen capture is edited.
import {start} from '../tests/browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const touch=process.env.TOUCH==='1',base=process.env.BASE||'http://127.0.0.1:3000/'
const off=base.startsWith('file:')
const sizes=(process.env.SIZES|| (touch?'390x844,844x390,360x780':'1280x800,1024x768,1366x768')).split(',').map(s=>s.split('x').map(Number))
const out=process.env.OUT||'QA03/hud'
fs.mkdirSync(out,{recursive:true})
const {browser,page}=await start(...sizes[0],{hasTouch:touch})
const errors=[],records=[],hits=[],input=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
page.on('requestfailed',r=>errors.push(r.url().slice(0,70)))
page.on('request',r=>{if(off&&/^https?:/.test(r.url()))errors.push('external:'+r.url().slice(0,125))})
page.setDefaultTimeout(170000)
const action=k=>page.locator('[data-act="'+k+'"]').first()
const book=()=>fs.writeFileSync(out+'/report.json',JSON.stringify({records,errors,hits,input,touch},null,2))
async function check(stage,shot=false){
 const sample=await page.evaluate(stage=>{
  const errors=[],rect=[]
  const current=Array.from(document.querySelectorAll('#hud button,#joystick,#tip,#hud .logotype,#position'))
  for(const e of current){
   if(!e.getClientRects().length||e.closest('#sky-menu'))continue
   const s=getComputedStyle(e)
   if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')continue
   const r=e.getBoundingClientRect()
   if(e.closest('#stops')){
    const row=e.closest('#stops').getBoundingClientRect()
    if(r.x+.5*r.width<row.left||r.x+.5*r.width>row.right)continue
   }
   const key=e.dataset.act||e.dataset.mode||e.id||e.className
   const title=(e.innerText||e.title||'').replaceAll('\n','_').trim()
   const x=r.x+r.width*.5,y=r.y+r.height*.5
   if(r.width<1||r.height<1)continue
   const entry={key,title,box:[r.x,r.y,r.width,r.height].map(Math.round)}
   if(r.left<-.5||r.top<-.5||r.right>innerWidth+.51||r.bottom>innerHeight+.51)errors.push([key,'outside',entry.box])
   if(s.pointerEvents!=='none'&&document.elementFromPoint(x,y)?.closest('button,#joystick,#position')!==e)errors.push([key,'covered',document.elementFromPoint(x,y)?.className])
   for(const item of rect){
    const [a,b,w,h]=item.box
    const U=Math.min(r.right,a+w)-Math.max(a,r.left)
    const V=Math.min(r.bottom,b+h)-Math.max(b,r.top)
    if(U>2&&V>2)errors.push([key,'overlap',item.key,Math.round(U),Math.round(V)])
   }
   rect.push(entry)
  }
  const panel=document.querySelector('.voyage')
  if(!panel.hidden){
   const b=panel.getBoundingClientRect()
   if(b.top<innerHeight*.545)errors.push(['voyage','footprint reserve',Math.round(b.top-innerHeight*.545)])
   for(const e of document.querySelectorAll('#hud button,#joystick')){
    if(!e.getClientRects().length||e.closest('.voyage')||getComputedStyle(e).visibility==='hidden')continue
    const r=e.getBoundingClientRect()
    if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>2&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>2)errors.push(['voyage','panel overlap',e.dataset.act||e.id||e.innerText])
   }
  }
  const v=document.querySelector('[data-act="view"]')
  return {stage,viewport:[innerWidth,innerHeight],current:document.querySelector('#area').innerText,camera:v.innerText,role:v.getAttribute('aria-label'),mobile:matchMedia('(pointer:coarse)').matches,rect,errors}
 },stage)
 records.push(sample)
 hits.push(...sample.errors.map(v=>[sample.viewport,stage,...v]))
 book()
 console.log(stage,sample.viewport,sample.camera,'hits',JSON.stringify(sample.errors))
 if(shot)await page.screenshot({path:out+'/'+sample.viewport.join('x')+'-'+stage+'.jpg',quality:94})
}
try{
 if(off)await page.context().setOffline(true)
 const extra=process.env.LIVE==='1'? '':'?view=gate&camera=25d&time=afternoon&quality='+(process.env.Q||'eco')+'&studio=1'
 await page.goto(base+extra,{waitUntil:'load',timeout:210000})
 await page.waitForSelector('body[data-ready=true]',{timeout:240000})
 await page.evaluate(()=>document.fonts.ready)
 const pick=async key=>{if(touch)await action(key).tap();else await action(key).click()}
 const fire=async(stage,key,expected)=>{
  if(key==='V')await page.keyboard.press('v')
  else await pick(key)
  await page.waitForFunction(expected=>document.querySelector('[data-act="view"]').innerText.includes(expected),expected)
  const lens=stage==='return'?'high':stage
  const elapsed=Date.now()
  await page.waitForFunction(lens=>document.querySelector('canvas[data-lens="'+lens+'"]'),lens)
  const gpu=await page.evaluate(async lens=>{
   const c=document.querySelector('canvas[data-lens="'+lens+'"]')
   const g=c.getContext('webgl2'),sync=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0)
   g.flush()
   while(g.clientWaitSync(sync,0,0)===g.TIMEOUT_EXPIRED)await new Promise(r=>setTimeout(r,22))
   g.deleteSync(sync)
   return {gl:g.getError(),w:c.width,h:c.height,lens:c.dataset.lens}
  },lens)
  assert.equal(gpu.gl,0)
  input.push({stage,key,expected,gpu,waitMs:Date.now()-elapsed})
  await check(stage,true)
 }
 const shot=process.env.SHOTS!=='0'
 if(process.env.TRIP){
  await pick('miniRoute')
  await page.waitForSelector('.voyage:visible')
  await pick('pause')
  await page.waitForSelector('.voyage [data-act="pause"][aria-label="继续游览"]')
  const bar=page.locator('#position')
  await bar.focus()
  const start=Number(await bar.inputValue())
  await bar.press('ArrowRight')
  const first=Number(await bar.inputValue())
  await page.keyboard.press('Shift+ArrowRight')
  const second=Number(await bar.inputValue())
  assert(first-start>11&&first-start<13)
  assert(second-first>87&&second-first<89)
  assert(await bar.evaluate(el=>document.activeElement===el))
  if(!touch){
   const b=await bar.boundingBox()
   await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await page.mouse.down()
   await page.mouse.move(b.x+b.width*.73,b.y+b.height*.5)
   await page.mouse.up()
   const where=Number(await bar.inputValue())
   assert(where>=717&&where<780)
   assert(!(await bar.evaluate(el=>document.activeElement===el)))
  }
  await page.locator('#stops [data-seek]').last().click()
  await page.waitForFunction(()=>document.querySelector('#area').innerText==='霁虹桥')
  input.push({start,first,second,summary:await bar.getAttribute('aria-valuetext')})
 }
 for(let i=0;i<sizes.length;i++){
  const [width,height]=sizes[i]
  if(i){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  }
  await check(process.env.TRIP?'trip':'entry',shot)
 }
 const initial=records[0]
 if(process.env.TRIP)assert.equal(initial.current,'霁虹桥')
 else assert.equal(initial.current,'武状元坊')
 if(!process.env.TRIP)assert(initial.camera.includes('近看门楼'))
 assert.equal(touch,initial.mobile)
 assert.equal(initial.role.includes('(V)'),!touch)
 if(!process.env.TRIP&&!touch&&initial.viewport[0]>=805)assert(initial.camera.includes('V'))
 if(!process.env.LAYOUT&&!process.env.TRIP){
  await fire('shoulder',touch?'view':'V','平视')
  await fire('eye','view','跟随')
  await fire('return','follow25','近身')
 }
 assert.deepEqual(errors,[])
 if(process.env.STRICT!=='0')assert.deepEqual(hits,[])
 console.log('PASS',records.length)
}finally{book();await browser.close()}


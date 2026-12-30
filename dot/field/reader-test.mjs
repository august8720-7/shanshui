/** CPU/GPU functional QA of the interactive induction maps. Starts no server. */
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {start} from '../tests/browser.mjs'
import {ensureTemp} from '../pipeline/common.mjs'

const photos=process.env.SHOTS||fs.mkdtempSync(path.join(ensureTemp(),'waypoints-'))
fs.mkdirSync(photos,{recursive:true})
const base=process.env.BASE||'http://127.0.0.1:3000/'
const {browser,page}=await start(1286,780)
page.setDefaultTimeout(180000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const capture=key=>page.screenshot({path:path.join(photos,key+'.jpg'),quality:93,timeout:140000})
const jump=id=>page.evaluate(async id=>{
 const g=window.dev
 g.ex.goto(id)
 g.frame(0,true)
 await g.refined.settle()
 g.frame(0,true)
 return {errors:g.refined.errors,at:g.ex.currentArea().id}
},id)
async function box(name,count){
 await page.waitForSelector('#field-layer:not([hidden]) .trail-card')
 const info=await page.evaluate(()=>{
  const c=document.querySelector('.trail-card')
  const rect=c.getBoundingClientRect()
  const row=document.querySelectorAll('.trail-row')
  const map=document.querySelector('.trail-plate').getBoundingClientRect()
  const pts=Array.from(document.querySelectorAll('.trail-pin'),p=>p.getBoundingClientRect())
  return {
   count:row.length,
   extra:c.scrollWidth-c.clientWidth,
   visible:rect.x>0&&rect.y>0&&rect.right<=innerWidth&&rect.bottom<=innerHeight,
   card:Math.ceil(rect.height),
   inside:pts.every(p=>p.x>=map.x&&p.y>=map.y&&p.right<=map.right&&p.bottom<=map.bottom),
   pins:pts.length,
   spacing:Math.min(...pts.flatMap((p,i)=>pts.slice(i+1).map(q=>Math.hypot(p.x-q.x,p.y-q.y)/p.width))),
   scroll:c.scrollHeight-c.clientHeight,
   focus:document.querySelector('.trail-card').contains(document.activeElement)
  }
 })
 console.log(name,JSON.stringify(info))
 await capture(name)
 assert(info.count===count&&info.pins===count&&info.visible&&info.inside&&info.extra<=1&&info.spacing>=.9)
}
try{
 await page.goto(base+'?studio=1&view=field-map&time=day',{waitUntil:'load',timeout:245000})
 await page.waitForSelector('body[data-ready=true]',{timeout:325000})
 await page.evaluate(()=>window.dev.ui.update(true))
 console.log('Guide startup',await page.locator('.trail-open').evaluate(b=>[b.hidden,b.dataset.near]))
 await page.waitForSelector('.trail-open[data-near=field-map]')
 await capture('land')
 await page.keyboard.press('g')
 await box('bridges',6)
 await page.locator('.trail-row[data-way="3"]').hover()
 await capture('highlight')
 await page.locator('.trail-row[data-way="3"]').click()
 const result=await page.evaluate(()=>{
  const g=window.dev,r=g.ex.route
  return [g.ui.modal,r.model.id,r.playing,Math.abs(r.model.stops[3].d-r.d),g.ex.currentArea().title]
 })
 console.log('Selected',result)
 assert.deepEqual(result.slice(0,3),[null,'su',false])
 assert(result[3]<.01&&result[4].includes('压堤桥'))
 await page.locator('[data-act=stop]').click()
 await page.locator('.trail-open').click()
 await page.locator('.trail-pin[data-way="1"]').click()
 assert(await page.evaluate(()=>window.dev.ex.currentArea().title.includes('锁澜桥')))
 await page.locator('[data-act=stop]').click()
 await page.locator('.trail-open').click()
 await page.locator('[data-path=bridges]').click()
 assert.equal(await page.evaluate(()=>window.dev.ex.route.model.id),'bridges')
 const gate=await jump('field-gate')
 assert.deepEqual(gate,{errors:[],at:'field-gate'})
 await page.locator('.trail-open[data-near=field-gate]').click()
 await box('bay',5)
 await page.setViewportSize({width:382,height:796})
 await box('mobile',5)
 await page.locator('.trail-row[data-way="3"]').click()
 assert.equal(await page.evaluate(()=>window.dev.ex.currentArea().id),'lang')
 await jump('field-map')
 await page.keyboard.press('g')
 await box('mobile-su',6)
 await page.setViewportSize({width:320,height:568})
 await box('small-su',6)
 await page.setViewportSize({width:670,height:350})
 await box('landscape-su',6)
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('#field-layer').isVisible(),false)
 assert.deepEqual(errors,[])
 console.log('PASS interactive local maps for bridge, boat, gate and gallery')
}finally{await browser.close()}

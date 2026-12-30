import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {start} from './browser.mjs'

const shots=fileURLToPath(new URL('../../docs/shots/h09w/',import.meta.url))
await mkdir(shots,{recursive:true})
const {browser,page}=await start(1280,800)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
const shot=name=>page.screenshot({path:shots+name+'.jpg',type:'jpeg',quality:92})
try{
 await page.goto('http://127.0.0.1:8124/',{timeout:90000})
 await page.waitForFunction(()=>window.dev?.night?.shore&&document.body.dataset.ready==='true',null,{timeout:90000})
 await page.evaluate(()=>window.dev.refined.settle())
 await page.waitForSelector('#wl-overview-toggle',{timeout:15000})
 await shot('walk')
 const position=await page.evaluate(()=>[window.dev.ex.p.x,window.dev.ex.p.z])
 await page.keyboard.press('KeyO')
 await page.waitForFunction(()=>window.dev.night.air.active)
 await page.waitForSelector('[data-wl-air="return"]')
 await shot('overview')
 await page.keyboard.press('Escape')
 await page.waitForFunction(()=>!window.dev.night.air.active)
 assert.deepEqual(await page.evaluate(()=>[window.dev.ex.p.x,window.dev.ex.p.z]),position)
 await page.keyboard.press('KeyM')
 await page.waitForSelector('#list [data-place]')
 assert.equal(await page.locator('#list [data-place]').count(),31)
 await page.keyboard.press('Escape')
 const result=await page.evaluate(()=>({berths:window.dev.night.shore.activeBerths.length,story:!!window.dev.night.social}))
 assert(result.berths>0&&result.story)
 assert.deepEqual(errors,[])
 console.log('PASS H09W',position,result)
}finally{await browser.close()}

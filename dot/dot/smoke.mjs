// Run after npm ci and starting the viewer. Requires Chromium or CHROME_PATH.
import assert from 'node:assert/strict'
import {start} from '../tests/browser.mjs'
const base=process.argv[2]||'http://127.0.0.1:3000/'
const {browser,page}=await start(850,510)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
try{
 await page.goto(base+'?view=wuzhuang&time=day&studio=1&quality=eco',{waitUntil:'load',timeout:120000})
 await page.waitForSelector('body[data-ready=true]',{timeout:175000})
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT,timeout:75000})
 const result=await page.evaluate(async()=>{
  const game=window.dev
  await game.refined.settle()
  const place=game.ex.currentArea().id
  game.ui.openMap()
  const list=document.querySelectorAll('#list [data-place]')
  return {place,places:list.length,slots:game.refined.entries.size,trips:Object.keys(game.ex.trips).length,issues:game.refined.errors}
 })
 console.log(result)
 assert.deepEqual(result,{place:'wuzhuang',places:31,slots:14,trips:7,issues:[]})
 assert.deepEqual(errors,[])
 console.log('PASS Park01 / Wuzhuang')
}finally{await browser.close()}

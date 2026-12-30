import {start} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {places} from '../src/places.js'
const {browser,page}=await start(1280,775)
const dir=process.env.SHOTS||'../scratch/qa/places/'
mkdirSync(dir,{recursive:true})
const errors=[]
page.on('pageerror',e=>errors.push(String(e).slice(0,260)))
const home=process.env.BASE||'http://127.0.0.1:3000/'
const shot=async(name)=>{
 await page.waitForTimeout(240)
 await page.screenshot({path:dir+name+'.jpg',quality:93,timeout:75000})
 console.log(name)
}
try{
 await page.goto(home+'?studio=1&view=su&time=day',{waitUntil:'load',timeout:100000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:95000})
 await page.evaluate(()=>document.fonts.ready)
 for(const id of ['stele','renfeng','wuzhuang','court','lang','yue','xiling','lei','wushan','peaks']){
  await page.keyboard.press('m')
  assert.equal(await page.locator('#list [data-place]').count(),places.length)
  await page.locator('#list [data-place='+id+']').click()
  await page.waitForTimeout(160)
  assert.equal(await page.locator('#area').innerText(),places.find(p=>p.id===id).title)
  await shot(id)
  if(['lei','wushan','peaks'].includes(id)){
   await page.locator('[data-act=tower]').click()
   await shot(id+'-view')
   if(id==='peaks')assert.equal(await page.locator('#markers .marker:visible').count(),2)
   await page.keyboard.press('Escape')
   await page.waitForTimeout(180)
  }
 }
 await page.keyboard.press('r')
 await page.locator('[data-start=loop]').scrollIntoViewIfNeeded()
 await page.locator('[data-trip=loop]').hover()
 await shot('routes')
 await page.locator('[data-start=loop]').click()
 await page.locator('[data-act=pause]').click()
 await page.locator('#stops button').filter({hasText:'断桥'}).click()
 await shot('duan')
 await page.locator('[data-act=stop]').click()
 await page.keyboard.press('r')
 await page.locator('[data-start=cove]').click()
 await page.locator('[data-act=pause]').click()
 await shot('cove')
 assert.deepEqual(errors,[])
 console.log('PASS views, atlas and itineraries')
}finally{await browser.close()}

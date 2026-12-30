import {start} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.env.SHOTS||'../scratch/season'
mkdirSync(dir,{recursive:true})
const {browser,page}=await start(1016,583)
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340))})
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(120000)
const url=(process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&view=su&season=spring&time=day'
const shot=async name=>{
 await page.screenshot({path:dir+'/'+name+'.jpg',quality:94})
 console.log(name)
}
try{
 await page.goto(url,{waitUntil:'load'})
 await page.waitForSelector('body[data-ready="true"]')
 assert.deepEqual(errors,[])
 assert.equal(await page.evaluate(()=>window.dev.R.season),'spring')
 await page.click('#time-switch')
 await page.waitForTimeout(400)
 await shot('menu')
 await page.click('[data-season=autumn]')
 assert.equal(await page.getAttribute('[data-season=autumn]','aria-pressed'),'true')
 assert.equal(await page.evaluate(()=>window.dev.R.season),'autumn')
 await page.keyboard.press('u')
 await page.evaluate(()=>document.getElementById('app').classList.add('studio'))
 await page.waitForTimeout(420)
 for(const [id,season] of [['su','spring'],['su','summer'],['su','autumn'],['su','winter'],['duan','winter'],['bai','spring'],['yuhu','winter'],['yuhu','spring'],['yuhu','autumn'],['chang','winter'],['renfeng','spring'],['renfeng','autumn'],['lei','winter'],['stele','spring'],['su','summer']]){
  const info=await page.evaluate(([id,s])=>{
   const a=window.dev
   a.ex.goto(id);a.ui.season(s,true)
   a.frame(.086,true);a.triggerFrame=false
   const piece=a.weather.clothes.pieces[0]
   if((piece[0].geometry===piece[1])!==(s==='summer'))throw Error('Cannot change clothes')
   return [a.R.season,a.weather.lotus.visible,a.weather.petals.visible,a.weather.petals.geometry.drawRange.count]
  },[id,season])
  assert.equal(info[0],season);assert.equal(info[1],season==='summer')
  assert.equal(info[2],season!=='summer')
  await shot(id+'-'+season)
  assert.deepEqual(errors,[])
 }
 await page.setViewportSize({width:350,height:739})
 await page.keyboard.press('u')
 await page.click('#time-switch')
 await page.waitForTimeout(500)
 await shot('phone')
 const box=await page.locator('#sky-menu').boundingBox()
 assert.ok(box.x>=0&&box.x+box.width<=350)
 await page.click('[data-season=winter]')
 assert.ok(await page.locator('#sky-menu').isHidden())
 assert.deepEqual(errors,[])
 console.log('PASS seasons and HUD, desktop and phone')
}finally{await browser.close()}

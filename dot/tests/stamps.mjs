import {start} from './browser.mjs'
import {mkdirSync,statSync} from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const dir=process.env.SHOTS||'../scratch/qa/'
mkdirSync(dir,{recursive:true})
const {browser,page}=await start(1330,822)
const errors=[]
const url=(process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&view=su&time=day'
page.on('pageerror',e=>errors.push(String(e)))
page.setDefaultTimeout(120000)
async function load(){
 await page.goto(url,{waitUntil:'domcontentloaded'})
 await page.waitForSelector('body[data-ready="true"]')
 await page.evaluate(()=>document.fonts.ready)
}
async function open(){
 await page.keyboard.press('m')
 await page.click('#visited')
 await page.waitForTimeout(360)
 assert.equal(await page.locator('.mark-grid [data-place]').count(),10)
 assert.equal(await page.locator('#visited').getAttribute('aria-pressed'),'true')
 assert.ok(await page.$eval('#list',el=>el.scrollWidth<=el.clientWidth))
}
async function save(label){
 const dl=page.waitForEvent('download')
 await page.click('[data-act=print]')
 const item=await dl
 assert.equal(item.suggestedFilename(),'西湖漫游 · 十景印记.png')
 await item.saveAs(dir+label+'.png')
 const data=await sharp(dir+label+'.png').metadata()
 assert.equal(data.width,1500);assert.equal(data.height,1900)
 console.log('Saved',label,statSync(dir+label+'.png').size,'bytes')
}
try{
 await load()
 await open()
 const got=()=>page.locator('.mark-grid .stamped').count()
 assert.equal(await got(),1)
 await page.screenshot({path:dir+'stampbook.png'})
 await save('one-stamp')
 await page.click('.mark[data-place=duan]')
 assert.ok(await page.locator('#map-layer').isHidden())
 await open()
 assert.equal(await got(),2)
 await page.keyboard.press('Escape')
 const names=await page.evaluate(()=>JSON.parse(localStorage.getItem('xihu-footprints')))
 assert.ok(names.includes('duan')&&names.includes('su'))
 await page.evaluate(()=>{
  for(const id of ['lotus','ping','fish','willow','peaks','lei','bell','moon','yuhu'])window.dev.ex.goto(id)
 })
 await open()
 assert.equal(await got(),10)
 await page.screenshot({path:dir+'bookComplete.png'})
 await save('all-stamps')
 await page.keyboard.press('Escape')
 await page.setViewportSize({width:375,height:710})
 await load()
 await open()
 assert.equal(await got(),10)
 await page.screenshot({path:dir+'stampPhone.png'})
 assert.deepEqual(errors,[])
 console.log('PASS map, ten stamps, place jump, postcard, local persistence, phone')
}finally{await browser.close()}

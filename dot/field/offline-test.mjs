import {start} from '../tests/browser.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {browser,page}=await start(1260,782)
const dir=process.env.SHOTS||'.build/offline-check/'
mkdirSync(dir,{recursive:true})
const file=process.argv[2]||'play/WestLake-Park.html'
page.setDefaultTimeout(200000)
const errors=[],external=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,200)))
page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
const stamp=Date.now()
try{
 await page.context().setOffline(true)
 if(process.env.XH_FILE==='1'){
 // File navigation reproduces a desktop double-click. No local server is used.
 await page.goto(pathToFileURL(file).href,{timeout:275000,waitUntil:'load'})
 assert.equal(new URL(page.url()).protocol,'file:')
 }else{
 // A 2K/4K offline edition can exceed Chromium's maximum single message.
 // Send unchanged HTML in shorter strings, then parse it once while offline.
 const markup=readFileSync(file,'utf8')
 const stride=3*1024*1024
 await page.evaluate(()=>{window.offlineSections=[]})
 for(let i=0;i<markup.length;i+=stride){
  await page.evaluate(chunk=>{window.offlineSections.push(chunk)},markup.slice(i,i+stride))
 }
 const count=await page.evaluate(()=>{
  const html=window.offlineSections.join('')
  delete window.offlineSections
  document.open()
  document.write(html)
  document.close()
  return html.length
 })
 assert.equal(count,markup.length)
 }
 await page.waitForSelector('body[data-ready=true]',{timeout:300000})
 const included=await page.evaluate(()=>{
  const data=window.__embedded
  const info=JSON.parse(atob(data['models/active.json'].split(',')[1]))
  return Object.entries(info.assets).map(([k,r])=>[k,!!data[r.near.path],!!data[r.far?.path]])
 })
 assert.equal(included.length,14)
 assert(included.every(([,n,f])=>n&&f))
 console.log('Offline startup',Date.now()-stamp,'· fourteen near/far models')
 await page.locator('.discover').click({timeout:140000})
 assert.equal(await page.locator('#list [data-place]').count(),31)
 await page.locator('#list [data-place=field-map]').click({timeout:145000})
 await page.waitForFunction(()=>document.getElementById('area').textContent==='苏堤导览图')
 await page.waitForSelector('.trail-open[data-near=field-map]')
 await page.screenshot({path:dir+'field.png',timeout:150000})
 await page.keyboard.press('g')
 await page.waitForSelector('#field-layer:not([hidden]) .trail-card')
 assert.equal(await page.locator('.trail-row').count(),6)
 await page.keyboard.press('Escape')
 await page.locator('.discover').click()
 await page.locator('#list [data-place=yuhu]').click({timeout:140000})
 await page.screenshot({path:dir+'disc.png',timeout:90000})
 assert.equal(await page.locator('#area').innerText(),'浴鹄湾')
 await page.locator('.discover').click()
 await page.locator('[data-act=basemap]').click()
 await page.waitForTimeout(290)
 await page.screenshot({path:dir+'sat.png'})
 await page.locator('[data-tab=trips]').click()
 await page.locator('[data-start=su]').click()
 await page.locator('[data-act=pause]').click()
 assert.equal(await page.locator('#stops button').count(),6)
 await page.locator('#stops button').nth(3).click()
 await page.waitForFunction(()=>document.querySelector('#area').textContent.includes('压堤桥'))
 await page.screenshot({path:dir+'discroute.png',timeout:90000})
 await page.locator('[data-act=stop]').click()
 // Dot02 opens in 2.5D. Return to the default walk lens first, then test
 // the original first/third person toggle and the photo tool as before.
 if(await page.locator('[data-act=follow25]').getAttribute('aria-pressed')==='true'){
  await page.keyboard.press('b')
  assert.equal(await page.locator('[data-act=follow25]').getAttribute('aria-pressed'),'false')
 }
 await page.keyboard.press('v')
 assert.match(await page.locator('[data-act=view]').getAttribute('aria-label'),/第一人称/)
 await page.keyboard.press('c')
 await page.waitForSelector('#photo-layer:not([hidden]) #snap',{timeout:100000})
 await page.locator('#snap').evaluate(e=>e.decode())
 assert((await page.locator('#snap').evaluate(e=>e.naturalWidth))>=1260)
 await page.screenshot({path:dir+'photo.png',timeout:90000})
 await page.keyboard.press('Escape')
 assert(await page.locator('#photo-layer').isHidden())
 assert.deepEqual(errors,[])
 assert.deepEqual(external,[])
 console.log('PASS offline file · 31 destinations + 14 entries + guide + yuhu + satellite + su-six-bridges + photo, no network')
}finally{await browser.close()}

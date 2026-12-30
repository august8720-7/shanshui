import {start} from '../tests/browser.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const {browser,page}=await start(1260,782)
const dir=process.env.SHOTS||'.build/offline-check/'
mkdirSync(dir,{recursive:true})
const file=process.argv[2]||'play/WestLake-Craft.html'
page.setDefaultTimeout(200000)
const errors=[],external=[]
page.on('pageerror',e=>errors.push(e.message.slice(0,200)))
page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
const stamp=Date.now()
try{
 await page.context().setOffline(true)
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
 await page.waitForSelector('body[data-ready=true]',{timeout:190000})
 const included=await page.evaluate(()=>{
  const data=window.__embedded
  const info=JSON.parse(atob(data['models/active.json'].split(',')[1]))
  return Object.entries(info.assets).map(([k,r])=>[k,!!data[r.near.path],!!data[r.far?.path]])
 })
 assert.equal(included.length,8)
 assert(included.every(([,n,f])=>n&&f))
 console.log('Offline startup',Date.now()-stamp,'· eight near/far models')
 await page.locator('.discover').click({timeout:60000})
 await page.locator('#list [data-place=yuhu]').click({timeout:60000})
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
 console.log('PASS offline · yuhu + satellite + su-six-bridges + photo, no network')
}finally{await browser.close()}

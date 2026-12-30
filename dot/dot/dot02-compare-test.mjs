import {start} from '../tests/browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const file=process.argv[2]||'exports/WestLake-Compare.html'
const {browser,page}=await start(1360,865)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('remote')})
try{
 await page.context().setOffline(true)
 if(process.env.SHEETS){
  const rows=JSON.parse(fs.readFileSync('QA/map31/report.json')).results
  for(let k=0;k<rows.length;k+=16){
   const data=rows.slice(k,k+16).map(p=>'<figure><img src="data:image/jpeg;base64,'+fs.readFileSync('QA/map31/'+p.file).toString('base64')+'"><figcaption>'+p.where+'　/　'+p.input+'</figcaption></figure>').join('')
   await page.setContent('<html><style>body{margin:0;color:white;background:black;display:grid;grid-template-columns:repeat(4,1fr);width:1300px;font:15px/1.4 sans-serif}figure{margin:3px}img{width:100%}</style>'+data+'</html>')
   await page.setViewportSize({width:1300,height:950})
   await page.screenshot({path:'QA/contact-'+k+'.jpg',quality:92})
  }
 }
 await page.goto(pathToFileURL(file).href,{timeout:120000})
 for(const [width,height] of [[1360,870],[390,844],[820,500]]){
  await page.setViewportSize({width,height})
  await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()))})
  assert.equal(await page.locator('#choices button').count(),16)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert((await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth===1440&&i.naturalHeight===900))))
  await page.locator('[data-value="0"]').click()
  assert(await page.locator('#left').isHidden())
  await page.locator('[data-value="100"]').click()
  assert(await page.locator('#right').isHidden())
  await page.locator('[data-value="50"]').click()
  await page.locator('#frame').evaluate(el=>el.scrollIntoView({block:'center'}))
  const box=await page.locator('#frame').boundingBox()
  await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
  await page.mouse.down();await page.mouse.move(box.x+box.width*.37,box.y+box.height*.5,{steps:12})
  await page.mouse.up()
  assert(Math.abs(37-Number(await page.locator('#slide').inputValue()))<2)
  await page.locator('#choices button').nth(0).click()
  assert.equal(await page.locator('#name').innerText(),'西廊望水')
  await page.locator('#next').click();assert.equal(await page.locator('#name').innerText(),'武状元坊')
  await page.locator('#prev').click();assert.equal(await page.locator('#name').innerText(),'西廊望水')
  await page.evaluate(()=>scrollTo(0,0))
  if(process.env.SHEETS)await page.screenshot({path:'QA/compare-'+width+'.jpg',quality:92})
  console.log('PASS',width,height,'paired renders · wipe, prev/next, full A and B')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

import {start} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const {browser,page}=await start(1280,785)
const dir=process.env.SHOTS||'../scratch/qa/'
mkdirSync(dir,{recursive:true})
const errors=[]
page.on('pageerror',e=>errors.push(String(e).slice(0,260)))
const t=Date.now()
const shot=async(name)=>{await page.waitForTimeout(230);await page.screenshot({path:dir+name+'.png',timeout:75000});console.log(name,Date.now()-t)}
const home=process.env.BASE||'http://127.0.0.1:3000/'
try{
 await page.goto(home+'?studio=1&view=su&time=day',{waitUntil:'load',timeout:100000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:95000})
 await page.evaluate(()=>document.fonts.ready)
 await shot('playsu')
 await page.keyboard.press('3')
 await shot('playsky')
 await page.locator('.discover').click()
 await page.locator('#list [data-place=yuhu]').click()
 await shot('playyuhu')
 await page.keyboard.press('v')
 await shot('playthird')
 await page.keyboard.press('2')
 await shot('playboat')
 await page.keyboard.press('m')
 await page.locator('#list [data-place=lei]').click()
 await page.locator('[data-act=tower]').click()
 await shot('playtower')
 await page.keyboard.press('Escape')
 await page.keyboard.press('r')
 await page.locator('[data-start=yuhu]').click()
 await page.locator('[data-act=pause]').click({timeout:60000})
 await page.locator('#stops button').filter({hasText:'霁虹桥'}).click()
 await shot('playgallery')
 assert.deepEqual(errors,[])
 console.log('PASS navigation')
}finally{await browser.close()}

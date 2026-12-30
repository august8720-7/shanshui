import { start } from './browser.mjs'
import {mkdirSync} from 'node:fs'
const {browser,page}=await start(390,844,{isMobile:true,deviceScaleFactor:1,hasTouch:true})
const dir=process.env.SHOTS||'../scratch/qa/'
mkdirSync(dir,{recursive:true})
const t=Date.now()
const go=sel=>page.locator(sel).first().tap({timeout:60000})
const shot=async(name)=>{
 await page.waitForTimeout(300)
 await page.screenshot({path:dir+name+'.png',timeout:75000})
 console.log(name,Date.now()-t)
}
try{
 await page.goto((process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1',{waitUntil:'load',timeout:100000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:95000})
 await page.evaluate(()=>document.fonts.ready)
 await shot('portrait')
 await go('.discover');await shot('portmap')
 await go('#list [data-place=yuhu]');await shot('portbay')
 await go('[data-act=miniRoute]');await go('[data-act=pause]');await shot('porttour')
 await go('[data-act=stop]');await go('[data-mode=air]');await shot('portair')
 await page.setViewportSize({width:844,height:390})
 await shot('tair')
 await go('.discover');await shot('tmap')
 await go('#list [data-place=su]');await shot('tsu')
 await go('[data-act=miniRoute]');await go('[data-act=pause]');await shot('ttour')
 await go('[data-act=stop]')
 await go('[data-act=help]');await shot('thelp')
 await go('#help-layer [data-act=home]')
 await shot('thome')
}finally{await browser.close()}

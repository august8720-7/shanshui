import {start} from './browser.mjs'
import {places} from '../src/places.js'
import {mkdirSync} from 'node:fs'
const {browser,page}=await start(960,570)
const folder='../scratch/qa/stops'
mkdirSync(folder,{recursive:true})
try{
 await page.goto('http://127.0.0.1:3000/?studio=1&clean=1',{waitUntil:'load',timeout:90000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:100000})
 for(const p of places){
  if(process.argv[2]&&!process.argv[2].includes(p.id))continue
  await page.evaluate(p=>{
   const {view,w}=window.dev
   const {x,z,yaw,pitch,fov,mode}=p
   const t=w.nearest(x,z,mode==='boat')
   if(t.x!==x)console.log('SHIFT',p.id,t.x,t.z)
   view(t.x,t.z,mode==='boat'?1.96:w.floor(t.x,t.z)+1.73,yaw,pitch,fov,p.id==='chang'?'sunset':p.id==='moon'?'night':'day',12)
  },p)
  await page.screenshot({path:folder+'/'+p.id+'.png'})
 }
}finally{await browser.close()}

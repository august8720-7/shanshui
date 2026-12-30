// Inspect walkable viewpoints and check the active player eye height.
import {start} from './browser.mjs'
import fs from 'node:fs'
const {browser,page}=await start(+(process.env.W||960),+(process.env.H||570))
const folder=process.env.SHOTS||'../scratch/qa/locations'
fs.mkdirSync(folder,{recursive:true})
try{
 await page.goto((process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&clean=1',{waitUntil:'load',timeout:90000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:100000})
 for(const [name,params] of Object.entries(JSON.parse(process.argv[2]))){
  const info=await page.evaluate(([x,z,yaw,pitch=0,fov=55,sky='day',h=null])=>{
   const {view,w}=window.dev
   const t=h==null?w.nearest(x,z,false,30):{x,z}
   if(!t)return 'Invalid'
   const eye=h??(w.floor(t.x,t.z)+1.719)
   view(t.x,t.z,eye,yaw,pitch,fov,sky,13.5)
   return [t.x,t.z,eye].map(n=>Number(n.toFixed(2)))
  },params)
  if(info!=='Invalid')await page.screenshot({path:folder+'/'+name+'.jpg',quality:94,timeout:80000})
  console.log(name,info)
 }
}finally{await browser.close()}

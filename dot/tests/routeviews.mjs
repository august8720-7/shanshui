// Usage: node tests/routeviews.mjs yuhu 0 120 240 ...
import {start} from './browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [id,...points]=process.argv.slice(2)
const {browser,page}=await start(+(process.env.W||840),+(process.env.H||510))
const out=process.env.SHOTS||'../scratch/qa/route'
fs.mkdirSync(out,{recursive:true})
const errors=[]
page.on('pageerror',e=>errors.push(String(e).slice(0,260)))
try{
 await page.goto((process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&time='+(process.env.SKY||'day')+'&clean=1',{waitUntil:'load',timeout:100000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:95000})
 const total=await page.evaluate(id=>{
  const {ex}=window.dev
  ex.startRoute(id);ex.route.playing=false;window.dev.triggerFrame=false
  return ex.route.model.length
 },id)
 for(const q of points){
  const dist=q.endsWith('%')?parseFloat(q)*.01*total:parseFloat(q)
  const info=await page.evaluate(d=>{
   const game=window.dev
   game.ex.seek(d);game.frame(0,true)
   const {x,z}=game.ex.p
   return [x,z,game.ex.yaw*180/Math.PI].map(n=>Number(n.toFixed(2)))
  },dist)
  await page.screenshot({path:out+'/'+id+q+'.jpg',quality:90,timeout:65000})
  console.log(q,...info)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

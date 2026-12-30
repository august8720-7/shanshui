import {start} from './browser.mjs'
import assert from 'node:assert/strict'
const {browser,page}=await start(+(process.env.W||832),+(process.env.H||468))
try{
 await page.goto((process.env.BASE||'http://127.0.0.1:3000/')+'?studio=1&clean=1',{waitUntil:'load',timeout:120000})
 await page.waitForSelector('body[data-ready=true]',{timeout:120000})
 const data=await page.evaluate(()=>{
  const {R,view,w,wildlife}=window.dev
  const c=R.gl.getContext(),pond=wildlife.pond
  let result=[]
  const arr=new Uint8Array(c.drawingBufferWidth*c.drawingBufferHeight*4)
  for(let j=0;j<31;j++){
   let t=12.8+j*.107
   view(-602.65,1298.15,4.073,-87.5+j*.351,-28.7-j*.071,49.8,'day',t)
   c.readPixels(0,0,c.drawingBufferWidth,c.drawingBufferHeight,c.RGBA,c.UNSIGNED_BYTE,arr)
   let red=0
   for(let k=0;k<arr.length;k+=4)if(arr[k]>136&&arr[k]>arr[k+1]*1.44&&arr[k]>arr[k+2]*1.56)red++
   result.push([t.toFixed(2),pond.root.visible,pond.pools.map(a=>a.count).join(' '),red,R.frame])
  }
  return result
 })
 console.log(data)
 assert(data.every(s=>s[3]>25))
}finally{await browser.close()}

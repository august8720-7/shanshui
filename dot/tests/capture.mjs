import {start} from './browser.mjs'
let views=process.argv[2]||'{}'
const {browser,page}=await start(+(process.env.W||1280),+(process.env.H||760))
const t=Date.now()
try{
 await page.goto(process.env.URL||'http://127.0.0.1:3000',{waitUntil:'load',timeout:90000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:100000})
 console.log('ready',Date.now()-t)
 for(const [name,params] of Object.entries(JSON.parse(views))){
  const start=Date.now()
  if(params) await page.evaluate(args=>window.dev.view(...args),params)
  await page.screenshot({path:'../scratch/qa/'+name+'.png',timeout:65000})
  console.log(name,Date.now()-start)
 }
}finally{await browser.close()}

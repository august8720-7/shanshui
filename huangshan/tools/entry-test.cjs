// Optional cold-start proof. This test never stops an existing process.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict')
const output=path.resolve(__dirname,'../.build',process.argv[2]||'l4-entry')
const base='http://127.0.0.1:8125/'
const listening=()=>new Promise((resolve,reject)=>{
 const socket=net.connect({host:'127.0.0.1',port:8124})
 socket.once('connect',()=>{socket.end();resolve(true)})
 socket.once('error',e=>e.code==='ECONNREFUSED'?resolve(false):reject(e))
})
async function main(){
 fs.mkdirSync(output,{recursive:true})
 const before=await listening()
 const cold=process.argv.includes('--cold')
 if(cold)assert.equal(before,false,'Cold test needs 8124 to be available before launch')
 const b=await chromium.launch({channel:'msedge',headless:true})
 const p=await b.newPage({viewport})
 const log={before,cold,viewport,errors:[],visits:[]}
 const shot=name=>p.screenshot({path:path.join(output,name+'.jpg'),quality:91,type:'jpeg'})
 p.on('pageerror',e=>log.errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)log.errors.push([r.status(),r.url()])})
 try{
   await p.goto(base+'huangshan/')
   await p.waitForFunction(()=>document.querySelector('#welcome')?.hidden&&document.body.dataset.ready==='true',null,{timeout:90000})
   await p.keyboard.press('m')
   await p.waitForSelector('#atlas[open] #paper[data-player-visible=true]')
   await p.waitForTimeout(510);await shot('map')
   await p.click('#exitAtlas')
   await p.keyboard.press('o')
   await p.waitForSelector('#overland:not([hidden])')
   await p.waitForTimeout(780);await shot('overlook')
   await p.keyboard.press('Escape')
   await p.click('#hud .suite')
   await p.waitForURL(base)
   if(cold)assert.equal(await listening(),false)
   for(let i=0;i<3;i++){
     await p.click('a[href="./westlake/"]')
     await p.waitForFunction(()=>window.dev?.night?.shore&&document.body.dataset.ready==='true',null,{timeout:90000})
     assert.equal(p.url(),'http://127.0.0.1:8124/?suite=1')
     log.visits.push(p.url())
     if(!i){await p.waitForTimeout(850);await shot('lake')}
     await p.click('#suite-return');await p.waitForURL(base)
   }
   log.after=await listening()
   assert(log.after)
   assert.deepEqual(log.errors,[])
   log.pass=true
 }finally{
   fs.writeFileSync(path.join(output,'entry.json'),JSON.stringify(log,null,2))
   console.log(log)
   await b.close()
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})

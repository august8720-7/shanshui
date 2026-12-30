// Launch through the normal gallery. Walk from the visitor centre into
// the first gondola and back, without setting a pin, requesting a route,
// loading a location link or writing any scene state from the test.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const [tag]=process.argv.slice(2)
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const out=path.join(__dirname,'../.build',tag)
fs.mkdirSync(out)
const file=k=>path.join(out,k)
const result={viewport,samples:[],changes:[],errors:[],completed:false}
const save=()=>fs.writeFileSync(file('manual.json'),JSON.stringify(result,null,1))
async function main(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 const hold=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k)
 const focus=()=>p.locator('#mountain').focus()
 const click=id=>p.locator(id).click({timeout:7000})
 const when=async(name,timeout=59000)=>{
   await p.waitForFunction(s=>document.getElementById('here')?.textContent.includes(s),name,{timeout})
 }
 const edge=async(id,min=0,timeout=66000)=>{
   await p.waitForFunction(({id,min})=>{
     const pt=history.state?.trip
     return pt?.id===id&&pt.d>=min
   },{id,min},{timeout})
 }
 const mark=async(id,img=true)=>{
   const frame=await p.evaluate(()=>{
     const by=id=>document.getElementById(id)
     const el=by('atlas')
     const pt=history.state?.trip
     return {clock:performance.now(),location:by('here').innerText,
       inset:by('smallName').textContent,action:by('travel').textContent,
       aim:by('aim').innerText,description:by('wayNote').innerText,
       buffer:[by('mountain').width,by('mountain').height],
       printed:el.open?{visible:by('paper').dataset.playerVisible,here:by('placeNow').textContent,
           section:by('stageNames').textContent,next:by('legNow').textContent}:null,
       place:pt?.id,d:pt?.d,sign:pt?.sign,recorded:pt?.odo,doors:pt?.doors,offset:pt?.offset}
   })
   assert.deepEqual(frame.buffer,[1920,1080])
   assert.equal(frame.inset,frame.location)
   if(img)await p.screenshot({path:file(id+'.jpg'),type:'jpeg',quality:94})
   result.samples.push({id,...frame})
   console.log(id,frame.place,frame.location,frame.recorded?.toFixed(3))
   save()
   return frame
 }
 const walk=async(fast=true)=>{
   await focus()
   if(fast)await p.keyboard.down('Shift')
   await p.keyboard.down('w')
 }
 const release=async()=>{await p.keyboard.up('w');await p.keyboard.up('Shift')}
 async function map(name){
   await key('m')
   await p.waitForSelector('#atlas[open] #paper[data-player-visible=true]',{timeout:3800})
   const a=await mark(name+'-map')
   assert(a.printed.here.includes(a.location))
   await click('#findHere')
   await hold(1496)
   const b=await mark(name+'-local')
   assert.equal(a.recorded,b.recorded)
   assert.equal(a.d,b.d)
   assert.equal(b.printed.visible,'true')
   await key('Escape')
   await hold(403)
   return a
 }
 p.on('pageerror',e=>result.errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')result.errors.push(e.text().slice(-1147))})
 p.on('response',r=>{if(r.status()>=400)result.errors.push([r.status(),r.url()])})
 try{
   await p.goto('http://127.0.0.1:8125/')
   await click('a[data-place="huangshan"]')
   await p.waitForFunction(()=>document.body.dataset.ready==='true'&&document.getElementById('welcome')?.hidden,null,{timeout:79000})
   assert(!p.url().includes('debug'))
   await p.exposeFunction('addStop',e=>result.changes.push(e))
   await p.evaluate(()=>{
     const tag=document.getElementById('here')
     const observe=()=>window.addStop({t:performance.now(),name:tag.textContent})
     new MutationObserver(observe).observe(tag,{childList:true})
     observe()
   })
   await hold(673)
   const start=await mark('entrance')
   assert.equal(start.place,'court')
   await walk(false)
   await hold(4163);await mark('paving')
   await p.keyboard.down('Shift')
   await when('沿廊');await hold(1621);await mark('colonnade')
   await edge('arcade',46)
   // Open the map while still holding W. The restored scene must not
   // keep walking after the map has taken away keyboard focus.
   const first=await map('arcade')
   await release();await hold(1482)
   const still=await mark('halt',false)
   assert.equal(first.recorded,still.recorded)
   await p.keyboard.down('s');await hold(1844);await p.keyboard.up('s');await hold(1324)
   const retreat=await mark('backstep',false)
   assert(retreat.d<first.d-1.3&&retreat.recorded>first.recorded)
   await walk()
   await when('过街连廊');await hold(1619);await mark('crossing')
   await when('白亭山径');await hold(3676);await mark('stream')
   await when('候车台');await hold(1288);await mark('arrival')
   await edge('entry',19)
   await release();await hold(1427)
   const stop=await map('station')
   assert.equal(stop.place,'entry')
   assert(stop.recorded>312&&stop.recorded<410)
   await walk(false)
   await edge('east',26,52000)
   await release();await hold(1300)
   const up=await map('cabin')
   assert(up.recorded>stop.recorded+25&&up.place==='east')
   await click('#flip');await hold(948)
   await walk(false)
   await when('候车台',42000)
   await hold(844);await mark('step-out')
   await p.keyboard.down('Shift')
   await when('白亭山径');await hold(3797);await mark('return-bridge')
   await when('过街连廊');await mark('return-crossing')
   await when('沿廊');await mark('return-walk')
   await when('东大门',70000);await release();await hold(1615)
   const end=await map('gate')
   assert.equal(end.place,'court')
   assert(end.sign===-1&&end.recorded>710)
   assert(end.recorded>up.recorded+305)
   let current=0
   const expected=['东大门','沿廊','过街连廊','白亭山径','候车台','东海索道','候车台','白亭山径','过街连廊','沿廊','东大门']
   for(const q of result.changes)if(current<expected.length&&q.name.includes(expected[current]))current++
   assert.equal(current,expected.length,'missed a section of the walk')
   result.total=end.recorded
   result.completeSeconds=(end.clock-start.clock)/1000
   assert.deepEqual(result.errors,[])
   result.completed=true
 }catch(e){
   result.failure=e.stack
   await p.screenshot({path:file('failure.jpg'),type:'jpeg',quality:94}).catch(()=>{})
   throw e
 }finally{save();await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

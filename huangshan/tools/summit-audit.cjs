// Fixed comparison. First 74 scenarios are unchanged copies of the prior
// umbrella sample (one was a deliberate closed-site control). The additional
// 27 samples cover the new approaches, from both directions.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('../../dot/node_modules/sharp')
const {viewport}=require('./desktop-view.cjs')
const [tag,...args]=process.argv.slice(2)
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const out=path.join(__dirname,'../.build',tag)
fs.mkdirSync(out)
const file=k=>path.join(out,k)
const initial=require('../../docs/shots/l5/exhibit/audit/plan.json').slice(0,74)
const controls=Object.freeze({31:'一线天'})
const linger=args.includes('--linger'),fast=args.includes('--quick')
const ids=args.filter(s=>/^[0-9]+$/.test(s)).map(Number)
const duration=linger?30000:0
const report={viewport,fast,duration,controls,seed:176289,pictures:[],alerts:[],issues:[],errors:[],passed:false}
const errors=report.errors,record=()=>fs.writeFileSync(file('audit.json'),JSON.stringify(report,null,1))
function generator(seed){
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const randInt=(a,b)=>Math.round(a+(b-a)*rand())
 return {rand,randInt}
}
const tagNo=n=>String(n).padStart(3,'0')
async function contact(rows){
 const scale=405,h=228,pad=2,cols=4
 for(let i=0;i<rows.length;i+=16){
   const sheet=rows.slice(i,i+16)
   const layers=[]
   for(const [k,q] of sheet.entries()){
     const left=(k%cols)*(scale+pad),top=Math.floor(k/cols)*(h+pad)
     layers.push({left,top,input:await sharp(file(q.file)).resize(scale,h).jpeg({quality:91}).toBuffer()})
     const badge='<svg width="52" height="23"><rect width="52" height="23" fill="'+(q.covered?'#a94324':'#12362d')+'"/><text x="5" y="17" fill="#fff9bc" font-family="Arial" font-size="15">'+tagNo(q.no)+'</text></svg>'
     layers.push({left,top:top+h-23,input:Buffer.from(badge)})
   }
   await sharp({create:{width:(scale+pad)*cols,height:(h+pad)*Math.ceil(sheet.length/cols),channels:3,background:'#fffcf0'}}).composite(layers).jpeg({quality:92}).toFile(file('contact-'+sheet[0].no+'.jpg'))
 }
}
// The survey makes no frame-rate claim. Each independent desktop
// window waits the full duration at each stop. --single retains ordered
// traversal and --pair is also available for a partial diagnostic run.
const windows=!linger||args.includes('--single')?1:args.includes('--pair')?2:ids.length?1:4
report.windows=windows
const inspect=require('./subject-probe.cjs')
async function windowRun(number){
 const base='http://127.0.0.1:8125/huangshan/?debug=1'
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await browser.newPage({viewport})
 p.on('pageerror',e=>errors.push(e.stack?.slice(-720)))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-1250))})
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 const wait=t=>p.waitForTimeout(t),press=k=>p.keyboard.press(k)
 const shot=filename=>p.screenshot({path:file(filename),type:'jpeg',quality:95})
 const point=()=>p.evaluate(()=>{const q=trek.trip.position();return [q.x,q.y,q.z,...trek.camera.position.toArray(),trek.camera.fov]})
 const change=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(b[i]-v)))
 try{
   await p.goto(base)
   await p.waitForFunction(()=>window.trek&&document.body?.dataset.ready==='true',null,{timeout:64000})
   await wait(520)
   const plan=initial.map(q=>({...q,hash:q.pair?'walk='+q.pair.join(',')+'&d='+q.d:'place='+q.name}))
   const added=['court','arcade','garden','forest','entry','east','east','east','east','east','east-exit','south-stop','spring','spring','ciguang','to-jade','yuping','yuping-exit','cloudbus','cloudbus','to-cloud','yungu','yungu-exit','north-stop','pinebus','pinebus','pine-walk']
   // Two pairs of named landmarks share their nearest legal trail point.
   // Preserve every original viewpoint and append two distinct approaches.
   if(args.includes('--extra'))added.push('busStop','yuping-board')
   const paths=await p.evaluate(ids=>ids.map(id=>{
     const e=trek.graph.byId.get(id);return [e.length,e.label]
   }),added)
   const {rand,randInt}=generator(report.seed)
   for(const [j,id] of added.entries()){
     const sign=rand()<.42?-1:1,d=paths[j][0]*(.055+.89*rand())
     plan.push({no:j+75,name:paths[j][1],id,region:'passage',dx:randInt(-340,340),dy:randInt(-78,116),wheel:randInt(-304,286),
        hash:'path='+id+'&m='+d.toFixed(4)+(sign<0?'&way=-':'')})
   }
   if(!number)fs.writeFileSync(file('plan.json'),JSON.stringify(plan,null,1))
   const selected=plan.filter(q=>!ids.length||ids.includes(q.no))
   const take=Math.ceil(selected.length/windows)
   for(const q of selected.slice(number*take,number*take+take)){
     const code=tagNo(q.no)
     await p.goto(base+'#'+q.hash,{waitUntil:'commit'})
     await wait(fast?456:769)
     const show=await p.evaluate(()=>({blocked:document.querySelector('#notice').innerText.includes('不可用'),id:trek.trip.current.edge.id,
       here:trek.trip.here(),ready:document.body.dataset.ready}))
     if(show.blocked!==!!controls[q.no])report.issues.push([q.no,'unexpected restriction',show])
     if(!controls[q.no]){
       await p.mouse.move(944,496);await p.mouse.down()
       await p.mouse.move(944+q.dx,496+q.dy,{steps:fast?4:12});await p.mouse.up()
       await p.mouse.wheel(0,q.wheel)
       await wait(fast?786:1624)
       await press('u');await wait(147)
     }
     const name=code+'.jpg'
     await shot(name)
     const before=await point(),row={...q,window:number+1,file:name,...await p.evaluate(inspect)}
     assert.deepEqual(row.frame,[1920,1080])
     assert(row.isolated.total>0,'Missing isolated subject '+q.no)
     row.covered=row.ratio<.59||row.visible.height<39
     if(row.covered)report.alerts.push([q.no,Math.round(row.ratio*100),row.visible.height])
     if(!controls[q.no]){
       if(duration){
         row.observed=await p.evaluate(async ms=>{
           let hidden=document.hidden,width=0,height=0,frames=0
           const start=performance.now()
           const gl=trek.renderer.getContext()
           while(performance.now()-start<ms){
             await new Promise(requestAnimationFrame)
             hidden||=document.hidden
             width=Math.min(width||Infinity,gl.drawingBufferWidth)
             height=Math.min(height||Infinity,gl.drawingBufferHeight)
             frames++
           }
           return {elapsed:performance.now()-start,hidden,width,height,frames}
         },duration)
         row.still=row.observed.elapsed
         assert(row.still>=duration&&!row.observed.hidden&&row.observed.frames>0)
         assert.deepEqual([row.observed.width,row.observed.height],[1920,1080])
         await shot('held-'+name)
         const held=await point()
         const late=await p.evaluate(inspect)
         row.after={ratio:late.ratio,height:late.visible.height}
         assert(late.isolated.total>0)
         if(late.ratio<.59||late.visible.height<39)report.alerts.push([q.no,Math.round(late.ratio*100),late.visible.height,'held'])
         row.holdShift=change(before,held)
         if(change(before.slice(0,3),held.slice(0,3))>.00001)report.issues.push([q.no,'idle displacement'])
       }
       await press('u')
       if(!fast){
         const prior=await point()
         for(const key of ['v','o']){
           await press(key);await wait(196)
           assert(await p.locator('#vistaDock').isVisible(),code+' '+key)
           await press('Escape');await wait(321)
         }
         const restored=await point()
         row.drift=change(prior,restored)
         if(row.drift>.085)report.issues.push([q.no,'drift',row.drift])
         await press('m');await wait(90)
         const exact=await p.evaluate(()=>{
           const {shot,view}=trek.ui.atlas
           const a=view.world(shot.player.x,shot.player.y),p=trek.trip.position()
           return shot.here&&Math.hypot(a.x-p.x,a.z-p.z)<.00001
         })
         row.located=exact
         if(!exact)report.issues.push([q.no,'where'])
         await press('Escape');await wait(140)
       }
     }
     report.pictures.push(row);record()
     console.log(code,row.id,Math.round(row.d),Math.round(row.ratio*100)+'%',row.covered?'CHECK':'',q.name)
     assert.deepEqual(errors,[])
   }
 }catch(e){
   report.issues.push(e.stack);await shot('failure-'+(number+1)+'.jpg').catch(()=>{});throw e
 }finally{record();await browser.close()}
}
async function run(){
 const jobs=await Promise.allSettled(Array.from({length:windows},(_,i)=>windowRun(i)))
 report.pictures.sort((a,b)=>a.no-b.no)
 report.visitable=report.pictures.filter(q=>!controls[q.no]).length
 record()
 const failed=jobs.find(r=>r.status==='rejected')
 if(failed)throw failed.reason
 assert.deepEqual(report.issues,[])
 assert.deepEqual(errors,[])
 const expected=ids.length?[...new Set(ids)].sort((a,b)=>a-b):Array.from({length:args.includes('--extra')?103:101},(_,i)=>i+1)
 assert.deepEqual(report.pictures.map(q=>q.no),expected)
 await contact(report.pictures)
 report.passed=true
 record()
}
run().catch(e=>{console.error(e);process.exitCode=1})

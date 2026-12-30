// Estimate external HUD obstruction, independently from the scene and FPS.
// Render 100% black and 100% white canvas controls under the live interface.
// Keep the unfiltered screenshots, derived opacity maps and raw measurements.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require('../../dot/node_modules/playwright'),sharp=require('../../dot/node_modules/sharp')
const {viewport}=require('./desktop-view.cjs'),{reference,url,ports,hash}=require('./baseline.cjs')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir)
const current=require('node:child_process').execFileSync('git',['rev-parse','--short','HEAD'],{cwd:__dirname,windowsHide:true,encoding:'utf8'}).trim()
const report={viewport,base:hash,now:current,threshold:.1,samples:[],errors:[]}
const file=name=>path.join(dir,name),save=()=>fs.writeFileSync(file('space.json'),JSON.stringify(report,null,1))
const pixels=viewport.width*viewport.height
async function sample(p,where,label){
 const id=where+'-'+label
 const main=await p.evaluate(()=>{
   const canvases=[...document.querySelectorAll('canvas')].filter(c=>{
     const r=c.getBoundingClientRect()
     return r.width>=innerWidth-1&&r.height>=innerHeight-1&&getComputedStyle(c).opacity!=='0'
   })
   for(const c of canvases)c.setAttribute('data-photometer','')
   return canvases.map(c=>({id:c.id,css:c.className,w:c.width,h:c.height}))
 })
 assert(main.length)
 await p.screenshot({path:file(id+'.jpg'),type:'jpeg',quality:94})
 const fg=async invert=>{
   const style=await p.addStyleTag({content:'canvas[data-photometer]{transition:none!important;filter:brightness(0) invert('+invert+') !important; background:#000!important}'})
   await p.waitForTimeout(146)
   const img=await p.screenshot({path:file(id+'-'+invert+'.png')})
   await style.evaluate(s=>s.remove())
   return sharp(img).removeAlpha().raw().toBuffer()
 }
 const b=await fg(0),w=await fg(1)
 assert(b.length===pixels*3&&w.length===b.length)
 const map=Buffer.alloc(pixels)
 let area=0,threshold=0,empty=0,odd=0
 for(let j=0;j<pixels;j++){
   const k=j*3,contrast=(w[k]+w[k+1]+w[k+2]-b[k]-b[k+1]-b[k+2])/765
   const alpha=Math.min(1,Math.max(0,1-contrast))
   if(alpha>report.threshold)threshold++
   if(alpha<.01)empty++
   if(contrast<-.05)odd++
   area+=alpha
   map[j]=Math.round(255*alpha)
 }
 await sharp(map,{raw:{width:viewport.width,height:viewport.height,channels:1}}).png().toFile(file(id+'-mask.png'))
 const sample={where,label,canvas:main,equivalent:area/pixels,above10:threshold/pixels,uncovered:empty/pixels,changed:odd}
 report.samples.push(sample);save()
 console.log(where,label,(100*sample.equivalent).toFixed(2),(100*sample.above10).toFixed(2),odd)
 assert(sample.uncovered>.5&&sample.equivalent>.001)
}
async function examine(old){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 try{
  for(const scene of ['trail','lake','entrance']){
   const p=await b.newPage({viewport})
   p.on('pageerror',e=>report.errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
   const lake=scene==='lake',port=ports(old)
   const target=lake?url(port.lake)+'/?suite=1':url(port.gallery)+'/huangshan/'+(scene==='trail'?'#walk=十八罗汉峰站,石笋矼&d=120':'')
   await p.goto(target)
   await p.waitForFunction(l=>l?window.dev?.night&&document.body?.dataset.ready==='true':document.querySelector('#arrival')?.hidden&&document.documentElement.dataset.details==='ready',lake,{timeout:90000})
   if(!lake)assert.equal(await p.locator('#simple25').getAttribute('data-stage'),scene==='trail'?'walk':'gate')
   const start=Date.now()
   await p.waitForTimeout(1760)
   await sample(p,(old?'before':'after')+'-'+scene,'start')
   await p.waitForTimeout(Math.max(0,16200-(Date.now()-start)))
   await sample(p,(old?'before':'after')+'-'+scene,'idle')
   await p.close()
  }
 }finally{await b.close()}
}
async function run(){
 await reference(()=>examine(true))
 await examine(false);assert.deepEqual(report.errors,[])
 report.pass=true;save()
}
run().catch(e=>{report.failure=e.message;save();console.error(e);process.exitCode=1})

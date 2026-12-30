// Isolated browser storage and export tests. No gameplay state or real
// user profile is used. The real earned stamps are tested by h09w-journey.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('../../dot/node_modules/sharp')
const out=path.resolve(__dirname,'../.build',process.argv[2])
fs.mkdirSync(out,{recursive:true})
const report={images:[],errors:[]}
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu']})
 try{
   const c=await b.newContext({acceptDownloads:true})
   const make=async()=>{
     const p=await c.newPage()
     p.on('pageerror',e=>report.errors.push(e.message))
     await p.route('http://127.0.0.1:8124/',async request=>{
       const r=await request.fetch()
       const html=(await r.text()).replace('<script type="module" src="./src/main.js"></script>','')
       assert(!html.includes('src="./src/main.js"'))
       await request.fulfill({response:r,body:html})
     })
     await p.goto('http://127.0.0.1:8124/')
     await p.evaluate(async()=>{
       const {paintFold,joinEntries}=await import('/desktop/journal.js')
       const {byClue}=await import('/src/wl-night/cast.js')
       const keys=Object.keys(byClue)
       const read=r=>new Set(JSON.parse(r||'[]').filter(id=>keys.includes(id)))
       const ids=read(localStorage.getItem('demo'))
       const save=joinEntries(ids,read,'demo',()=>{})
       const button=document.createElement('button')
       document.body.append(button)
       window.spec={items:()=>[...ids],write:(k)=>{ids.add(k);return save()},keys,
         draw:n=>paintFold(keys.slice(0,n),button)}
     })
     return p
   }
   const a=await make(),d=await make()
   assert(await a.evaluate(()=>spec.write('rain')))
   assert(await d.evaluate(()=>spec.write('paddle')))
   await a.waitForFunction(()=>spec.items().length===2)
   await Promise.all([a.evaluate(()=>spec.write('moonmark')),d.evaluate(()=>spec.write('shadow'))])
   for(const page of [a,d]){
     await page.waitForFunction(()=>spec.items().length===4,null,{timeout:4400})
     assert.deepEqual(await page.evaluate(()=>spec.items().sort()),['moonmark','paddle','rain','shadow'])
   }
   const restored=await make()
   report.restored=await restored.evaluate(()=>spec.items())
   assert.equal(report.restored.length,4)
   for(const count of [3,4,5,8]){
     const [download]=await Promise.all([a.waitForEvent('download',{timeout:7000}),a.evaluate(n=>spec.draw(n),count)])
     const file=path.join(out,'fold-'+count+'.png')
     await download.saveAs(file)
     const {width,height}=await sharp(file).metadata()
     assert.equal(width,1120);assert.equal(height,720)
     const ink=[]
     for(let i=0;i<count;i++){
       const top=326+137*Math.floor(i/4),left=74+Math.floor(i%4*243.5)
       const stats=await sharp(file).extract({left,top,width:211,height:114}).removeAlpha().raw().toBuffer()
       let dark=0
       for(let j=1;j<stats.length;j+=3)if(stats[j]<155)dark++
       assert(dark>400,count+' stamps, blank region '+i);ink.push(dark)
     }
     report.images.push({count,width,height,ink})
   }
   report.blockedStorage=await a.evaluate(()=>{
     const original=Storage.prototype.setItem
     try{Storage.prototype.setItem=()=>{throw Error('blocked')};return !spec.write('willow')}
     finally{Storage.prototype.setItem=original}
   })
   assert(report.blockedStorage);assert.deepEqual(report.errors,[])
   report.pass=true;console.log(report)
 }catch(e){report.errors.push(e.message);throw e}
 finally{fs.writeFileSync(path.join(out,'journal.json'),JSON.stringify(report,null,2));await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

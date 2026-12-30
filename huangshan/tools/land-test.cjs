// Test the optional buffered path, plus failures confined to a new browser.
// Replace browser responses only. No user cache files are modified.
const {chromium}=require('../../dot/node_modules/playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const port=Number(process.env.LAKE_PORT||8124)
assert([8124,8126].includes(port))
const out=path.join(__dirname,'../.build',tag)
fs.mkdirSync(out,{recursive:true})
const base='http://127.0.0.1:'+port+'/'
const report={cases:[],errors:[]}
const save=()=>fs.writeFileSync(path.join(out,'recovery.json'),JSON.stringify(report,null,2))
async function run(){
 const manifest=await (await fetch(base+'land/manifest.json')).json()
 const packed=!!manifest
 report.mode=packed?'packed':'no optional data'
 if(packed){
   report.key=manifest.key
   report.pack=manifest.parts
   for(const [id,part] of Object.entries(manifest.parts)){
     assert.equal(part.bytes,part.blocks.reduce((n,b)=>n+b.bytes,0))
     assert.equal(part.packed,part.blocks.reduce((n,b)=>n+b.packed,0))
     for(const n of ['999','0.3','-1','missing']){
       const r=await fetch(base+'land/'+id+'.bin?k='+manifest.key+'&n='+n)
       assert.equal(r.status,204);assert.equal((await r.arrayBuffer()).byteLength,0)
     }
     assert.equal((await fetch(base+'land/'+id+'.bin?k=obsolete&n=0')).status,204)
   }
 }
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 let original
 try{
  for(const mode of packed?['source','packed','missing','truncated','palette']:['source','default']){
   const p=await b.newPage({viewport:{width:1280,height:720}})
   const log={mode,warnings:[],changes:0}
   try{
    p.on('pageerror',e=>report.errors.push(e.message))
    p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
    p.on('console',m=>{
      if(m.type()==='error')report.errors.push(m.text().slice(-350))
      if(m.type()==='warning'&&/重新生成|原生成方式/.test(m.text()))log.warnings.push(m.text().split('\n')[0].slice(0,86))
    })
    if(mode==='missing')await p.route('**/land/forest.bin*',r=>{
      if(new URL(r.request().url()).searchParams.get('n')!=='1')return r.continue()
      log.changes++
      return r.fulfill({status:204,body:''})
    })
    if(mode==='truncated')await p.route('**/land/roads.bin*',r=>{
      if(new URL(r.request().url()).searchParams.get('n')!=='2')return r.continue()
      log.changes++
      return r.fulfill({status:200,contentType:'application/octet-stream',body:Buffer.alloc(137)})
    })
    // An otherwise readable backup whose first mesh needs an unknown
    // material. Deliberately use a synthetic browser response, not a new
    // file on disk. The other three groups should stay available.
    if(mode==='palette')await p.route('**/land/craft.bin*',async r=>{
      if(new URL(r.request().url()).searchParams.get('n')!=='0')return r.continue()
      const v=await r.fetch()
      const data=Buffer.from(await v.body())
      const src=data.indexOf(Buffer.from('"material":"'))
      assert(src>0)
      assert.equal(Buffer.from(data.subarray(src+12,src+15).toString()).length,3)
      Buffer.from('假').copy(data,src+12)
      log.changes++
      await r.fulfill({status:200,contentType:'application/octet-stream',body:data})
    })
    await p.goto(base+'?suite=1'+(mode==='source'?'&geometry=build':''))
    await p.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:95000})
    await p.waitForTimeout(970)
    const state=await p.evaluate(()=>{
      const {R,ex,night,refined}=dev
      const stat={nodes:0,faces:0,vertices:0,instances:0,materials:{}}
      for(const obj of R.surveyRoots)obj.traverse(o=>{
        if(!o.isMesh)return
        const name=o.material?.name||'unmarked'
        stat.nodes++;stat.faces+=o.geometry.index?.count||0
        stat.vertices+=o.geometry.attributes.position?.count||0
        stat.instances+=o.isInstancedMesh?o.count:0
        stat.materials[name]=(stat.materials[name]||0)+1
      })
      return {mode:document.body.dataset.land||'built',stat,mooring:night.shore.activeBerths.length,
        area:ex.currentArea().id,point:[ex.p.x,ex.p.z],issues:refined.errors}
    })
    log.state=state
    report.cases.push(log);save()
    assert.deepEqual(report.errors,[])
    assert.equal(state.mode,mode==='palette'?'mixed':mode==='packed'?'packed':'built')
    if(['missing','truncated','palette'].includes(mode)){
      assert.equal(log.changes,1);assert(log.warnings.length)
    }
    assert(!state.issues.length)
    assert.equal(state.mooring,20)
    if(!original)original=state
    assert.deepEqual(state.stat,original.stat)
    assert.deepEqual(state.point,original.point)
    await p.keyboard.press('m')
    await p.click('#list [data-place="baybridge"]')
    await p.waitForTimeout(1100)
    assert(await p.evaluate(()=>dev.w.walkable(dev.ex.p.x,dev.ex.p.z,.18)))
    await p.keyboard.press('v')
    await p.waitForSelector('#lake-vista[open]')
    await p.selectOption('#lake-vista select','yuhu')
    await p.keyboard.press('u');await p.waitForTimeout(870)
    await p.screenshot({path:path.join(out,mode+'.jpg'),type:'jpeg',quality:92})
    console.log(mode,state.mode,state.stat.nodes,state.stat.vertices,log.warnings.length)
   }finally{await p.close()}
  }
  assert.deepEqual(report.errors,[])
  report.pass=true
 }catch(e){report.failure=e.message.slice(0,1000);throw e}
 finally{save();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

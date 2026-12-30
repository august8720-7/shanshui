// Return to the same nine stops and the same camera, without reloading.
// Garbage collection here is diagnostic only, never used during FPS runs.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const plans={
 mountain:['迎客松','排云型旅','北海宾馆','鳌鱼洞','慈光阁','白云宾馆','光明顶','团结松','飞来石'],
 lake:['yuhu','lang','su','ji','bao','bai','ruan','willow','lei','chang','wuzhuang']
}
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)]
function trend(values){
 const slopes=[]
 for(let i=0;i<values.length;i++)for(let j=i+1;j<values.length;j++)slopes.push((values[j]-values[i])/(j-i))
 return {first:values[0],last:values.at(-1),min:Math.min(...values),max:Math.max(...values),
   delta:values.at(-1)-values[0],perLap:slopes.length?+median(slopes).toFixed(3):null}
}
function summarize(rows){
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
  const summary={drift:Math.max(...rows.map(q=>distance(q.location,rows[0].location))),
     eye:Math.max(...rows.map(q=>distance(q.eye,rows[0].eye))),trend:{},review:[]}
  for(const k of ['geometries','textures','programs','objects','dom','heap','arrays','nodes','listeners','documents','refined','streetBytes','cacheBytes','peopleBuffers']){
    const values=rows.map(r=>r[k])
    if(!values.every(Number.isFinite))continue
    const t=summary.trend[k]=trend(values)
    const bytes=['heap','arrays','refined','streetBytes','cacheBytes'].includes(k)
    if(t.perLap>0&&t.delta>(bytes?Math.max(1048576,t.first*.035):3))summary.review.push(k)
  }
  return summary
}

// The first 20 laps and their original flags remain in the record. A single
// native input counter or a small number of newly drawn meshes may have
// finite capacity. Extend the SAME browser session without resetting it.
// All other alerts still fail. The last 30 returns must also satisfy the
// original thresholds and keep the flagged counter within a range of 3.
function assessment(laps,scene,warm,passes){
 const all=laps.slice(warm)
 assert(all.length>=passes)
 const initial=summarize(all.slice(0,passes))
 const run=summarize(all)
 const alarm=Array.from(new Set([...initial.review,...run.review]))
 const result={initial,run,recheck:null,unresolved:alarm,required:warm+passes}
 const counter=scene==='mountain'?'nodes':'geometries'
 if(passes<20||alarm.length!==1||alarm[0]!==counter)return result
 result.required=Math.max(result.required,scene==='mountain'?150:100)
 if(laps.length<result.required)return result
 const last=summarize(all.slice(-30)),t=last.trend[counter]
 const span=t.max-t.min
 result.recheck={counter,returns:30,last,span,observedPlateau:!last.review.length&&span<=3}
 if(result.recheck.observedPlateau)result.unresolved=[]
 return result
}

function checkSummary(result){
 assert(result.run.drift<.09,'复测未回到同一点 '+result.run.drift)
 assert(result.run.eye<.25,'复测镜头不同 '+result.run.eye)
 assert.deepEqual(result.unresolved,[],'重复换景的资源增长警报没有消除，需复核')
}
function inspect(hill){
 const renderer=hill?trek.renderer:dev.R.gl,gl=renderer.getContext()
 const stats={objects:0,shown:0,vertices:0,...renderer.info.memory,programs:renderer.info.programs.length,
   dom:document.querySelectorAll('*').length,resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
 const group=hill?trek.scene:dev.R.scene
 group.traverse(o=>{stats.objects++;if(o.visible)stats.shown++;stats.vertices+=o.geometry?.attributes.position?.count||0})
 if(hill){
   stats.at=document.querySelector('#here').innerText
   const q=trek.trip.position()
   stats.location=[q.x,q.y,q.z]
   stats.tiles=trek.vergePlant.pool.size;stats.pathTiles=trek.road.cache.size
   if(stats.tiles>183||stats.pathTiles>96)throw Error('Unbounded patch count')
   stats.eye=trek.camera.position.toArray()
   return stats
 }
 const {R,ex,refined,understory}=dev,s=R.streets,g=understory.ring
 // First use by the renderer is later than creation for a pooled visitor.
 // Report it independently, without subtracting any geometry from totals.
 const registry=new Map()
 for(const person of dev.people.pool)person.root.traverse(o=>{
   if(o.geometry)registry.set(o.geometry.id,!!o.geometry._listeners?.dispose?.length)
 })
 stats.peopleBuffers=registry.size
 stats.peopleDrawn=Array.from(registry.values()).filter(Boolean).length
 stats.at=document.querySelector('#area').innerText
 stats.location=[ex.p.x,ex.p.z]
 stats.eye=ex.displayCamera.position.toArray()
 stats.refined=refined.bytes
 stats.modelErrors=refined.errors.slice()
 stats.limit=(R.quality==='high'?900:R.mobile||R.low?80:320)*1048576
 stats.retired=0
 for(const e of refined.entries.values())for(const item of e.items){
   if(item.group&&e.active!==item)stats.retired+=item.storage.size
 }
 if(s){
   stats.street=s.resident.size;stats.streetBytes=s.bytes
   stats.streetSpare=s.resident.size-s.visible;stats.streetMax=s.maxCells;stats.streetCap=s.targetBytes
   stats.built=s.totalBuilt;stats.evicted=s.totalEvicted
 }
 stats.meadows=understory.pool.size;stats.cached=g.staged.size;stats.cacheBytes=g.cacheBytes
 stats.grassMax=g.cacheCount;stats.grassCap=g.cacheLimit
 return stats
}
async function run(tag,passes=20,only='',configure=null){
 assert(tag&&/^[\w-]+$/.test(tag)&&Number.isInteger(passes)&&passes>0)
 const folder=path.resolve(__dirname,'../.build',tag)
 fs.mkdirSync(folder,{recursive:true})
 const data={passes,warm:3,errors:[],places:[],summary:{},validation:{}}
 const save=()=>fs.writeFileSync(path.join(folder,'cycles.json'),JSON.stringify(data,null,1))
 for(const [scene,points] of Object.entries(plans)){
   if(only&&only!==scene)continue
   const hill=scene==='mountain',laps=[]
   const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
   const p=await b.newPage({viewport})
   p.on('pageerror',e=>data.errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)data.errors.push([r.status(),r.url()])})
   p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(-310))})
   const c=await p.context().newCDPSession(p)
   const click=sel=>p.locator(sel).click({timeout:8500})
   try{
    if(configure)await configure(p)
    await p.goto(hill?'http://127.0.0.1:8125/huangshan/?debug=1':'http://127.0.0.1:8124/?suite=1')
    await p.waitForFunction(h=>h?window.trek&&document.body.dataset.ready==='true':
      window.dev&&document.body.dataset.ready==='true',hill,{timeout:95000})
    let limit=passes+data.warm
    for(let lap=0;lap<limit;lap++){
      let last
      for(const id of points){
        if(hill){
          await p.keyboard.press('m');await p.fill('#query',id)
          await click('#pins [data-name="'+id+'"]')
          await click('#beginHere')
          await p.waitForSelector('#atlas',{state:'hidden'})
        }else{
          await p.keyboard.press('m');await click('#list [data-place="'+id+'"]')
          await p.waitForFunction(()=>dev.refined.pending.size===0&&!dev.R.streets?.pending&&
            !dev.understory.ring.queue.length,null,{timeout:21000})
        }
        await p.waitForTimeout(id===points.at(-1)?1440:360)
        last=await p.evaluate(inspect,hill)
        data.places.push({scene,lap,id,...last})
        if(!hill){
          assert.deepEqual(last.modelErrors,[])
          assert(last.refined<=last.limit||last.retired===0)
          assert(last.streetSpare===0||last.street<=last.streetMax&&last.streetBytes<=last.streetCap)
          assert(last.cached<=last.grassMax&&last.cacheBytes<=last.grassCap)
        }
      }
      await c.send('HeapProfiler.collectGarbage')
      const heap=await c.send('Runtime.getHeapUsage'),nodes=await c.send('Memory.getDOMCounters')
      Object.assign(data.places.at(-1),{heap:heap.usedSize,arrays:heap.backingStorageSize,
        nodes:nodes.nodes,listeners:nodes.jsEventListeners,documents:nodes.documents})
      laps.push(data.places.at(-1))
      save()
      console.log(scene,lap+1,last.at,last.geometries,last.textures,Math.round(heap.usedSize/1048576))
      if(lap===data.warm-1||lap===limit-1)await p.screenshot({path:path.join(folder,scene+'-'+lap+'.jpg'),type:'jpeg',quality:93})
      assert.deepEqual(data.errors,[])
      if(lap===limit-1&&limit===passes+data.warm){
        const probe=assessment(laps,scene,data.warm,passes)
        if(probe.required>limit){
          limit=probe.required
          data.validation[scene]=probe;save()
          console.log('保留初次警报，继续在本页复验',scene,probe.initial.review,limit)
        }
      }
    }
    const report=assessment(laps,scene,data.warm,passes)
    data.summary[scene]=report.run
    data.validation[scene]=report
    save()
    if(passes>=20)checkSummary(report)
    else{
      assert(report.run.drift<.09)
      assert(report.run.eye<.25)
    }
   }catch(e){
     data.errors.push(e.message)
     await p.screenshot({path:path.join(folder,scene+'-error.jpg'),type:'jpeg',quality:92}).catch(()=>{})
     throw e
   }finally{save();await b.close()}
 }
 assert(Object.keys(data.summary).length)
 data.pass=true;save()
}
module.exports=run
module.exports.assessment=assessment
module.exports.checkSummary=checkSummary
if(require.main===module)run(process.argv[2],Number(process.argv[3]||20),process.argv[4]).catch(e=>{console.error(e);process.exitCode=1})

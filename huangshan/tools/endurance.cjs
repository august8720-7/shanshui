// Measure actual world submissions, once per display frame. No recording,
// screenshot, forced refresh, synthetic time or reduced resolution during the run.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const [tag,site='mountain',duration='1800',...flags]=process.argv.slice(2)
const fine=flags.includes('--fine')
const offset=+(flags.find(s=>s.startsWith('--from='))?.slice(7)??'5')
assert(Number.isFinite(offset)&&offset>=0&&offset<=3300)
const seconds=Number(duration)
assert(tag&&/^[\w-]+$/.test(tag)&&seconds>0&&['mountain','lake','loop'].includes(site))
const root=path.join(__dirname,'../.build',tag)
fs.mkdirSync(root,{recursive:true})
const save=(name,data)=>fs.writeFileSync(path.join(root,name+'.json'),JSON.stringify(data,null,1))
const hs=site==='mountain'
const trail=site==='loop'?'loop':'su'
const report={site,seconds,viewport,fine,started:new Date().toISOString(),progress:[],errors:[]}
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 const c=await p.context().newCDPSession(p)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(-400))})
 p.on('response',r=>{if(r.status()>=400)report.errors.push([r.status(),r.url()])})
 p.on('crash',()=>report.errors.push('page crashed'))
 try{
  await c.send('Performance.enable')
  await p.goto(hs?'http://127.0.0.1:8125/huangshan/?debug=1#walk=路口016,后山登山步道&d='+offset:'http://127.0.0.1:8124/?suite=1')
  await p.waitForFunction(h=>h?window.trek&&trek.trip.current.edge.id==='t32'&&document.body.dataset.ready==='true':
    window.dev&&document.body.dataset.ready==='true',hs,{timeout:96000})
  if(fine){
    await p.keyboard.press('h')
    await p.click(hs?'#help [data-level=high]':'#help-layer [data-quality=high]',{timeout:8000})
    await p.keyboard.press('Escape')
  }
  await p.waitForTimeout(2000)
  await p.screenshot({path:path.join(root,'launch.jpg'),type:'jpeg',quality:92})
  // Sample the transition and the first footsteps separately. The timed
  // steady section below retains its original full duration.
  await p.evaluate(h=>{
    const renderer=h?trek.renderer:dev.R.gl,previous=renderer.render
    const warm={armed:0,elapsed:0,firstMove:null,frames:0,intervals:[]}
    const arm=event=>{
      if(warm.armed||(h?event.code!=='KeyW':!event.target.closest('[data-trip]')))return
      warm.armed=event.timeStamp
      warm.last=warm.armed
    }
    const event=h?'keydown':'click'
    addEventListener(event,arm,true)
    let lastFrame=null,at=h?trek.trip.current.d:null
    renderer.render=function(s,c,...args){
      if(warm.armed&&lastFrame!==document.timeline.currentTime&&this.getRenderTarget()===null&&
        (h?s===trek.scene&&c===trek.camera:s===dev.R.optics.scene||s===dev.R.scene)){
        const now=performance.now(),d=h?trek.trip.current.d:dev.ex.route?.d
        lastFrame=document.timeline.currentTime
        warm.intervals.push(+(now-warm.last).toFixed(2))
        warm.last=now;warm.frames++
        if(d!=null){
          if(at!=null&&Math.abs(d-at)>.00001)warm.firstMove??=now-warm.armed
          at=d
        }
      }
      return previous.call(this,s,c,...args)
    }
    window.endWarmup=()=>{
      renderer.render=previous
      removeEventListener(event,arm,true)
      warm.elapsed=performance.now()-warm.armed
      return warm
    }
  },hs)
  if(!hs){
    await p.keyboard.press('r');await p.waitForSelector('#list [data-trip]',{timeout:5500})
    await p.locator('#list [data-trip="'+trail+'"]').click({timeout:8500})
    await p.waitForTimeout(2000)
  }
  report.start=await p.evaluate(h=>{
    const renderer=h?trek.renderer:dev.R.gl,gl=renderer.getContext()
    return {gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      pixelRatio:renderer.getPixelRatio(),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      path:h?[trek.trip.current.edge.a,trek.trip.current.edge.b]:dev.ex.route?.model.id,
      distance:h?trek.trip.current.edge.length:dev.ex.route?.model.length,
      quality:h?trek.view.save().quality:dev.R.quality}
  },hs)
  assert.deepEqual(report.start.size,[viewport.width,viewport.height],'画面没有按游玩分辨率绘制')
  assert.equal(report.start.quality,fine?'high':'auto')
  if(!hs)assert.equal(report.start.path,trail,'启动了其他游线')
  console.log('start',report.start)
  if(hs)await p.keyboard.down('w')
  await p.waitForTimeout(1100)
  report.warmup=await p.evaluate(h=>{
    const warm=window.endWarmup()
    delete window.endWarmup
    const renderer=h?trek.renderer:dev.R.gl,gl=renderer.getContext()
    const state={start:performance.now(),last:0,longest:0,lastFrame:null,frames:0,samples:[],incidents:[],rests:0,
      hidden:document.hidden?1:0,low:0,begin:h?trek.trip.current.d:dev.ex.route?.d||0,travelled:0,rest:0,lastM:0,
      unexpected:0,invalid:0,firstAt:null,sizes:[]}
    const model=h?trek.trip.current.edge:dev.ex.route?.model
    const prev=renderer.render
    const x=()=>h?trek.trip.current.d:dev.ex.route?.d
    state.lastM=x()
    renderer.render=function(s,c,...args){
      const onScreen=h?s===trek.scene&&c===trek.camera&&this.getRenderTarget()===null:
        (s===dev.R.optics.scene||s===dev.R.scene)&&this.getRenderTarget()===null
      const frame=document.timeline.currentTime
      if(onScreen&&state.lastFrame!==frame){
        const t=performance.now(),gap=t-state.last,m=x()
        state.firstAt??=t
        if(!Number.isFinite(m))state.invalid++
        if((h?trek.trip.current.edge:dev.ex.route?.model)!==model)state.unexpected++
        if(state.last){
          state.samples.push(Math.round(gap*100)/100)
          if(gap>50)state.incidents.push({at:t-state.start,ms:gap,d:m})
          state.longest=Math.max(state.longest,gap)
          if(!Number.isFinite(m))state.rests++
          else if(Math.abs(m-state.lastM)<1e-5){state.rest+=gap;state.rests++}
          else state.travelled+=Math.abs(m-state.lastM)
        }
        const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
        if(width<innerWidth||height<innerHeight)state.low++
        const size=state.sizes.at(-1)
        if(!size||width!==size.width||height!==size.height)
          state.sizes.push({width,height,at:t-state.start,d:m,index:state.frames})
        state.lastM=m;state.frames++;state.last=t;state.lastFrame=frame
      }
      return prev.call(this,s,c,...args)
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)state.hidden++})
    window.captureRun=()=>{
      const elapsed=(performance.now()-state.start)/1000
      return {elapsed,d:x(),length:h?trek.trip.current.edge.length:dev.ex.route?.model.length,frames:state.frames,
        fps:state.frames/elapsed,travelled:state.travelled,rests:state.rests,restMs:state.rest,hidden:state.hidden,low:state.low,
        over50:state.incidents.length,max:state.longest,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        firstGap:state.firstAt-state.start,lastGap:performance.now()-state.last,begin:state.begin,
        invalid:state.invalid,unexpected:state.unexpected,
        textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,programs:renderer.info.programs.length,
        mode:h?trek.trip.current.edge.mode:dev.ex.route?.playing}
    }
    window.finishRun=()=>{
      renderer.render=prev
      const stats=window.captureRun(),s=[...state.samples].sort((a,b)=>a-b)
      return {...stats,sizes:state.sizes,transitionGap:state.firstAt-warm.last,p50:s[Math.floor(s.length*.5)],p95:s[Math.floor(s.length*.95)],p99:s[Math.floor(s.length*.99)],
        incidents:state.incidents,intervals:state.samples}
    }
    return warm
  },hs)
  assert(report.warmup.armed>0&&report.warmup.firstMove!==null,'计时前未观察到移动')
  let elapsed=0,forward=true
  while(elapsed<seconds){
    await p.waitForTimeout(Math.min(10000,(seconds-elapsed)*1e3))
    const sample=await p.evaluate(()=>captureRun())
    const stats=await c.send('Performance.getMetrics')
    for(const {name,value} of stats.metrics)if(['JSHeapUsedSize','Nodes','Documents','TaskDuration','LayoutCount'].includes(name))sample[name]=value
    elapsed=sample.elapsed
    report.progress.push(sample)
    if(hs&&elapsed<seconds&&((forward&&sample.length-sample.d<27)||(!forward&&sample.d<27))){
      await p.keyboard.up(forward?'w':'s')
      forward=!forward
      await p.keyboard.down(forward?'w':'s')
      sample.turn=true
    }
    if(report.progress.length%6===0||elapsed+1>=seconds)console.log(Math.round(elapsed),sample.d,sample.fps,sample.over50,sample.max)
    save('progress',report)
  }
  const {intervals,...final}=await p.evaluate(()=>finishRun())
  report.final=final
  const edges=[final.firstGap,final.lastGap]
  const other=[...report.warmup.intervals,final.transitionGap,final.lastGap]
  report.boundaries={steadyOver50IncludingEnds:final.over50+edges.filter(x=>x>50).length,
    fromActionOver50:final.over50+other.filter(x=>x>50).length,
    longestFromAction:Math.max(final.max,...other)}
  save('intervals',intervals)
  if(hs)await p.keyboard.up(forward?'w':'s')
  await p.screenshot({path:path.join(root,'end.jpg'),type:'jpeg',quality:93})
  console.log('result',JSON.stringify({...final,incidents:final.incidents.slice(0,3)}))
  assert.equal(final.hidden,0);assert(final.elapsed>=seconds)
  assert.equal(final.invalid,0);assert.equal(final.unexpected,0)
  assert.equal(final.low,0,'实际绘制分辨率降低')
  assert(final.restMs<seconds*20,'超过百分之二的时间人物未移动')
  assert.equal(intervals.length,final.frames-1)
  assert(final.travelled>seconds*.5,'insufficient real motion')
  assert.deepEqual(report.errors,[])
  report.completed=true
 }finally{save('result',report);await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

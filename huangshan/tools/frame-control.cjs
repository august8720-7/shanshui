// Compare one minimal WebGL 2 canvas and the two local scenes in fresh
// browser processes. The clock is requestAnimationFrame here, NOT an FPS
// score for the player. GPU scheduler events can reveal correlation only.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {viewport}=require('./desktop-view.cjs')
const [tag,rounds='3',span='22',...flags]=process.argv.slice(2)
assert(tag&&/^[\w-]+$/.test(tag)&&Number(rounds)>0&&Number(span)>=12)
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const data={rounds:+rounds,seconds:+span,viewport,started:new Date().toISOString(),errors:[],checks:[]}
const save=()=>fs.writeFileSync(path.join(dir,'control.json'),JSON.stringify(data,null,1))
async function run(scene,round){
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport})
  p.on('pageerror',e=>data.errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)data.errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(-350))})
  const c=await p.context().newCDPSession(p),events=[]
  c.on('Tracing.dataCollected',({value})=>{
    for(const row of value){
      if(row.dur>=5000||row.name==='thread_name'||row.name==='control-begin')events.push(row)
    }
  })
  const done=new Promise(resolve=>c.once('Tracing.tracingComplete',resolve))
  try{
    if(scene==='blank'){
      await p.setContent(`<canvas width="${viewport.width}" height="${viewport.height}" style="position:fixed;inset:0"></canvas>`)
      await p.evaluate(()=>{
        const gl=document.querySelector('canvas').getContext('webgl2',{antialias:true})
        function frame(t){
          gl.clearColor(.1+.03*Math.sin(t*.001),.25,.34,1.)
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
          requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      })
    }else{
      await p.goto(scene==='mountain'?'http://127.0.0.1:8125/huangshan/?dev=1#walk=路口016,后山登山步道&d=5':'http://127.0.0.1:8124/?suite=1')
      await p.waitForFunction(s=>s==='mountain'?window.__hs&&document.documentElement.dataset.details==='ready':
        window.dev&&document.body.dataset.ready==='true',scene,{timeout:80000})
    }
    await p.waitForTimeout(500)
    await c.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,v8,renderer.scheduler,gpu,disabled-by-default-gpu.service,disabled-by-default-gpu.device,disabled-by-default-gpu.scheduler',transferMode:'ReportEvents'})
    const info=await p.evaluate(async({span,scene})=>{
      const start=performance.now(),gaps=[],spikes=[]
      const gl=scene==='blank'?document.querySelector('canvas').getContext('webgl2'):
        scene==='mountain'?__hs.renderer.getContext():dev.R.gl.getContext()
      const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
      let last=start,bg=0,dt=0
      performance.mark('control-begin')
      await new Promise(resolve=>{
        function sample(){
          const now=performance.now(),d=now-last
          if(document.hidden)bg++
          gaps.push(+d.toFixed(2))
          if(d>33.35)spikes.push({begin:+(last-start).toFixed(2),ms:+d.toFixed(2)})
          dt=now-start;last=now
          if(dt<span*1000)requestAnimationFrame(sample)
          else resolve()
        }
        requestAnimationFrame(sample)
      })
      return {gpu,bg,start,dt,spikes,gaps,size:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
    },{span:+span,scene})
    await c.send('Tracing.end');await done
    assert.equal(info.bg,0);assert.deepEqual(info.size,[viewport.width,viewport.height])
    const origin=events.find(e=>e.name==='control-begin')?.ts
    assert(origin>0)
    const threads=Object.fromEntries(events.filter(e=>e.name==='thread_name').map(e=>[e.tid,e.args.name]))
    const tasks=events.filter(e=>e.dur>5000&&['CrGpuMain','CrRendererMain'].includes(threads[e.tid]))
      .map(e=>({thread:threads[e.tid],start:+((e.ts-origin)/1000).toFixed(3),wall:e.dur/1000,
        cpu:Number.isFinite(e.tdur)?e.tdur/1000:null,name:e.name}))
    const significant=info.spikes.filter(e=>e.ms>50)
    for(const e of significant){
      e.overlap=tasks.filter(q=>q.wall>14&&q.start+q.wall>e.begin&&q.start<e.begin+e.ms)
    }
    const gpuWork=tasks.filter(e=>e.thread==='CrGpuMain'&&e.wall>50)
    const row={scene,round,start:info.start,duration:info.dt,callbacks:info.gaps.length,worst:Math.max(...info.gaps),
      callbacksPerSecond:info.gaps.length*1000/info.dt,incidents:significant,gpuWork}
    data.checks.push(row)
    const file=scene+'-'+round+'.json'
    fs.writeFileSync(path.join(dir,file),JSON.stringify({scene,round,...info,tasks}))
    console.log(scene,round,significant.length,row.worst,gpuWork.length)
    save()
  }finally{await b.close()}
}
async function check(){
  const order=flags.includes('--blank')?['blank']:['blank','mountain','lake']
  for(let n=0;n<+rounds;n++){
    for(let i=0;i<order.length;i++)await run(order[(i+n)%order.length],n+1)
  }
  assert.deepEqual(data.errors,[])
  data.pass=true
  save()
}
check().catch(e=>{data.errors.push(e.message);save();console.error(e);process.exitCode=1})

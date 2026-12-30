// Capture the compositor separately: tracing overhead must not enter the 60 s runs.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path')
async function main(){
 const dir=path.join(__dirname,'../.build/release')
 fs.mkdirSync(dir,{recursive:true})
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1600,height:900}})
 try{
 for(const [name,walk,d] of [['trail','十八罗汉峰站,石笋矼',530],['steps','排云型旅,丹霞峰',120]]){
  await p.goto('about:blank')
  await p.goto('http://127.0.0.1:8125/huangshan/#'+new URLSearchParams({walk,d}))
  await p.waitForFunction(()=>document.documentElement.dataset.details==='ready',null,{timeout:90000})
  const c=await p.context().newCDPSession(p)
  const counts={}
  c.on('Tracing.dataCollected',({value})=>{
    for(const e of value)if(/^(DrawFrame|DroppedFrame|FramePresented|Display::FrameDisplayed|BeginFrame|SubmitCompositorFrame|Display::DrawAndSwap|SwapBuffers|PipelineReporter|FrameCommittedInBrowser|PresentationFeedback)$/.test(e.name)){
      counts[e.name]=(counts[e.name]||0)+1
    }
  })
  await p.keyboard.down('w');await p.waitForTimeout(2100)
  await c.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline.frame,cc,benchmark,viz',transferMode:'ReportEvents'})
  await p.waitForTimeout(5500)
  const done=new Promise(resolve=>c.once('Tracing.tracingComplete',resolve))
  await c.send('Tracing.end');await done;await c.detach();await p.keyboard.up('w')
  const result={name,ms:5500,counts}
  console.log(result)
  fs.writeFileSync(path.join(dir,name+'-trace.json'),JSON.stringify(result,null,2))
 }
 }finally{await p.goto('about:blank');await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

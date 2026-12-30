// Use a dedicated local Edge session. Count only the main view once per frame.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const points={east:'',trail:'walk=十八罗汉峰站,石笋矼&d=530',steps:'walk=排云型旅,丹霞峰&d=120',pine:'place=迎客松',summit:'place=光明顶',canyon:'place=西海大峡谷',north:'place=北海',south:'start=south'}
async function main(){
 const [tag,secs,...names]=process.argv.slice(2)
 if(!tag||!Number.isFinite(+secs)||+secs<0)throw Error('请指定输出目录名和每段实走秒数')
 const dir=path.resolve(__dirname,'../.build',tag);fs.mkdirSync(dir,{recursive:true})
 const b=process.env.HS_CDP
   ?await chromium.connectOverCDP('http://127.0.0.1:'+Number(process.env.HS_CDP))
   :await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=process.env.HS_CDP?b.contexts()[0].pages()[0]:await b.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-600))})
 // Historical camera replays retain the actual size of the source frame.
 const {viewport}=require('./desktop-view.cjs')
 await p.setViewportSize(process.env.COMPARE?{width:1600,height:900}:viewport)
 const defaults=process.env.COMPARE==='before'?Object.keys(points).slice(0,6):Object.keys(points)
 try{for(const name of names.length?names:defaults){
 const start=Date.now()
 await p.goto('about:blank')
 await p.goto('http://127.0.0.1:8125/huangshan/?dev=1'+(process.env.HS_OPTIONS||'')+'#'+points[name],{timeout:100000})
 await p.waitForFunction(()=>window.__hs&&document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival').hidden,null,{timeout:90000})
 const ready=Date.now()-start
 if(process.env.COMPARE){
   // Replay the saved orthographic camera, in a test-only page. Do not move the player.
   const folder=process.env.COMPARE==='before'?'../../docs/shots/l3/before':'../.build/'+process.env.COMPARE
   const ref=JSON.parse(fs.readFileSync(path.resolve(__dirname,folder,name+'.json')))
   await p.evaluate(ref=>{
     const {T,land,ctrl}=__hs,original=land.update
     const eye=new T.Vector3().fromArray(ref.camera),at=new T.Vector3().fromArray(ref.target)
     const half=eye.distanceTo(at)*Math.tan(ref.fov*Math.PI/360)
     land.update=function(cam,...args){
       cam.position.copy(eye);ctrl.target.copy(at);cam.lookAt(at)
       const w=half*cam.aspect
       cam.projectionMatrix.makeOrthographic(-w,w,half,-half,cam.near,cam.far)
       cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
       cam.updateMatrixWorld()
       return original.call(this,cam,...args)
     }
   },ref)
 }
 await p.waitForTimeout(1800)
 const meta=await p.evaluate(()=>{
 const {camera,renderer,ctrl,network}=__hs,gl=renderer.getContext(),a=network.person.position.clone(),y=a.clone();y.y+=1.72
 return {gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),scale:renderer.getPixelRatio(),resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],camera:camera.position.toArray(),target:ctrl.target.toArray(),zoom:camera.zoom,fov:camera.fov,playerPx:network.person.visible?Math.round((y.project(camera).y-a.project(camera).y)*innerHeight*.5):null,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}
 })
 await p.screenshot({path:path.join(dir,name+'.jpg'),quality:93,type:'jpeg'})
 if(+secs&&['trail','steps'].includes(name)){
 await p.keyboard.down('w')
 await p.waitForTimeout(1100)
 meta.walk=await p.evaluate(async ms=>{
 const {renderer,scene,camera,route}=__hs
 const render=renderer.render,startD=route.cursor.d,ts=[],start=performance.now()
 let longest=0,at=startD,lastFrame=-1
 renderer.render=function(s,c,...args){
 if(s===scene&&c===camera&&this.getRenderTarget()===null&&document.timeline.currentTime!==lastFrame){
   const now=performance.now(),gap=now-ts.at(-1)
   if(gap>longest){longest=gap;at=route.cursor.d}
   lastFrame=document.timeline.currentTime
   ts.push(now)
 }
 return render.call(this,s,c,...args)
 }
 await new Promise(r=>setTimeout(r,ms))
 const elapsed=performance.now()-start
 renderer.render=render
 const delta=ts.slice(1).map((v,i)=>v-ts[i]).sort((a,b)=>a-b)
 return {startD,endD:route.cursor.d,elapsed,frames:ts.length,fps:ts.length*1000/elapsed,p95:delta[Math.floor(delta.length*.95)],max:delta.at(-1),slowestAt:at,over50:delta.filter(d=>d>50).length}
 },+secs*1000)
 await p.keyboard.up('w')
 assert(meta.walk.endD>meta.walk.startD)
 }
 console.log(name,ready,meta.playerPx,meta.walk||'',errors)
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify({...meta,ready,errors},null,2))
 assert.equal(errors.length,0)
 }}finally{await p.keyboard.up('w');await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [tag]=process.argv.slice(2)
assert(/^[a-zA-Z0-9_-]+$/.test(tag))
const out=path.join(__dirname,'../.build',tag);fs.mkdirSync(out)
// Probe the uncropped submitted framebuffer. A second render with the
// same state is the control. The final query measures actual coverage
// by the conservatively rejected objects against the visible depth field.
const rows=[],errors=[]
async function run(){
 const b=await chromium.launch({headless:true,channel:'msedge',args:['--ignore-gpu-blocklist']})
 try{
   const p=await b.newPage({viewport:{width:1920,height:1080}})
   p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
   p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-518));console.log(errors.at(-1))}})
   await p.goto('http://127.0.0.1:8125/huangshan/?debug=1')
   await p.waitForFunction(()=>!!window.trek&&document.body.dataset.ready==='true',null,{timeout:39000})
   console.log(await p.evaluate(()=>[trek.cull.stats,trek.marks.at(-1)]))
   await p.waitForTimeout(629)
   const cases=['court:0','arcade:.27','forest:.27','entry:.3','east:.002','east:.18','east:.53','east:.803','east:.95','east:.998','t12:.72','t12:.31','t11:.97','t170:0','t49:1','t106:.49','t80:.88','t7:.408','pinebus:.27','spring:.001','ciguang:.04','cloudbus:.17','yungu:.61','yuping:.56','south-stop:0','north-stop:0','pinebus:.002','pine-walk:.17','spring:.999','cloudbus:.998','ciguang:.999']
   for(const test of cases){
     await p.evaluate(test=>{
       const [id,t]=test.split(':')
       const {trip,graph,view}=trek,e=graph.byId.get(id)
       trip.restore({gate:'east',id,sign:id==='t12'?-1:1,offset:0,d:e.length*Number(t)})
       view.reset(true)
     },test)
     await p.waitForTimeout(441)
     const result=await p.evaluate(async()=>{
       const {cull,camera,scene,renderer}=trek
       const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
       const draw=()=>{
         renderer.render(scene,camera)
         const rgb=new Uint8Array(w*h*4)
         gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgb)
         return {rgb,n:renderer.info.render.calls,tri:renderer.info.render.triangles}
       }
       const first=draw(),before=draw(),hidden=cull.rows.filter(r=>!r.obj.visible)
       for(const r of hidden)r.obj.visible=true
       const original=draw(),second=draw()
       for(const r of hidden)r.obj.visible=false
       renderer.render(scene,camera)
       const {T}=trek,override=new T.MeshBasicMaterial({side:T.DoubleSide,depthWrite:false,colorWrite:false,depthTest:true,depthFunc:T.LessEqualDepth})
       const previous=camera.layers.mask,bg=scene.background,fog=scene.fog,auto=renderer.autoClear
       const masks=[]
       for(const item of hidden){
         item.obj.visible=true
         item.obj.traverse(o=>{if(o.isMesh){masks.push([o,o.layers.mask]);o.layers.enable(29)}})
       }
       const query=gl.createQuery()
       try{
         camera.layers.set(29)
         scene.background=null;scene.fog=null;renderer.autoClear=false;scene.overrideMaterial=override
         gl.beginQuery(gl.ANY_SAMPLES_PASSED,query)
         renderer.render(scene,camera)
         gl.endQuery(gl.ANY_SAMPLES_PASSED)
       }finally{
         scene.overrideMaterial=null;scene.background=bg;scene.fog=fog;renderer.autoClear=auto
         camera.layers.mask=previous
         for(const [o,m] of masks)o.layers.mask=m
         for(const item of hidden)item.obj.visible=false
         override.dispose()
       }
       renderer.render(scene,camera)

       while(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))await new Promise(requestAnimationFrame)
       const exposure=gl.getQueryParameter(query,gl.QUERY_RESULT)
       gl.deleteQuery(query)
       let change=0,delta=0,normal=0,swapped=0,prior=0,control=0
       for(let i=0;i<before.rgb.length;i++){
         const d=Math.abs(before.rgb[i]-second.rgb[i])
         prior+=Number(first.rgb[i]!==before.rgb[i])
         control+=Number(before.rgb[i]!==original.rgb[i])
         normal+=Number(original.rgb[i]!==second.rgb[i])
         swapped+=Number(original.rgb[i]!==first.rgb[i])
         if(d)change++
         delta=Math.max(delta,d)
       }
       return {exposure,change,delta,normal,swapped,prior,control,hide:hidden.length,original:original.n,after:before.n,triBefore:original.tri,triAfter:before.tri}
     })
     rows.push({test,...result})
     console.log(test,result.original,result.after,result.exposure,result.change,result.delta,result.normal,result.prior,result.control,result.swapped)
     fs.writeFileSync(path.join(out,'measure.json'),JSON.stringify({rows,errors},null,2))
   }
   assert(!errors.length)
   assert.equal(rows.filter(r=>r.exposure).length,0)
   assert(rows.some(r=>r.original>r.after))
   console.log('PASS',rows.length,'views with no exposed samples')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('../../dot/node_modules/playwright')
const path=require('path'),fs=require('fs')
const points={summitWalk:'walk=光明顶,路口110&d=0',summit:'place=光明顶',pine:'place=迎客松',canyon:'place=西海大峡谷',east:'start=east',steps:'walk=排云型旅,丹霞峰&d=120',trail:'walk=十八罗汉峰站,石笋矼&d=530'}
const assert=require('node:assert/strict')
const folder=path.join(__dirname,'../.build',process.argv[2]||'visibility')
async function run(){
 fs.mkdirSync(folder,{recursive:true})
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const page=await b.newPage({viewport:{width:1600,height:900}}),errs=[],results=[]
 page.on('pageerror',e=>errs.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errs.push(e.text().slice(-270))})
 try{
 for(const name of process.argv.length>3?process.argv.slice(3):Object.keys(points)){
   await page.goto('about:blank')
   await page.goto('http://127.0.0.1:8125/huangshan/?dev=1#'+points[name])
   await page.waitForFunction(()=>document.documentElement.dataset.details==='ready'&&window.__hs,null,{timeout:90000})
   const moving=name==='summitWalk'
   if(moving)await page.keyboard.down('w')
   for(let i=0;i<=6;i++){
    if(i){
     await page.mouse.move(580,400);await page.mouse.down()
     await page.mouse.move(i>4?580:866,i===5?712:i===6?105:400,{steps:18});await page.mouse.up()
    }
    await page.waitForTimeout(520)
    const state=await page.evaluate(()=>{
      const {camera,network,ctrl,scene,T,renderer,sites}=__hs,p=network.person.position.clone()
      const result={pos:p.toArray(),label:document.querySelector("#hsAvatarMark").textContent,metres:__hs.route.cursor?.d}
      const foot=__hs.graph.look(p.x,p.z,2,{allowRestricted:true})
      if(foot)result.trail={gap:foot.gap,deckY:foot.at.y}
      result.visitors=scene.children.filter(o=>o.visible&&/^过客/.test(o.name)).map(o=>({name:o.name,pos:o.position.toArray()}))
      if(network.person.visible){
        const target=p.clone().setY(p.y+.85),axis=camera.getWorldDirection(new T.Vector3())
        const ray=new T.Raycaster(target.clone().addScaledVector(axis,-115),axis,.01,114.75)
        const hits=ray.intersectObject(sites.group,true)
        result.hits=[...new Set(hits.map(h=>h.object.name))]
        if(hits.length)result.firstObstructionY=hits[0].point.y
        // Keep the same scene, camera, shadow map and shader uniforms for both draws.
        const gl=renderer.getContext(),px=target.clone().project(camera),n=104
        const x=Math.round((px.x+1)*gl.drawingBufferWidth/2)-n/2
        const y=Math.round((px.y+1)*gl.drawingBufferHeight/2)-n/2
        const sample=()=>{
          renderer.render(scene,camera)
          const rgb=new Uint8Array(n*n*4)
          gl.readPixels(x,y,n,n,gl.RGBA,gl.UNSIGNED_BYTE,rgb)
          return rgb
        }
        function measure(){
          network.person.visible=false
          let bg
          try{bg=sample()}finally{network.person.visible=true}
          const fg=sample()
          let diff=0,min=n,max=0
          for(let j=0;j<fg.length;j+=4){
            if(Math.abs(fg[j]-bg[j])+Math.abs(fg[j+1]-bg[j+1])+Math.abs(fg[j+2]-bg[j+2])<35)continue
            diff++
            const row=Math.floor(j/(n*4))
            min=Math.min(min,row);max=Math.max(max,row)
          }
          return {pixels:diff,height:diff?max-min+1:0}
        }
        if(hits.length){
          // Control: same pose and view without the building layer. Undo it
          // synchronously, then sample the actual on-screen scene last.
          const visible=sites.group.visible
          sites.group.visible=false
          try{
            result.noBuildings=measure()
            result.control=renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
          }finally{sites.group.visible=visible}
        }
        Object.assign(result,measure())
      }
      const q=p.clone().setY(p.y+.85).project(camera)
      return {...result,show:network.person.visible,x:Math.round((q.x+1)*800),y:Math.round((1-q.y)*450),yaw:Math.atan2(camera.position.x-ctrl.target.x,camera.position.z-ctrl.target.z)}
    })
    await page.screenshot({path:path.join(folder,name+i+'.jpg'),type:'jpeg',quality:94})
    if(state.control){
      fs.writeFileSync(path.join(folder,name+i+'-control.jpg'),Buffer.from(state.control,'base64'))
      delete state.control
    }
    results.push({name,i,...state})
   }
   if(moving)await page.keyboard.up('w')
   console.log(name,results.slice(-7).map(o=>[o.pixels,o.height]))
   fs.writeFileSync(path.join(folder,'angles.json'),JSON.stringify({results,errs},null,2))
 }
 assert.deepEqual(errs,[])
 for(const row of results){
   if(row.name==='canyon'){assert.equal(row.show,false);continue}
   assert(row.show&&row.pixels>=60&&row.height>=14,'hero not visible: '+JSON.stringify(row))
   if(row.noBuildings)assert(row.pixels>=row.noBuildings.pixels*.9,'occluded: '+JSON.stringify(row))
   if(row.name==='summitWalk'){if(row.i===6)assert(row.metres>1);continue}
   if(row.name!=='east'){
     const origin=results.find(r=>r.name===row.name&&r.i===0)
     assert(Math.hypot(row.pos[0]-origin.pos[0],row.pos[2]-origin.pos[2])<.02)
   }
 }
 console.log('PASS',results.length)
 }finally{await b.close()}
}
run().catch(e=>{console.log(e);process.exitCode=1})

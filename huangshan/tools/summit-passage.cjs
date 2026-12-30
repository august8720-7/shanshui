// Inspect the direction to the next station and the actual solid rock
// between the camera, head and chest at both ends of the cliff switchback.
// A cutaway lets a visitor see their clothes but does not pass this test.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const [tag,...args]=process.argv.slice(2)
assert(/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir)
const file=n=>path.join(dir,n)
const report={viewport,labels:[],turns:[],errors:[],passed:false}
const save=()=>fs.writeFileSync(file('passage.json'),JSON.stringify(report,null,2))
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 const wait=t=>p.waitForTimeout(t),key=n=>p.keyboard.press(n)
 const base='http://127.0.0.1:8125/huangshan/?debug=1#'
 const photo=k=>p.screenshot({path:file(k+'.jpg'),type:'jpeg',quality:95})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-510))})
 try{
   await p.goto(base+'start=east')
   await p.waitForFunction(()=>window.trek&&document.body.dataset.ready==='true',null,{timeout:82000})
   const cases=[
    ['east','白亭站','十八罗汉峰站','轩辕云道'],
    ['yuping','慈光阁站','玉屏站','玉屏楼方向'],
    ['yungu','云谷寺站','白鹅岭站','白鹅岭步道']
   ]
   const link=async q=>{await p.goto(base+q,{waitUntil:'commit'});await wait(818)}
   for(const [id,low,high,exit] of cases){
     for(const down of [0,1]){
       const alight=down?low:high,name=id+'-'+(down?'down':'up')
       await link('ride='+id+'&at=.44&down='+down)
       await key('Space');await wait(385);await key('Space')
       await key('m');await wait(317)
       const read=await p.evaluate(()=>{
         const q=trek.ui.atlas.shot
         return {here:q.here,station:q.alight,legend:document.querySelector('.chartLegend').innerText,
           progress:document.querySelector('#stageNames').textContent,next:document.querySelector('#legNow').textContent,
           labels:q.hits.map(r=>r.v.tag)}
       })
       await photo(name);await key('Escape')
       report.labels.push({name,alight,...read})
       save()
       assert(read.here&&read.legend.includes('来路')&&read.legend.includes('受限'))
       assert(read.progress.includes(alight))
       assert.equal(read.station,alight,name+' has no stop marker')
     }
     for(const point of ['door','exit']){
       await link('path='+id+'-'+point+'&m=1.5')
       const note=await p.locator('#wayNote').textContent()
       const here=await p.locator('#here').textContent()
       assert(note.includes(exit)&&!note.includes('下一处 · '+high))
       report.labels.push({id,point,here,note})
       await photo(id+'-'+point)
     }
   }
   for(const [id,low,high] of cases){
     for(const [end,name] of [[.998,high],[.002,low]]){
       await link('ride='+id+'&at='+end+(end<.5?'&down=1':''))
       await key('m');await wait(208)
       const alight=await p.evaluate(()=>trek.ui.atlas.shot.alight)
       report.labels.push({id,at:end,alight})
       assert.equal(alight,name)
       await key('Escape')
     }
   }
   await link('path=east&m=2113&to=石笋矼')
   await key('m');await wait(318)
   const arrival=await p.evaluate(()=>trek.ui.atlas.shot.alight)
   assert.equal(arrival,'十八罗汉峰站')
   await photo('in-flight')
   await key('Escape')
   await link('path=east-exit&m=13.2&to=石笋矼')
   await photo('clear-sign')
   await p.evaluate(()=>{
     const {T,cliff,camera,trip,staticSurface}=trek
     const index=cliff.surfaces.map(o=>staticSurface(T,o)).filter(Boolean)
     if(!index.length)throw Error('missing cliff index')
     const ray=new T.Ray(),eye=camera.position,origin=new T.Vector3(),proj=new T.Vector3()
     const target=(pos,dy)=>{
       origin.set(pos.x,pos.y+dy,pos.z)
       ray.origin.copy(eye)
       ray.direction.subVectors(origin,eye)
       const length=ray.direction.length()
       ray.direction.normalize()
       proj.copy(origin).project(camera)
       return [Number(index.some(s=>s.crosses(ray,length-.085))),proj.x,proj.y]
     }
     window.ridgeCheck=async(stop,sign)=>{
       const list=[]
       trip.resume()
       while(sign*(trip.current.d-stop)<0&&list.length<5000){
         await new Promise(requestAnimationFrame)
         const pos=trip.position()
         const ahead=trip.current.edge.at(trip.current.d+sign*2.8)
         list.push([trip.current.d,...target(pos,1.22),...target(pos,1.65),...target(ahead,.39)])
       }
       trip.pause()
       return list
     }
   })
   for(const pace of args.includes('--fast')?[16]:[1,4,16])for(const sign of [-1,1]){
     const start=sign<0?567:519,end=sign<0?519:567
     await link('path=t12&m='+start+(sign<0?'&way=-':''))
     await p.evaluate(pace=>trek.trip.setPace(pace),pace)
     const rows=await p.evaluate(([end,sign])=>window.ridgeCheck(end,sign),[end,sign])
     const key=(sign<0?'to-':'from-')+pace
     assert(rows.length>40&&rows.length<5000)
     assert(sign*(rows.at(-1)[0]-end)>=0)
     const body=rows.filter(q=>q[1]||q[4]).length
     const lost=rows.filter(q=>q[1]&&q[4]).length
     const outside=rows.filter(q=>Math.abs(q[8])>1||Math.abs(q[9])>1).length
     const road=rows.filter(q=>q[7]).length
     const line={key,frames:rows.length,from:rows[0][0],to:rows.at(-1)[0],body,lost,outside,road}
     report.turns.push(line)
     fs.writeFileSync(file(key+'.json'),JSON.stringify(rows))
     console.log(line)
     save()
   }
   assert(report.turns.every(r=>r.lost===0),'Both head and chest are behind rock')
   assert.deepEqual(report.errors,[])
   report.passed=true
 }catch(e){
   report.failure=e.stack;await photo('failure').catch(()=>{});throw e
 }finally{save();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

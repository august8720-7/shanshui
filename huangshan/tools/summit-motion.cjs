// Following camera measurements on the submitted game frames. Use a
// separate run for the film to keep CDP recording overhead out of this one.
const {chromium}=require('../../dot/node_modules/playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {viewport}=require('./desktop-view.cjs')
const [tag,...options]=process.argv.slice(2)
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir)
const file=n=>path.join(dir,n)
const issues=[],segments=[]
function save(){fs.writeFileSync(file('tracking.json'),JSON.stringify({viewport,issues,segments},null,2))}
const tests=[
 ['front','court',1,0,26.38,2],
 ['turn','arcade',1,.57,57,4],
 ['board','entry',1,.45,58,2],
 ['leave','east',1,0,67,4],
 ['first-forest','east',1,.047,296,8],
 ['up','east',1,.126,235,8],
 ['down','east',-1,.16,201,8],
 ['cross','east',1,.711,155,8],
 ['return','east',-1,.733,155,8],
 ['high','east',1,.992,104,4],
 ['exit','east-exit',1,.04,37,2],
 ['bend','t12',-1,.464,114,2],
 ['switch','t12',-1,.464,145,16],
 ['lower','t12',-1,.318,93,4],
 ['last','t12',-1,.072,101,16],
 ['north','pinebus',1,.98,43,4],
 ['stop','spring',1,0,68,4],
 ['bus-in','spring',-1,.012,39,4],
 ['bus-north','pinebus',-1,.018,32,4],
 ['bus-out','pinebus',1,0,53,8],
 ['west','t106',1,.194,35,2],
 ['east','t106',-1,.812,32,2]
]
if(options.includes('sweep'))for(const n of [1,2,4,8])for(const sign of [-1,1]){
 tests.push(['climb-'+(sign<0?'down':'up')+n,'east',sign,.146,176,n])
}
const selected=options.filter(n=>!n.startsWith('--')&&n!=='sweep')
async function main(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport})
 p.on('pageerror',e=>issues.push(e.stack?.slice(-480)))
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(-1190))})

 try{
   await p.goto('http://127.0.0.1:8125/huangshan/?debug=1')
   await p.waitForFunction(()=>!!window.trek&&document.body?.dataset.ready==='true',null,{timeout:85000})
   await p.evaluate(()=>{
     const {T,trip,camera,renderer,fleets,people,vergePlant}=trek
     const render=renderer.render,pt=new T.Vector3(),facing=new T.Vector3()
     window.__record=null
     const point=(o,y)=>{
       pt.copy(o.position);pt.y+=y
       return pt.project(camera)
     }
     renderer.render=function(...args){
       const now=performance.now()
       const res=render.apply(this,args)
       const frame=window.__record
       if(!frame||args[1]!==camera)return res
       const {edge,d}=trip.current,rail=edge.mode==='lift',drive=edge.mode==='bus'
       const model=rail?fleets.gondola:drive?fleets.bus:people.body
       const height=rail?2.13:drive?3.03:1.78
       const t=(1-point(model,height).y)*innerHeight/2,l=(1-point(model,0).y)*innerHeight/2
       camera.getWorldDirection(facing)
       const pos=trip.position()
       const range=camera.position.distanceTo(new T.Vector3(pos.x,pos.y+1.13,pos.z))
       frame.rows.push([now,edge.id,d,t,l,l-t,camera.position.x,camera.position.y,camera.position.z,
          Math.asin(-facing.y),Math.atan2(facing.x,-facing.z),range,camera.fov,trip.odometer,trip.doors,
          performance.now()-now,renderer.info.render.calls,renderer.info.render.triangles,
          drive?fleets.bus.rotation.y:0,drive?fleets.bus.rotation.x:0,drive?fleets.bus.position.y-pos.y:0,renderer.info.programs.length,Number(vergePlant.root.visible)])
       if(trip.odometer>=frame.goal||trip.branch||!trip.auto||frame.rows.length>6700){
         trip.pause();window.__record=null
         frame.finish(frame.rows)
       }
       return res
     }
   })
   for(const test of tests){
     const [label,id,sign,,,pace]=test
     if(selected.length&&!selected.includes(label))continue
     const frames=await p.evaluate(async([label,id,sign,t,budget,pace])=>{
       const {trip,graph,view}=trek
       const e=graph.byId.get(id)
       trip.restore({gate:'east',id,d:e.length*t,sign,offset:0,pace})
       if(label==='last')trip.go('石笋矼',false)
       view.reset(true)
       await new Promise(r=>setTimeout(r,740))
       return await new Promise(finish=>{
         window.__record={goal:budget,finish,rows:[]};trip.resume()
       })
     },test)
     const stats={label,id,sign,pace,samples:frames.length,moved:frames.at(-1)?.[13],seconds:(frames.at(-1)[0]-frames[0][0])/1000}
     assert(stats.samples>8&&stats.moved>1,'missing movement '+label)
     assert(frames.every(q=>q.every((x,i)=>i===1||Number.isFinite(x))),'invalid projection '+label)
     const max={period:[],size:[],pitch:[],turn:[],altitude:[],jump:[],shake:[],grip:[],render:[],coachTurn:[],pitchChange:[]}
     const angle=x=>Math.abs(Math.atan2(Math.sin(x),Math.cos(x)))
     const periods=[]
     const savePoint=(kind,n,i)=>{if(!max[kind].length||max[kind][0]<n)max[kind]=[+n.toFixed(4),i,+frames[i][2].toFixed(3),frames[i][1]]}
     for(let i=1;i<frames.length;i++){
       const f=frames[i],a=frames[i-1],b=frames[i-2]
       const dt=f[0]-a[0];periods.push(dt)
       savePoint('period',dt,i);savePoint('render',f[15],i)
       savePoint('pitch',angle(f[9]-a[9])*180/Math.PI,i)
       savePoint('turn',angle(f[10]-a[10])*180/Math.PI,i)
       savePoint('grip',Math.abs(f[11]/a[11]-1)*100,i)
       if(a[1]!==f[1])continue
       savePoint('size',Math.abs(f[5]/a[5]-1)*100,i)
       savePoint('altitude',Math.abs(f[3]-a[3]),i)
       if(f[1]===id&&label.startsWith('bus-')){
         savePoint('coachTurn',angle(f[18]-a[18])*180/Math.PI,i)
         savePoint('pitchChange',angle(f[19]-a[19])*180/Math.PI,i)
       }
       if(!b||a[1]!==b[1])continue
       const reversal=(k)=>Math.max(0,(Math.abs(a[k]-b[k])+Math.abs(f[k]-a[k])-Math.abs(f[k]-b[k]))*.5)
       savePoint('jump',reversal(3),i)
       savePoint('shake',reversal(4),i)
     }
     const fileName=label+'.json'
     stats.max=max;stats.frames=fileName;stats.slow=periods.filter(q=>q>50).length
     stats.fps=+((frames.length-1)/stats.seconds).toFixed(3)
     fs.writeFileSync(file(fileName),JSON.stringify(frames))
     segments.push(stats);save()
     console.log(label,frames.length,stats.fps,stats.slow,...['period','size','pitch','grip','jump','shake'].map(k=>max[k][0]?.toFixed(2)))
     if(id==='east'&&['up','down','cross','return'].includes(label)||label.startsWith('climb-')){
       // The original inversion was ~25 px on alternating consecutive
       // captures. This is measured before encoding and includes both ends.
       assert(max.jump[0]<3&&max.shake[0]<3,'cabin height reversal '+label)
     }
     if(label==='first-forest'){
       const i=frames.findIndex((x,n)=>n&&!frames[n-1][22]&&x[22])
       assert(i>0,'no first tree boundary crossed')
       const delta=frames[i][21]-frames[i-1][21]
       assert(delta<7,'new shader variants appeared on first forest contact '+delta)
     }
     if(label.startsWith('bus-')){
       assert(max.coachTurn[0]<12,'unexpected bus turnaround '+label)
       assert(max.pitchChange[0]<9,'unexpected pitch change '+label)
     }
     if(options.includes('--images'))await p.screenshot({type:'jpeg',quality:93,path:file(label+'.jpg')})
   }
   assert.equal(issues.length,0)
 }finally{save();await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

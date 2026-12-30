// Measure the visible traveller's boot vertices against the rendered,
// transformed stone, steps and boarding decks. The play-side floor helper
// is intentionally not imported here. This is not a performance test.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const [tag,...only]=process.argv.slice(2)
assert(/^[\w-]+$/.test(tag))
const dir=path.resolve(__dirname,'../.build',tag)
fs.mkdirSync(dir)
const file=name=>path.join(dir,name)
const tests=[
 ['court','court',1,0,5.1],['stairs','court',1,7.1,5.3],['down','court',-1,16.9,5.48],
 ['hall','arcade',1,15,5],['creek','forest',1,20,5],['platform','entry',1,22,6],
 ['board','east-board',1,0,1.75],['coach','south-stop',1,0,3.28],
 ['north','north-stop',1,0,3.32],['jade','jade-stop',1,0,3.32],
 ['cloud','cloud-stop',1,0,3.32],['pine','pine-stop',1,0,3.32],
 ['granite','t12',-1,715,5.8],['corner','t12',-1,541,5.8],
 ['summit','t170',1,0,4.7],['back','t32',1,32,5.5],['ledge','t12',1,664,5.7]
]
const data={viewport,measure:'metres above the highest eligible surface under each sole sample',rows:[],errors:[],done:false}
const save=()=>fs.writeFileSync(file('footing.json'),JSON.stringify(data,null,1))
function compile(){
 const {T,road,camera,trip,court,terminals,stepping,fleets,terraces,people}=trek
 const edge=trip.current.edge
 const shoes=[]
 people.body.traverse(o=>{
   if(!o.isMesh||o.parent?.name!=='shoe')return
   const points=[],seen=new Set()
   const attr=o.geometry.attributes.position
   for(let j=0;j<attr.count;j++){
     const v=new T.Vector3().fromBufferAttribute(attr,j)
     if(v.y>-.029)continue
     const key=[v.x,v.y,v.z].join('/')
     if(seen.has(key))continue
     seen.add(key);points.push(v)
   }
   shoes.push({mesh:o,points})
 })
 if(shoes.length!==2)throw Error('expected two boots')
 const p=trip.position(),floor=new Map()
 const cell=x=>Math.floor(x*2)
 const key=(x,z)=>x*65536+z
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),test=a.clone()
 let faces=0
 function add(mesh){
   if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material.transparent)return
   if(!['stone','tile','stairs','bronze','timber','plain'].includes(mesh.name))return
   const g=mesh.geometry,pos=g.attributes.position,ix=g.index
   const n=ix?ix.count:pos.count
   const vertex=(v,k)=>v.fromBufferAttribute(pos,ix?ix.getX(k):k).applyMatrix4(mesh.matrixWorld)
   for(let j=0;j<n;j+=3){
     vertex(a,j);vertex(b,j+1);vertex(c,j+2)
     const l=Math.max(p.x-18,Math.min(a.x,b.x,c.x)),r=Math.min(p.x+18,Math.max(a.x,b.x,c.x))
     const top=Math.max(p.z-18,Math.min(a.z,b.z,c.z)),bottom=Math.min(p.z+18,Math.max(a.z,b.z,c.z))
     if(r<l||bottom<top)continue
     const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-bz*cx
     if(Math.abs(det)<1e-9)continue
     const by=b.y-a.y,cy=c.y-a.y
     const dx=(by*cz-bz*cy)/det,dz=(bx*cy-by*cx)/det
     if(dx*dx+dz*dz>5)continue
     const tri=[a.x,a.y,a.z,cz/det,-cx/det,-bz/det,bx/det,dx,dz]
     for(let x=cell(l);x<=cell(r);x++)for(let z=cell(top);z<=cell(bottom);z++){
       const id=key(x,z)
       if(!floor.has(id))floor.set(id,[])
       floor.get(id).push(tri)
     }
     faces++
   }
 }
 const sources=[road.root,stepping.root,terraces]
 if(['court','arcade'].includes(edge.id))sources.push(court.root)
 if(edge.mode==='platform')sources.push(terminals.root)
 if(edge.stop)sources.push(fleets.bus,fleets.gondola)
 for(const parent of sources)if(parent.visible){parent.updateWorldMatrix(true,true);parent.traverseVisible(add)}
 function under(x,z,level){
   let y=-Infinity
   const bucket=floor.get(key(cell(x),cell(z)))
   if(!bucket)return y
   for(const q of bucket){
     const vx=x-q[0],vz=z-q[2]
     const k=q[3]*vx+q[4]*vz
     if(k<-.000003||k>1.000003)continue
     const t=q[5]*vx+q[6]*vz
     if(t<-.000003||t+k>1.000003)continue
     const h=q[1]+vx*q[7]+vz*q[8]
     // Reject the ceiling and the next switchback at a different level.
     if(h>level+.48||h<level-.97||h<=y)continue
     y=h
   }
   return y
 }
 const samples=[]
 const record=()=>{
   if(trip.current.edge!==edge)return
   const pos=trip.position()
   const row=[trip.current.d,trip.velocity]
   for(const {mesh,points} of shoes){
     let min=Infinity
     for(const v of points){
       test.copy(v).applyMatrix4(mesh.matrixWorld)
       const y=under(test.x,test.z,pos.y)
       min=Math.min(min,test.y-y)
     }
     row.push(Number.isFinite(min)?min:null)
   }
   if(!row.every(x=>x===null||Number.isFinite(x)))throw Error('invalid boot sample')
   samples.push(row)
 }
 window.contactTrial={samples,record,points:shoes.map(q=>q.points.length),faces,camera:camera.position.toArray()}
 return {points:window.contactTrial.points,faces,position:p}
}
function summary(samples){
 const gaps=samples.filter(s=>s[2]!==null&&s[3]!==null).map(q=>Math.min(q[2],q[3])).sort((a,b)=>a-b)
 const n=gaps.length
 const level=t=>n?gaps[Math.min(n-1,Math.floor(n*t))]:null
 return {frames:samples.length,found:n,missing:samples.length-n,
   min:level(0),p05:level(.05),median:level(.5),p95:level(.95),max:level(1),
   buried:gaps.filter(x=>x<-.035).length,high:gaps.filter(x=>x>.035).length}
}
async function run(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport}),home='http://127.0.0.1:8125/huangshan/?debug=1'
 p.on('pageerror',e=>data.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(-511))})
 try{
   await p.goto(home)
   await p.waitForFunction(()=>window.trek&&document.body.dataset.ready==='true',null,{timeout:83000})
   for(const [id,edge,dir,from,seconds] of tests){
     if(only.length&&!only.includes(id))continue
     await p.goto(home+'#path='+edge+'&m='+from+(dir<0?'&way=-':''),{waitUntil:'commit'})
     await p.waitForTimeout(912)
     assert.equal(await p.evaluate(()=>trek.trip.current.edge.id),edge)
     const shape=await p.evaluate(compile)
     await p.locator('#mountain').focus()
     await p.keyboard.down('w')
     const rows=await p.evaluate(async seconds=>{
       const t=performance.now()
       do{
         await new Promise(requestAnimationFrame)
         window.contactTrial.record()
       }while(performance.now()-t<seconds*1000)
       return window.contactTrial.samples
     },seconds)
     await p.keyboard.up('w')
     const result={id,edge,dir,from,seconds,...shape,...summary(rows)}
     data.rows.push(result)
     save()
     fs.writeFileSync(file(id+'.json'),JSON.stringify(rows))
     console.log(id,result.faces,result.frames,result.found,...[result.min,result.median,result.p95,result.max].map(v=>v?.toFixed(3)),result.buried,result.high)
     await p.screenshot({path:file(id+'.jpg'),type:'jpeg',quality:94})
     assert(result.frames>30&&result.found>0&&shape.points.every(x=>x>0))
     assert.deepEqual(data.errors,[])
   }
   // Report all outliers, and fail if a sustained loss of ground or
   // repeated penetrations at a single station slip through a change.
   data.review=data.rows.filter(s=>s.buried||s.high||s.missing).map(s=>s.id)
   for(const s of data.rows){
     assert(s.found>=s.frames*.98,'missing geometry at '+s.id)
     assert(s.buried+s.high<=s.found*.05,'repeated support error at '+s.id)
     assert(s.p05>=-.035&&s.p95<=.035,'boot distribution at '+s.id)
   }
   data.done=true
 }catch(e){data.failure=e.stack;throw e}
 finally{save();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

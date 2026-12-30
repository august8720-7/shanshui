// Pair the exact same numbered input in two independent runs. The normal
// route camera is game code: if it changed, the different angle belongs here.
const sharp=require('../../dot/node_modules/sharp')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {hash}=require('./baseline.cjs')
const {viewport}=require('./desktop-view.cjs')
const [tag,then,now]=process.argv.slice(2)
const base=path.join(__dirname,'../.build')
for(const name of [tag,then,now])assert(name&&/^[\w-]+$/.test(name))
const pathOf=(dir,file)=>path.join(base,dir,file)
const old=file=>pathOf(then,file),current=file=>pathOf(now,file)
const out=file=>pathOf(tag,file)
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const before=read(old('audit.json')),after=read(current('audit.json'))
const plan=read(old('plan.json'))
assert.deepEqual(plan,read(current('plan.json')))
assert.equal(before.baseline,hash)
assert(after.linger&&!after.ref)
for(const source of [before,after]){
 assert.deepEqual(source.viewport,viewport)
 assert.equal(source.reducedMotion,'no-preference')
 assert.deepEqual(source.errors,[])
 assert.equal(source.results.length,101)
 for(const [i,q] of plan.entries()){
   assert.equal(q.no,i+1)
   for(const key of Object.keys(q))assert.deepEqual(source.results[i][key],q[key])
 }
}
assert.deepEqual(after.results.filter(q=>!q.pos).map(q=>q.no),[31])
assert.equal(plan[30].name,'一线天')
const pad=n=>String(n).padStart(3,'0')
const focus=[8,13,16,17,20,24,38,74,95,100]
const distance=(a,b)=>a&&b?Math.hypot(...a.map((v,j)=>v-b[j])):null
const results=after.results.map((a,i)=>{
  const b=before.results[i],{elapsed,diff,first,last}=a.still
  assert(elapsed>=30000&&!first.hidden&&!last.hidden)
  const metrics=q=>({visible:q.pixels??q.lakeBody?.pixels,expected:q.expected,height:q.height??q.lakeBody?.height})
  return {no:a.no,name:a.name,region:a.region,original:metrics(b),current:metrics(a),
    moved:distance(b.pos,a.pos),view:distance(b.camera,a.camera),elapsed,diff,stillEye:distance(first.eye,last.eye),
    vista:Math.max(...a.vista.map(Math.abs)),overlook:Math.max(...a.drift.map(Math.abs))}
})
const max=field=>Math.max(...results.map(q=>q[field]))
const data={original:hash,viewport,rows:results.length,playable:results.filter(q=>q.no!==31).length,
  focus,matchedEye:results.filter(q=>q.view!=null&&q.view<.1).length,
  minIdleMs:Math.min(...results.map(x=>x.elapsed)),idleSeconds:results.reduce((sum,q)=>sum+q.elapsed,0)/1000,
  maxIdleMove:max('diff'),maxIdleEye:max('stillEye'),maxVistaField:max('vista'),maxOverlookField:max('overlook'),results}
async function run(){
 fs.mkdirSync(path.join(base,tag))
 const {width,height}=viewport
 for(const n of focus){
   const name=pad(n)+'.jpg',past=old(name),recent=current(name)
   for(const f of [past,recent]){
     const {width:w,height:h}=await sharp(f).metadata()
     assert.equal(w,width);assert.equal(h,height)
   }
   await sharp({create:{width:2*width+4,height,channels:3,background:'#f2ecd9'}})
    .composite([{input:past,left:0,top:0},{input:recent,left:width+4,top:0}])
    .jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile(out(name))
 }
 // Small numbered contact sheets after a complete half-minute at rest.
 for(let first=1;first<=101;first+=16){
   const layers=[]
   for(let j=0;j<16&&first+j<=101;j++){
     const id=pad(first+j),left=j%4*400,top=Math.floor(j/4)*225
     const input=await sharp(current('hold-'+id+'.jpg')).resize(400,225).toBuffer()
     const label=Buffer.from('<svg width="48" height="24"><rect width="48" height="24" fill="#0e2c2a" fill-opacity=".85"/><text x="6" y="17" fill="white" font-size="15" font-family="Arial">'+id+'</text></svg>')
     layers.push({input,left,top},{input:label,left,top})
   }
   const height=Math.ceil(Math.min(16,102-first)/4)*225
   await sharp({create:{width:1600,height,channels:3,background:'#172522'}})
     .composite(layers).jpeg({quality:93}).toFile(out('held-'+first+'.jpg'))
 }
 fs.writeFileSync(out('comparison.json'),JSON.stringify(data,null,1))
 console.log('Compared',data.rows,'playable',data.playable,'idle',data.idleSeconds,'s, drift',data.maxIdleMove)
}
run().catch(e=>{console.error(e);process.exitCode=1})

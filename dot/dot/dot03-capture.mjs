// Reproducible browser audit. Offline app input, untouched canvas output.
// Requires playwright + Chromium for Node (see DOT03.md). No installation,
// build, upload or external request is performed. Can be stopped/resumed.
// node dot/dot03-capture.mjs exports/WestLake-Dot03.html QA03/final --list
// node dot/dot03-capture.mjs exports/WestLake-Dot03.html QA03/final
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {shots} from './dot03-shots.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const [target='exports/WestLake-Dot03.html',dir='QA03/final',...args]=process.argv.slice(2)
const read=s=>JSON.parse(fs.readFileSync(s,'utf8'))
const hash=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const now=()=>new Date().toISOString(),f=n=>path.join(dir,n)
const pick=(k,d='')=>args.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)||d
const selected=pick('groups','ui,atlas,places').split(','),list=args.includes('--list')
const only=pick('only').split(',').filter(Boolean)
const runs=[]
const append=(id,suite,extra={})=>runs.push({group:'ui',id,suite,extra})
append('session','session',{W:'896',H:'560'})
append('touch','controls',{TOUCH:'1',W:'390',H:'844'})
append('pointer','controls',{TOUCH:'0',W:'1280',H:'720'})
append('map','wayfinder',{TOUCH:'1',W:'390',H:'844'})
append('entrance','hud',{LIVE:'1',SIZES:'846x545'})
append('bar','hud',{SIZES:'896x560,1280x720,1024x768,846x545',TRIP:'1'})
append('hand','hud',{TOUCH:'1',SIZES:'390x844,844x390,360x640,320x568',TRIP:'1'})
append('bridges','crossings-browser',{UI:'1',PLAN:'yuhu:398.45:shoulder,yuhu:522.59:shoulder,loop:6469.6:shoulder',W:'960',H:'600'})
append('gallery','crossings-browser',{PLAN:'yuhu:398.45,yuhu:522.59,loop:10679.5',W:'960',H:'600'})
append('destination','arrivals',{PLAN:'ji',W:'390',H:'844',TOUCH:'1',INTERACT:'1',Q:'eco'})
append('boat-land','live-routes',{PLAN:'bridges,su',W:'896',H:'560'})
append('east','live-routes',{PLAN:'lake,bai',W:'390',H:'844',TOUCH:'1'})
append('round','live-routes',{PLAN:'cove,loop,yuhu',W:'836',H:'534'})
const trips=runs.length
function chunks(group,n,c,suite,sizes){
 for(let a=0,i=1;a<n;a+=c,i++){
  const keys=shots.slice(a,Math.min(a+c,n)).map(s=>s.key)
  runs.push({group,id:group+'-'+String(i).padStart(2,'0'),suite,extra:{...sizes,PLAN:keys.join(',')}})
 }
}
chunks('atlas',51,3,'atlas',{Q:'high',RAW:'1',W:'1440',H:'900'})
chunks('places',31,3,'arrivals',{UI:'1',BUTTONS:'1',Q:'high',W:'1152',H:'720'})
const handle=run=>selected.includes(run.group)&&(!only.length||only.includes(run.id))
// Start with a real live session, then locked cameras and map frames.
// Keep order stable in the manifest and each gallery.
const priority=j=>j.id==='session'?0:j.group==='atlas'?1:j.group==='places'?2:3
const todo=runs.filter(handle).sort((u,v)=>priority(u)-priority(v))
assert.ok(todo.length,'No matching checks')
if(list){
 for(const r of todo)console.log(r.id,r.suite,r.extra.PLAN||r.extra.SIZES||'')
 console.log(todo.length,'batches. Full run:',trips,'interactive +',
  runs.filter(r=>r.group==='atlas').length,'locked view +',
  runs.filter(r=>r.group==='places').length,'arrival batches')
 process.exit(0)
}
assert.ok(fs.statSync(target).isFile()&&path.extname(target)==='.html')
assert(!path.resolve(dir).startsWith(path.resolve('src')+path.sep))
const sha=hash(target)
const meta={format:1,file:path.basename(target),sha256:sha,bytes:fs.statSync(target).size,
 source:'file:',network:'disabled',jobs:runs.map(r=>r.id)}
fs.mkdirSync(f('cases'),{recursive:true})
function save(name,data){
 const file=f(name)
 fs.mkdirSync(path.dirname(file),{recursive:true})
 const temp=file+'.'+process.pid+'.part'
 fs.writeFileSync(temp,JSON.stringify(data,null,2)+'\n')
 fs.renameSync(temp,file)
}
if(fs.existsSync(f('build.json')))assert.deepEqual(read(f('build.json')),meta,'New build requires a fresh report folder')
else save('build.json',meta)
const log=(name,extra={})=>{
 const t=now()
 console.log(t,name,JSON.stringify(extra))
 fs.appendFileSync(f('events.jsonl'),JSON.stringify({t,name,...extra})+'\n')
}
const pretty=r=>r.group==='ui'?r.id:r.group+': '+r.extra.PLAN
const active=process.env.XH_RENDER_GATE,seconds=Number(process.env.XH_SLOT_SECONDS||44)
if(active){
 assert.notEqual(process.platform,'win32','Optional flock guard is POSIX-only')
 assert.ok(Number.isFinite(seconds)&&seconds>=15&&seconds<=240)
}
function jpg(file,size){
 const b=fs.readFileSync(file)
 assert.ok(b.length>4000&&b.readUInt16BE(0)===0xffd8&&b.readUInt16BE(b.length-2)===0xffd9,file)
 if(size!==undefined)assert.equal(b.length,size)
 return createHash('sha256').update(b).digest('hex')
}
function report(q,run){
 const where=f(q)
 const file=path.join(where,run.suite==='session'?'session.json':'report.json')
 const v=read(file)
 assert.deepEqual(v.errors,[],run.id)
 if(run.group==='atlas'){
  assert.equal(v.results.length,v.plan.length)
  for(let i=0;i<v.plan.length;i++){
   const key=v.plan[i],frame=v.results[i]
   assert.equal(frame.file,key.replaceAll(':','-')+'.jpg')
   assert.equal(frame.input,key.split(':')[0])
   assert.deepEqual(frame.pixel,[1440,900])
   assert.deepEqual(frame.errors,[]);assert.equal(frame.glErr,0)
   assert.ok(frame.lens.length===8&&frame.lens.every(Number.isFinite))
   jpg(path.join(where,frame.file),frame.bytes)
  }
 }else if(run.suite==='arrivals'){
  assert.equal(v.report.length,v.sample.length)
  for(let j=0;j<v.report.length;j++){
   const a=v.report[j]
   assert.equal(a.id,v.sample[j])
   assert.equal(a.gl,0);assert.deepEqual(a.errors,[])
   assert.equal(a.mode,a.id==='moon'?'boat':'high')
   if(a.id!=='moon'){
    assert.equal(a.pointer,'view')
    assert.equal(a.visit,a.id)
    if(v.actions)assert.equal(a.switched.gl,0)
   }
   jpg(path.join(where,a.id+'.jpg'))
   if(run.extra.BUTTONS==='1'){
    assert.equal(v.buttons,true)
    assert.equal(a.ui,a.id+'-ui.jpg')
    jpg(path.join(where,a.ui))
   }
  }
 }else if(run.suite==='hud')assert.deepEqual(v.hits,[])
 else if(run.suite==='controls')assert.ok(v.off&&v.requests.length===0&&v.stages.length>=5)
 else if(run.suite==='crossings-browser')assert.ok(v.off&&v.report.every(a=>a.walkable&&!a.gl))
 else if(run.suite==='live-routes'){
  assert.ok(v.off&&v.steps.length>=3*v.plan.length)
  assert.deepEqual(v.done,v.plan)
  for(const id of v.plan)assert.ok(v.steps.some(a=>a.id===id&&a.what==='paused'&&!a.playing))
 }
 else if(run.suite==='wayfinder')assert.ok(v.off&&v.checks.length>=4)
 else if(run.suite==='session')assert.ok(v.complete&&v.sha256===sha&&v.last.area==='霁虹桥'&&v.last.gl===0)
 return v
}
function fingerprint(script,job){
 return createHash('sha256').update(JSON.stringify([sha,hash(script),hash('tests/browser.mjs'),job])).digest('hex')
}
function part(job){
 const suite='dot/dot03-'+job.suite+'.mjs'
 const digest=fingerprint(suite,job)
 const key='cases/'+job.id
 const state=key+'/ok.json'
 if(fs.existsSync(f(state))){
  const record=read(f(state))
  assert.equal(record.digest,digest,job.id+' input changed; select a new output root.')
  return record
 }
 const available=[]
 fs.mkdirSync(f(key),{recursive:true})
 const begin=now()
 let n=0
 function execute(r){
  const pending=r.extra.PLAN||''
  const o=key+'/take-'+String(++n).padStart(2,'0')+'-'+Date.now()
  const temp=f(o)
  fs.mkdirSync(temp)
  const env={...process.env,BASE:pathToFileURL(path.resolve(target)).href,OUT:temp}
  for(const k of ['ARGS','BASE_URL','LAYOUT','LIVE','PLAN','Q','W','H','HOLD_MS','TOUCH','INTERACT','SHOTS','TRIP','SIZES','UI','BUTTONS','RAW','PASSAGE','STRICT'])delete env[k]
  Object.assign(env,r.extra)
  const record={at:now(),request:pending,directory:o}
  log('queue',{id:job.id,at:o,plan:pending})
  const code="import fs from 'node:fs'; fs.writeFileSync(process.env.OUT+'/start.txt',new Date().toISOString()); await import('./"+suite+"');"
  const node=[process.execPath,'--input-type=module','-e',code]
  const cmd=active?['flock','-o','-w','480',active,'timeout','-k','3s',seconds+'s',...node]:node
  const fd=fs.openSync(path.join(temp,'output.txt'),'w')
  const ret=spawnSync(cmd[0],cmd.slice(1),{env,cwd:root,stdio:['ignore',fd,fd]})
  fs.closeSync(fd)
  record.end=now();record.exit=ret.status
  const start=path.join(temp,'start.txt')
  if(fs.existsSync(start)){
   record.start=fs.readFileSync(start,'utf8')
   record.elapsed=(Date.parse(record.end)-Date.parse(record.start))*.001
   record.wait=(Date.parse(record.start)-Date.parse(record.at))*.001
  }
  save(o+'/status.json',record)
  log('slot',{id:job.id,...record})
  if(ret.error)throw ret.error
  if(ret.status===124&&(r.group==='atlas'||r.group==='places'||r.suite==='live-routes'||r.suite==='crossings-browser')&&pending.includes(',')){
   // Keep interrupted outputs for diagnosis. Never merge a partial run.
   const keys=pending.split(','),mid=Math.ceil(keys.length/2)
   for(const piece of [keys.slice(0,mid),keys.slice(mid)])execute({...r,extra:{...r.extra,PLAN:piece.join(',')}})
   return
  }
  assert.equal(ret.status,0,'Failed '+pretty(job)+' in '+o)
  assert.ok(fs.readFileSync(path.join(temp,'output.txt'),'utf8').includes('PASS'),'No assertion completion')
  const v=report(o,job)
  if(r.group!=='ui'||r.suite==='live-routes')assert.deepEqual(v.plan||v.sample,pending.split(','))
  available.push(record)
 }
 execute(job)
 assert.equal(sha,hash(target),'Executable changed during validation')
 const result={digest,sha256:sha,job:job.id,begin,end:now(),batches:available}
 save(state,result)
 return result
}
function combine(group){
 const jobs=runs.filter(r=>r.group===group),src=[]
 for(const r of jobs){
  const ok=f('cases/'+r.id+'/ok.json')
  if(!fs.existsSync(ok))return false
  const row=read(ok)
  assert.equal(row.digest,fingerprint('dot/dot03-'+r.suite+'.mjs',r))
  for(const t of row.batches)src.push([r,t.directory])
 }
 const keys=[],results=[],files=[]
 for(const [r,q] of src){
  const v=report(q,r)
  if(group==='ui'){
   results.push({id:r.id,code:r.suite,directory:q,...(v.done?{routes:v.done}:{})})
   continue
  }
  const plan=v.plan||v.sample,frames=v.results||v.report
  for(let j=0;j<plan.length;j++){
   const key=plan[j],a=frames[j],file=a.file||a.id+'.jpg'
   keys.push(key);results.push(a)
   files.push({q,file});if(a.ui)files.push({q,file:a.ui})
  }
 }
 if(group==='ui'){
  assert.equal(new Set(results.map(r=>r.id)).size,trips)
  for(const j of jobs)if(j.suite==='live-routes'){
   const completed=results.filter(r=>r.id===j.id).flatMap(r=>r.routes)
   assert.deepEqual(completed,j.extra.PLAN.split(','))
  }
  save('ui.json',{sha256:sha,results})
 }else{
  assert.deepEqual(keys,shots.slice(0,group==='atlas'?51:31).map(s=>s.key))
  fs.mkdirSync(f(group),{recursive:true})
  for(const a of files)fs.copyFileSync(f(a.q+'/'+a.file),f(group+'/'+a.file))
  save(group+'/report.json',group==='atlas'?{plan:keys,results,errors:[],sha256:sha}:{sample:keys,report:results,actions:false,buttons:jobs.every(j=>j.extra.BUTTONS==='1'),errors:[],sha256:sha})
 }
 log('complete',{group,count:results.length})
 return true
}
const failures=[]
if(!args.includes('--merge')){
 let n=0
 for(const r of todo){
  if(++n>Number(pick('limit','999')))break
  try{part(r)}catch(e){
   log('failed',{id:r.id,reason:e.message.slice(0,190)})
   failures.push(r.id)
   if(!args.includes('--continue'))throw e
  }
 }
}
for(const g of selected)if(!combine(g)&&args.includes('--merge'))failures.push(g+' incomplete')
if(failures.length){console.error('FAILED:',failures.join(', '));process.exitCode=1}
else console.log('PASS selected jobs')


// Run from the editable build after browser and CPU validation. Never uploads.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {shots,districts,season,sky,lens} from './dot03-shots.mjs'
import {notes} from './dot03-notes.mjs'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const root='QA03',final=root+'/final',out='dot/evidence03'
const get=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const save=(p,v)=>{assert(!fs.existsSync(p),'Use an empty destination: '+p);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,v,{flag:'wx'})}
const dump=(p,v)=>save(p,JSON.stringify(v,null,2)+'\n')
const preview=process.argv.includes('--preview-index')
const numbered=i=>String(i+1).padStart(2,'0')
const base=get(root+'/base/report.json'),A=base.results
assert.deepEqual(base.plan,shots.map(s=>s.key))
function guide(arrivals){
 let rows=['# 西湖漫游 · Dot03 逐景查看','','先在可玩版按 **M**，点下列地点。多数地点会从高位看全貌，再按 **V** 近看；三潭印月在船上。','斜体是这版还没解决的地方。地点号也对应《51 组同机位对照》的前 31 组。数字仅为项目平面坐标 X、Z（米），不是经纬度。','','对照帧拍的是原版镜位，不是新版到达机位。想直接看新镜头和界面，请看验收包内 Places 目录。']
 let d=-1
 for(const [i,s] of shots.entries()){
  const [what,how,left]=notes[s.anchor]
  if(!s.site)continue
  if(s.district!==d){d=s.district;rows.push('','## '+districts[d])}
  const b=arrivals?.[i],shot=A[i]
  rows.push('','### '+numbered(i)+'　'+s.title+'　·　'+s.key,'',what,'','**试一试**　'+how,'','*局限：'+left+'*')
  if(b){
   assert.equal(b.id,s.key)
   const hint=b.mode==='boat'?'船上':('高位 · '+b.label.replaceAll('\n',' / '))
   rows.push('','到达：'+hint+'。位置：'+b.point.map(v=>v.toFixed(2)).join('，')+'。同镜位原片：'+shot.file+'。')
  }
 }
 rows.push('','## 另外 20 个观察角度','','这些是同一批场景的时段、季节、镜头或高空测试，不是声称有 51 个地标。','')
 shots.slice(31).forEach((s,j)=>{
  const p=A[j+31]
  rows.push('- '+numbered(j+31)+' **'+s.title+'** · '+[season[p.season],sky[p.sky],lens(p)].join(' / ')+' · '+s.note+'（'+p.file+'）')
 })
 rows.push('','## 全湖远景','',...notes.all.flatMap(m=>[m,'']),'公开展示前请另核原交接包的素材许可；这些变化不代表任何真实世界的开放状态，也不适用于导航。','')
 return rows.join('\n')
}
if(preview){
 save(root+'/SCENES-preview.md','（排版预览，未计入验收）\n'+guide())
 console.log('PREVIEW: editorial copy only');process.exit()
}
const meta=get(final+'/build.json'),P=get(root+'/pairs.json'),V=get(root+'/verify-viewer/report.json')
const C=get(root+'/finalCPU/cpu.json'),H=get(final+'/ui.json')
const T=get(final+'/atlas/report.json'),B=T.results,X=get(final+'/places/report.json')
assert.equal(meta.file,'WestLake-Dot03.html')
const files=Object.fromEntries([meta.file,'WestLake-Dot03-51Views.html','WestLake-Dot03-Walk.mp4'].map(name=>{
 const f='exports/'+name
 return [name,{bytes:fs.statSync(f).size,sha256:hash(f)}]
}))
const sha=files[meta.file].sha256
for(const doc of [meta,H,T,X])assert.equal(doc.sha256,sha)
assert.equal(meta.network,'disabled');assert.equal(meta.jobs.length,41)
for(const id of meta.jobs){
 const v=get(final+'/cases/'+id+'/ok.json')
 assert.equal(v.sha256,sha);assert.equal(v.job,id)
 assert.ok(v.batches.length>0&&v.batches.every(b=>b.exit===0))
}
const list=execFileSync(process.execPath,['dot/dot03-audit.mjs','--list'],{encoding:'utf8'}).trim().split('\n').slice(0,-1)
assert.deepEqual(C.results.map(x=>x.id+' node '+x.command),list)
for(const check of C.results){
 assert.equal(check.status,0);assert.equal(check.sha256,hash(root+'/finalCPU/'+check.id+'.log'))
}
assert.deepEqual(V.errors,[])
assert(V.reports.length>=20)
assert(V.reports.every(v=>!v.outside?.length&&!v.wrong?.length))
assert.equal(P.fixture,false)
assert.equal(P.pairs.length,51);assert.equal(B.length,51);assert.equal(X.report.length,31)
assert.equal(X.buttons,true);assert.deepEqual(X.sample,shots.slice(0,31).map(s=>s.key));assert.deepEqual(T.plan,base.plan)
for(const r of [base,T,X])assert.deepEqual(r.errors,[])
const mapPlaces=X.report.map((r,i)=>{
 assert.equal(r.gl,0);assert.deepEqual(r.errors,[])
 const shot=shots[i];assert.equal(shot.key,r.id)
 assert.equal(r.ui,r.id+'-ui.jpg')
 const file=r.id+'.jpg'
 assert.ok(fs.statSync(final+'/places/'+file).size>4000)
 return {id:r.id,name:shot.title,mode:r.mode,point:r.point,button:r.label,sha256:hash(final+'/places/'+file),ui:r.ui,screenHash:hash(final+'/places/'+r.ui)}
})
const atlas=P.pairs.map((pair,i)=>{
 const a=A[i],b=B[i]
 assert.equal(pair.key,shots[i].key);assert.equal(pair.file,a.file)
 for(const k of ['input','origin','lens','mode','follow','sky','season','pixel','file'])assert.deepEqual(a[k],b[k])
 assert.deepEqual(a.active.toSorted(),b.active.toSorted())
 assert.deepEqual(pair.sha256,[hash(root+'/base/'+a.file),hash(final+'/atlas/'+a.file)])
 for(const x of [a,b]){assert.equal(x.glErr,0);assert.deepEqual(x.errors,[]);assert.deepEqual(x.pixel,[1440,900])}
 return {key:pair.key,file:a.file,sha256:pair.sha256,identical:pair.identical,calls:[a.render.calls,b.render.calls],triangles:[a.render.triangles,b.render.triangles]}
})
function totals(items){return Object.fromEntries(['calls','triangles'].map(k=>[k,[0,1].map(j=>items.reduce((n,row)=>n+row[k][j],0))]))}
const verifySlot=r=>get(final+'/'+r.directory+'/'+(r.id==='session'?'session.json':'report.json'))
const shotsUI=H.results.filter(r=>r.code==='crossings-browser').flatMap(r=>{
 const v=verifySlot(r);assert.deepEqual(v.errors,[])
 return v.report.map(q=>{
  assert(q.walkable&&q.gl===0)
  if(r.id==='bridges'){assert.ok(q.hud?.visible);assert(fs.statSync(final+'/'+r.directory+'/'+q.shotUI).size>4000)}
  return {route:q.id,position:q.station,metres:q.distance,mode:q.mode,hud:q.hud}
 })
})
assert.equal(shotsUI.length,6)
const ids=Array.from(new Set(H.results.map(r=>r.id)))
assert.equal(ids.length,13)
const routes=H.results.flatMap(r=>r.routes||[])
assert.deepEqual(routes.toSorted(),['bai','bridges','cove','lake','loop','su','yuhu'])
const session=H.results.find(r=>r.id==='session')
const raw=verifySlot(session),mp4=get(final+'/'+session.directory+'/stream.json')
assert(raw.complete&&raw.disabledNetwork&&!raw.overrideClock&&!raw.query)
assert.equal(raw.sha256,sha);assert.equal(mp4.original,sha);assert.equal(mp4.sha256,files['WestLake-Dot03-Walk.mp4'].sha256)
assert.equal(raw.frames.length,mp4.frames);assert.equal(+mp4.video.nb_frames,mp4.frames);assert(mp4.maxError<.005)
for(const q of raw.frames)assert.equal(hash(final+'/'+session.directory+'/'+q.file),q.hash)
const record={
 format:1,build:'WestLake Dot03 · Park01',files,
 scope:'Authoring and software-renderer checks. Not a field survey, a GPU benchmark, or proof of AAA quality.',
 environment:{engine:raw.surface,driver:raw.last.renderer,node:C.node,offline:true,mobile:'Chromium touch and viewport simulation, not phone hardware'},
 plan:{mapPlaces,atlas,counts:{label:'Multi-pass triangles / renderer calls; sums per view, not framerates. Dot02 then Dot03.',places31:totals(atlas.slice(0,31)),remaining20:totals(atlas.slice(31)),all51:totals(atlas)},controls:ids,routes,bridgeViews:shotsUI,viewerChecks:V.reports.map(r=>r.id)},
 activity:{...mp4,last:raw.last,inputs:raw.actions.map(a=>a.input),audio:false},
 cpu:{build:C.build,passed:C.results.length,commands:C.results.map(v=>v.id)},
 omissions:['No measurements on the recipient’s Windows GPU or real phone.','No guarantee of clean geometry outside sampled routes / viewpoints.','No live map, survey or licensed-reconstruction assertion.','Guide cameras and detail screenshots do not demonstrate continuous traversal.']
}
save(out+'/SCENES.md',guide(X.report))
dump(out+'/review.json',record)
console.log('PASS',atlas.length,'pairs',mapPlaces.length,'arrivals',routes.length,'routes',C.results.length,'CPU checks',V.reports.length,'viewer states',mp4.frames,'screencast frames')


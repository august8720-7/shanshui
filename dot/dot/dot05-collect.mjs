// Strict publication gate. Collects actual match+play evidence for one exact
// private build and do not claim unsampled geometry/FPS. No external login.
import assert from 'node:assert/strict'
import {readFileSync as read,mkdirSync as mkdir,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {basename,join} from 'node:path'
const [bin,before,after,areasBase,areasFinal,routesBase,routesFinal,desktop,touch,out]=process.argv.slice(2)
assert(out,'USAGE: node collect final.html beforeDir afterDir oldAreaDir finalAreaDir oldRouteDir finalRouteDir desktopDir mobileDir outputDir')
const sha=b=>createHash('sha256').update(b).digest('hex')
const record=p=>JSON.parse(read(join(p,'report.json'),'utf8'))
const all=[before,after,areasBase,areasFinal,routesBase,routesFinal,desktop,touch].map(record)
const [a,b,c,d,e,f,g,h]=all,file=read(bin),id=sha(file)
for(const r of all)assert.deepEqual(r.errors,[],JSON.stringify(r.errors))
assert.equal(b.sha,id);assert.equal(d.build.sha256,id);assert.equal(f.build.sha256,id);assert.equal(g.sha,id);assert.equal(h.sha,id)
assert.equal(a.sha,c.build.sha256);assert.equal(a.sha,e.build.sha256)
for(const k of ['W','H','Q','plan'])assert.deepEqual(a[k],b[k])
assert.equal(a.rows.length,a.plan.length);assert.equal(b.rows.length,b.plan.length)
const take=(dir,o,k='name',x='sha256')=>{
 assert.equal(sha(read(join(dir,o[k]))),o[x],o.id+' captured file changed')
}
const variants=[]
for(const [i,x] of a.rows.entries()){
 const y=b.rows[i]
 for(const k of ['id','scene','season','time','t','mode','pos','type','lens','meters','pixels','active','gl'])
  assert.deepEqual(x[k],y[k],x.id+' '+k+' not paired')
 assert.deepEqual(x.inspection||null,y.inspection||null);assert.deepEqual(x.loadErrors,y.loadErrors);assert.equal(x.gl,0);assert.deepEqual(x.loadErrors,[])
 for(const [dir,v] of [[before,x],[after,y]])take(dir,{id:v.id,name:v.id+'.jpg',sha256:v.sha})
 variants.push({id:x.id,place:y.scene,time:x.time,season:x.season,mode:x.mode,pixels:x.pixels,libraryModelSlots:y.active,sha256:[x.sha,y.sha],calls:[x.stats.calls,y.stats.calls],triangles:[x.stats.triangles,y.stats.triangles]})
}
function stations(left,right,x,y,count,isRoute){
 assert.deepEqual(left.plan,right.plan)
 assert.equal(left.report.length,count)
 assert.equal(right.report.length,count)
 assert.deepEqual(left.report.map(z=>z.id),right.report.map(z=>z.id))
 return right.report.map((row,i)=>{
  const old=left.report[i]
  for(const [state,source] of [[old,x],[row,y]]){
   assert.equal(state.gl,0);assert(state.hit&&state.within&&state.mapMarker)
   assert.equal(state.dpr,1);assert.equal(state.clock,13.5)
   take(source,state)
  }
  for(const k of ['at','mode','px','season','sky','quality','clock','camera','projection','mapMarker'])assert.deepEqual(old[k],row[k],row.id+' '+k)
  const active=z=>JSON.stringify(z.active.map(t=>t.join('/')).sort())
  assert.equal(active(old),active(row),row.id+' media list changed')
  if(isRoute)assert.equal(old.route.shapeHash,row.route.shapeHash,row.id+' route geometry changed')
  return {id:row.id,label:row.address,mode:row.mode,px:row.px,sha256:[old.sha256,row.sha256],
   hud:[old.overlay,row.overlay],tris:[old.triangles,row.triangles],calls:[old.calls,row.calls],...(isRoute?{routeData:row.route}:{})}
 })
}
const landmarks=stations(c,d,areasBase,areasFinal,31,false)
const routes=stations(e,f,routesBase,routesFinal,7,true)
for(const q of [g,h]){
 assert(q.noQuery&&q.checks.length&&q.checks.every(o=>o.passed))
 assert(q.end.gl===0&&q.requests.length===0)
 for(const s of q.shots)take(q.mobile?touch:desktop,{name:s.id+'.jpg',sha256:s.sha,id:s.id})
}
assert(!g.mobile&&h.mobile)
const source={
 build:'WestLake Dot05 · Park01',file:basename(bin),sha256:id,bytes:file.length,comparedTo:a.sha,
 scope:'31 direct landmark arrivals; 7 routes at actual start/pause/scrub checkpoints; '+variants.length+' fixed cinematic views (not extra landmarks). Offline Chromium SwiftShader. No repair coverage outside tested locations.',
 curated:variants,landmarks,routes,
 controls:[g,h].map(q=>({touch:q.mobile,W:q.W,H:q.H,checks:q.checks.map(c=>c.name),shots:q.shots})),
 caveats:['Original artist-authorized local source and model geometry is retained, not a geodetic reconstruction.','No test on the recipient’s Windows GPU or a physical phone. No benchmark-grade FPS measurement.','Lighting and fine foliage are procedural; foliage cards and simplified buildings remain visible in some angles.']
}
mkdir(out,{recursive:true})
write(join(out,'results.json'),JSON.stringify(source,null,2)+'\n')
console.log('PASS',source.sha256,landmarks.length,'landmarks',routes.length,'routes',variants.length,'curated samples',g.checks.length+h.checks.length,'real controls')

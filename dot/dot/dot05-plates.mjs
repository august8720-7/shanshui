// Dot05 visual QA. Runs the editable game's genuine offline HTML; no HTML
// compositing, retouching, imaging service, frozen AI background or fixtures.
// BASE=... OUT=... [PLAN=names] [W=1248 H=780] [Q=high] node QA05/plates.mjs
import {start} from '../tests/browser.mjs'
import {createHash} from 'node:crypto'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const P={
 collar:['yuhu','shoulder','afternoon','autumn',31.54],
 crossing:['yuhu','shoulder','afternoon','autumn',524.05],
 lanes:['su','high','afternoon','autumn'],
 rocks:['ping','eye','afternoon','autumn'],
 rings:['moon','boat','afternoon','autumn'],
 shade:['hu','high','afternoon','autumn'],
 plume:['bao','high','afternoon','autumn'],
 evening:['ji','eye','sunset','autumn'],
 fish:['fish','eye','day','summer'],
 lotus:['lotus','eye','day','spring'],
 freeze:['duan','eye','day','winter'],
 lamps:['bai','eye','night','autumn'],
 mist:['west','eye','afternoon','spring'],
 skyline:['wushan','high','afternoon','autumn'],
 chime:['bell','eye','afternoon','autumn',null,[177.94,1519.48,11.080000000000002,31.96544192524486,-14.178891170050795,53,'afternoon',13.5]],
 steps:['peaks','eye','afternoon','autumn',null,[-2294.47,-543.9499999999999,8.720395833333319,-80.21759296819256,-15.69004014738526,47,'afternoon',13.5]]
}
const plan=process.env.PLAN?.split(',')||Object.keys(P)
const W=+(process.env.W||1248),H=+(process.env.H||780),Q=process.env.Q||'high'
const group=+(process.env.BATCH||2)
const out=process.env.OUT
assert(out&&plan.every(p=>P[p])&&W>0&&H>0)
const abs=resolve(process.env.BASE||'QA05/Dot05-A2.html'),url=pathToFileURL(abs)
const flags=new URLSearchParams(process.env.VIEW||'')
const sha=createHash('sha256').update(await fs.readFile(abs)).digest('hex')
await fs.mkdir(out,{recursive:true})
let current='',browser,page
const rows=[],errors=[],leases=[]
async function save(){
 await fs.writeFile(out+'/report.json',JSON.stringify({sha,W,H,Q,driver:'Chromium SwiftShader through real WebGL2',device:'desktop; DPR 1',offline:true,flags:[...flags],plan,current,errors,leases,rows},null,2)+'\n')
}
async function lease(label,action){
 const start=Date.now()
 const lock=spawn('flock',['-x','-w','660','/tmp/huangshan-v14-render.lock','bash','-c','echo START; read -r _ || :'],{stdio:['pipe','pipe','pipe']})
 await Promise.race([once(lock.stdout,'data'),once(lock,'exit').then(([code])=>{throw Error('Lock timeout '+code)})])
 const at=Date.now(),meta={label,waitMs:at-start};leases.push(meta)
 console.log('LOCK',label,Date.now()-start)
 let t
 try{
  return await Promise.race([action(),new Promise((_,fail)=>{t=setTimeout(()=>fail(Error('Short render batch took more than 43s')),43000)})])
 }catch(ex){
  errors.push(String(ex));await browser?.close().catch(()=>{});browser=null;throw ex
 }finally{clearTimeout(t);meta.usedMs=Date.now()-at;lock.stdin.end();if(lock.exitCode==null)await once(lock,'exit');await save()}
}
const fmt=n=>+n.toFixed(6)
try{
 await lease('start',async()=>{
  ;({browser,page}=await start(W,H,{deviceScaleFactor:1}))
  await page.context().setOffline(true)
  page.on('pageerror',e=>errors.push([current,e.message]))
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push([current,'network:'+r.url().slice(0,128)])})
  page.on('console',m=>{if(m.type()==='error')errors.push([current,m.text().slice(0,730)])})
  url.search=new URLSearchParams({studio:'1',view:'gate',camera:'25d',time:'afternoon',season:'autumn',quality:Q,...Object.fromEntries(flags)})
  await page.goto(url.href,{waitUntil:'load',timeout:32500})
  await page.waitForSelector('body[data-ready=true]',{timeout:32500})
  assert.deepEqual(errors,[])
 })
 for(let j=0;j<plan.length;j+=group){
  const pack=plan.slice(j,j+group)
  await lease(pack.join(','),async()=>{
   for(const id of pack){
    current=id
    const model=P[id]
    const details=await page.evaluate(async ([scene,lens,sky,season,metres,fit])=>{
     const g=dev,{R,ex,ui,refined,groves}=g
     ex.stopRoute();g.triggerFrame=false
     if(metres!=null){
      ex.startStroll(scene)
      ex.route.playing=false
      if(lens==='shoulder'){
       if(!ex.inFollow&&!ex.third)ex.setFollow(true)
       if(ex.inFollow)ex.toggleView()
      }
      if(lens==='high'&&!ex.inFollow)ex.setFollow(true)
      ex.seek(metres)
     }else{
      if(lens==='high'){
       if(!ex.goto(scene))throw Error('Unknown place '+scene)
       ex.setFollow(true);ui.go(scene)
      }
      else {if(!ex.goto(scene))throw Error('Unknown place '+scene);
       if(lens==='eye'){if(ex.inFollow)ex.setFollow(false);ex.third=false;ex.walkLens='eye'}
      }
     }
     ui.sky(sky);ui.season(season,true)
     if(ex.route)ex.route.playing=false
     ex.speed=0;ex.gait=0;ex.step=0
     g.triggerFrame=false;g.time=13.5;ex.updateCamera(0);g.frame(0,true)
     await refined.settle()
     g.triggerFrame=false;g.time=13.5;R.setMotion(false);g.frame(0,true)
     if(fit)g.view(...fit)
     const c=ex.displayCamera
     if(lens==='boat'){c.position.y=1.968;c.updateMatrixWorld();g.paint(ex.mode,true)}
     const gl=R.gl.getContext(),fmt=n=>+n.toFixed(6)
     const lensRecord={p:c.position.toArray().map(fmt),q:c.quaternion.toArray().map(fmt),m:c.projectionMatrix.toArray().map(fmt)}
     const info={scene,season:R.season,time:R.time,t:g.time,mode:R.canvas.dataset.lens,
      pos:[ex.p.x,ex.p.z].map(fmt),type:c.type,lens:lensRecord,meters:ex.route?.d??null,pixels:[R.canvas.width,R.canvas.height],
      inspection:fit||null,loadErrors:refined.errors,gl:gl.getError(),stats:{...R.gl.info.render},
      active:[...refined.entries.values()].filter(e=>e.active).map(e=>e.id+'/'+e.active.level+'/'+e.active.sha256).sort(),
      trees:groves.root.children.reduce((n,e)=>n+(e.visible?e.count:0),0),
      breeze:R.breeze?.summary||null}
     return {raw:R.canvas.toDataURL('image/jpeg',.955).split(',')[1],...info}
    },model)
    const {raw,...meta}=details,fb=Buffer.from(raw,'base64')
    assert.equal(meta.gl,0);assert.deepEqual(meta.loadErrors,[]);assert.deepEqual(errors,[])
    assert.equal(meta.mode,model[1],id+' lens');assert.equal(meta.scene,model[0]);assert.equal(meta.season,model[3]);assert.equal(meta.time,model[2]);assert.equal(meta.t,13.5)
    assert.deepEqual(meta.pixels,[W,H]);assert(fb.length>5000,id+' black frame')
    await fs.writeFile(out+'/'+id+'.jpg',fb)
    rows.push({id,...meta,bytes:fb.length,sha:createHash('sha256').update(fb).digest('hex')})
    if(process.env.HUD?.split(',').includes(id)) await page.screenshot({path:out+'/'+id+'-hud.jpg',quality:94})
    console.log('VIEW',id,meta.mode,meta.stats.triangles,fb.length)
    await save()
   }
  })
 }
 assert.deepEqual(rows.map(x=>x.id),plan)
 assert.deepEqual(errors,[])
} finally {await browser?.close();await save()}

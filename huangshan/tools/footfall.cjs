// Read actual boot vertices after a normal world draw. Keep steps, deck
// edges and unsupported samples in the report, without projecting feet to water.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const file=n=>path.join(dir,n)
const report={errors:[],samples:[]}
const save=()=>fs.writeFileSync(file('feet.json'),JSON.stringify(report,null,1))
async function sample(){
  const T=await import('three')
  const {shoeLevel}=await import('/src/dot03-landings.js')
  const {w,people,night}=dev,probe=new T.Vector3()
  const previous=new Map(),styles=new Set(),identities=new Map()
  const worst=[],touches=[],lifts=[]
  let moving=0,resting=0,changed=0,discarded=0,peak=0,last=-1,frames=0,intersections=0
  const start=performance.now()
  while(frames<300&&performance.now()-start<15500){
    await new Promise(r=>requestAnimationFrame(r))
    const t=night.people.drawnAt
    if(!Number.isFinite(t)||t===last)continue
    frames++;last=t
    for(const row of people.occupied){
      const h=people.pool[row.slot],person=h.root
      const id=row.neighbor?.nid??'street-'+row.r.id
      const style=person.userData.look
      if(!Number.isInteger(style))throw Error('missing wardrobe')
      if(identities.has(id)&&identities.get(id)!==style)changed++
      identities.set(id,style);styles.add(style)
      const old=previous.get(id),p=person.position
      if(old&&t-old.t<.08&&t>old.t)peak=Math.max(peak,Math.hypot(p.x-old.x,p.z-old.z)/(t-old.t))
      previous.set(id,{x:p.x,z:p.z,t})
      if(frames%4!==1)continue
      const heights=[]
      for(const {shoe} of h.legs){
        const mesh=shoe.children[0],a=mesh.geometry.attributes.position
        let g=Infinity
        for(let i=0;i<a.count;i+=2){
          if(a.getY(i)>-.03)continue
          probe.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld)
          const {x,y,z}=probe,ground=shoeLevel(w,x,z,w.floor(x,z))
          if(Math.abs(ground-row.floor)>.268){discarded++;continue}
          g=Math.min(g,y-ground)
        }
        heights.push(g)
      }
      if(!heights.every(Number.isFinite))continue
      const low=Math.min(...heights),high=Math.max(...heights)
      if(row.speed>.26)moving++;else resting++
      touches.push(low);lifts.push(high)
      if(Math.abs(low)>.035){
        worst.push({id,t,heights,speed:row.speed,x:p.x,z:p.z})
        if(low<-.035)intersections++
      }
    }
  }
  const summary=a=>{
    a.sort((x,y)=>x-y)
    return {min:a[0],median:a[a.length>>1],p95:a[Math.floor(a.length*.95)],max:a.at(-1)}
  }
  return {frames,styles:[...styles],identities:identities.size,changed,discarded,peak,moving,resting,
    touches:summary(touches),lifts:summary(lifts),exceptions:worst.length,intersections,
    worst:worst.sort((a,b)=>Math.abs(Math.min(...b.heights))-Math.abs(Math.min(...a.heights))).slice(0,15)}
}
async function run(){
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport:{width:1600,height:900}})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-500))})
  try{
    await p.goto('http://127.0.0.1:8124/?suite=1')
    await p.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:78000})
    for(const [name,season] of [['su','autumn'],['wuzhuang','summer'],['chang','winter'],['lang','spring']]){
      await p.click('#time-switch')
      await p.click('[data-season="'+season+'"]',{timeout:5500})
      await p.keyboard.press('m')
      await p.click('#list [data-place="'+name+'"]')
      await p.waitForTimeout(1430)
      assert.equal(await p.evaluate(()=>dev.R.season),season)
      const rec=await p.evaluate(sample)
      report.samples.push({name,season,...rec});save()
      console.log(name,season,rec.frames,rec.changed,rec.peak,rec.touches,rec.moving,rec.resting,rec.exceptions)
      await p.keyboard.press('v')
      await p.selectOption('#lake-vista select',name)
      await p.keyboard.press('u');await p.waitForTimeout(1520)
      await p.screenshot({path:file(name+'.jpg'),type:'jpeg',quality:96})
      await p.keyboard.press('Escape');await p.waitForTimeout(630)
    }
    assert.deepEqual(report.errors,[])
    for(const v of report.samples){
      assert.equal(v.changed,0)
      assert(v.frames===300&&v.identities>0)
      assert(v.touches.p95<.04&&v.touches.min>-.08,'abnormal foot contact in '+v.name)
    }
    report.pass=true
  }finally{save();await b.close()}
}
run().catch(e=>{console.error(e,report.errors);process.exitCode=1})

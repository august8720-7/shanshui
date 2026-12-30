// Inspect each background boat against the real lake mask. This does not
// certify the safety of a real vessel or add a navigable channel.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const root=path.join(__dirname,'../.build',tag)
fs.mkdirSync(root,{recursive:true})
const data={errors:[]}
const save=()=>fs.writeFileSync(path.join(root,'traffic.json'),JSON.stringify(data,null,1))
async function run(){
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport:{width:1600,height:900}})
  p.on('pageerror',e=>data.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(-360))})
  p.on('response',r=>{if(r.status()>=400)data.errors.push(r.url())})
  try{
    await p.goto('http://127.0.0.1:8124/?suite=1')
    await p.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:65000})
    const controls=await p.evaluate(async()=>{
      const {channel,sample}=await import('/desktop/traffic.js')
      const {w,fleet}=dev
      const vessels=fleet.ships.map(p=>({p,c:channel(w,p),at:{},maxSpeed:0,maxTurn:0,foot:0}))
      const n=vessels.length,issues=[],dt=.25
      const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
      const pairs=[]
      for(let i=0;i<n;i++)for(let j=0;j<i;j++){
        const a=vessels[i].p,b=vessels[j].p
        if(gap(a,b)<a.ampl+b.ampl+32)pairs.push({i,j,min:Infinity})
      }
      for(let frame=0;frame<=2880;frame++){
        const t=frame*dt
        for(const [index,v] of vessels.entries()){
          const {p,c,at}=v
          const x=at.x,z=at.z,angle=at.heading
          sample(p,c,t,at)
          if(!Number.isFinite(at.x+at.z+at.speed+at.heading)||!w.navigable(at.x,at.z,c.margin)){
            if(!v.foot)issues.push({index,t,x:at.x,z:at.z,reason:'margin'})
            v.foot++
          }
          if(frame){
            v.maxSpeed=Math.max(v.maxSpeed,Math.hypot(at.x-x,at.z-z)/dt)
            const delta=at.heading-angle
            v.maxTurn=Math.max(v.maxTurn,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/dt)
          }
        }
        for(const pair of pairs){
          const d=gap(vessels[pair.i].at,vessels[pair.j].at)
          if(d<pair.min){pair.min=d;pair.t=t}
        }
      }
      const lanes=vessels.map(({p,c,foot,maxSpeed,maxTurn},index)=>({index,x:p.x,z:p.z,big:p.big,margin:c.margin,span:p.span,
        radius:c.radius,active:c.active!==false,foot,maxSpeed,maxTurn}))
      return {step:dt,seconds:720,checks:vessels.length*2881,issues,lanes,pairs}
    })
    data.model=controls;save()
    const {lanes,issues,pairs}=controls
    console.log('boats',lanes.length,'loops',lanes.filter(o=>o.radius>0).length,'tests',controls.checks,'errors',issues)
    console.log('closest',pairs.sort((a,b)=>a.min-b.min).slice(0,5))
    console.log('max',Math.max(...lanes.map(x=>x.maxSpeed)),Math.max(...lanes.map(x=>x.maxTurn)))
    assert(lanes.length>20&&lanes.every(o=>o.active&&o.maxSpeed>0&&o.maxSpeed<1.65&&o.maxTurn<1.8))
    assert(lanes.every(o=>o.span),'routes without a free corridor '+JSON.stringify(lanes.filter(o=>!o.span)))
    for(const {i,j,min} of pairs)assert(min>lanes[i].margin+lanes[j].margin,'close pass '+i+' / '+j)
    assert.deepEqual(issues,[])
    await p.keyboard.press('m')
    await p.click('#list [data-place="baybridge"]')
    await p.waitForTimeout(1350);await p.keyboard.press('v')
    await p.selectOption('#lake-vista select','yuhu')
    await p.keyboard.press('u');await p.waitForTimeout(1750)
    data.motion=await p.evaluate(async()=>{
      const {fleet,R}=dev
      const {Vector3}=await import('three')
      const oars=R.water.material.uniforms.xhOars.value
      let count=0,drift=0,peak=0,last=dev.time,blades=0,error=0
      for(let i=0;i<240;i++){
        await new Promise(r=>requestAnimationFrame(r))
        const dt=dev.time-last
        if(dt<=0)continue
        for(const p of fleet.ships){
          if(!p.root.visible)continue
          const {motion:m,root:b}=p
          if(!m)throw Error('visible excursion boat lacks pose')
          count++
          drift=Math.max(drift,Math.hypot(m.x-b.position.x,m.z-b.position.z))
          peak=Math.max(peak,m.speed)
        }
        for(let j=0;j<R.uniforms.wakeCount.value;j++){
          const q=R.currents.hulls[j],marker=oars[j]
          const ship=fleet.ships.find(s=>s.root.visible&&Math.hypot(s.root.position.x-q.x,s.root.position.z-q.y)<.001)
          if(!ship||ship.big||!ship.rig||marker.z<=.005)continue
          const paddle=ship.paddle,geometry=paddle.getObjectByName('beam').geometry,at=geometry.attributes.position
          let nearest=Infinity
          const a=new Vector3(),b=new Vector3()
          // Intersect the real shaft triangles with the water, independently
          // of their reference centreline, and compare the visible surface.
          for(let i=0;i<geometry.index.count;i+=3)for(let n=0;n<3;n++){
            a.fromBufferAttribute(at,geometry.index.getX(i+n)).applyMatrix4(paddle.matrixWorld)
            b.fromBufferAttribute(at,geometry.index.getX(i+(n+1)%3)).applyMatrix4(paddle.matrixWorld)
            if(a.y*b.y>0||a.y===b.y)continue
            a.lerp(b,a.y/(a.y-b.y))
            nearest=Math.min(nearest,Math.hypot(marker.x-a.x,marker.y-a.z))
          }
          if(!Number.isFinite(nearest))throw Error('no water / blade intersection')
          error=Math.max(error,nearest);blades++
        }
        last=dev.time
      }
      return {count,drift,peak,blades,error}
    })
    assert(data.motion.count>0&&data.motion.drift<.001&&data.motion.peak>0)
    assert(data.motion.blades>50&&data.motion.error<.18,JSON.stringify(data.motion))
    await p.screenshot({path:path.join(root,'harbour.jpg'),type:'jpeg',quality:92})
    assert.deepEqual(data.errors,[]);data.pass=true
  }finally{save();await b.close()}
}
run().catch(e=>{console.error(e.message,data.errors);process.exitCode=1})

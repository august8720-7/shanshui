// Real map clicks. Time the first main framebuffer submission after each
// click, the next animation callback, and a settle check separately. None
// of these clocks claim a measured presentation time at the physical LCD.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const root=path.join(__dirname,'../.build',tag)
const report={size:[viewport.width,viewport.height],errors:[],places:[]}
fs.mkdirSync(root,{recursive:true})
const write=()=>fs.writeFileSync(path.join(root,'changes.json'),JSON.stringify(report,null,2))
async function validateRoutes(p){
  const result=await p.evaluate(async()=>{
    const {localRoutes}=await import('/desktop/stroll.js')
    const {onLine,rng}=await import('/src/math.js')
    const routes=dev.people.routes,random=rng(463910)
    const edge=[{path:[],center:0,range:0,offset:0},{...routes[0],center:-1000,range:2},routes[1]]
    const test=localRoutes(edge,{x:0,z:0},83)
    if(test.includes(edge[0])||!test.includes(edge[1]))throw Error('游人路线边界错误')
    let examined=0,candidates=0,near=0
    const trials=2400
    for(let n=0;n<trials;n++){
      const route=routes[n%routes.length],time=n*.72135
      const t=route.center+route.range*Math.sin(time/route.period+route.t)
      const q=onLine(route.path,t,route.offset)
      const position={x:q.x+random(-95,95),z:q.z+random(-95,95)}
      const selected=new Set(localRoutes(routes,position,83))
      candidates+=selected.size
      for(const r of routes){
        const d=r.center+r.range*Math.sin(time/r.period+r.t)
        const w=onLine(r.path,d,r.offset)
        examined++
        if((w.x-position.x)**2+(w.z-position.z)**2>83**2)continue
        near++
        if(!selected.has(r))throw Error('遗漏游人 '+r.id+' '+n)
      }
    }
    return {routes:routes.length,trials,examined,candidates,near}
  })
  assert(result.near>0&&result.candidates<result.examined)
  return result
}

function probe(h){
  const r=h?__hs.renderer:dev.R.gl,draw=r.render
  const ms=t=>Math.round(t*10)/10
  let active
  const rows=window.switchProbe=[]
  window.addEventListener('click',e=>{
    const place=e.target.closest(h?'[data-point]':'[data-place]')
    if(!place)return
    const t=performance.now()
    const row={name:h?place.dataset.point:place.dataset.place,programs:r.info.programs.length,
      t,last:t,frames:0,maxGap:0,over50:0}
    active=row;rows.push(row)
  },true)
  r.render=function(scene,camera,...args){
    const main=!this.getRenderTarget()
    const value=draw.call(this,scene,camera,...args)
    if(!active||!main)return value
    const row=active,now=performance.now()
    const gap=now-row.last
    if(gap<.5)return value
    row.last=now;row.maxGap=ms(Math.max(gap,row.maxGap))
    if(gap>50)row.over50++
    if(!row.frames++){
      row.first=ms(now-row.t)
      requestAnimationFrame(()=>{row.next=ms(performance.now()-row.t)})
    }
    return value
  }
  window.closeProbe=async()=>{
    const row=active
    // Inspect the active destination. Never issue an extra render or
    // request an otherwise out-of-range asset just to populate the counter.
    await new Promise(r=>requestAnimationFrame(r))
    if(!h)await dev.refined.settle()
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    row.settle=ms(performance.now()-row.t)
    row.destination=h?decodeURIComponent(location.hash):document.querySelector('#area').innerText
    row.position=h?__hs.network.person.position.toArray():[dev.ex.p.x,dev.ex.p.z]
    await new Promise(r=>setTimeout(r,1250))
    active=null
    row.newPrograms=r.info.programs.length-row.programs
    row.duration=ms(performance.now()-row.t)
    delete row.t;delete row.last
    return row
  }
}

async function run(){
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  try{
    for(const site of process.argv.includes('--lake')?['lake']:['mountain','lake']){
      const h=site==='mountain'
      const p=await b.newPage({viewport})
      p.on('pageerror',e=>report.errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
      p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-500))})
      await p.goto(h?'http://127.0.0.1:8125/huangshan/?dev=1':'http://127.0.0.1:8124/?suite=1')
      await p.waitForFunction(h=>h?window.__hs&&document.documentElement.dataset.details==='ready':
        window.dev&&document.body.dataset.ready==='true',h,{timeout:90000})
      await p.waitForTimeout(1300)
      await p.evaluate(probe,h)
      const points=h?['迎客松','光明顶','西海大峡谷','排云型旅','光明顶','西海大峡谷','迎客松']:
        ['lang','baybridge','chang','ping','lang','chang']
      for(const name of points){
        if(h){
          await p.click('#hsNearby');await p.fill('#hsSearch',name)
          await p.click('#hsNearRows [data-point="'+name+'"]')
        }else{
          await p.keyboard.press('m')
          await p.click('#list [data-place="'+name+'"]')
        }
        const row=await p.evaluate(()=>window.closeProbe())
        console.log(site,name,row.first,row.next,row.settle,row.maxGap,row.newPrograms)
        report.places.push({site,...row});write()
        assert.equal(row.name,name)
        assert(row.frames>1&&row.next>=row.first&&row.settle>=row.first)
        assert.deepEqual(report.errors,[])
      }
      if(!h){
        report.people=await validateRoutes(p)
        assert.deepEqual(await p.evaluate(()=>dev.refined.errors),[])
      }
      await p.close()
    }
    report.pass=true
  }finally{write();await b.close()}
}
run().catch(e=>{console.error(e,report.errors);process.exitCode=1})

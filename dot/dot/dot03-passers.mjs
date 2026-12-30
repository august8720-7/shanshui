// Same body time, same view, identical draw calls: only directional
// pedestrian shading changes. The two JPEGs are direct canvas outputs.
import {start} from '../tests/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {BASE,OUT='QA03/passer-tests',W='1112',H='695'}=process.env
if(!BASE?.startsWith('file:'))throw new Error('Pass BASE=file:///…/WestLake-Dot03.html')
const {page,browser}=await start(+W,+H)
const report={network:[],errors:[],pairs:[]}
mkdirSync(OUT,{recursive:true})
page.on('pageerror',e=>report.errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())})
page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(0,440))})
try{
 await page.context().setOffline(true)
 await page.goto(BASE+'?view=gate&quality=high&clean=1&studio=1&camera=25d&time=day&season=summer')
 await page.waitForSelector('body[data-ready=true]')
 for(const id of (process.env.PLAN||'portrait,duan').split(',')){
  const result=await page.evaluate(async id=>{
   const {R,ex,refined,people,ui}=dev
   if(ex.inFollow)ex.setFollow(false)
   if(id==='portrait'){
    const t=ex.trips.yuhu,q=(t.rawAt||t.at)(243)
    ex.goPoint(q.x,q.z,'walk',0)
   }else if(!ex.goto(id))throw Error('Unknown test place')
   ex.follow.releaseEntry();ex.follow.north()
   ex.follow.span=id==='portrait'?20:31;ex.setFollow(true)
   ui.sky(id==='portrait'?'day':'afternoon')
   ex.updateCamera(0);await refined.settle()
   const frames=[]
   for(const enabled of [false,true]){
    R.crowd.enabled=enabled
    dev.time=13.5;dev.frame(0,true)
    const gl=R.gl.getContext()
    const data=R.canvas.toDataURL('image/jpeg',.96)
    const p=gl.readPixels?R.gl.info.render:{}
    frames.push({enabled,count:R.crowd.bounds.w,actors:people.occupied.map(e=>e.r.id),busy:R.crowd.busy,
     calls:p.calls,triangles:p.triangles,pose:ex.displayCamera.matrixWorld.toArray(),data,gl:gl.getError()})
   }
   return frames
  },id)
  for(const f of result){
   writeFileSync(OUT+'/'+id+(f.enabled?'-cast':'-off')+'.jpg',Buffer.from(f.data.split(',')[1],'base64'))
   delete f.data
   assert.equal(f.gl,0)
  }
  const [a,b]=result
  assert.equal(a.count,0);assert.ok(b.count>0)
  assert.deepEqual(a.pose,b.pose);assert.deepEqual(a.actors,b.actors)
  assert.equal(a.calls,b.calls);assert.equal(a.triangles,b.triangles)
  report.pairs.push({id,results:result})
  console.log(id,a.actors.length,b.count,'calls',a.calls,'triangles',a.triangles)
 }
 assert.deepEqual(report.network,[]);assert.deepEqual(report.errors,[])
 console.log('PASS',report.pairs.length,'same-pose actor shading pairs')
}finally{
 writeFileSync(OUT+'/report.json',JSON.stringify(report,null,2))
 await browser.close()
}


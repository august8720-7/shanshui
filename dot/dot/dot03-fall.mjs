// Two ablation pairs for the ground material and the autumn leaf module.
// This switches independent layers. No regraded frames and no new camera.
import {start} from '../tests/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {BASE,OUT='QA03/heath',W='1120',H='700'}=process.env
assert.ok(BASE?.startsWith('file:'))
const {page,browser}=await start(+W,+H)
const report={network:[],errors:[],pairs:[]}
mkdirSync(OUT,{recursive:true})
page.on('pageerror',e=>report.errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())})
page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(0,1100))})
try{
 await page.context().setOffline(true)
 await page.goto(BASE+'?view=wuzhuang&quality=high&clean=1&studio=1&time=afternoon')
 await page.waitForSelector('body[data-ready=true]')
 for(const key of (process.env.PLAN||'lawn,leaves').split(',')){
  const shots=await page.evaluate(async k=>{
   const {R,ex,refined,ui,leaves}=dev
   if(ex.inFollow)ex.setFollow(false)
   if(k==='lawn'){
    const f=ex.trips.yuhu
    const q=(f.rawAt||f.at)(55)
    ex.goPoint(q.x,q.z,'walk',0)
    ex.follow.projection='ortho'
    ex.follow.releaseEntry()
    ex.follow.north()
    ex.follow.span=20
    ex.setFollow(true)
    ui.season('summer',true)
   }else{
    // This is the existing Su Causeway turf edge seen from the
    // first-person walking lens. The old gate-facing trial was between
    // two trees, behind the active clump, so it stays as a negative view.
    ex.goto('su')
    ex.third=false;ex.bodyDir=ex.yaw=2.51
    ex.pitch=-.892;ex.fov=63
    ui.season('autumn',true)
   }
   ex.updateCamera(0)
   await refined.settle()
   const frames=[]
   for(const enabled of [false,true]){
    R.uniforms.xhGrain.value=k==='lawn'?Number(enabled):1
    leaves.enabled=k==='lawn'||enabled
    dev.time=13.5;dev.frame(0,true)
    const gl=R.gl.getContext(),p=R.gl.info.render
    const data=R.canvas.toDataURL('image/jpeg',.965)
    const n=leaves.root.visible?leaves.active.length:0
    frames.push({enabled,drawn:n,species:leaves.prototypes.map(o=>o.visible?o.count:0),
     near:leaves.active.filter(v=>Math.hypot(v.x-ex.p.x,v.z-ex.p.z)<3).map(({x,y,z,kind,path})=>({x,y,z,kind,path})),calls:p.calls,triangles:p.triangles,lens:ex.displayCamera.matrixWorld.toArray(),gl:gl.getError(),data})
   }
   return frames
  },key)
  for(const e of shots){
   const data=Buffer.from(e.data.split(',')[1],'base64')
   writeFileSync(OUT+'/'+key+(e.enabled?'-on':'-off')+'.jpg',data)
   e.checksum=createHash('sha256').update(data).digest('hex')
   delete e.data
  }
  report.pairs.push({key,shots})
  const [a,b]=shots
  assert.equal(a.gl,0);assert.equal(b.gl,0)
  assert.deepEqual(a.lens,b.lens);assert.notEqual(a.checksum,b.checksum)
  if(key==='lawn'){assert.equal(a.calls,b.calls);assert.equal(a.triangles,b.triangles)}
  else{assert(a.drawn===0&&b.drawn>0);assert(b.calls>a.calls)}
  console.log(key,b.drawn,'calls',b.calls-a.calls,'triangles',b.triangles-a.triangles)
 }
 assert.deepEqual(report.network,[]);assert.deepEqual(report.errors,[])
 console.log('PASS',report.pairs.length,'ground pairs')
}finally{
 writeFileSync(OUT+'/report.json',JSON.stringify(report,null,2))
 await browser.close()
}

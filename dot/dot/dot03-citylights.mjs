// Browser verification of the real scene's far-night light field.
// Save unmodified canvas JPEG pairs and verify equal poses/draw counts.
import {start} from '../tests/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {BASE,OUT='QA03/windows',W='1104',H='690'}=process.env
assert.ok(BASE?.startsWith('file:'))
const {page,browser}=await start(+W,+H)
const report={network:[],errors:[],pairs:[]}
mkdirSync(OUT,{recursive:true})
page.on('pageerror',e=>report.errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())})
page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(0,1100))})
try{
 await page.context().setOffline(true)
 await page.goto(BASE+'?view=wuzhuang&quality=high&clean=1&studio=1&time=day')
 await page.waitForSelector('body[data-ready=true]')
 for(const id of (process.env.PLAN||'whole,lower').split(',')){
  const shots=await page.evaluate(async key=>{
   const {R,ex,refined,ui}=dev
   if(ex.inFollow)ex.setFollow(false)
   ex.viewAir();ui.sky('night')
   if(key==='lower'){
    ex.zoom(-900)
    ex.pivot={x:1135,z:-335}
   }
   ex.updateCamera(0)
   await refined.settle()
   const frames=[]
   for(const enabled of [false,true]){
    R.nightCity.enabled=enabled
    dev.time=13.5;dev.frame(0,true)
    const gl=R.gl.getContext(),p=R.gl.info.render
    const data=R.canvas.toDataURL('image/jpeg',.96)
    const lit=R.nightCity.strength.value
    frames.push({enabled,lit,meta:R.nightCity.stats,width:R.nightCity.handle?.image?.width,
     units:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),calls:p.calls,triangles:p.triangles,
     pose:ex.displayCamera.matrixWorld.toArray(),gl:gl.getError(),data})
   }
   return frames
  },id)
  for(const e of shots){
   const data=Buffer.from(e.data.split(',')[1],'base64')
   writeFileSync(OUT+'/'+id+(e.enabled?'-lit':'-base')+'.jpg',data)
   e.checksum=createHash('sha256').update(data).digest('hex')
   delete e.data
  }
  report.pairs.push({id,shots})
  const [a,b]=shots
  assert.ok(a.lit===0&&b.lit===1)
  assert.ok(b.meta.arteries>1000&&b.meta.walks>115&&b.meta.fronts>10000)
  assert.equal(a.gl,0);assert.equal(b.gl,0)
  assert.deepEqual(a.pose,b.pose);assert.notEqual(a.checksum,b.checksum)
  assert.equal(a.calls,b.calls);assert.equal(a.triangles,b.triangles)
  console.log(id,b.width,b.meta.fronts,'calls',a.calls,'triangles',a.triangles)
 }
 assert.deepEqual(report.network,[]);assert.deepEqual(report.errors,[])
 console.log('PASS',report.pairs.length,'aerial lighting pairs')
}finally{
 writeFileSync(OUT+'/report.json',JSON.stringify(report,null,2))
 await browser.close()
}

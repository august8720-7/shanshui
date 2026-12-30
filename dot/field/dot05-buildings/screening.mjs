// Run from project root after node dot.mjs dev 3419.
// Local dev endpoint only, no deployment or external traffic.
// PLAN=bell,peaks OUT=../tests-t0 node field/dot05-buildings/screening.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {start} from '../../tests/browser.mjs'

export const poses=Object.freeze({
 'gate-eye':['wuzhuang',-3.52,8.65,2.04,0,0,4.32,52,'eye'],
 'gate-roof':['wuzhuang',-6.24,-12.4,12.58,0,0,4.72,46,'overview'],
 'court-eye':['court',-1.4,7.97,1.73,0,0,3.14,55,'eye'],
 'hu-path':['hu',17.65,21.9,3.14,16.58,26.12,.069,47,'path-edge detail'],
 'ji':['ji',5.68,11.74,3.15,0,0,4.12,49,'boat preview'],
 'moon':['moon',5.24,5.19,1.7,0,0,1.45,46,'boat preview'],
 // [entry, camera dx,dz,height above walked surface, focus dx,dz,y above
 // ground,FOV, lens type]. Coordinates relative to the named stone host.
 // On-ground poses use the original project ground. Aerials are labelled.
 bell:['bell',-9.66,15.28,6.73,0,-.2,2.12,53,'overview'],
 peaks:['peaks',13.9,2.45,6.8,-.31,0,1.43,47,'overview'],
 yue:['yue',-6.53,19.25,5.82,0,-.6,2.79,55,'overview'],
 hu:['hu',14.48,8.84,5.5,.2,0,2.79,54,'boat preview'],
 lei:['lei',21.2,30.49,13.62,4.91,1.78,14.2,58,'overview'],
 bao:['bao',-12.14,13.18,4.65,.2,0,8.9,55,'overview'],
 wushan:['wushan',31.95,24.35,13.5,0,1.72,15.67,59,'overview'],
 fountain:['fountain',-9.17,12.82,5.7,.1,-2.3,.65,54,'overview'],
 stele:['stele',5.91,9.31,4.18,.4,0,1.63,51,'overview']
})
const base=process.env.BASE||'http://127.0.0.1:3419/'
const out=process.env.OUT||'../evidence-stone'
const q=process.env.Q||'high'
const extras=process.env.ARGS||''
const W=+process.env.W||960,H=+process.env.H||600,DPR=+process.env.DPR||1
const ids=(process.env.PLAN||'bell,peaks').split(',')
const sun=process.env.SKY||'afternoon',season=process.env.SEASON||'autumn',t=+(process.env.FRAME||13.5)
const errors=[],records=[]
assert(ids.every(k=>k in poses))
await fs.mkdir(out,{recursive:true})
const {page,browser}=await start(W,H,{deviceScaleFactor:DPR})
const origin=new URL(base).origin
await page.route('**/*',route=>{const u=new URL(route.request().url()); return u.origin===origin||['data:','blob:'].includes(u.protocol)?route.continue():route.abort()})
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,2000))})
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
page.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['data:','blob:'].includes(u.protocol))errors.push('unexpected request '+r.url())})
const args='?view='+poses[ids[0]][0]+'&studio=1&clean=1&quality='+q+'&time='+sun+'&season='+season+extras
try{
 await page.goto(base+args,{waitUntil:'domcontentloaded',timeout:35000})
 await page.waitForSelector('body[data-ready=true]',{timeout:35000})
 for(const id of ids){
  const res=await page.evaluate(async ({pose,id,t,sun})=>{
   const {R,w,ex,refined}=dev,districts=R.scene.getObjectByName('地标建筑')
   const {currentFinish05,stoneSites}=await import('/field/dot05-buildings/index.js')
   const F=currentFinish05(districts)
   if(!F)throw Error('New material suite not installed; use the matching dev bundle')
   if(ex.inFollow)ex.setFollow(false)
   ex.goto(pose[0]);ex.updateCamera(0)
   const [,,x,z]=stoneSites.find(s=>s[0]===pose[0])||({wuzhuang:[0,0,-1078.72,1870.03],court:[0,0,-1077.39,1759.9],ji:[0,0,1437.29,-895.19],moon:[0,0,-180.71,609.15]})[pose[0]]
   const dx=x+pose[1],dz=z+pose[2],dy=Math.max(.06,w.ground(dx,dz))+pose[3]
   const tx=x+pose[4],tz=z+pose[5],ty=w.ground(tx,tz)+pose[6]
   const fit=[dx,dz,dy,Math.atan2(tx-dx,dz-tz)*180/Math.PI,Math.atan2(ty-dy,Math.hypot(tx-dx,tz-dz))*180/Math.PI,pose[7],sun,t]
   dev.view(...fit)
   await refined.settle()
   const active=Array.from(refined.entries.values()).filter(x=>x.active).map(x=>x.id+'/'+x.active.level)
   const capture=enabled=>{
    F.setEnabled(enabled);dev.time=t
    R.gl.info.reset()
    dev.view(...fit)
    const c=R.camera
    return {raw:R.canvas.toDataURL('image/png'),lens:[...c.position.toArray(),...c.quaternion.toArray(),c.fov,c.near,c.far],
     panel:[R.canvas.width,R.canvas.height],render:{...R.gl.info.render},
     gl:R.gl.getContext().getError(),time:R.time,season:R.season,t:dev.time}
   }
   const before=capture(false),after=capture(true)
   return {id,before,after,active,rows:F.rows,skipped:F.skipped,fit,mode:pose[8],refined:[...refined.errors]}
  },{pose:poses[id],id,t,sun})
  assert.deepEqual(res.before.lens,res.after.lens)
  assert.deepEqual(res.before.panel,res.after.panel)
  assert.equal(res.before.gl,0);assert.equal(res.after.gl,0)
  assert.deepEqual(res.refined,[])
  assert.notEqual(res.before.raw,res.after.raw,'posed frame did not visibly change')
  for(const key of ['before','after']){
   const dest=id+'-'+key+'.png'
   await fs.writeFile(out+'/'+dest,Buffer.from(res[key].raw.split(',')[1],'base64'))
   delete res[key].raw
   res[key].file=dest
  }
  records.push(res)
  console.log(id,res.rows.length,'materials,',res.skipped.length,'skipped, lens',res.before.lens.join(','),'render',res.before.render.calls,res.after.render.calls,res.before.render.triangles,res.after.render.triangles)
 }
 assert.deepEqual(errors,[])
}finally{
 await fs.writeFile(out+'/report.json',JSON.stringify({base,ids,q,W,H,DPR,sun,season,t,extras,errors,records},null,2)+'\n')
 await browser.close()
}


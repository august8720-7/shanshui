// Strict A/B, same local developer server and same source. No global toggle:
// only the selected bridge adapters switch. Source frames PNG, no filters.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {start} from '../../tests/browser.mjs'
const plan={
 duan:['duan','断桥',.47,0.1,2.59,12.8,52],xiling:['xiling','西泠桥',.19,-.24,2.48,7.5,55],
 chang:['chang','双投桥',.315,-.32,2.39,14,58],jindai:['bai','锦带桥',.713,.28,2.31,-17.8,47],
 ji:['ji','集贤亭',.18,.10,2.51,11.1,55],yuhu:['yuhu','浴鹄湾',.118,.1,2.43,5.7,64],
 su:['su','苏堤',.14,-.29,2.61,16.7,53],bai:['bai','白堤',.55,.19,2.71,20,54]
}
const base=process.env.BASE||'http://127.0.0.1:3419/'
const out=process.env.OUT||'../evidence-B02'
const selected=(process.env.PLAN||'duan,ji').split(',')
const W=+process.env.W||864,H=+process.env.H||540,DPR=+process.env.DPR||1
const q=process.env.Q||'high',sun=process.env.SKY||'afternoon',season=process.env.SEASON||'autumn',t=+(process.env.FRAME||13.5)
assert(selected.length&&selected.every(i=>plan[i]))
await fs.mkdir(out,{recursive:true})
const {page,browser}=await start(W,H,{deviceScaleFactor:DPR})
const origin=new URL(base).origin
await page.route('**/*',r=>{
 const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()
})
const errors=[],records=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,2000))})
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
page.on('request',r=>{const u=new URL(r.url());if(u.origin!==origin&&!['data:','blob:'].includes(u.protocol))errors.push('unexpected '+r.url())})
try{
 await page.goto(base+'?view='+plan[selected[0]][0]+'&studio=1&clean=1&quality='+q+'&time='+sun+'&season='+season,{waitUntil:'domcontentloaded',timeout:35000})
 await page.waitForSelector('body[data-ready=true]',{timeout:35000})
 for(const key of selected){
  const res=await page.evaluate(async ({id,shot,t,sun})=>{
   const {R,w,ex,refined}=dev
   const {currentBridge05}=await import('/field/dot05-bridge/index.js')
   const surface=R.scene.getObjectByName('堤桥与道路'),api=currentBridge05(surface)
   if(!api)throw Error('Bridge layer is not installed')
   if(ex.inFollow)ex.setFollow(false)
   ex.goto(shot[0]);ex.updateCamera(0)
   const {onLine}=await import('/src/math.js')
   const f=w.paths.filter(p=>p.name===shot[1]).sort((a,b)=>b.len-a.len)[0]
   if(!f)throw Error('Named path missing '+shot[1])
   const [e,tx,portion,side,height,advance,fov]=shot
   const d=f.len*portion,s=onLine(f.segments,d,f.w*side),aim=onLine(f.segments,Math.max(.01,Math.min(f.len-.01,d+advance)),0)
   const x=s.x,z=s.z,y=Math.max(.06,w.floor(x,z))+height
   const X=aim.x,Z=aim.z,Y=Math.max(.049,w.floor(X,Z))+.85
   const fit=[x,z,y,Math.atan2(X-x,z-Z)*180/Math.PI,Math.atan2(Y-y,Math.hypot(X-x,Z-z))*180/Math.PI,fov,sun,t]
   dev.view(...fit)
   await refined.settle()
   const capture=on=>{
    api.setEnabled(on);R.gl.info.reset();dev.time=t;dev.view(...fit)
    const c=R.camera
    return {data:R.canvas.toDataURL('image/png'),lens:[...c.position.toArray(),...c.quaternion.toArray(),c.fov,c.near,c.far],gl:R.gl.getContext().getError(),pixel:[R.canvas.width,R.canvas.height],render:{...R.gl.info.render},light:R.time,season:R.season,t:dev.time}
   }
   const reference=capture(false),candidate=capture(true)
   const active=Array.from(refined.entries.values()).filter(e=>e.active).map(e=>e.id+'/'+e.active.level)
   return {id,entry:e,bridge:tx,path:f.id,dist:d,pathLen:f.len,pathWidth:f.w,fit,before:reference,after:candidate,active,
    version:api.version,rows:api.rows,skipped:api.skipped,refinedErrors:[...refined.errors]}
  },{id:key,shot:plan[key],t,sun})
  assert.deepEqual(res.before.lens,res.after.lens)
  assert.deepEqual(res.before.pixel,res.after.pixel)
  assert.equal(res.before.gl,0);assert.equal(res.after.gl,0)
  assert.deepEqual(res.refinedErrors,[])
  console.log(key,res.before.render.calls,res.after.render.calls,'tris',res.before.render.triangles,res.after.render.triangles,res.active)
  assert.equal(res.before.render.triangles,res.after.render.triangles,'material toggle must not change the geometry pass')
  assert.ok(res.before.data!==res.after.data,key+' exposed finish must visibly change')
  for(const state of ['before','after']){
   const filename=key+'-'+state+'.png'
   await fs.writeFile(out+'/'+filename,Buffer.from(res[state].data.split(',')[1],'base64'))
   delete res[state].data;res[state].file=filename
  }
  records.push(res)
 }
 assert.deepEqual(errors,[])
}finally{
 await fs.writeFile(out+'/report.json',JSON.stringify({base,selected,W,H,DPR,q,sun,season,t,errors,records},null,2)+'\n')
 await browser.close()
}


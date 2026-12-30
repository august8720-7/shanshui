// Controlled close views for model inspection. Not normal game camera clips.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {start} from '../tests/browser.mjs'
const {BASE,OUT:out='QA03/portraits',W='1152',H='720',PLAN='rear,front,winter'}=process.env
const plan=PLAN.split(',')
const off=BASE?.startsWith('file:')
fs.mkdirSync(out,{recursive:true})
const {browser,page}=await start(+W,+H)
page.setDefaultTimeout(90000)
if(off)await page.context().setOffline(true)
const errors=[],report=[]
page.on('requestfailed',r=>errors.push(r.url().slice(0,128)))
page.on('request',r=>{if(off&&/^https?:/.test(r.url()))errors.push('external')})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))})
const snap=async(key,plan,ui)=>{
 const r=await page.evaluate(async plan=>{
  const {ex,R,ui,w,refined}=dev
  let [view,season,angle,step,h=1.22,d=2.48,fov=47,time='afternoon']=plan
  if(R.season!==season)ui.season(season,true)
  if(R.time!==time)ui.sky(time)
  ex.setFollow(view==='high')
  ex.third=view!=='high';ex.pitch=-.127;ex.fov=56
  ex.bodyDir=.143;ex.yaw=.143
  ex.step=step||0;ex.gait=step?1:0;ex.speed=step?1.66:0
  ex.updateCamera(0);await refined.settle()
  dev.time=13.5;dev.frame(0,true)
  const lens=ex.displayCamera,p=ex.p,floor=w.floor(p.x,p.z)
  if(view==='inspect'){
   const a=(angle/180)*Math.PI+.143
   lens.position.set(p.x-Math.sin(a)*d,floor+h,p.z+Math.cos(a)*d)
   lens.lookAt(p.x,floor+(h>1.56?1.42:.897),p.z)
   lens.fov=fov;lens.updateProjectionMatrix();lens.updateMatrixWorld()
   dev.paint('walk',true)
  }
  const left=R.uniforms.xhSoleLeft.value.toArray(),right=R.uniforms.xhSoleRight.value.toArray()
  const raw=R.canvas.toDataURL('image/jpeg',.96)
  let tris=0;ex.avatar.root.traverse(obj=>{if(obj.isMesh)tris+=obj.geometry.index.count/3})
  return {axis:R.uniforms.xhStepAxis.value.toArray(),feet:[left,right],tris,view,season,gl:R.gl.getContext().getError(),raw}
 },plan)
 fs.writeFileSync(out+'/'+key+'.jpg',Buffer.from(r.raw.split(',')[1],'base64'));delete r.raw
 if(ui)await page.screenshot({path:out+'/'+key+'-ui.jpg',quality:94})
 report.push({key,...r});console.log(key,r.tris,r.gl)
 assert.equal(r.gl,0);assert.ok(r.tris<15000&&r.tris>10000)
 if(errors.length)throw Error(JSON.stringify(errors))
}
try{
 await page.goto(process.env.BASE+'?view=gate&camera=25d&time=afternoon&quality=high&studio=1')
 await page.waitForSelector('body[data-ready=true]')
 const poses={
  high:['high','autumn'],third:['third','autumn'],rear:['inspect','autumn',15,0,1.41],
  front:['inspect','autumn',164,.08,1.25],winter:['inspect','winter',-138,.74,1.14],hat:['inspect','spring',149,.437,1.69,1.43,38,'day'],summer:['inspect','summer',55,2.24],stride:['inspect','autumn',96,3.12,.87,2.17,51],swing:['inspect','autumn',96,1.502,.87,2.17,51],bridge:['inspect','autumn',-90,6.2,1.07,2.47,46,'night']
 }
 for(const key of plan){assert.ok(poses[key]);await snap(key,poses[key],key==='high'||key==='third')}
 fs.writeFileSync(out+'/report.json',JSON.stringify({report,errors,off,plan},null,2))
 assert.deepEqual(errors,[])
 console.log('PASS',report.length)
}finally{await browser.close()}


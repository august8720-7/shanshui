import {start} from '../tests/browser.mjs'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const target=process.env.BASE||pathToFileURL(resolve(process.argv[2]||'exports/WestLake-Dot04.html')).href
const out=process.env.OUT||'qa04/visibility'
const meters=(process.env.POSES||'31,44').split(',').map(Number)
const W=+(process.env.W||1000),H=+(process.env.H||624)
const q=process.env.Q||'auto',tour=process.env.TOUR||'yuhu',arrival=process.env.ARRIVAL
await mkdir(out,{recursive:true})
const {page,browser}=await start(W,H)
const results=[],errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url().slice(0,80))})
try {
 await page.context().setOffline(true)
 await page.goto(target+'?view=gate&camera=25d&quality='+q+'&time=afternoon&season=autumn&studio=1')
 await page.waitForSelector('body[data-ready=true]',{timeout:33000})
 await page.evaluate(()=>{dev.R.moving=false})
 for(const metres of [...meters,...(arrival?[arrival]:[])]){
  const byMap=typeof metres==='string'
  if(byMap){
   await page.keyboard.press('m');await page.locator('#list [data-place="'+metres+'"]').click()
  }
  const a=await page.evaluate(({metres,tour,byMap})=>{
   const {ex,R}=dev
   if(!byMap){
    ex.startStroll(tour,metres/ex.trips[tour].length);ex.route.playing=false
    ex.setFollow(true);ex.seek(metres)
   }else if(ex.focus?.id!==metres)throw Error('Map did not open the tested place')
   dev.frame(0,true)
   const c=ex.displayCamera,h=ex.pilot,gl=R.gl.getContext()
   const q=c.position.clone()
   const actorCoordinates=[],j=[h.root]
   h.root.updateMatrixWorld(true)
   for(const n of j){
    for(const k of n.children)j.push(k)
    if(!n.isMesh)continue
    const pos=n.geometry.attributes.position
    for(let i=0;i<pos.count;i+=2){
     q.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld).project(c)
     actorCoordinates.push([(q.x+1)*.5*R.canvas.width,(1-q.y)*.5*R.canvas.height])
    }
   }
   const bound=(i,which)=>Math[which](...actorCoordinates.map(x=>x[i]))
   const roi=[0,1].map(i=>Math.max(0,Math.floor(bound(i,'min'))-2)).concat([0,1].map(i=>Math.ceil(bound(i,'max'))+2))
   const withActor=R.canvas.toDataURL('image/png')
   const state={
    t:metres,tour,roi,camera:c.position.toArray(),canopy:c.userData.canopy,player:[ex.p.x,ex.p.z],
    panel:[R.canvas.width,R.canvas.height],lens:R.canvas.dataset.lens,
    shadeMode:R.optics.lens.u.roomOn.value,
    duplicate:R.scene.getObjectByName('人物遮挡轮廓')?.visible??false
   }
   h.root.visible=false
   dev.paint('walk',true)
   const withoutActor=R.canvas.toDataURL('image/png')
   h.root.visible=true
   dev.paint('walk',true)
   return {state,withActor,withoutActor,gl:gl.getError()}
  },{metres,tour,byMap})
  const [left,top,x2,y2]=a.state.roi,{panel}=a.state
  assert([left,top,x2,y2].every(Number.isInteger)&&x2<=panel[0]&&y2<=panel[1]&&x2>left&&y2>top)
  const crop={left,top,width:x2-left,height:y2-top}
  assert.equal(a.gl,0)
  if(byMap)assert.equal(a.state.lens,'high')
  const imgs=[a.withActor,a.withoutActor].map(s=>Buffer.from(s.split(',')[1],'base64'))
  const raw=await Promise.all(imgs.map(b=>sharp(b).removeAlpha().extract(crop).raw().toBuffer()))
  const heat=Buffer.from(raw[0])
  let diff=0,hi=0,delta=0,max=0
  for(let j=0;j<raw[0].length;j+=3){
   const s=Math.max(...[0,1,2].map(k=>Math.abs(raw[0][j+k]-raw[1][j+k])))
   delta+=s;max=Math.max(s,max)
   if(s>=7)diff++
   if(s>=22){hi++;heat[j]=240;heat[j+1]=136;heat[j+2]=58}
  }
  for(const [i,img] of imgs.entries())await writeFile(out+'/'+metres+(i?'--hidden':'')+'.png',img)
  await sharp(heat,{raw:{width:crop.width,height:crop.height,channels:3}}).resize(crop.width*10,crop.height*10,{kernel:'nearest'}).png().toFile(out+'/'+metres+'--mask.png')
  const stats={...a.state,byMap,diff,hi,delta,max,pixels:crop.width*crop.height,error:a.gl}
  if(byMap)assert(hi>=30,'arrival canopy still hides the traveller')
  else assert(hi>=90,'same-tour traveller not visibly rendered')
  results.push(stats)
  if(process.env.NOSHOTS!=='1')await page.screenshot({path:out+'/'+metres+'-hud.jpg',quality:93})
  console.log(metres,stats.roi,stats.hi,stats.diff,stats.canopy,'depth',stats.shadeMode,'double',stats.duplicate)
 }
 assert(!errors.length,errors.join('\n'))
}finally{
 await writeFile(out+'/report.json',JSON.stringify({target,W,H,q,tour,results,errors},null,2)+'\n')
 await browser.close()
}

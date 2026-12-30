// Paired captures, written from the actual WebGL canvas. Neither crop nor filter the output.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {start} from '../tests/browser.mjs'
import {places,itineraries} from '../src/places.js'
const groups={
 '浴鹄湾':['wuzhuang','field-gate','yuhu','court','lang','baybridge'],
 '苏堤与西里湖':['su','stele','renfeng','field-map','lotus','west','fish'],
 '白堤与北山':['duan','bai','ping','bao','yue','xiling'],
 '湖上与三岛':['moon','hu','island','ruan'],
 '南山与双峰':['chang','lei','bell','peaks'],
 '湖滨与吴山':['willow','ji','wushan','fountain']
}
const park=JSON.parse(fs.readFileSync('authoring/field/Park01/field.json'))
const list=[...places,...Object.values(park.parts).map(p=>p.place).filter(Boolean)]
assert.equal(list.length,31)
assert.deepEqual(Object.values(groups).flat().sort(),list.map(p=>p.id).sort())
const out=process.env.OUT||'QA03/atlas'
fs.mkdirSync(out,{recursive:true})
fs.mkdirSync('QA03',{recursive:true})
let md='# 西湖 · 六区复核表\n\n基线：Park01 + Dot01 + Dot02。保留实景坐标、建筑和 7 条游线。此表只标验收范围，不等于逐件建模验收。\n\n'
for(const [zone,ids] of Object.entries(groups)){
 md+='## '+zone+'\n\n'
 for(const id of ids){
  const p=list.find(s=>s.id===id)
  md+='- '+p.title+'（'+p.id+'，'+p.x.toFixed(2)+' / '+p.z.toFixed(2)+'）：'+p.detail+'。'+(['wuzhuang','lang','baybridge','yuhu'].includes(id)?'专项造景 + 通用层':'通用材质 / 光照 / 近景层')+'\n'
 }
 md+='\n'
}
md+='## 游线\n\n'+itineraries.map(x=>'- '+x.title+'（'+x.id+'）').join('\n')+'\n'
fs.writeFileSync('QA03/regions.md',md)
if(process.argv.includes('--list'))process.exit(0)
const plan=(process.env.PLAN||Object.values(groups).flat().join(',')).split(',')
const base=process.env.BASE||'http://127.0.0.1:3188/'
const {browser,page}=await start(+process.env.W||1080,+process.env.H||680)
page.setDefaultTimeout(180000)
const errors=[],results=[]
if(base.startsWith('file:')){
 await page.context().setOffline(true)
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected remote request')})
}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
const quality=process.env.Q||'auto'
try{
 await page.goto(base+'?view=wuzhuang&time=day&studio=1&quality='+quality+(process.env.UI?'':'&clean=1')+(process.env.ARGS||''),{waitUntil:'load',timeout:200000})
 await page.waitForSelector('body[data-ready=true]',{timeout:220000})
 for(const key of plan){
  const [id,follow,sky='day',season='summer',span,water]=key.split(':')
  const a=await page.evaluate(async ({id,follow,sky,season,span,water,framebuffer})=>{
   const {R,ex,w,refined,groves,understory,ui}=dev
   if(water){
    if(!['old','wind'].includes(water))throw Error('Unrecognised water branch')
    R.uniforms.xhTide.value=water==='old'?0:1
   }
   if(ex.inFollow)ex.setFollow(false)
   if(id==='all'){
    // Restore the retained land anchor from the original uninterrupted
    // sequence before going airborne, even when rendering in short batches.
    if(framebuffer&&sky==='night'){
     const p=(ex.trips.yuhu.rawAt||ex.trips.yuhu.at)(55)
     ex.goPoint(p.x,p.z,'walk',0)
    }else if(framebuffer)ex.goto('lang')
    ex.viewAir()
   }
   else if(id==='gate')ex.goPoint(-1079.15,1872.9,'walk',0)
   else if(id==='entrance')ex.goPoint(-1078.2,1864.9,'walk',0)
   else if(id.startsWith('route-')){
    const p=(ex.trips.yuhu.rawAt||ex.trips.yuhu.at)(+id.slice(6))
    ex.goPoint(p.x,p.z,'walk',0)
   }
   else if(!ex.goto(id))throw Error('无法跳转 '+id)
   if(follow&&ex.mode==='walk'){
    ex.follow.projection=follow==='o'?'ortho':'tele'
    if(framebuffer){
     ex.follow.releaseEntry?.();ex.follow.north?.()
     ex.follow.span=Number(span||20)
    }else if(span)ex.follow.span=Number(span)
    ex.setFollow(true)
   }
   if(R.time!==sky)ui.sky(sky)
   if(R.season!==season)ui.season(season,true)
   ex.updateCamera(0)
   await refined.settle()
   dev.time=13.5
   dev.frame(0,true)
   if(framebuffer&&ex.mode==='boat'&&!ex.third){
    // The normal bow bobs on wall time. Lock its optical height to the
    // midpoint of this 4 cm excursion for paired deterministic renders.
    const lens=ex.displayCamera
    lens.position.y=1.967;lens.updateMatrixWorld()
    dev.paint(ex.mode,true)
   }
   const ctx=R.gl.getContext(),glErr=ctx.getError()
   const active=Array.from(refined.entries.values()).filter(e=>e.active).map(e=>e.id+'/'+e.active.level)
   const stats={input:id,where:ex.currentArea().title,mode:ex.mode,follow:ex.inFollow,sky:R.time,season:R.season,
   origin:[ex.p.x,ex.p.z],glErr,errors:refined.errors,active,lightCount:R.uniforms.lightCount?.value,
   pixel:[R.canvas.width,R.canvas.height],trees:groves.root.children.reduce((n,e)=>n+(e.visible?e.count:0),0),grass:understory.root.visible,core:ex.inFollow?groves.last.distanceTo(ex.follow.target):null,render:R.gl.info.render}
   if(framebuffer){
    const c=ex.displayCamera
    stats.lens=[...c.position.toArray(),...c.quaternion.toArray(),c.fov??0].map(x=>+x.toFixed(5))
    stats.raw=R.canvas.toDataURL('image/jpeg',.94)
   }
   return stats
  },{id,follow,sky,season,span,water,framebuffer:process.env.RAW==='1'})
  const file=key.replaceAll(':','-')+'.jpg',target=path.join(out,file)
  if(a.raw){
   fs.writeFileSync(target,Buffer.from(a.raw.split(',')[1],'base64'))
   delete a.raw
  }else await page.screenshot({path:target,quality:95,timeout:150000})
  const bytes=fs.statSync(target).size
  assert(bytes>4000)
  assert.equal(a.glErr,0)
  assert.deepEqual(a.errors,[])
  results.push({...a,file,bytes})
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({plan,results,errors},null,2))
  console.log(results.length,key,a.where,'tris',a.render.triangles,'trees',a.trees,'floor',a.grass,'bytes',bytes,'GPU',a.glErr,...a.active)
 }
 assert.deepEqual(errors,[])
 console.log('PASS',plan.length,'views')
}finally{await browser.close()}

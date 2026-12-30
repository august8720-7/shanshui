// Station-indexed gameplay. Use the application's actual route seek & follow
// pose; the original station can differ from the walked metres of a yielding turn.
import {start} from '../tests/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const {BASE='http://127.0.0.1:3000/',OUT='QA03/clearances',W='1024',H='640',Q='high',PASSAGE='1',PLAN='yuhu:398.45,yuhu:522.59,loop:6469.6'}=process.env
const {page,browser}=await start(+W,+H)
const errors=[],report=[],off=BASE.startsWith('file:')
mkdirSync(OUT,{recursive:true})
const book=()=>writeFileSync(OUT+'/report.json',JSON.stringify({report,errors,off},null,2))
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,270))})
page.on('request',r=>{if(off&&/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))})
page.on('requestfailed',r=>errors.push(r.url().slice(0,129)))
page.setDefaultTimeout(160000)
try{
 if(off)await page.context().setOffline(true)
 await page.goto(BASE+'?studio=1&camera=25d&view=gate&quality='+Q+'&time=afternoon&season=autumn&passage='+PASSAGE)
 await page.waitForSelector('body[data-ready=true]')
 for(const key of PLAN.split(',')){
  const F=await page.evaluate(async key=>{
   const [id,d,lens='high']=key.split(':'),station=+d
   const {R,ex,w,refined}=dev
   if(ex.inFollow)ex.setFollow(false)
   ex.startRoute(id)
   const s=ex.trips[id],distance=s.toDistance?.(station)??station
   ex.route.playing=false;ex.seek(distance)
   if(lens==='high'){
    ex.follow.span=10.71;ex.setFollow(true)
   }else if(lens==='shoulder'){
    ex.toggleView();ex.seek(distance)
   }
   ex.updateCamera(0);await refined.settle()
   dev.time=13.5;dev.frame(0,true)
   const active=[...refined.entries.values()].filter(i=>i.active).map(i=>i.id+'/'+i.active.level)
   const c=ex.displayCamera,raw=(s.rawAt||s.at)(station)
   return {id,station,distance,centreline:s.referenceLength||s.length,walk:s.length,fix:w.passage?.active||0,
    player:[ex.p.x,ex.p.z,w.floor(ex.p.x,ex.p.z)],source:[raw.x,raw.z],
    walkable:w.walkable(ex.p.x,ex.p.z),active,mode:ex.inFollow?'high':ex.third?'shoulder':'first',arm:ex.shoulder.arm,blocked:w.passage?.screen(c.position.x,c.position.y,c.position.z)||false,
    gl:R.gl.getContext().getError(),frame:R.canvas.toDataURL('image/jpeg',.953),errors:refined.errors,
    matrix:c.matrixWorld.elements,calls:R.gl.info.render.calls,triangles:R.gl.info.render.triangles}
  },key)
  const file=key.replaceAll(':','-')+'.jpg'
  writeFileSync(OUT+'/'+file,Buffer.from(F.frame.split(',')[1],'base64'));delete F.frame
  if(process.env.UI==='1'){
   F.shotUI=file.replace('.jpg','-ui.jpg')
   F.hud=await page.evaluate(()=>{
    const $=q=>document.querySelector(q),box=$('.voyage').getBoundingClientRect()
    const {ex}=dev,c=ex.displayCamera
    const pt=c.position.clone().set(ex.p.x,dev.w.floor(ex.p.x,ex.p.z),ex.p.z).project(c)
    const x=(pt.x+1)*innerWidth*.5,y=(1-pt.y)*innerHeight*.5
    return {foot:[x,y],rail:[box.x,box.y,box.right,box.bottom],behindBar:x>=box.x&&x<=box.right&&y>=box.y&&y<=box.bottom,visible:box.width>10&&box.height>10,title:$('#route-name').textContent,
      position:$('#position').value,lens:dev.R.canvas.dataset.lens,
      button:$('[data-act="view"]').getAttribute('aria-label'),route:dev.ex.route?.model?.id}
   })
   await page.screenshot({path:OUT+'/'+F.shotUI,quality:95})
  }
  report.push({...F,file});book()
  if(F.hud){assert.equal(F.hud.route,F.id);assert(F.hud.visible&&F.hud.title);assert.equal(F.hud.lens,F.mode==='first'?'eye':F.mode)}
  console.log(file,F.station,F.distance,F.fix,F.gl,F.walkable,F.active.join(','))
  if(key.endsWith(':shoulder')){
   assert.equal(F.mode,'shoulder');assert(!F.blocked)
   if(F.hud&&W>=920&&H>=560)assert(!F.hud.behindBar,'timeline overlaps projected foot')
  }
  assert(F.walkable)
  assert(PASSAGE==='1'?F.fix===14:F.fix===0)
  assert.equal(F.gl,0);assert.deepEqual(errors,[]);assert.deepEqual(F.errors,[])
 }
 console.log('PASS',report.length)
}finally{book();await browser.close()}

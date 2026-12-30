// Reproducible user-level controls. The observations are read-only, no
// assignment to the camera, route or traveller. Test each step with Edge.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [tag,...flags]=process.argv.slice(2)
assert(tag&&/^[\w-]+$/.test(tag))
const dir=path.join(__dirname,'../.build',tag)
fs.mkdirSync(dir,{recursive:true})
const report={viewport,states:[],issues:[],errors:[]}
const save=()=>fs.writeFileSync(path.join(dir,'play.json'),JSON.stringify(report,null,2))
function check(condition,message){
 if(!condition){report.issues.push(message);console.log('ISSUE',message)}
}
async function run(){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await browser.newPage({viewport})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)report.errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-380))})
 const wait=t=>p.waitForTimeout(t),key=k=>p.keyboard.press(k),click=s=>p.locator(s).click({timeout:8100})
 const until=(fn,arg=null)=>p.waitForFunction(fn,arg,{timeout:11000})
 const shot=name=>p.screenshot({path:path.join(dir,name+'.jpg'),type:'jpeg',quality:91})
 const base='http://127.0.0.1:8125/'
 const hill=async (name,pic=false)=>{
  const state=await p.evaluate(()=>{
    const {route,network}=__hs,c=route.cursor,read=s=>document.querySelector(s)?.textContent
    const dialog=document.querySelector('#simpleAtlasDialog')
    return {chosen:c.chosen,d:c.d,len:c.route?.length,here:read('#simplePlaceName'),metric:read('#simpleMetric'),
      title:read('#hsSegmentTitle'),ahead:read('#hsTrailAhead'),turn:read('#hsTurn'),auto:document.querySelector('#hsAuto').getAttribute('aria-pressed')==='true',
      map:dialog.open,marker:dialog.querySelector('iframe')?.contentDocument?.querySelector('#herePin')?.textContent,
      menu:document.querySelector('#hsNearDialog').open,near:document.querySelector('#hsNearRows')?.innerText,
      pos:network.person.position.toArray(),stops:c.route?.stops.map(s=>[s.name,s.d])}
  })
  report.states.push({name,...state});save();if(pic)await shot(name)
  return state
 }
 const drag=async f=>{
   const el=p.locator('#hsWalkSeek'),box=await el.boundingBox()
   await p.mouse.move(box.x+box.width*.51,box.y+box.height/2)
   await p.mouse.down();await p.mouse.move(box.x+box.width*f,box.y+box.height/2,{steps:8});await p.mouse.up()
   await wait(420)
 }
 const atlas=async name=>{
   await click('#simpleMap');await p.waitForSelector('#simpleAtlasDialog[data-atlas-ready=true][open]')
   await wait(660);const here=await hill(name,true)
   await key('m');await wait(320)
   if(await p.locator('#simpleAtlasDialog[open]').count()){
     check(false,'再次按 M 未关闭黄山地图 '+name)
     await click('#simpleAtlasDialog [data-dismiss]')
   }
   return here
 }
 const lake=async (name,pic=false)=>{
  const state=await p.evaluate(()=>{
    const {w,ex,night}=dev,{x,z}=ex.p,eye=ex.displayCamera
    return {point:[x,z],mode:ex.mode,yaw:ex.yaw,route:ex.route?.model.id,playing:ex.route?.playing,eye:eye.position.toArray(),
      returnTo:document.querySelector('#lake-retrace:not([hidden])')?.textContent,
      area:document.querySelector('#area').innerText,offer:document.querySelector('[data-act=miniRoute]')?.innerText,
      label:document.querySelector('#note').innerText,cue:document.querySelector('#wl-dock-cue')?.innerText,
      tip:document.querySelector('#tip')?.innerText,
      dock:night.shore.selected?.id,margin:w.bankDist(x,z),water:w.navigable(x,z,4.05),
      path:!!w.path(x,z,true,-4.3),collision:!!w.collision(x,z,true,4.3),building:!!w.building(x,z),
      walkable:w.walkable(x,z,.17)}
  })
  report.states.push({name,...state});save();if(pic)await shot(name)
  return state
 }
 try{
  if(!flags.includes('--lake')){
   await p.goto(base+'huangshan/?dev=1#walk=十八罗汉峰站,石笋矼&d=5')
   await p.waitForFunction(()=>window.__hs&&document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival').hidden,null,{timeout:96000})
   await wait(940)
   await drag(1)
   const end=await hill('end')
   check(end.len-end.d<.11&&end.here==='石笋矼','到达石笋矼时标题未匹配')
   await drag(0)
   const start=await hill('zero',true)
   check(start.d<.05&&start.here==='十八罗汉峰站','回到零米仍显示 '+start.here)
   const here=await atlas('start-atlas')
   check(here.marker?.includes('十八罗汉峰站'),'全山图零米标注为 '+here.marker)
   await click('#hsAuto');await wait(980)
   const active=await hill('moving')
   check(active.auto&&active.d>start.d,'自动走未启动')
   await key('m');await wait(480)
   const open=await hill('map-open')
   await wait(580);const hold=await hill('map-hold')
   check(open.map&&Math.abs(open.d-hold.d)<.02,'地图盖住后人物仍在走')
   await key('Escape');await wait(790)
   const back=await hill('map-back')
   check(!back.map&&back.auto&&back.d>hold.d+.2,'关地图后自动走没有恢复')
   if(back.auto)await click('#hsAuto')
   await atlas('paused-map')
   const paused=await hill('paused')
   check(!paused.auto&&Math.abs(back.d-paused.d)<.27,'关地图后手动暂停被取消')
   await drag(0)
   await click('#hsTurn');await wait(620)
   const reversed=await hill('reversed',true)
   check(reversed.turn==='原路返回'&&reversed.ahead==='另选起点','路端没有标出原路返回与另选起点')
   if(!await p.locator('#hsAuto').isDisabled()){await click('#hsAuto');await wait(650)}
   if(!await p.locator('#hsNearDialog[open]').count())await click('#hsTrailAhead')
   await wait(620)
   const offered=await hill('next',true)
   check(!offered.menu||!/直线\s*0\s*(米|m)/.test(offered.near),'路端推荐零米快移')
   if(offered.menu){
     await key('Escape');await wait(390)
   }
   await click('#hsTurn')
   await wait(750)
   const moved=await hill('recovered',true)
   check(moved.chosen[0]===start.chosen[0]&&moved.d<.17&&moved.len-moved.d>2&&!moved.menu,'路端没有可继续的原路返回')
   check(Math.hypot(...moved.pos.map((x,i)=>x-reversed.pos[i]))<.19,'折返时瞬移')
  }
  if(!flags.includes('--hill')){
   await p.goto(base);await click('a[href="./westlake/"]')
   await p.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:95000})
   const visit=async id=>{await key('m');await click('#list [data-place="'+id+'"]');await wait(1580)}
   await visit('moon');const place=await lake('moon',true)
   check(place.offer?.includes('长桥'),'三潭印月出发前没有说明游船从长桥开始')
   await click('[data-act=miniRoute]');await wait(910)
   const trip=await lake('trip',true)
   check(trip.route==='lake','没有按预告启动游线')
   await key('Escape');await wait(680)
   const off=await lake('stop',true)
   check(!off.route,'无法退出环湖游船')
   if(off.returnTo)await click('#lake-retrace')
   await wait(1050)
   const ret=await lake('returned')
   check(ret.mode==='boat'&&ret.water&&Math.hypot(...place.point.map((x,i)=>x-ret.point[i]))<.03,'退出游线无法返回原船位')
   check(ret.tip.includes('倒船')&&Math.abs(ret.yaw-place.yaw)<.003&&
     Math.hypot(...place.eye.map((x,i)=>x-ret.eye[i]))<.06,'返程后提示或镜头有误')
   await visit('moon')
   await p.keyboard.down('w')
   try{
     await until(()=>document.querySelector('#note.in')&&dev.ex.speed<.025)
     await wait(320)
     const hit=await lake('obstacle',true)
     check(hit.label.includes('石塔')&&hit.tip.includes('倒船'),'石塔或船上操作说明错误')
     check(!/靠停|上岸/.test(hit.label)&&/倒船|后退/.test(hit.label),'水中障碍错误提示 '+hit.label)
   }finally{await p.keyboard.up('w')}
   const before=await lake('impact')
   await p.keyboard.down('s');await wait(750);await p.keyboard.up('s')
   const away=await lake('away')
   check(Math.hypot(...before.point.map((v,i)=>v-away.point[i]))>.3&&away.water,'碰到障碍后不能倒船脱困')
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.issues,[])
  report.pass=true;console.log('PASS',report.states.length)
 }catch(e){report.failure=e.message;await shot('last').catch(()=>{});throw e}
 finally{save();await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

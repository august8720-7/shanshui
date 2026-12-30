// Browser playback of the public controls. Instrumentation reads game
// state only. Fullscreen fallback is forced by exactly one capability
// replacement; no project navigation or camera calls are substituted.
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {start} from '../tests/browser.mjs'

const w=+(process.env.W||1152),h=+(process.env.H||650)
const touch=process.env.TOUCH==='1',part=process.env.PART||'map',withProbe=process.env.NOPROBE!=='1'
const target=process.env.BASE||pathToFileURL(resolve(process.argv[2]||'exports/WestLake-Dot04.html')).href
const folder=process.env.OUT||'qa04/actions-'+part
await fs.mkdir(folder,{recursive:true})
const {page,browser}=await start(w,h,{hasTouch:touch})
const records=[],checks=[],errors=[],requests=[]
const check=(v,help)=>{checks.push([help,!!v]);assert(v,help)}
page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))requests.push(r.url().slice(0,170))})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',a=>{if(a.type()==='error')errors.push(a.text().slice(0,300))})
await page.context().setOffline(true)
const click=async s=>touch?page.locator(s).first().tap():page.locator(s).first().click()
const key=v=>page.keyboard.press(v)
const get=async tag=>{
 const p=await page.evaluate(()=>{
  const A=document.getElementById('app'),canvas=document.getElementById('lake'),focus=document.activeElement,over=document.getElementById('lake-overview')
  const d=typeof dev==='undefined'?null:dev,{ex,R}=d||{},c=ex?.displayCamera,r=ex?.route
  const dims=e=>{if(!e)return null;const a=e.getBoundingClientRect();return [a.x,a.y,a.width,a.height]}
  const voyage=dims(document.querySelector('.voyage')),viewport=[innerWidth,innerHeight]
  const charEx=c?.userData.character
  const subject=charEx?.clone().project(c)
  const foot=ex&&ex.mode==='walk'?c.position.clone().set(ex.p.x,ex.w.floor(ex.p.x,ex.p.z),ex.p.z).project(c):null
  return {
   route:r?.model?.id??document.getElementById('route-name').textContent,
   metres:r?.d??Number(document.getElementById('position').value),
   running:r?.playing??!document.querySelector('[data-act=pause]').title.startsWith('继续'),
   active:!!document.querySelector('.voyage:not([hidden])'),
   visibility:getComputedStyle(document.querySelector('#hud')).opacity,clean:A.classList.contains('clean'),
   lens:canvas.dataset.lens,area:document.getElementById('area').textContent,
   aspect:c?.aspect,proj:c?[...c.projectionMatrix.elements]:[],quat:c?.quaternion.toArray(),cam:c?.position.toArray(),
   yaw:ex?.follow?.yaw,position:ex?[ex.p.x,ex.p.z]:[],
   aria:focus?.getAttribute('aria-label'),focus:focus?.className||focus?.id,tag:focus?.tagName,
   modal:!document.getElementById('map-layer').hidden,immersion:A.classList.contains('immersion'),fullscreen:!!document.fullscreenElement,
   viewport,gl:R?.gl?.getContext().getError(),
   dock:dims(over),voyage,overview:over&&{player:over.querySelector('canvas')?.dataset.position,
    local:over.classList.contains('is-local'),projection:over.querySelector('canvas')?.dataset.scale,markup:over.querySelector('.atlas-title b')?.textContent,
    next:over.querySelector('.atlas-next')?.textContent},
   target:subject?[subject.x,subject.y]:null,
   foot:foot?[(foot.x+1)*.5*viewport[0],(1-foot.y)*.5*viewport[1]]:null,
   routeStyles:document.querySelectorAll('#list [data-place]').length,
   time:document.getElementById('time-switch').textContent,
   overviewVisible:over&&!!over.getClientRects().length,
  }
 })
 records.push({tag,...p})
 console.log(tag,p.area,p.route,p.metres.toFixed(3),p.lens,p.fullscreen,p.immersion,p.modal)
 check(!p.gl,tag+' no WebGL error')
 return p
}
const draw=async tag=>page.screenshot({path:folder+'/'+tag+'.jpg',quality:92})
const freeze=(a,b,tag,{camera=true}={})=>{
 check(a.route===b.route&&Math.abs(a.metres-b.metres)<1e-9,tag+' exact route and progress')
 check(a.running===b.running,tag+' playing/paused preserved')
 check(a.lens===b.lens,tag+' same view')
 check(JSON.stringify(a.position)===JSON.stringify(b.position),tag+' position preserved')
 if(camera)check(JSON.stringify(a.quat)===JSON.stringify(b.quat)&&JSON.stringify(a.cam)===JSON.stringify(b.cam),tag+' exact camera')
}
async function begin(){
 await key('r')
 check(await page.locator('#map-layer').isVisible(),'R opens automatic tours')
 await click('#list [data-start="yuhu"]')
 check(await page.locator('.voyage').isVisible(),'actual yuhu tour started')
 await click('.voyage [data-act="pause"]')
 if(withProbe){
  await page.locator('#position').focus()
  await key('Home');await key('Shift+ArrowRight');await key('ArrowRight');await key('ArrowRight')
 }
 const a=await get('on-trail')
 check(a.active&&a.lens==='high'&&!a.running,'paused high tour')
 if(withProbe){check(a.metres>31&&a.metres<31.6,'using real keyboard scrub near 31 m')}
 check(!!a.overviewVisible&&!!a.overview?.player,'constant full-lake map and body marker')
 if(a.foot&&a.voyage)check(!(a.foot[0]>a.voyage[0]&&a.foot[0]<a.voyage[0]+a.voyage[2]&&a.foot[1]>a.voyage[1]&&a.foot[1]<a.voyage[1]+a.voyage[3]),'timeline does not cover heels')
 return a
}
async function full(){
 if(part==='fallback'){
  await page.addInitScript(()=>{Object.defineProperty(Element.prototype,'requestFullscreen',{configurable:true,value:()=>Promise.reject(new DOMException('simulated permission','NotAllowedError'))})})
 }
}
try{
 await full()
 await page.goto(target+(withProbe?'?quality=auto&studio=live':''),{waitUntil:'load'})
 await page.waitForSelector('body[data-ready=true]',{timeout:35000})
 await page.waitForSelector('#load.done',{state:'attached'})
 await page.evaluate(()=>document.fonts.ready)
 const init=await get('initial')
 check(init.lens==='high'&&init.area==='武状元坊','actual first entry')
 if(part==='map'||part==='nomode'){
  await begin()
  if(part==='map'){
   await key('f')
   await page.waitForFunction(()=>document.getElementById('app').classList.contains('immersion'),{},{timeout:3000})
   const entered=await get('full')
   check(entered.immersion,'F uses immersion')
  }
  const map=page.locator('.atlas-detail-open')
  await map.focus()
  const pre=await get('before-map')
  await key('m')
  const opened=await get('opened')
  check(opened.modal&&opened.routeStyles===31,'all 31 locations in full atlas')
  await draw('full-lake')
  freeze(pre,opened,'open')
  await page.waitForTimeout(280)
  const waiting=await get('held-map')
  freeze(opened,waiting,'while opened')
  await click('#map-layer .close-button')
  const closed=await get('closed')
  freeze(opened,closed,'close control')
  check(!closed.modal&&closed.focus==='atlas-detail-open','keyboard focus restored')
  await key('m');check(await page.locator('#map-layer').isVisible(),'re-open with M')
  await key('Escape')
  const escaped=await get('escaped')
  check(!escaped.modal&&escaped.route===closed.route,'Escape closes map without ending tour')
  freeze(closed,escaped,'Escape closes map',{camera:!closed.fullscreen||escaped.fullscreen})
  await draw('back-to-walk')
  await key('u');check(await page.locator('#restore').isVisible(),'U makes clean view recoverable');await key('u')
  check(!await page.locator('#restore').isVisible(),'U restores full controls')
 }else if(part==='fallback'){
  await key('f')
  const a=await get('fallback-on')
  check(a.immersion&&!a.fullscreen&&a.overviewVisible,'fallback keeps map, does not hide all UI')
  await click('.atlas-detail-open')
  const m=await get('fallback-map')
  check(m.modal&&m.routeStyles===31,'map works in fallback')
  await key('Escape')
  check(!(await get('fallback-restored')).modal,'Escape closes only the map')
  await key('Escape')
  const b=await get('fallback-off')
  check(!b.immersion&&!b.fullscreen&&!b.clean,'Escape leaves fallback, controls and place kept')
  check(b.area===init.area&&b.lens===init.lens,'scenario unchanged')
 }else if(part==='tour'){
  await begin()
  await draw('high')
  await click('.atlas-zoom-toggle')
  const a=await get('local')
  check(a.overview.local&&a.overview.markup==='附近地图','local switch labeled')
  await click('.atlas-zoom-toggle')
  const b=await get('global')
  check(!b.overview.local&&b.overview.markup==='全湖地图','return whole lake')
  freeze(a,b,'switch map extent')
  await key('v')
  const c=await get('shoulder')
  check(c.lens==='shoulder','V near shoulder')
  await draw('shoulder')
  await key('b')
  check((await get('high')).lens==='high','B high')
  const before=await get('before-orbit')
  await page.mouse.move(w*.5,h*.38)
  await page.mouse.down();await page.mouse.move(w*.665,h*.39,{steps:9});await page.mouse.up()
  await page.waitForTimeout(270)
  const after=await get('orbited')
  if(withProbe)check(Math.abs(after.yaw-before.yaw)>.05&&Math.abs(after.metres-before.metres)<1e-9,'orbit independent of route')
  await key('t');await page.waitForTimeout(500)
  const d=await get('forward')
  if(withProbe)check(Math.abs(d.yaw-after.yaw)>.055,'T restores forward aim')
  check(!d.running&&d.lens==='high','T does not resume or change view')
  await page.mouse.move(w*.55,h*.42);await key('w')
  await page.waitForFunction(()=>document.querySelector('.voyage').hidden,{}, {timeout:3100})
  const e=await get('takeover')
  check(!e.active,'WASD takes over')
 }
 const scenic=process.env.SCENE
 if(scenic&&part==='map'){
  if(await page.evaluate(()=>!!document.fullscreenElement||document.getElementById('app').classList.contains('immersion'))){
   await key('f')
   await page.waitForFunction(()=>!document.fullscreenElement&&!document.getElementById('app').classList.contains('immersion'))
  }
  await key('m')
  await click('#list [data-place="'+scenic+'"]')
  const d=await get('scenic-destination')
  check(d.lens==='high'&&!d.modal,'real map arrival after native fullscreen')
  const details=await page.evaluate(async id=>{
   const {ex,R}=dev
   if(ex.focus.id!==id)throw Error('unexpected scenic destination '+ex.focus.id)
   await dev.refined.settle()
   dev.time=13.5;R.moving=false;dev.frame(0,true)
   const q=ex.displayCamera,b=document.querySelector('.quick [data-act=view]'),r=b.getBoundingClientRect()
   return {id,address:ex.focus.title,button:b.innerText,at:[ex.p.x,ex.p.z],mode:R.canvas.dataset.lens,
    hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b,
    camera:[...q.position.toArray(),...q.quaternion.toArray(),q.fov||0],gl:R.gl.getContext().getError(),
    active:[...dev.refined.entries.values()].filter(e=>e.active).map(e=>[e.id,e.active.level,e.active.sha256]),
    mapMarker:document.querySelector('.atlas-detail-open canvas').dataset.position}
  },scenic)
  check(details.hit&&details.gl===0,'scenic view action and WebGL checked')
  await draw(scenic+'-arrival')
  await fs.writeFile(folder+'/scenic.json',JSON.stringify(details,null,2)+'\n')
 }
 check(!errors.length&&!requests.length,'offline, no console or request failure')
}finally{
 await fs.writeFile(folder+'/report.json',JSON.stringify({w,h,target,touch,part,withProbe,checks,errors,requests,records},null,2)+'\n')
 await browser.close()
}

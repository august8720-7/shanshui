// True game entry point, no queries, test hooks or networking. Normal
// Chromium with software WebGL2 and UI events. Use outer shared render lock.
import {start} from '../tests/browser.mjs'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const mobile=process.env.TOUCH==='1',W=mobile?390:1120,H=mobile?844:700
const abs=resolve(process.argv[2]),dest=process.argv[3],fallback=process.env.FALLBACK==='1'
const sha=createHash('sha256').update(await fs.readFile(abs)).digest('hex')
const report={mobile,W,H,sha,fallback,noQuery:true,driver:'WebGL2 SwiftShader',checks:[],shots:[],states:{},requests:[],errors:[]}
await fs.mkdir(dest,{recursive:true})
const {browser,page}=await start(W,H,{hasTouch:mobile,deviceScaleFactor:1})
await page.context().setOffline(true)
page.setDefaultTimeout(4600)
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,360))})
page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))report.requests.push(r.url())})
const check=(v,m)=>{report.checks.push({name:m,passed:!!v});assert.ok(v,m)}
const click=async s=>mobile?page.locator(s).first().tap():page.locator(s).first().click()
const lens=x=>page.waitForFunction(x=>document.querySelector('#lake').dataset.lens===x,x,{timeout:5500})
const snapshot=async id=>{
 const p=await page.screenshot({path:dest+'/'+id+'.jpg',quality:90})
 report.shots.push({id,bytes:p.length,sha:createHash('sha256').update(p).digest('hex')})
}
const state=()=>page.evaluate(()=>{
 const canvas=document.querySelector('#lake')
 const c=canvas.getContext('webgl2')
 const ext=c?.getExtension('WEBGL_debug_renderer_info')
 const e=document.querySelector('#position'),map=document.querySelector('.atlas-detail-open canvas'),pause=document.querySelector('.voyage [data-act=pause]')
 return {lens:canvas.dataset.lens,active:!document.querySelector('.voyage').hidden,x:Number(e?.value||0),
  marker:map?.dataset.position,markerScale:map?.dataset.scale,mapPixels:[map?.width,map?.height],
  paused:pause?.title.includes('继续'),track:document.querySelector('#route-name')?.textContent,
  title:document.querySelector('#area').textContent,focus:document.activeElement?.className,full:!!document.fullscreenElement,
  immersion:document.querySelector('#app').classList.contains('immersion'),
  canvas:[canvas.width,canvas.height],view:[innerWidth,innerHeight],
  gl:c?.getError(),renderer:ext?c.getParameter(ext.UNMASKED_RENDERER_WEBGL):null}
})
try{
 if(fallback)await page.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',
  {configurable:true,value:()=>Promise.reject(new DOMException('test permission denial','NotAllowedError'))}))
 await page.goto(pathToFileURL(abs).href,{timeout:30000})
 await page.waitForSelector('body[data-ready=true]',{timeout:28500})
 await lens('high')
 const a=report.states.entry=await state()
 check(a.title.includes('武状元坊')&&a.gl===0&&a.marker&&a.canvas[0]>0,'original first landscape, 2.5D and whole-lake marker')
 if(mobile){
  await click('.atlas-detail-open')
  check(await page.locator('#list [data-place]').count()===31,'all 31 locations on touch atlas')
  await click('#list [data-place="ji"]');await lens('high')
  check((await state()).title.includes('集贤亭'),'tap arrives at the same lake site')
  // A scenic arrival intentionally offers its authored first-person look
  // before ordinary eye/shoulder cycling. Test both user-facing transitions.
  await click('.quick [data-act="view"]');await lens('eye')
  const scenic=report.states.scenicEye=await state()
  check(scenic.title.includes('集贤亭')&&scenic.gl===0,'tap 看集贤亭 gives its authored eye view')
  await click('.quick [data-act="view"]');await lens('shoulder')
  const b=report.states.scenicShoulder=await state()
  check(b.gl===0&&b.title===scenic.title&&b.marker===scenic.marker,'next tap changes to the playable near shoulder without teleporting')
  await snapshot('touch-ji')
 }else{
  await page.keyboard.press('r');await click('#list [data-start="yuhu"]')
  check(await page.locator('.voyage').isVisible(),'real route picker starts a walk')
  const x0=(await state()).x
  await page.waitForFunction(x=>+document.querySelector('#position').value>x,x0,{timeout:4700})
  await click('.voyage [data-act="pause"]')
  await page.waitForFunction(()=>document.querySelector('.voyage [data-act=pause]').title.includes('继续'))
  const scout=report.states.paused=await state()
  check(scout.x>x0&&scout.active,'distance advances under real play, and can pause')
  await page.keyboard.press('f')
  await page.waitForFunction(()=>document.querySelector('#app').classList.contains('immersion'))
  const f=report.states.fullBeforeMap=await state()
  check(f.immersion&&!f.full===fallback,'fullscreen or denied fullscreen fallback')
  await page.keyboard.press('m')
  check(await page.locator('#list [data-place]').count()===31,'walking fullscreen atlas still holds 31 locations')
  await snapshot('whole-lake')
  await page.keyboard.press('Escape')
  check(!await page.locator('#map-layer').isVisible(),'Escape closes map')
  const p=report.states.backToRoute=await state()
  check(Math.abs(p.x-f.x)<1e-9&&p.title===f.title&&p.track===f.track&&p.paused&&p.lens===f.lens,
   'map exit retains exact route progress and 2.5D view')
  const sameExtent=p.markerScale===f.markerScale&&JSON.stringify(p.mapPixels)===JSON.stringify(f.mapPixels)&&p.immersion===f.immersion&&p.full===f.full
  check(!sameExtent||p.marker===f.marker,'current marker stays put when map viewport is unchanged')
  await page.keyboard.press('v');await lens('shoulder')
  const near=report.states.nearAfterMap=await state()
  check(near.gl===0&&near.x===scout.x,'V switches to near shoulder without changing route')
  await snapshot('walk-near')
 }
 check(report.errors.length===0&&report.requests.length===0,'no JS, WebGL console or remote requests')
 report.end=await state()
 console.log('PASS',report.checks.length,'actual user-facing checks; no query',sha)
}finally{
 await fs.writeFile(dest+'/report.json',JSON.stringify(report,null,2)+'\n')
 await browser.close()
}

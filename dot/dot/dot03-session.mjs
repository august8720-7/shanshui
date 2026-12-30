// Input-to-screen proof. Only native keyboard and pointer events. No game API,
// network, studio flags, time overrides, camera setters, retakes inside a clip,
// generated intermediate frames, or playback speed changes.
import {start} from '../tests/browser.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const dir=process.env.OUT||'QA03/session'
const base=process.env.BASE
const width=Number(process.env.W||960),height=Number(process.env.H||600)
const sha=b=>createHash('sha256').update(b).digest('hex')
if(process.argv.includes('--encode')){
 const json=JSON.parse(fs.readFileSync(path.join(dir,'session.json')))
 const f=json.frames
 assert(json.complete&&f.length>4&&!json.errors.length)
 const list=f.map(({file,t,hash},i)=>{
  assert.equal(sha(fs.readFileSync(path.join(dir,file))),hash)
  const gap=i+1<f.length?Math.max(.001,f[i+1].t-t):0
  return "file '"+file+"'\noption framerate 1000\n"+(gap?'duration '+gap.toFixed(6)+'\n':'')
 }).join('')
 fs.writeFileSync(path.join(dir,'screens.ffconcat'),'ffconcat version 1.0\n'+list)
 const mp4=path.resolve(process.env.OUTPUT||path.join(dir,'input.mp4'))
 execFileSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-n','-f','concat','-safe','0','-i',path.join(dir,'screens.ffconcat'),'-fps_mode','passthrough','-c:v','libx264','-bf','0','-video_track_timescale','1000','-threads','2','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',mp4])
 const probe=JSON.parse(execFileSync('ffprobe',['-v','quiet','-of','json','-show_entries','stream=codec_name,height,width,nb_frames,duration,r_frame_rate,avg_frame_rate:frame=pts_time',mp4]))
 const video=probe.streams[0]
 assert.equal(+video.nb_frames,f.length)
 let maxError=0
 for(let i=0;i<f.length;i++)maxError=Math.max(maxError,Math.abs(f[i].t-f[0].t-Number(probe.frames[i].pts_time)))
 assert(maxError<.005)
 assert(Math.abs(Number(video.duration)-(f.at(-1).t-f[0].t))<.01)
 const info={video,frames:f.length,unique:new Set(f.map(x=>x.hash)).size,wall:f.at(-1).t-f[0].t,maxError,original:json.sha256,sha256:sha(fs.readFileSync(mp4))}
 fs.writeFileSync(path.join(dir,'stream.json'),JSON.stringify(info,null,2))
 console.log(info)
 process.exit()
}
assert(base&&base.startsWith('file:')&&!/[?#]/.test(base))
const file=fileURLToPath(base)
const trace={file:path.basename(file),sha256:sha(fs.readFileSync(file)),width,height,surface:'Headless Chromium · WebGL 2 · software',
 disabledNetwork:true,overrideClock:false,query:false,tools:'Playwright native key / mouse and Chromium Page.startScreencast',frames:[],actions:[],errors:[],complete:false}
fs.mkdirSync(dir,{recursive:true})
assert(!fs.existsSync(path.join(dir,'session.json')),'Use a fresh output directory')
const save=()=>fs.writeFileSync(path.join(dir,'session.json'),JSON.stringify(trace,null,2))
const {page,browser}=await start(width,height)
const session=await page.context().newCDPSession(page)
const keyboard=page.keyboard
page.on('pageerror',e=>trace.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')trace.errors.push(m.text().slice(0,130))})
page.on('request',r=>{if(/^https?:/.test(r.url()))trace.errors.push('external connection attempted')})
page.setDefaultTimeout(40000)
const act=s=>page.locator('[data-act="'+s+'"]').first()
const mark=(input,extra={})=>{
 const n=trace.frames.length
 trace.actions.push({input,n,t:Date.now()/1000,...extra})
 console.log('action',input,n)
 save()
}
let n=0
session.on('Page.screencastFrame',async ({data,metadata,sessionId})=>{
 const bytes=Buffer.from(data,'base64'),t=metadata.timestamp
 const file=String(++n).padStart(6,'0')+'.jpg'
 const last=trace.frames.at(-1)
 if(last&&t<=last.t)trace.errors.push('non-monotonic frame timestamps')
 fs.writeFileSync(path.join(dir,file),bytes)
 trace.frames.push({file,t,hash:sha(bytes)})
 session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
})
const lens=async s=>{
 await page.waitForFunction(s=>document.querySelector('canvas[data-lens="'+s+'"]'),s)
 mark('view:'+s,{text:await act('view').innerText()})
}
const tap=async key=>{
 const button=act(key)
 const label=await button.innerText()
 mark('click:'+key,{label});await button.click()
}
try{
 await page.context().setOffline(true)
 await page.goto(base)
 await page.waitForSelector('body[data-ready="true"]')
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await page.locator('#area').innerText(),'武状元坊')
 assert.equal(await act('miniRoute').innerText(),'走到霁虹桥')
 await session.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:width,maxHeight:height,everyNthFrame:1})
 await lens('high')
 // The splash is a normal part of this capture. Do not cut it out;
 // make sure a real high frame has arrived before pressing the V key.
 const deadline=Date.now()+3900
 while(n<4&&Date.now()<deadline)await page.waitForTimeout(100)
 await page.waitForTimeout(840)
 mark('key:V');await keyboard.press('v');await lens('shoulder')
 await page.waitForTimeout(1600)
 mark('down:W');await keyboard.down('w')
 await page.waitForTimeout(+process.env.WALK_MS||3120)
 await keyboard.up('w');mark('up:W')
 await page.waitForTimeout(580)
 mark('key:B');await keyboard.press('b');await lens('high')
 await page.waitForTimeout(830)
 await tap('miniRoute')
 await page.waitForSelector('.voyage:visible')
 await page.waitForTimeout(880)
 await tap('pause')
 assert.equal(await page.locator('#route-name').innerText(),'武状元坊 · 霁虹桥')
 const slider=page.locator('#position')
 const box=await slider.boundingBox()
 const current=Number(await slider.inputValue())
 const u=v=>box.x+8+(box.width-16)*v
 const y=box.y+box.height*.5
 mark('route-slider:drag',{from:current})
 await page.mouse.move(u(current*.001),y)
 await page.mouse.down()
 for(const v of [.11,.25,.47,.68,.768,.855,.906,.947,.993]){
  await page.mouse.move(u(v),y)
  await page.waitForTimeout(197)
 }
 await page.mouse.up()
 await page.waitForFunction(()=>document.getElementById('area').innerText==='霁虹桥')
 mark('route-slider:release',{value:await slider.inputValue(),area:await page.locator('#area').innerText(),metres:await page.locator('#length').innerText()})
 await page.waitForTimeout(+process.env.HOLD_MS||1880)
 await session.send('Page.stopScreencast')
 const state=await page.evaluate(()=>{
  const c=document.querySelector('canvas#lake'),g=c.getContext('webgl2')
  const dbg=g.getExtension('WEBGL_debug_renderer_info')
  return {gl:g.getError(),renderer:dbg?g.getParameter(dbg.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),lens:c.dataset.lens,area:document.querySelector('#area').innerText,href:location.search}
 })
 assert.equal(state.gl,0);assert.equal(state.href,'')
 trace.surface=state.renderer;trace.last=state
 assert.equal(state.area,'霁虹桥');assert.equal(state.lens,'high')
 assert.equal(trace.errors.length,0);assert(trace.frames.length>5)
 trace.complete=true
 console.log('PASS',trace.frames.length,'chronological frames, original CDP timestamps',trace.frames.at(-1).t-trace.frames[0].t)
}finally{
 save()
 await browser.close()
}

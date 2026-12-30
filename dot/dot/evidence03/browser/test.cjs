/* Real local file / no URL parameters / no debug handles / ordinary user controls. */
'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright'),crypto=require('node:crypto')
const {pathToFileURL}=require('node:url')
const [src,mode,out]=process.argv.slice(2)
const base=path.resolve(src),hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const touch=mode.includes('touch'),large=mode.includes('large'),report={file:path.basename(base),engine:null,SHA256:hash(fs.readFileSync(base)),mode,off:true,queryString:'',errors:[],network:[],frames:[],checks:[]}
fs.mkdirSync(out,{recursive:true})
const go=Date.now()
;(async()=>{
const ch=process.env.CHROME_LIB?(await import(process.env.CHROME_LIB)).default:null
const b=await chromium.launch(ch?{executablePath:await ch.executablePath(),args:[...ch.args]}:{headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})})
report.engine=b.version()
const viewport=touch?{width:390,height:844}:large?{width:1366,height:768}:{width:846,height:545}
const p=await b.newPage({locale:'zh-CN',viewport,hasTouch:touch,timezoneId:'Asia/Shanghai'})
p.setDefaultTimeout(80000)
p.on('pageerror',e=>report.errors.push(e.message.slice(0,250)))
p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,210))})
p.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url().slice(0,90))})
const check=(text,v)=>{report.checks.push([text,!!v]);assert.ok(v,text)}
const click=async s=>{if(touch)await p.locator(s).first().tap();else await p.locator(s).first().click()}
const lens=async k=>p.locator('#lake[data-lens="'+k+'"]').waitFor({state:'visible'})
const snap=async n=>{
 const frame=await p.evaluate(async()=>{
   const c=document.getElementById('lake'),gl=c.getContext('webgl2'),e=gl.getError()
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   gl.flush()
   while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)await new Promise(resolve=>setTimeout(resolve,25))
   gl.deleteSync(fence)
   const get=s=>document.querySelector(s)
   const text=s=>get(s)?.innerText?.trim().slice(0,100)
   const pane=!!get('#map-layer:not([hidden])')
   const rects=[],over=[]
   for(const el of document.querySelectorAll(pane?'#map-layer button':'#hud button:not(#markers button)')){
     const r=el.getBoundingClientRect(),style=getComputedStyle(el)
     if(r.width<2||r.height<2||style.visibility!=='visible'||style.opacity==='0'||r.bottom<0||r.top>innerHeight||el.closest('#list'))continue
     const x=r.x+r.width*.5,y=r.y+r.height*.5,node=document.elementFromPoint(x,y)
     const key=el.dataset.act||el.id||el.className
     const seen=!!node&&node.closest('button')===el
     const item={key,name:(el.innerText||el.title||'').trim().slice(0,28),seen,box:[r.left,r.top,r.right,r.bottom].map(Math.round)}
     rects.push(item)
     if(r.right>innerWidth+1||r.x< -1||!seen)over.push(key)
   }
   return {window:[innerWidth,innerHeight],canvas:[c.width,c.height],size:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],gpu:e,area:text('#area'),mode:c.dataset.lens,button:text('[data-act="view"]'),notice:text('#note'),menu:pane,rects,over}
 })
 const img=await p.screenshot({path:path.resolve(out,n+'.jpg'),quality:92})
 frame.bytes=img.length;frame.capture=hash(img);frame.elapsedMs=Date.now()-go;frame.name=n
 report.frames.push(frame)
 console.log(n,frame.area,frame.mode,frame.gpu,frame.button,frame.over.join(','),frame.elapsedMs)
 check(n+' actual WebGL2',frame.gpu===0)
 check(n+' nonempty image',img.length>24000)
}
try{
 await p.context().setOffline(true)
 await p.goto(pathToFileURL(base).href,{waitUntil:'load'})
 await p.locator('body[data-ready=true]').waitFor({state:'attached'})
 await p.evaluate(()=>document.fonts.ready)
 await snap('01-first')
 check('direct first screen',report.frames[0].area==='武状元坊'&&report.frames[0].mode==='high')
 if(mode.includes('tour')){
   await click('#map-btn');await p.locator('#map-layer:not([hidden])').waitFor()
   const entries=await p.locator('#list [data-place]').evaluateAll(s=>s.map(b=>({n:b.dataset.place,title:b.innerText.slice(0,30)})))
   report.choices=entries
   check('31 destinations',entries.length===31)
   const ji=entries.find(z=>z.title.includes('集贤亭'))
   check('Jixian available',!!ji)
   await snap('02-map')
   await click('#list [data-place="'+ji.n+'"]')
   await p.waitForFunction(()=>document.getElementById('area').innerText.includes('集贤亭'))
   await p.waitForTimeout(450)
   await snap('03-Ji')
   check('selected location',report.frames.at(-1).area.includes('集贤亭'))
 }else{
   if(touch)await click('[data-act="view"]');else await p.keyboard.press('v')
   await lens('shoulder');await snap('02-shoulder')
   await click('[data-act="view"]');await lens('eye');await snap('03-human')
   check('screen changed at each mode',new Set(report.frames.map(f=>f.capture)).size===3)
 }
 check('zero errors',!report.errors.length)
 check('no network',!report.network.length)
}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

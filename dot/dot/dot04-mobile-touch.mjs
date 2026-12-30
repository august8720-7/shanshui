// Real touch events from a mobile-sized Chromium; this does not claim a phone GPU.
import assert from 'node:assert/strict'
import {start} from '../tests/browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const base=process.env.BASE||pathToFileURL(resolve(process.argv[2]||'exports/WestLake-Dot04.html')).href
const out=process.env.OUT||'qa04/mobile-real'
const W=+(process.env.W||390),H=+(process.env.H||844)
await mkdir(out,{recursive:true})
const {page:p,browser}=await start(W,H,{hasTouch:true})
const results=[],errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push('external '+r.url().slice(0,100))})
const tap=async s=>p.locator(s).first().tap()
const visible=s=>p.locator(s).first().isVisible()
const state=async id=>{
 const v=await p.evaluate(()=>{
  const q=s=>document.querySelector(s),canvas=q('#lake')
  const card=q('#lake-overview'),a=q('.atlas-detail-open'),controls=q('.voyage')
  const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}
  return {loc:q('#area').textContent,lens:canvas.dataset.lens,route:q('#route-name').textContent,
   d:+q('#position').value,progress:q('#length').textContent,playing:q('[data-act=pause]').getAttribute('aria-label')==='暂停游览',
   modal:!q('#map-layer').hidden,card:rect(card),toolbar:rect(controls),scope:card.classList.contains('is-local'),
   point:a.querySelector('canvas').dataset.position,globalOpen:a.getAttribute('aria-label'),
   loaded:q('.voyage:not([hidden])')!==null,errors:canvas.getContext('webgl2').getError(),
   visible3D:[...document.querySelectorAll('#hud button,#joystick')].map(e=>{
    const b=e.getBoundingClientRect();if(!b.width||!b.height)return null;
    const best=document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)?.closest('button,#joystick')
    return [e.dataset.act||e.dataset.mode||e.id||e.className,b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight,e===best]
   }).filter(Boolean)}
 })
 results.push({id,...v})
 assert.equal(v.errors,0)
 assert(v.visible3D.every(x=>x[1]&&(v.modal||x[2])),JSON.stringify(v.visible3D.filter(v=>!v[1]||!v[2])))
 console.log(id,v.loc,v.lens,v.d,v.modal,v.scope)
 return v
}
const shot=name=>p.screenshot({path:out+'/'+name+'.jpg',quality:94})
const cdp=await p.context().newCDPSession(p)
const direct=(type,list)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:list})
try{
 await p.context().setOffline(true)
 await p.goto(base)
 await p.waitForSelector('body[data-ready=true]',{timeout:34000})
 const a=await state('entry');assert.equal(a.loc,'武状元坊');assert(!a.modal&&!a.scope)
 await tap('.atlas-detail-open');assert(await visible('#map-layer'))
 await tap('#tabs [data-tab="trips"]')
 await tap('#list [data-start="yuhu"]')
 await tap('.voyage [data-act=pause]')
 let b=await state('route')
 assert(b.loaded&&!b.playing)
 const prior=b.d
 const bar=p.locator('#position')
 const box=await bar.boundingBox(),x=box.x+box.width*.055,y=box.y+box.height/2
 await direct('touchStart',[{x,y,id:1}])
 await direct('touchMove',[{x:Math.round(x+24),y:Math.round(y),id:1}])
 await direct('touchEnd',[])
 b=await state('scrubbed')
 assert(b.d>prior+15&&b.d<=195,JSON.stringify([prior,b.d]))
 await shot('trail')
 await tap('.atlas-zoom-toggle');const d=await state('local')
 assert(d.scope&&d.d===b.d)
 await tap('.atlas-zoom-toggle');assert(!(await state('whole')).scope)
 await tap('.atlas-detail-open')
 const m=await state('map')
 assert(m.modal&&m.loc===b.loc&&m.d===b.d)
 assert.equal(await p.locator('#list [data-place]').count(),31)
 await shot('whole-map')
 await tap('#map-layer .close-button')
 const r=await state('resume')
 assert(r.d===b.d&&r.loc===b.loc&&r.lens===b.lens&&r.playing===b.playing)
 await tap('.quick [data-act=view]');await p.waitForFunction(()=>document.getElementById('lake').dataset.lens==='shoulder');assert((await state('near')).lens==='shoulder')
 await shot('near')
 assert.deepEqual(errors,[])
}finally{await writeFile(out+'/report.json',JSON.stringify({base,W,H,noQuery:true,screen:'simulated touch',results,errors},null,2)+'\n');await browser.close()}

// Real no-query, file:// by default. A first visit and a second visit
// must not put checkmarks on an unrelated constructor preview camera.
import {start} from '../tests/browser.mjs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {BASE=pathToFileURL(resolve('exports/WestLake-Dot03.html')).href,TOUCH='1',OUT='QA03/wayfinder',W,H}=process.env
const touch=TOUCH==='1',off=BASE.startsWith('file:')
const {page,browser}=await start(+(W||390),+(H||844),{hasTouch:touch})
const report={touch,off,errors:[],checks:[]}
mkdirSync(OUT,{recursive:true})
const write=()=>writeFileSync(OUT+'/report.json',JSON.stringify(report,null,2))
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,230))})
page.on('requestfailed',r=>report.errors.push(r.url().slice(0,100)))
if(off)page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push('external')})
page.setDefaultTimeout(180000)
const click=sel=>touch?page.locator(sel).first().tap():page.locator(sel).first().click()
async function sample(stage,image=false){
 const q=await page.evaluate(()=>{
  const map=document.querySelector('#atlas')
  return {size:[innerWidth,innerHeight],current:document.querySelector('#area').textContent,
   here:map.getAttribute('aria-label'),gl:document.querySelector('#lake').getContext('webgl2').getError(),
   links:document.querySelectorAll('#list button[data-place]').length,
   locations:[...document.querySelectorAll('#list [aria-current="location"]')].map(b=>b.dataset.place),
   visited:[...document.querySelectorAll('#list .walked')].map(b=>b.closest('[data-place]').dataset.place),
   visible:[...document.querySelectorAll('#list button[data-place]:not([hidden])')].map(b=>b.dataset.place),
   found:document.querySelector('#spot-count').textContent,
   empty:!document.querySelector('#spot-empty').hidden,overflow:document.querySelector('.map-panel').scrollWidth-document.querySelector('.map-panel').clientWidth,
   tall:document.querySelector('#list').clientHeight}
 })
 console.log(stage,q.here,q.visible.length,q.found,'overflow',q.overflow)
 report.checks.push({stage,...q})
 if(image)await page.screenshot({path:OUT+'/'+stage+'.jpg',quality:95})
 write();assert.equal(q.gl,0);assert.deepEqual(report.errors,[]);assert(q.overflow<3)
 return q
}
try{
 if(off)await page.context().setOffline(true)
 await page.goto(BASE,{waitUntil:'load'})
 await page.waitForSelector('body[data-ready=true]')
 await page.evaluate(()=>document.fonts.ready)
 await click('#map-btn')
 const initial=await sample('initial',true)
 assert(initial.links===31&&initial.here==='在此 · 武状元坊'&&initial.visible.length===31)
 assert.deepEqual(initial.locations,['wuzhuang'])
 assert(!initial.visited.includes('chang'))
 await click('[data-act="center"]')
 await sample('location',true);await click('[data-act="fit"]')
 const input=page.locator('#spot-search')
 await input.fill('无关地名')
 const zero=await sample('no-match')
 assert.equal(zero.empty,true);assert.equal(zero.visible.length,0)
 await input.fill('桥')
 const bridges=await sample('bridges')
 assert(bridges.visible.includes('duan')&&bridges.visible.includes('baybridge'))
 await input.press('Escape')
 const clear=await sample('clear')
 assert.equal(clear.visible.length,31)
 await input.fill('集贤亭')
 const one=await sample('focus',true)
 assert.deepEqual(one.visible,['ji'])
 if(touch)await click('#list [data-place="ji"]')
 else await input.press('Enter')
 await page.waitForFunction(()=>document.querySelector('#map-layer').hidden&&document.querySelector('#area').textContent==='集贤亭')
 await click('#map-btn')
 const ji=await sample('arrived',true)
 assert.equal(ji.here,'在此 · 集贤亭')
 assert.deepEqual(ji.locations,['ji']);assert(ji.visited.includes('wuzhuang'))
 assert(!ji.visited.includes('chang'))
 await click('[data-tab="trips"]');assert.equal(await page.locator('#list [data-start]').count(),7)
 await click('#visited')
 await click('[data-tab="places"]')
 assert.equal((await sample('reset')).visible.length,31)
 assert.deepEqual(report.errors,[])
 console.log('PASS map roles, 31 destinations, search, cleared query, seven tours')
}finally{write();await browser.close()}

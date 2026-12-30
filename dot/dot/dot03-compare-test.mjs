// Static HTML only. This does not run the game. No network or GPU required.
import path from 'node:path'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const [target='exports/WestLake-Dot03-51Views.html',out='QA03/test-viewer']=process.argv.slice(2)
const link=pathToFileURL(path.resolve(target)).href
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,
 args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']})
const errors=[],reports=[]
async function run(width,height,touch=false){
 const ctx=await browser.newContext({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch,acceptDownloads:true})
 const pg=await ctx.newPage()
 pg.on('pageerror',e=>errors.push(e.message))
 pg.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('remote request')})
 pg.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
 pg.setDefaultTimeout(8500)
 const pick=selector=>pg.locator(selector)
 const click=selector=>touch?pick(selector).tap():pick(selector).click()
 const wait=()=>pg.waitForFunction(()=>document.querySelector('#loading').hidden&&document.querySelector('#new').naturalWidth===1440)
 const capture=async id=>{
  await wait()
  const r=await pg.evaluate(()=>{
   const rect=e=>{const a=e.getBoundingClientRect();return [a.x,a.y,a.width,a.height].map(x=>Math.round(x*10)/10)}
   const visible=[...document.querySelectorAll('header,.column,.switch,[data-side],.controls,.key,.paging,#imageBox,#viewport,.caption>p,.title h2')].filter(e=>e.getClientRects().length)
   const q=visible.filter(e=>{
    const v=e.getBoundingClientRect()
    const clippedZoom=e.id==='imageBox'&&getComputedStyle(e).overflowX==='hidden'
    return v.x<-.6||v.right>innerWidth+.6||(!clippedZoom&&e.clientWidth<e.scrollWidth-1)
   })
   const wrong=[]
   // Zoom is purposefully clipped. Each layer must fill its parent's
   // entire rectangle and the two images must share the same transform.
   const outer=document.querySelector('#imageBox').getBoundingClientRect()
   let prior
   for(const im of document.querySelectorAll('#imageBox img')){
    const box=im.getBoundingClientRect()
    if(!box.width||!box.height)continue
    if(box.x>outer.x+.6||box.y>outer.y+.6||box.right<outer.right-.6||box.bottom<outer.bottom-.6)wrong.push(['uncovered',im.id,rect(im)])
    if(prior&&['x','y','width','height'].some(k=>Math.abs(box[k]-prior[k])>.2))wrong.push(['misaligned',im.id,rect(im)])
    prior=box
   }
   for(const group of [['.title','.switch'],['.key','.paging'],['.key','#instruction'],['.paging','#instruction'],['.brand','.tools']]){
    const a=group.map(e=>document.querySelector(e).getBoundingClientRect())
    if(Math.min(a[0].right,a[1].right)-Math.max(a[0].x,a[1].x)>1&&Math.min(a[0].bottom,a[1].bottom)-Math.max(a[0].y,a[1].y)>1)wrong.push(group)
   }
   return {uri:location.hash,title:document.querySelector('#title').textContent,size:[innerWidth,innerHeight],
    bounds:rect(document.querySelector('#imageBox')),outside:q.map(e=>[e.id||e.className,rect(e)]),wrong,
    decoded:[...document.querySelectorAll('#imageBox img')].map(i=>[i.naturalWidth,i.naturalHeight])}
  })
  reports.push({id,...r})
  console.log(id,r.size.join('x'),r.title,r.bounds.join(' '),JSON.stringify(r.outside),JSON.stringify(r.wrong))
  if(id!=='survey')await pg.evaluate(async()=>{await Promise.all([...document.querySelectorAll('.thumb[src]')].map(i=>i.decode().catch(()=>null)))})
  if(id!=='survey')await pg.screenshot({path:path.join(out,id+'.jpg'),quality:92})
  if(!process.env.SURVEY){assert.deepEqual(r.wrong,[]);assert.deepEqual(r.outside,[])}
  assert.deepEqual(r.decoded,[[1440,900],[1440,900]])
  assert.ok(Math.abs(r.bounds[2]-r.bounds[3]*1.6)<.25&&r.bounds[3]>75)
 }
 try{
  await pg.goto(link+(touch?'#fish':''),{waitUntil:'load'})
  await capture(touch?'mobile':'desk')
  assert.equal(await pick('.item').count(),51)
  assert.equal(await pick('#title').innerText(),touch?'花港观鱼':'集贤亭夕照')
  await click('#scope')
  assert.ok(await pick('#field').isVisible())
  assert.equal(await pick('#siteName').innerText(),await pick('#title').innerText())
  assert.match(await pick('#made').innerText(),touch?/锦鲤/:/水阁/)
  assert.ok((await pick('#limit').innerText()).length>15)
  assert.ok(await pick('#field').evaluate(d=>d.clientWidth===d.scrollWidth&&d.clientHeight===d.scrollHeight))
  await capture(touch?'mobile-field':'desk-field')
  await click('#field [data-hide]')
  assert.ok(!await pick('#field').isVisible())
  const z=await pick('#imageBox').boundingBox()
  const y=z.y+z.height*.47,x=v=>Math.round(z.x+v*z.width)
  if(!touch){
   await pg.mouse.move(x(.5),y);await pg.mouse.down()
   await pg.mouse.move(x(.765),y,{steps:5});await pg.mouse.up()
   assert.ok(Math.abs(76.5-Number(await pick('#divider').getAttribute('aria-valuenow')))<1)
   await pg.mouse.move(x(.78),y);await pg.mouse.wheel(0,-330)
   await pg.waitForFunction(()=>document.querySelector('#reset').innerText!=='1×')
   await capture('zoom')
   await pg.keyboard.press('0');await pg.keyboard.press('d')
   await wait();assert.equal(await pick('#title').innerText(),'入夜西廊')
   await click('[data-side=new]');assert.ok(!await pick('#divider').isVisible())
   await pg.keyboard.press('2')
   assert.ok(await pick('#divider').isVisible())
   await pick('#divider').focus();await pg.keyboard.press('Home')
   assert.equal(await pick('#divider').getAttribute('aria-valuenow'),'0')
   await pg.keyboard.press('ArrowRight')
   assert.equal(await pick('#divider').getAttribute('aria-valuenow'),'2')
   await click('[data-side=both]')
   await click('#help');assert.ok(await pick('#about').isVisible())
   await pg.keyboard.press('Escape')
   await pick('#kind').selectOption('site')
   assert.equal(await pick('.item').count(),31)
   await pick('#area').selectOption('1')
   assert.equal(await pick('.item').count(),7)
   await pick('#find').fill('空白词组')
   assert.equal(await pick('.item').count(),0)
   await click('#clear');await pick('#find').fill('武状元坊')
   await click('[data-entry="0"]');await wait()
   await click('#saveFrame')
   const expected=await pg.evaluate(()=>JSON.parse(document.querySelector('#metadata').textContent).data[0].sums)
   for(const [i,key] of ['#saveold','#savenew'].entries()){
    const pending=pg.waitForEvent('download')
    await click(key);const d=await pending
    const hash=createHash('sha256').update(fs.readFileSync(await d.path())).digest('hex')
    assert.equal(hash,expected[i]);await d.delete()
    console.log('native frame hash matches',key,hash.slice(0,16))
   }
   await pg.keyboard.press('Escape');await pick('#find').fill('')
   await pg.evaluate(()=>document.activeElement.blur())
   await pg.keyboard.press('f');await capture('focus')
   await pg.keyboard.press('Escape')
   const probes=[[1920,1080],[1440,900],[1366,768],[1136,640],[1051,650],[1050,680],[846,545],[768,1024],[692,568],[686,660],[640,360],[390,844],[360,640],[320,568]]
   for(const [a,b] of probes){
    await pg.setViewportSize({width:a,height:b})
    await pg.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    await capture('survey')
   }
  }else{
   const client=await ctx.newCDPSession(pg)
   const send=(type,pts)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({id:i+1,x,y}))})
   await send('touchStart',[[x(.5),y]])
   await send('touchMove',[[x(.26),y]])
   await send('touchEnd',[])
   assert.ok(Number(await pick('#divider').getAttribute('aria-valuenow'))<30)
   await send('touchStart',[[x(.35),y],[x(.55),y]])
   await send('touchMove',[[x(.16),y],[x(.84),y]])
   await send('touchEnd',[])
   assert.ok((await pick('#reset').innerText())!=='1×')
   await capture('mobile-pinch')
   await click('#reset');await click('#listButton')
   assert.ok(await pick('#directory').isVisible())
   await capture('mobile-index')
   await pick('#find').fill('霁虹桥')
   await click('[data-entry="5"]')
   await wait();assert.ok(!await pick('#directory').isVisible())
   await capture('mobile-bridge')
   await click('#zen');await capture('mobile-focus')
   await click('#zen')
   await click('#readList');await pick('#kind').selectOption('extra')
   assert.equal(await pick('.item').count(),20)
   await click('#shut')
   await pg.setViewportSize({width:844,height:390});await pg.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   await capture('landscape')
   await click('#help');await click('#readScope')
   assert.equal(await pick('#siteName').innerText(),'霁虹桥')
   assert.ok(await pick('#field').isVisible())
   await click('#field [data-hide]')
  }
 }finally{
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({reports,errors},null,2))
  await ctx.close()
 }
}
try{
 await run(1280,720)
 await run(390,844,true)
 assert.deepEqual(errors,[])
 console.log('PASS',reports.length,'layouts / states, 51 entries, keyboard, pointer, touch, SHA-256')
}finally{await browser.close()}


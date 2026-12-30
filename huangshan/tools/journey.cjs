// Browser-level desktop acceptance, without touching the original RC03 snapshots.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const capture=require('./capture.cjs'),film=require('./film.cjs')
const lakeWalk=require('./lake-walk.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const out=path.resolve(__dirname,'../.build',process.argv[2]||'journey')
fs.mkdirSync(out,{recursive:true})
const base='http://127.0.0.1:8125/'
async function run(){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const context=await browser.newContext({viewport})
 const page=await context.newPage()
 const errors=[],results=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-500))})
 page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 const log=(...row)=>{results.push(row);console.log(...row)}
 const item=q=>page.locator(q),click=q=>item(q).click({timeout:8000}),wait=ms=>page.waitForTimeout(ms)
 const press=key=>page.keyboard.press(key)
 const recording=!!process.env.FILM
 const dwell=ms=>recording?wait(ms):Promise.resolve()
 const stage=name=>item('#simple25[data-stage="'+name+'"]').waitFor({timeout:15000})
 const shot=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:90,type:'jpeg'})
 const ready=()=>page.waitForFunction(()=>document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival')?.hidden,null,{timeout:100000})
 const seek=async()=>Number(await item('#hsWalkSeek').inputValue())
 const at=async()=>await item('#simplePlaceName').textContent()
 const go=async(params,dev='')=>{await page.goto('about:blank');await page.goto(base+'huangshan/'+dev+'#'+new URLSearchParams(params));await ready()}
 const pick=async(name)=>{await click('#hsNearby');await dwell(690);await item('#hsSearch').fill(name);await dwell(960);await click('#hsNearRows [data-point="'+name+'"]')}
 const returnTrip=async()=>{
   const d=await seek();await press('o');await stage('overlook')
   await dwell(1900);await press('Escape');await stage('walk');assert.equal(await seek(),d)
   await dwell(1010);await press('o');await stage('overlook');await dwell(1250)
   await click('#hsOverPins [data-point="排云型旅"]');await stage('place');assert.match(await at(),/排云型旅/);log('O/Esc/first pin',d)
 }
 let recorder
 try{
  if(recording){
    recorder=await capture(page,out,errors,2)
    await recorder.start('portfolio')
  }
  await page.goto(base);await wait(1500);await shot('gallery');await dwell(900);recorder?.log('enter-mountain')
  await click('a[href="./huangshan/"]');await ready();await stage('gate');await wait(800);await shot('gate')
  assert.match(await at(),/东大门/)
  await dwell(1820)
  await click('.hsInset div button');await dwell(780);assert(await item('.hsInset canvas').isHidden())
  await click('.hsInset div button');await dwell(650);await click('.hsInset button[title]')
  await item('#simpleAtlasDialog[data-atlas-ready=true]').waitFor();await shot('map');await dwell(2400);await click('#simpleAtlasDialog [data-dismiss]')
  await dwell(1040);await click('#simplePrimary');await stage('station');log('station',await at());assert.match(await at(),/白亭/)
  await dwell(1460);recorder?.log('ropeway');await click('#simplePrimary');await stage('rail');await wait(1500)
  await click('#simplePrimary');await wait(450);assert.match(await item('#simplePrimary').innerText(),/继续/);await shot('cable');await dwell(830)
  await click('#simplePrimary')
  await page.waitForFunction(()=>!/(暂停|继续乘车)/.test(document.querySelector('#simplePrimary').innerText),null,{timeout:48000})
  log('arrival',await item('#simpleNext').innerText());await shot('upper');await dwell(1850);recorder?.log('trail')
  await click('#simplePrimary');await stage('walk');await wait(1100)
  let d=await seek()
  await click('#hsAuto');await wait(1800);await dwell(2110);assert(await seek()>d)
  await page.keyboard.down('w');await wait(600);await page.keyboard.up('w')
  assert.equal(await item('#hsAuto').getAttribute('aria-pressed'),'false')
  await wait(900);const halt=await seek();await wait(600);assert(Math.abs(await seek()-halt)<.06)
  log('takeover',d,halt)
  await click('#hsLine');await wait(350);await shot('line');await dwell(1380);await click('#hsLine')
  await page.mouse.move(760,430);await page.mouse.down();await page.mouse.move(870,510,{steps:recording?46:14});await page.mouse.up()
  await page.mouse.wheel(0,76);await wait(620);await click('#simpleReset');await wait(500)
  await click('#hsAuto');await wait(850);await click('#hsAuto');await wait(450);await shot('walk')
  await click('#hsTrailAhead');await item('#hsNearDialog[open]').waitFor();await shot('fork');await dwell(2400)
  await click('#hsNearDialog [data-dismiss]')
  const origin=await seek()
  await dwell(1040);recorder?.log('sunrise');await click('#hsVista');await wait(1500);await shot('sunrise')
  if(recording){await press('u');await wait(3100)}
  await page.mouse.move(820,420);await page.mouse.down();await page.mouse.move(972,478,{steps:recording?84:24});await page.mouse.up()
  await page.mouse.wheel(0,-160);await wait(450)
  if(recording){await wait(2440);await press('u');await wait(600)}
  await click('#hsGolden');await wait(900);await shot('hills')
  if(recording){
    for(const name of ['pine-overlook','canyon-overlook']){
      recorder.log(name);await press('ArrowRight');await wait(990)
      await press('u');await wait(4190);await press('u');await wait(620)
    }
  }
  await press('Escape');await wait(520)
  assert.equal(await seek(),origin)
  assert(!await item('#hsPanorama').isVisible())
  log('vista returned',origin)
  await press('m');await item('#simpleAtlasDialog[open]').waitFor();await dwell(1750);await click('#simpleAtlasDialog [data-dismiss]')
  await dwell(1150);await click('#hsTurn');await wait(950);await shot('reverse')
  log('reverse',await item('#hsSegmentTitle').innerText());await click('#hsTurn');await wait(640)
  await returnTrip();await dwell(1800);recorder?.log('local-spots')
  await pick('迎客松');await wait(850);await shot('pine');await dwell(1330)
  for(const mode of ['日出','雾凇','晴昼']){
    await item('#hsSky').selectOption({label:mode});await wait(900);await shot(mode);await dwell(1060)
  }
  await pick('光明顶');await wait(1500);await shot('summit');await dwell(820)
  await pick('西海大峡谷');await wait(1400);await shot('canyon');assert.match(await item('#simpleCaption').innerText(),/受限/)
  await dwell(900);await click('#simplePrimary');await item('#hsNearDialog[open]').waitFor();await dwell(2010)
  await click('#hsNearDialog [data-dismiss]')
  for(const name of recording?['黄山南大门']:['黄山北大门','黄山西大门','黄山南大门']){
    await dwell(720);await click('#simpleStart');await dwell(1350);await click('#simpleGateRows [data-point="'+name+'"]')
    await stage('gate');if(name.includes('南')){await wait(820);await shot('south')}
    log(name,await item('#simpleNext').innerText())
    if(!name.includes('南'))assert.match(await item('#simplePrimary').innerText(),/附近/)
  }
  await dwell(1140);await click('#simplePrimary');assert.match(await at(),/慈光阁/);await dwell(1940)
  recorder?.log('return-portfolio')
  await click('#hsPortfolio');await item('a[href="./westlake/"]').waitFor();await dwell(1610)
  recorder?.log('enter-lake');await click('a[href="./westlake/"]')
  await page.waitForFunction(()=>window.dev?.night?.shore&&document.body.dataset.ready==='true',null,{timeout:90000})
  await wait(1650);await shot('westlake')
  await dwell(1390);recorder?.log('walk-lake');await lakeWalk(page,{log,shot,dwell,mark:n=>recorder?.log(n)})
  await click('#suite-return');await item('a[href="./huangshan/"]').waitFor()
  log('both entries',page.url());assert.equal(page.url(),base)
  if(!recording){
   for(const m of ['no-preference','reduce']){
    await page.emulateMedia({reducedMotion:m})
    for(const distance of ['95','530']){
     await go({walk:'十八罗汉峰站,石笋矼',d:distance},'?dev=1');await stage('walk');await wait(450)
     assert.equal(await seek(),Number(distance));await returnTrip()
    }
    if(m==='no-preference'){
     await go({walk:'排云型旅,丹霞峰',d:120},'?dev=1');await stage('walk');await wait(700)
     const xy=await page.evaluate(()=>{
       const {route,camera,T}=__hs,p=new T.Vector3().copy(route.cursor.route.at(route.cursor.d+4)).project(camera)
       return [(1+p.x)*innerWidth*.5,(1-p.y)*innerHeight*.5]
     })
     await page.mouse.click(...xy);await wait(1300);assert(await seek()>120.15);log('point and walk',await seek())
     await page.keyboard.down('s');await wait(1100);await page.keyboard.up('s');await wait(520)
     const here=await seek()
     await wait(590);assert(Math.abs(here-await seek())<.07)
     await click('#hsAuto');await wait(620);await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
     assert.equal(await item('#hsAuto').getAttribute('aria-pressed'),'false')
     await wait(620);const post=await seek();await wait(350);assert(Math.abs(post-await seek())<.07)
     log('manual override and blur',here,post)
    }
   }
   const coverage=await page.evaluate(async()=>{
    const {catalog}=await import('./h-catalog.mjs'),{graph,route}=__hs,errors=[]
    let active=0,limited=0
    for(const q of catalog){
      if(q.kind==='junction')continue
      document.querySelector('#hsNearby').click()
      const s=document.querySelector('#hsSearch');s.value=q.name;s.dispatchEvent(new Event('input'))
      const el=Array.from(document.querySelectorAll('#hsNearRows [data-point]')).find(e=>e.dataset.point===q.name)
      if(!el)errors.push(q.name)
      else {el.click();await new Promise(requestAnimationFrame)
        if(document.querySelector('#simple25').dataset.stage==='walk')errors.push('unexpected walk '+q.name)
        if(document.querySelector('#simpleCaption').innerText.includes('受限'))limited++
        active++
      }
    }
    let closed=0,offered=0
    for(const road of graph.roads){
      const c=graph.closed(road),offer=graph.choices(road)
      if(c)closed++
      if(offer)offered++
      if(c&&offer)errors.push('closed road offered')
    }
    return {active,limited,roads:graph.roads.length,closed,offered,errors}
   })
   log('coverage',coverage);assert.deepEqual(coverage.errors,[])
  }
  await wait(800);await dwell(1300)
  assert.deepEqual(errors,[]);log('PASS')
 }catch(e){console.log(await item('body').innerText().then(t=>t.slice(0,380)),errors.slice(0,3));await shot('error');throw e}
 finally{
  try{if(recorder)await recorder.close()}
  finally{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({viewport,results,errors},null,2));await context.close();await browser.close()}
 }
 if(recording)await film(out)
}
run().catch(e=>{console.error(e);process.exitCode=1})

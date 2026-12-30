// Desktop contract for the independent player. Actions go through the
// visible controls or documented deep links; probes observe, never relocate.
const {chromium}=require('../../dot/node_modules/playwright')
const {viewport}=require('./desktop-view.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const tag=process.argv[2]
assert(tag&&/^[\w-]+$/.test(tag))
const options=process.argv.slice(3),parts=options.filter(t=>!t.startsWith('--'))
const on=k=>!parts.length||parts.includes(k)
const dir=path.join(__dirname,'../.build',tag),file=k=>path.join(dir,k)
fs.mkdirSync(dir)
const report={viewport,passed:[],issues:[],samples:[],input:[],errors:[],ready:false}
const data=()=>fs.writeFileSync(file('summit.json'),JSON.stringify(report,null,2))
const suite='http://127.0.0.1:8125/'
const gap=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
const strict=(a,b,name,pose=true)=>{
 assert.equal(b.id,a.id,name+' edge')
 assert.equal(b.sign,a.sign,name+' orientation')
 assert(gap(a.pos,b.pos)<.00001,name+' displacement '+gap(a.pos,b.pos))
 if(pose){
   assert(gap(a.eye,b.eye)<.076,name+' view '+gap(a.eye,b.eye))
   assert(Math.abs(a.fov-b.fov)<.066,name+' lens')
 }
}
async function main(){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await browser.newPage({viewport})
 const blocked=[]
 p.on('pageerror',e=>report.errors.push(e.stack?.slice(0,1060)))
 p.on('response',r=>{
   if(r.status()>=400)report.errors.push([r.url(),r.status()])
   if(/experience-h-|\/h-experience|h-graph\.mjs|public-map.mjs/.test(r.url()))blocked.push(r.url())
 })
 p.on('console',msg=>{if(msg.type()==='error')report.errors.push(msg.text().slice(-1800))})
 const wait=t=>p.waitForTimeout(t),key=k=>p.keyboard.press(k),click=sel=>p.locator(sel).click({timeout:4400})
 const ready=async()=>{
   await p.waitForFunction(()=>document.body?.dataset.ready==='true'&&document.querySelector('#welcome')?.hidden,null,{timeout:71000})
   assert(!await p.evaluate(()=>document.body.classList.contains('paper-only')))
   await wait(458)
 }
 const shot=n=>p.screenshot({path:file(n+'.jpg'),type:'jpeg',quality:95})
 const state=async(n,picture=false)=>{
   const row=await p.evaluate(()=>{
     const {graph,trip,view,camera,renderer,ui,section,stepping}=trek
     const at=trip.position(),snap=trip.snapshot(),map=ui.atlas
     const q=map.shot
     const pixel=q?.player
     const world=pixel?map.view.world(pixel.x,pixel.y):null
     const z=document.querySelector('#atlas').open
     const patient=()=>trip.goal?.edge?trip.goal.edge.at(trip.goal.d):trip.goal?.key?graph.at(trip.goal.key):null
     const goal=patient()
     return {...snap,mode:view.mode,auto:trip.auto,label:document.querySelector('#here').textContent,at:trip.here(),
       pos:[at.x,at.y,at.z],eye:camera.position.toArray(),fov:camera.fov,
       map:z?{here:q.here,pixel,view:[map.view.w,map.view.h,map.view.scale],offset:Math.hypot(world.x-at.x,world.z-at.z),tag:q.playerTag,
         next:document.querySelector('#stageNames').textContent,feed:document.querySelector('#legNow').textContent,hit:q.hits.length}:null,
       sheets:[renderer.domElement.width,renderer.domElement.height],travelled:trip.travelled.length,
       choice:document.querySelector('#choice')?.innerText?.slice(0,174),remaining:trip.remaining(),
       target:goal?[goal.x,goal.y,goal.z]:null,atFork:trip.branch?.n,conflict:section.strength.value,
       barrierCount:stepping.markers.length,memory:renderer.info.memory}
   })
   report.samples.push({n,...row});data()
   if(picture)await shot(n)
   return row
 }
 const link=async fragment=>{
   const start='http://127.0.0.1:8125/huangshan/?debug=1#'+fragment
   await p.goto(start)
   await ready()
 }
 const drag=async(a,b,c,d,steps=19)=>{
   await p.mouse.move(a,b);await p.mouse.down()
   await p.mouse.move(c,d,{steps});await p.mouse.up()
 }
 const named=async name=>{
   await p.fill('#query',name)
   await click('#pins [data-name="'+name+'"]')
   await wait(123)
 }
 const pass=(name,t='')=>{
   assert.deepEqual(report.errors,[])
   report.passed.push(name);data();console.log('PASS',name,t)
 }
 try{
   await p.goto(suite)
   await p.waitForSelector('a[data-place="huangshan"]')
   await click('a[data-place="huangshan"]')
   await ready()
   assert((await p.locator('#here').innerText()).includes('东大门'))
   assert(!await p.evaluate(()=>!!window.__hs))
   await shot('normal')
   await click('#hud .suite')
   await p.waitForURL(suite)
   await link('start=east')
   const first=await state('start',true)
   assert.deepEqual(first.sheets,[1920,1080]);assert.equal(first.id,'court')
   assert(first.barrierCount>0)
   pass('opening')
   if(on('paper')){
     for(const [width,height] of [[1920,1080],[1366,768],[1000,690],[1600,900],[1280,720]]){
       await p.setViewportSize({width,height})
       await wait(164);await key('m');await wait(143)
       const all=await state('entire-'+width,true)
       assert(all.map.here&&all.map.offset<.000001&&all.map.hit>9)
       const {l,r,t,b}=all.map.tag
       assert(l>=0&&t>=0&&r<=all.map.view[0]&&b<=all.map.view[1])
       await click('#findHere')
       const close=await state('local-'+width)
       assert(close.map.here&&close.map.offset<.000001)
       assert(Math.abs(close.map.view[0]/2-close.map.pixel.x)<.01)
       const rect=await p.locator('#paper').boundingBox()
       const xy=(a,b)=>[rect.x+rect.width*a,rect.y+rect.height*b]
       await drag(...xy(.757,.489),...xy(.122,.681))
       const away=await state('away-'+width)
       assert(!away.map.here&&await p.locator('#locator').isVisible())
       await click('#locator')
       assert((await state('found-'+width)).map.here)
       await click('#layer');await wait(483);await shot('satellite-'+width);await click('#layer')
       await click('#outline');await key('Escape')
       const finish=await state('closed-'+width)
       strict(first,finish,'map',false)
     }
     await p.setViewportSize(viewport)
     await key('m')
     for(const name of ['东海索道','云谷索道','玉屏索道']){
       await named(name)
       const q=await state('lift-name-'+name,name==='东海索道')
       assert(q.map.here&&q.choice.includes('站')&&!q.choice.includes('附近可走处'))
       await click('#lookRoute');await wait(170)
       const here=await state('fit-'+name)
       assert(here.map.here)
     }
     await key('Escape');await wait(630)
     // A new search session must not recover a previous query from the
     // browser's editing stack, nor lose keyboard selection after a reset.
     await key('m')
     assert.equal(await p.locator('#query').inputValue(),'')
     await p.locator('#query').focus();await key('Control+z')
     assert.equal(await p.locator('#query').inputValue(),'')
     await p.fill('#query','光明顶');await key('Enter')
     assert((await p.locator('#choice').innerText()).includes('光明顶'))
     await key('Escape');await wait(386)
     pass('paper')
   }
   if(on('motion')){
     await key('Space');await wait(3481)
     assert((await state('moving')).auto)
     await p.keyboard.down('w');await wait(512);await p.keyboard.up('w')
     const manual=await state('manual',true)
     assert(!manual.auto&&manual.odo>9)
     await p.keyboard.down('a');await wait(362);await p.keyboard.up('a')
     await drag(1130,585,892,611,30);await p.mouse.wheel(0,-192);await wait(1594)
     const prior=await state('prior',true)
     await key('m');await wait(170);await named('光明顶')
     await click('#beginHere');await wait(1053)
     const top=await state('summit',true)
     assert.equal(top.at,'光明顶')
     await click('#previousStop');await wait(1070)
     const back=await state('back',true);strict(prior,back,'back')
     assert.equal(prior.travelled,back.travelled)
     await p.reload();await ready()
     const reopen=await state('refresh',true);strict(back,reopen,'refresh')
     assert.equal(back.travelled,reopen.travelled)
     await p.goForward();await wait(1300)
     strict(top,await state('forward'),'forward')
     await p.goBack();await wait(944)
     strict(back,await state('again'),'again')
     await key('0');await wait(1533)
     pass('restart')
   }
   if(on('view')){
     const start=await state('before-view')
     await key('v')
     await wait(443)
     const count=await p.locator('#gallery option').count()
     assert(count>=5)
     for(let i=0;i<count;i++){
       if(i)await key('ArrowRight')
       await wait(623)
       assert.equal(await p.locator('#gallery').evaluate(el=>el.selectedIndex),i)
       await key('u');await wait(257);await shot('scenic-'+i);await key('u')
     }
     await drag(863,401,1076,481);await p.mouse.wheel(0,260)
     await key('0');await key('Escape');await wait(841)
     strict(start,await state('after-view'),'vista')
     await key('o');await wait(454);await shot('aerial')
     await drag(816,440,989,508);await key('Escape');await wait(815)
     strict(start,await state('after-over'),'over')
     await key('u');await wait(260)
     assert(await p.locator('#position').isHidden())
     assert(await p.locator('#way').isHidden())
     assert(await p.locator('#credit').isVisible())
     await key('Escape');await wait(390)
     assert(await p.locator('#position').isVisible())
     const still=await state('before-quiet-tap')
     await key('u');await wait(211)
     await p.mouse.click(936,481);await wait(224)
     assert(await p.locator('#way').isVisible())
     strict(still,await state('after-quiet-tap'),'quiet click')
     await key('v');await key('u');await wait(209)
     await p.mouse.click(504,377);await wait(243)
     assert(await p.locator('#backView').isVisible())
     await key('Escape');await wait(266)
     strict(still,await state('after-quiet-look'),'quiet panorama')
     pass('views',count)
   }
   if(on('restrictions')){
     const source=JSON.parse(fs.readFileSync(path.join(__dirname,'../play/scenic-local-data.json')))
     const forbidden=new Set([...source.points.filter(q=>q.closed).map(q=>q.name),'松谷站','丹霞站','太平索道','西海地轨','西海大峡谷南口','西海大峡谷北口'])
     await key('m')
     for(const n of forbidden){
       await named(n)
       assert(await p.locator('#choice').isVisible(),n)
       assert(await p.locator('#beginHere').count()===0&&await p.locator('#depart').count()===0,n)
     }
     await shot('restricted');await key('Escape')
     for(const token of ['start=west','ride=太平索道','place=一线天','ride=西海地轨']){
       await link(token)
       const state0=await state('negative-'+token)
       assert.equal(state0.id,'court')
       assert((await p.locator('#notice').innerText()).includes('不可用'))
     }
     for(const [name,other] of [['西海饭店','路口094'],['路口094','西海饭店']]){
       await link('walk='+name+','+other+'&d=18')
       const near=await state('facade-'+name,true)
       assert(near.conflict>.99&&await p.locator('#conflict').isVisible())
       await key('v');await wait(430)
       assert((await state('hidden-'+name)).conflict===0)
       await key('Escape');await wait(670)
       strict(near,await state('old-pane-'+name),'conflict')
     }
     pass('restrictions',forbidden.size)
   }
   if(on('history')){
     for(const [i,pair] of ['walk=十八罗汉峰站,石笋矼&d=265','ride=east&at=.127','path=spring&m=270','path=east-board&m=2.562'].entries()){
       await link(pair)
       await key('Space');await wait(534)
       const mode=i%2?'o':'v'
       await key(mode);await wait(95)
       let q=await state('view-hold-'+i)
       assert(q.mode)
       await p.reload();await ready()
       const r=await state('restored-'+i)
       strict(q,r,'restore '+i,false)
       assert(!r.auto&&Math.abs(q.doors-r.doors)<.001)
       await key('m');await wait(324)
       const map=await state('located-'+i,i===1)
       assert(map.map.here&&map.map.offset<.0001)
       await key('Escape')
     }
     pass('view-refresh',4)
   }
   if(on('selected')){
     await link('walk=十八罗汉峰站,石笋矼&d=374')
     await key('m');await click('#findHere');await click('#upScale')
     const [x,y]=await p.evaluate(()=>{
       const {trip,ui}=trek
       const map=ui.atlas
       const {edge,d}=trip.current
       const p=document.querySelector('#paper').getBoundingClientRect()
       for(let i=92;i<195;i++){
         const q=edge.at(d-i),a=map.view.screen(q.x,q.z)
         if(a.x>65&&a.x<p.width-72&&a.y>111&&a.y<p.height-77&&
            !map.shot.hits.some(v=>a.x>=v.l-12&&a.x<=v.r+12&&a.y>=v.t-12&&a.y<=v.b+12))
           return [a.x+p.x,a.y+p.y]
       }
       throw Error('choose a visible section')
     })
     await p.mouse.click(x,y);await wait(194)
     assert(await p.locator('#depart').isVisible())
     await click('#depart');await wait(795);await key('Space');await wait(660)
     const from=await state('point',true)
     assert(from.goal?.id==='t12'&&from.remaining<200)
     await click('#routeMap')
     await wait(306)
     const shown=await state('review-point',true)
     assert(!shown.choice.includes('公里'))
     await key('Escape')
     const href=p.url()
     await p.goto('about:blank');await p.goto(href);await ready()
     const again=await state('copied-point')
     assert(gap(from.target,again.target)<.015)
     assert(Math.abs(again.remaining-from.remaining)<.015)
     pass('exact-map-target',from.remaining)
   }
   if(on('fork')){
     await link('path=spring&m=2869')
     await key('Space')
     await p.waitForFunction(()=>trek.trip.branch?.n==='温泉岔口',null,{timeout:18000})
     const fixed=await state('fork',true)
     await wait(645)
     assert.equal(fixed.d,(await state('fork-hold')).d)
     await key('1');await wait(3360)
     await p.keyboard.down('s')
     await p.waitForFunction(()=>!!trek.trip.branch,null,{timeout:32000})
     await p.keyboard.up('s')
     await wait(136)
     const returned=await state('returned')
     assert.equal(returned.atFork,'温泉岔口')
     await key('Escape');await key('Space');await wait(2733)
     const escape=await state('escape',true)
     assert(!escape.atFork&&gap(escape.pos,fixed.pos)>.9)
     pass('fork-return')
   }
   if(on('flat')){
     await p.goto(suite+'huangshan/trip.html#start=east')
     await p.waitForSelector('.paper-only[data-ready="true"]')
     await key('Space');await wait(670);await key('Space');await wait(230)
     await key('m');await click('#findHere');await wait(340);await shot('planar')
     assert.equal(await p.locator('#paper').getAttribute('data-player-visible'),'true')
     await key('Escape');await click('#three');await ready()
     const flat=new URLSearchParams(new URL(p.url()).hash.slice(1))
     assert(flat.get('path')==='court'&&Number(flat.get('m'))>.6)
     await shot('planar-to-real')
     pass('planar-return')
   }
   assert.deepEqual(blocked,[])
   report.ready=true
 }catch(error){
   report.issues.push(error.stack)
   console.log(report.errors);console.error(error)
   await shot('failure').catch(()=>{})
   throw error
 }finally{data();await browser.close()}
}
main().catch(()=>process.exitCode=1)

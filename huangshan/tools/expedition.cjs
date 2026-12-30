// Reproducible player camera audit. No injected coordinates, routes, materials
// or poses. In reference mode only the previous local sources are served.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {viewport}=require('./desktop-view.cjs')
const {ports,url,hash,reference}=require('./baseline.cjs')
const measureLake=require('./lake-cover.cjs')
const root=path.resolve(__dirname,'../..')
const [tag,...options]=process.argv.slice(2)
assert(tag&&/^[\w-]+$/.test(tag))
const out=path.join(root,'huangshan/.build',tag)
fs.mkdirSync(out,{recursive:true})
const file=name=>path.join(out,name)
const ref=options.includes('--l4')
const base=url(ports(ref).gallery)+'/huangshan/?dev=1'
const lake=url(ports(ref).lake)+'/'
const reducedMotion=options.includes('--reduced')?'reduce':'no-preference'
const linger=options.includes('--linger')
const list=options.filter(s=>/^\d+$/.test(s)).map(Number)
const errors=[],results=[]
let seed=20261227
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const delta=(min,max)=>(rand()<.5?1:-1)*Math.round(min+rand()*(max-min))
const save=()=>fs.writeFileSync(file('audit.json'),JSON.stringify({ref,baseline:ref?hash:null,linger,viewport,reducedMotion,errors,results},null,2))
function pick(all,n){
  assert(all.length>=n,'可用样本数不足 '+all.length+'/'+n)
  all=Array.from(all)
  for(let j=all.length-1;j>0;j--){
    const i=Math.floor(rand()*(j+1));[all[i],all[j]]=[all[j],all[i]]
  }
  return all.slice(0,n)
}
async function samplePlan(page){
  await page.goto(base)
  await page.waitForFunction(()=>window.__hs&&document.documentElement.dataset.details==='ready',null,{timeout:95000})
  const {paths,places}=await page.evaluate(async()=>{
    const {graph,route,height,clear}=__hs
    const {catalog}=await import('./h-catalog.mjs')
    const paths=graph.roads.filter(r=>!graph.closed(r)&&r.length>22).map(r=>graph.choices(r)).filter(Boolean)
      .map(t=>({pair:t.names,length:t.route.length}))
    const places=catalog.filter(p=>!['junction','gate'].includes(p.kind)&&!p.closed&&!route.policy.stop(p.name)
      &&!p.name.includes('站')&&!p.name.includes('索道')&&!/^西海大峡谷/.test(p.name)
      &&graph.pathLandmark(p.name,p.xz[0],p.xz[1],74,{height,stand:clear})).map(p=>p.name)
    return {paths,places}
  })
  console.log('available',places.length,paths.length)
  const sites=pick(places,Math.min(32,places.length)).map(name=>({region:'site',name}))
  const roads=pick(paths,74-sites.length).map(({pair,length})=>({
    region:'walk',name:pair.join(' → '),pair,d:+(length*(.1+.8*rand())).toFixed(2)
  }))
  await page.goto(lake)
  await page.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:95000})
  await page.keyboard.press('m')
  await page.waitForSelector('#list [data-place]')
  const ids=await page.locator('#list [data-place]').evaluateAll(a=>a.map(el=>({id:el.dataset.place,title:el.innerText.split('\n')[0]})))
  assert.equal(ids.length,31)
  const viewpoints=pick(ids,26).map(({title,id})=>({region:'lake',name:title,id}))
  const plan=[...sites,...roads,...viewpoints].map((v,i)=>({
    no:i+1,...v,dx:delta(40,452),dy:delta(15,146),wheel:delta(64,260)
  }))
  // #31 is an intentional restricted lookout. Retain it as a negative
  // control and add the next distinct lake location for a full 100.
  const extra=pick(ids.filter(x=>!plan.some(v=>v.id===x.id)),1)[0]
  plan.push({no:101,region:'lake',name:extra.title,id:extra.id,dx:delta(40,452),dy:delta(15,146),wheel:delta(64,260)})
  return plan
}
// Validate the actually displayed player against the identical frame with
// only the player hidden. This measurement comes after the unmodified shot.
function sampleAvatar(){
  const {camera,network,renderer,scene,T}=window.__hs
  const person=network.person
  const p=person.position.clone()
  if(!person.visible)return {pos:null}
  const head=p.clone();head.y+=1.72
  const feet=p.clone().project(camera);head.project(camera)
  const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const x=Math.round((1+feet.x)*w/2),y=Math.round((1-feet.y)*h/2)
  const report={pos:p.toArray(),x,y,expected:Math.round((head.y-feet.y)*h/2),camera:camera.position.toArray(),scale:camera.projectionMatrix.elements[5]}
  if(x<0||x>=w||y<0||y>=h)return {...report,pixels:0,height:0}
  const size=128
  const draw=()=>{
    renderer.render(scene,camera)
    const rgba=new Uint8Array(size*size*4)
    gl.readPixels(x-size/2,h-y-24,size,size,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    return rgba
  }
  let bg
  try{person.visible=false;bg=draw()}finally{person.visible=true}
  const fg=draw()
  let pixels=0,min=size,max=-1
  for(let j=0;j<bg.length;j+=4){
    const diff=Math.abs(bg[j]-fg[j])+Math.abs(bg[j+1]-fg[j+1])+Math.abs(bg[j+2]-fg[j+2])
    if(diff<35)continue
    const row=Math.floor(j/(size*4))
    min=Math.min(row,min);max=Math.max(row,max);pixels++
  }
  return {...report,pixels,height:Math.max(0,max-min+1)}
}
async function main(){
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  const page=await browser.newPage({viewport,reducedMotion})
  const wait=ms=>page.waitForTimeout(ms)
  const press=key=>page.keyboard.press(key)
  const ready=async()=>{
    await page.waitForFunction(()=>window.__hs&&document.documentElement.dataset.details==='ready'&&document.querySelector('#arrival').hidden||
      ['failed','unsupported'].includes(document.querySelector('#arrival')?.dataset.state),null,{timeout:95000})
    assert(await page.locator('#arrival').isHidden(),'三维场景未就绪 '+page.url())
  }
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>{
    if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push([r.url().slice(0,210),r.failure()?.errorText])
  })
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-360))})
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  const key=process.env.SAMPLE_PLAN
  const planFile=key?path.resolve(key):file('plan.json')
  try{
    const plan=fs.existsSync(planFile)?JSON.parse(fs.readFileSync(planFile,'utf8')):await samplePlan(page)
    assert([100,101].includes(plan.length))
    assert.equal(new Set(plan.map(r=>r.name)).size,plan.length)
    if(!fs.existsSync(file('plan.json')))fs.writeFileSync(file('plan.json'),JSON.stringify(plan,null,2))
    if(fs.existsSync(file('audit.json'))){
      const prior=JSON.parse(fs.readFileSync(file('audit.json')))
      assert.equal(prior.ref,ref)
      assert.equal(!!prior.linger,linger)
      assert.deepEqual(prior.viewport,viewport)
      assert.equal(prior.reducedMotion,reducedMotion)
      assert.deepEqual(JSON.parse(fs.readFileSync(file('plan.json'))),plan)
      assert.equal(new Set(prior.results.map(s=>s.no)).size,prior.results.length)
      results.push(...prior.results)
    }
    let kind=null
    for(const q of plan){
      if(list.length&&!list.includes(q.no)||results.some(r=>r.no===q.no))continue
      const hs=q.region!=='lake'
      if(kind!==q.region||q.region==='walk'){
        await page.goto('about:blank')
        await page.goto(hs?base+(q.region==='walk'?'#walk='+q.pair.join(',')+'&d='+q.d:''):lake,{timeout:90000})
        if(hs)await ready()
        else await page.waitForFunction(()=>window.dev?.night&&document.body.dataset.ready==='true',null,{timeout:95000})
        if(ref)await page.addStyleTag({content:'html.audit-view :is(#simple25,#hud,#landing,#suite-return,#wl-overview-toggle,.arrival-fine){opacity:0!important;transition:none!important}'})
        kind=q.region
      }
      if(kind==='site'){
        await page.click('#hsNearby')
        await page.fill('#hsSearch',q.name)
        const btn=page.locator('#hsNearRows [data-point="'+q.name+'"]')
        await btn.click({timeout:4500})
        await page.locator('#simple25[data-stage=place]').waitFor({timeout:5500})
      }else if(kind==='lake'){
        await press('m')
        await page.locator('#list [data-place="'+q.id+'"]').click({timeout:5500})
        await wait(900)
      }else{
        assert.equal(await page.locator('#simple25').getAttribute('data-stage'),'walk')
        assert(Math.abs(await page.evaluate(()=>__hs.route.cursor.d)-q.d)<.04)
      }
      await wait(330)
      const startX=viewport.width/2-10-Math.round(q.dx*.45),startY=viewport.height/2-5-Math.round(q.dy*.4)
      await page.mouse.move(startX,startY)
      await page.mouse.down();await page.mouse.move(startX+q.dx,startY+q.dy,{steps:6});await page.mouse.up()
      await page.mouse.wheel(0,q.wheel)
      await wait(hs?450:760)
      const fileId=String(q.no).padStart(3,'0')+'.jpg'
      if(ref)await page.evaluate(()=>document.documentElement.classList.add('audit-view'))
      else await press('u')
      await wait(reducedMotion==='reduce'?620:2200)
      await page.screenshot({path:file(fileId),type:'jpeg',quality:94})
      let still
      if(linger){
        const stats=()=>page.evaluate(()=>{
          const {renderer,network,camera}=window.__hs||{renderer:dev.R.gl,camera:dev.ex.displayCamera}
          const p=network?network.person.position:dev.ex.p
          return {x:p.x,z:p.z,eye:camera.position.toArray(),hidden:document.hidden,
            programs:renderer.info.programs.length,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures}
        })
        const start=Date.now(),first=await stats()
        await wait(30000)
        const last=await stats()
        const diff=Math.hypot(last.x-first.x,last.z-first.z)
        still={elapsed:Date.now()-start,first,last,diff}
        assert(!first.hidden&&!last.hidden&&Number.isFinite(diff))
        await page.screenshot({path:file('hold-'+fileId),type:'jpeg',quality:90})
      }
      const lakeBody=!ref&&!hs&&await page.evaluate(()=>dev.ex.mode==='walk')?await page.evaluate(measureLake):null
      if(ref)await page.evaluate(()=>document.documentElement.classList.remove('audit-view'))
      else {await press('u');await wait(210)}
      const view=hs?await page.evaluate(sampleAvatar):await page.evaluate(()=>({
        pos:[dev.ex.p.x,dev.ex.p.z],camera:dev.ex.displayCamera.position.toArray(),area:document.querySelector('#area').innerText,mode:dev.ex.mode,
        onLand:dev.ex.mode==='walk'?dev.w.walkable(dev.ex.p.x,dev.ex.p.z,.2):null,
        navigation:dev.ex.mode==='boat'?dev.w.navigable(dev.ex.p.x,dev.ex.p.z,.1):null}))
      const read=()=>page.evaluate(()=>{
        if(window.__hs){const {network,camera,ctrl,route}=__hs;return [...network.person.position.toArray(),...camera.position.toArray(),...ctrl.target.toArray(),camera.projectionMatrix.elements[5],route.cursor?.d||0]}
        const {ex}=dev;return [ex.p.x,ex.p.z,ex.yaw,...ex.displayCamera.position.toArray(),ex.displayCamera.projectionMatrix.elements[5]]
      })
      let vista
      if(!ref&&linger){
        const before=await read()
        await press('v')
        await page.waitForSelector(hs?'#hsPanorama[open]':'#lake-vista[open]',{timeout:7000})
        await wait(310)
        await press(q.no%2?'ArrowRight':'ArrowLeft')
        await wait(400)
        await press('Escape')
        await page.waitForFunction(()=>!document.querySelector('#hsPanorama[open],#lake-vista[open]'),null,{timeout:7500})
        await wait(1150)
        const after=await read()
        vista=after.map((x,i)=>+(x-before[i]).toFixed(5))
      }
      const state=await read()
      await press('o')
      await page.waitForFunction(()=>window.__hs?document.querySelector('#simple25').dataset.stage==='overlook':!!dev.night.air.active,null,{timeout:6500})
      await wait(140)
      await press('Escape')
      await page.waitForFunction(()=>window.__hs?document.querySelector('#simple25').dataset.stage!=='overlook':!dev.night.air.active,null,{timeout:6500})
      await wait(linger?1200:hs?280:550)
      const after=await read()
      const drift=after.map((x,i)=>+(x-state[i]).toFixed(5))
      const row={...q,...view,drift,still,lakeBody,vista}
      if(!row.pos&&row.region==='site')row.notice=await page.locator('#simpleCaption').innerText()
      if(hs&&(!row.pos||row.pixels<40||row.height<row.expected*.7)||drift.some(x=>Math.abs(x)>.05)||q.no%10===0)console.log(q.no,q.name,row.pixels,row.height,row.expected,drift)
      results.push(row);save()
      assert.equal(errors.length,0,errors.join(' '))
    }
    if(!list.length)assert.deepEqual(results.map(q=>q.no).sort((a,b)=>a-b),plan.map(q=>q.no).sort((a,b)=>a-b))
    const summary={total:results.length,viewport,reducedMotion,errors,group:{},issues:[],review:[]}
    for(const row of results){
      const {no,name,region,pixels,height,expected,pos,still,drift}=row
      summary.group[region]=(summary.group[region]||0)+1
      const issue=why=>summary.issues.push({no,name,why})
      const check=why=>summary.review.push({no,name,why})
      if(name==='一线天'){
        if(pos||!row.notice?.includes('受限'))issue('当前游览规则下只可远望，需核对落脚和提示')
      }else if(!pos)issue('没有可见人物或船，需核对限制')
      if(pos&&region!=='lake'&&(pixels<18||height<7))issue('几乎完全遮挡')
      if(pos&&region!=='lake'&&height<.78*expected)check('人物可见高度偏低')
      if(!ref&&region==='lake'&&row.mode==='walk'){
        const hero=row.lakeBody
        if(!hero?.visible||!(hero.pixels>=23&&hero.height>=8))issue('西湖人物几乎不可见')
        if(hero?.trace?.pixels>hero?.pixels*.72)check(hero.reveal?'局部透视还原了较多背景，检查屋檐、地面和人物':'玩家主要由轮廓标识，检查遮挡情况')
      }
      if(region==='lake'&&!row.onLand&&!row.navigation)check('核对可站或行船区域')
      if(still&&(still.diff>.06||still.elapsed<30000))issue('静置时位置变化或时间不足')
      if(!ref&&linger){
        if(!row.vista||row.vista.some(x=>Math.abs(x)>.12))issue('远眺返回后位置或视角偏差')
        if(region==='lake'&&row.mode==='walk'&&!row.onLand)issue('西湖游人未在可站立处')
        if(region==='lake'&&row.mode==='boat'&&!row.navigation)issue('西湖船不在水域')
      }
      const origin=region==='lake'?drift.slice(0,2):drift.slice(0,3)
      if(Math.hypot(...origin)>.1)issue('返回时位移超过十厘米')
      if(drift.slice(3).some(x=>Math.abs(x)>.12))check('返回后相机或进度有偏差')
    }
    fs.writeFileSync(file('summary.json'),JSON.stringify(summary,null,2))
    console.log('completed',results.length,errors.length,summary.issues)
    if(!ref&&!list.length)assert.deepEqual(summary.issues,[])
  }catch(err){
    console.error(err)
    await page.screenshot({path:file('failure.jpg'),type:'jpeg',quality:88}).catch(()=>{})
    process.exitCode=1
  }finally{save();await browser.close()}
}
const run=ref?reference(main):main()
run.catch(e=>{console.error(e);process.exitCode=1})

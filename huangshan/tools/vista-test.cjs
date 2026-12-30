// Input parity for the two real, independent game engines. Do not infer a
// camera change from a label. Compare the submitted rays and actual HUD.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
async function main(tag,configure=null){
 assert(tag&&/^[\w-]+$/.test(tag))
 const out=path.join(__dirname,'../.build',tag)
 fs.mkdirSync(out,{recursive:true})
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
 const p=await b.newPage({viewport:{width:1440,height:810}})
 const results={runs:[],errors:[]}
 const wait=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k),click=s=>p.locator(s).click({timeout:6200})
 const save=()=>fs.writeFileSync(path.join(out,'vista.json'),JSON.stringify(results,null,1))
 const shot=n=>p.screenshot({path:path.join(out,n+'.jpg'),quality:94,type:'jpeg'})
 const read=async()=>{
   await wait(350)
   return p.evaluate(()=>{
     const h=!!window.__hs,dialog=document.querySelector('dialog[open]'),c=h?__hs.camera:dev.R.vista||dev.ex.displayCamera
     const xyz=h?__hs.network.person.position.toArray():[dev.ex.p.x,dev.ex.p.z]
     const list=dialog?.querySelector('select')
     const boxes=dialog&&[...dialog.querySelectorAll('header,footer,button,select')].map(o=>{
       const r=o.getBoundingClientRect()
       return [r.x,r.y,r.width,r.height].map(Math.round)
     })
     return {name:list?.value,index:list?.selectedIndex,options:list?.length,xyz,eye:c.position.toArray(),
       heading:c.quaternion.toArray(),zoom:c.projectionMatrix.elements[5],quiet:dialog?.classList.contains('quiet'),boxes}
   })
 }
 const diff=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
 p.on('pageerror',e=>results.errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)results.errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')results.errors.push(m.text().slice(-450))})
 try{
  if(configure)await configure(p)
  for(const h of process.argv.includes('--lake')?[false]:[true,false]){
    const scene=h?'mountain':'lake',dialog=h?'#hsPanorama':'#lake-vista'
    await p.goto(h?'http://127.0.0.1:8125/huangshan/?dev=1':'http://127.0.0.1:8124/?suite=1')
    await p.waitForFunction(h=>h?window.__hs&&document.documentElement.dataset.details==='ready':window.dev&&document.body.dataset.ready==='true',h,{timeout:95000})
    await wait(1440)
    const before=await read()
    await key('v');await p.waitForSelector(dialog+'[open]')
    const first=await read()
    const turn=s=>click(dialog+' [aria-label="'+s+'景"]')
    await turn('上一')
    const prior=await read()
    assert.equal(prior.index,(first.index-1+first.options)%first.options)
    await turn('下一')
    const reset=await read()
    assert.equal(reset.index,first.index);assert(diff(reset.heading,first.heading)<.001)
    const list=[]
    const next=async()=>{
      await key('ArrowRight')
      const shot=await read()
      assert.equal(shot.index,(first.index+list.length+1)%first.options)
      assert(Number.isFinite(shot.zoom)&&shot.zoom>0)
      assert(diff(shot.xyz,before.xyz)<.001)
      list.push(shot)
    }
    for(let i=0;i<first.options;i++)await next()
    assert.equal(new Set(list.map(row=>row.name)).size,first.options)
    for(const [width,height] of [[1000,640],[1440,810]]){
      await p.setViewportSize({width,height})
      const frame=await read()
      for(const [x,y,w,t] of frame.boxes)assert(x>=0&&y>=0&&w>=30&&t>=27&&x+w<=width&&y+t<=height,JSON.stringify(frame.boxes))
      await shot(scene+'-'+width)
    }
    await key('u');assert((await read()).quiet)
    await p.mouse.move(604,367);await p.mouse.down()
    await p.mouse.move(797,438,{steps:21});await p.mouse.wheel(0,-142)
    await p.mouse.move(799,438);await p.mouse.up()
    const dragged=await read()
    assert(dragged.quiet&&diff(dragged.heading,first.heading)>.014&&dragged.zoom>first.zoom)
    await key('0')
    const base=await read()
    assert(diff(first.heading,base.heading)<.001&&Math.abs(first.zoom-base.zoom)<.001)
    await p.mouse.click(801,432)
    assert(!(await read()).quiet)
    await key('Escape');await wait(780)
    const back=await read()
    assert.equal(back.index,undefined)
    assert(diff(before.xyz,back.xyz)<.001&&diff(before.eye,back.eye)<.012&&diff(before.heading,back.heading)<.001)
    results.runs.push({scene,before,first,prior,list,dragged,base,back});save()
    console.log('PASS',scene,list.length)
  }
  assert.deepEqual(results.errors,[])
  results.pass=true
 }catch(e){
  results.failure=e.message;await shot('failure').catch(()=>{});throw e
 }finally{save();await b.close()}
}
module.exports=main
if(require.main===module)main(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})

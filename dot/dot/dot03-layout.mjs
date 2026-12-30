// Lightweight CSS-only stress test. No 3D engine is started here; the live
// regression suite is dot03-hud.mjs. UI fixture uses the live templates.
import {chromium} from 'playwright'
import {interfaceHTML} from '../src/templates.js'
import {icon} from '../src/icons.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const where=process.env.OUT||'QA03/layout'
const sizes=(process.env.SIZES||'320x568,360x640,375x812,390x844,412x915,430x932,560x818,568x320,600x360,630x380,650x400,667x375,688x400,710x380,724x620,740x555,768x1024,793x586,800x480,830x510,812x375,844x390,846x545,896x560,912x444,920x560,960x600,960x540,980x660,1024x600,1024x768,1152x720,1280x720,1440x900,1680x1050,1920x1080').split(',').map(v=>v.split('x').map(Number))
const css=fs.readFileSync('src/style.css','utf8')
fs.mkdirSync(where,{recursive:true})
const report={sizes,errors:[],hits:[],records:[]}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--disable-webgl','--disable-gpu','--disable-dev-shm-usage']})
try{
 for(const lens of ['high','shoulder'])for(const coarse of [true,false]){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:coarse})
  page.on('pageerror',e=>report.errors.push(e.message))
  await page.context().setOffline(true)
  await page.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'</style><body data-ready="true"><main id="app"><canvas id="lake" hidden></canvas><div id="hud">'+interfaceHTML()+'</div></main></body>')
  await page.evaluate(({coarse,eye,sky,lens})=>{
   if(document.createElement('canvas').getContext('webgl2'))throw Error('WebGL should be disabled')
   const $=v=>document.querySelector(v)
   $('.voyage').hidden=false
   $('#time-switch').innerHTML=sky+'<span>午后</span>'
   $('#lake').dataset.lens=lens
   $('#turn-home').hidden=lens==='shoulder'
   $('[data-act="projection25"]').hidden=lens==='shoulder'
   $('[data-act="projection25"]').textContent='正交'
   $('[data-act="view"]').innerHTML=eye+'<span>近身</span>'
   $('#tip').textContent='拖动或点站名预览 · WASD 接管 · U 隐藏界面'
   $('#route-name').textContent='武状元坊 · 霁虹桥'
   $('#length').textContent='9.86 公里 / 10.70 公里'
   $('#remaining').textContent='余 01:55:02'
   $('#stops').innerHTML=['起点','临水转角','西岸','穿廊','霁虹桥'].map((s,i)=>'<button data-seek="'+i+'">'+s+'</button>').join('')
   if(matchMedia('(pointer:coarse)').matches!==coarse)throw Error('Bad layout mode')
  },{coarse,lens,eye:icon('person',19),sky:icon('sun',20)})
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height})
   const q=await page.evaluate(()=>{
    const rect=[],panel=document.querySelector('.voyage'),errors=[],raw=panel.getBoundingClientRect()
    const reserve=raw.top/innerHeight
    if(document.querySelector('#lake').dataset.lens==='shoulder'&&matchMedia('(pointer:fine) and (min-width:920px) and (min-height:560px)').matches&&raw.left<innerWidth*.53)errors.push('over projected feet')
    if(reserve<.548)errors.push('footprint reserve='+reserve.toFixed(3))
    const targets=[panel,...document.querySelectorAll('#hud button,#joystick,#tip,#hud .logotype,#position')]
    function overlap(a,b){return Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2}
    for(const e of targets){
     if(!e.getClientRects().length||e.closest('#sky-menu'))continue
     const s=getComputedStyle(e)
     if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')continue
     const a=e.getBoundingClientRect(),x=a.left+a.width/2,y=a.top+a.height/2
     if(a.width<1||a.height<1)continue
     let key=e.dataset.act||e.dataset.mode||e.id||e.innerText||e.className
     if(e.closest('#stops')){
      const r=e.closest('#stops').getBoundingClientRect()
      if(x<r.left||x>r.right)continue
     }
     if(a.left<-.51||a.right>innerWidth+.51||a.top<-.51||a.bottom>innerHeight+.51)errors.push('outside '+key)
     if(e!==panel&&s.pointerEvents!=='none'&&document.elementFromPoint(x,y)?.closest('button,#joystick,#position')!==e)errors.push('covered '+key)
     for(const [el,k,b] of rect)if(!el.contains(e)&&overlap(a,b))errors.push(k+' × '+key)
     rect.push([e,e===panel?'voyage':key,a])
    }
    return {reserve:+reserve.toFixed(5),errors,rect:rect.map(([,k,a])=>[k,...[a.x,a.y,a.width,a.height].map(Math.round)])}
   })
   const entry={width,height,coarse,lens,...q}
   if(q.errors.length)report.hits.push({width,height,coarse,lens,failures:q.errors})
   if(q.errors.length&&process.env.SCREEN)await page.screenshot({path:where+'/'+(coarse?'touch':'mouse')+width+'x'+height+'.png'})
   report.records.push(entry)
  }
  await page.context().close()
 }
}finally{
 await browser.close()
 fs.writeFileSync(where+'/report.json',JSON.stringify(report,null,2))
 console.log('checked',report.records.length,'hit',report.hits.length,'errors',report.errors.length,'min reserve',Math.min(...report.records.map(r=>r.reserve)))
 console.log(JSON.stringify(report.hits.slice(0,12)))
}
assert.equal(report.errors.length,0)
assert.equal(report.hits.length,0)


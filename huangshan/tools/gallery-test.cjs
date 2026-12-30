// Walk in through the same gallery as the desktop launcher. Keep unaltered
// screenshots, including the loading states and the sources in each scene.
const {chromium}=require('../../dot/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base='http://127.0.0.1:8125/',out=path.join(__dirname,'../.build',process.argv[2]||'gallery')
fs.mkdirSync(out,{recursive:true})
async function run(){
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const result={layouts:[],journeys:[],issues:[]}
  const check=async(name)=>p.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:94})
  const click=selector=>p.locator(selector).click({timeout:8000})
  p.on('pageerror',err=>result.issues.push(err.message))
  p.on('response',r=>{if(r.status()>=400)result.issues.push([r.status(),r.url()])})
  p.on('console',m=>{if(m.type()==='error')result.issues.push(m.text().slice(-300))})
  try{
    await p.goto(base)
    for(const [width,height] of [[1000,690],[1280,720],[1920,1080],[1600,900]]){
      await p.setViewportSize({width,height})
      const data=await p.evaluate(async()=>{
        await document.fonts.ready
        const images=[...document.querySelectorAll('main picture img')]
        await Promise.all(images.map(i=>i.decode()))
        const boxes=[...document.querySelectorAll('main a,.caption,.cta,footer')].map(el=>{
          const {left,top,right,bottom}=el.getBoundingClientRect()
          return [left,top,right,bottom].map(Math.round)
        })
        return {images:images.map(i=>[new URL(i.currentSrc).pathname,i.naturalWidth,i.naturalHeight]),boxes}
      })
      result.layouts.push({width,height,...data})
      assert.deepEqual(data.images,[['/shared/ridge.webp',2560,1440],['/shared/lake.webp',2560,1440]])
      assert.equal(data.boxes.length,7)
      for(const [x,y,right,bottom] of data.boxes)assert(x>=0&&y>=0&&right<=width+1&&bottom<=height+1)
      await p.waitForTimeout(220)
      await check('gallery-'+width)
    }
    for(const id of ['credits','note']){
      await click('button[data-open="'+id+'"]')
      const dialog=p.locator('#'+id+'[open]')
      const text=await dialog.innerText()
      assert(!text.includes('AI'))
      assert(text.includes('封面'))
      if(id==='credits')assert(/OpenStreetMap.*ODbL/s.test(text)&&text.includes('Copernicus'))
      await check(id)
      await p.keyboard.press('Escape')
      await dialog.waitFor({state:'hidden'})
    }
    for(const scene of ['huangshan','westlake']){
      const hill=scene==='huangshan'
      await click('a[data-place="'+scene+'"]')
      const loader=p.locator(hill?'#welcome':'#load')
      await loader.waitFor({state:'visible',timeout:12000})
      if(hill){
        assert.match(await loader.evaluate(i=>getComputedStyle(i).backgroundImage),/shared\/ridge.webp/)
        assert.equal(await loader.evaluate(async()=>{
          const img=new Image()
          img.src='/shared/ridge.webp';await img.decode()
          return img.naturalWidth
        }),2560)
      }
      else assert.match(await loader.evaluate(i=>getComputedStyle(i).backgroundImage),/shared\/lake.webp/)
      assert(!(await loader.innerText()).includes('意境图'))
      await p.waitForTimeout(260)
      await check(scene+'-arrival')
      await p.waitForFunction(h=>h?document.body?.dataset.ready==='true'&&document.querySelector('#welcome')?.hidden:document.body?.dataset.ready==='true',hill,{timeout:105000})
      await p.waitForTimeout(920)
      await check(scene+'-play')
      result.journeys.push([scene,p.url(),await p.evaluate(()=>document.body.dataset.land||'built')])
      await click(hill?'#hud .suite':'#suite-return')
      await p.locator('a[data-place="huangshan"]').waitFor()
      assert.equal(p.url(),base)
    }
    assert.deepEqual(result.issues,[])
    console.log('PASS',result.journeys)
  }finally{
    fs.writeFileSync(path.join(out,'gallery.json'),JSON.stringify(result,null,2))
    await b.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})

// Rotate using player controls. After taking a normal screenshot, compare
// stationary draws with the same matrices, with and without the walker.
// The diagnostic control is never used as a game screenshot or timed frame.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../../dot/node_modules/playwright')
async function measure(){
  const T=await import('three')
  const {R,ex,time}=dev,hero=ex.pilot.root,c=ex.displayCamera
  const {gl}=R,g=gl.getContext(),W=g.drawingBufferWidth,H=g.drawingBufferHeight
  const focus=hero.position.clone();focus.y+=.9;focus.project(c)
  const x=Math.round((1+focus.x)*W*.5),y=Math.round((1+focus.y)*H*.5)
  const w=Math.min(212,W),h=Math.min(312,H)
  const result={x,y:H-y,point:hero.position.toArray(),viewport:[W,H],visible:hero.visible,follow:ex.inFollow}
  let checker
  hero.traverse(o=>{if(o.material?.userData.walkerTrace)checker=o.material})
  result.reveal=!!R.revealWalk
  if(!checker||(!checker.visible&&!R.revealWalk)||!hero.visible||!ex.inFollow)return result
  const enabled=checker.visible
  const shot=()=>{
    R.render(time,ex.mode,true,c)
    const rgba=new Uint8Array(w*h*4)
    g.readPixels(Math.min(W-w,Math.max(0,x-(w>>1))),Math.min(H-h,Math.max(0,y-(h>>1))),w,h,g.RGBA,g.UNSIGNED_BYTE,rgba)
    return rgba
  }
  const subtract=(a,b)=>{
    let min=h,max=-1,pixels=0
    for(let i=0;i<a.length;i+=4){
      if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])<54)continue
      pixels++
      const row=Math.floor(i/(4*w))
      min=Math.min(row,min);max=Math.max(row,max)
    }
    return {pixels,height:Math.max(0,max-min+1)}
  }
  let hidden,plain,body
  // Keep the occluder treatment identical on both sides of each comparison.
  // A revealed floor or a restored roof is not a pixel of the walker.
  try{
    hero.visible=false;hidden=shot()
    checker.visible=false;R.revealWalk=false
    plain=result.reveal?shot():hidden
    hero.visible=true;body=shot()
  }finally{hero.visible=true;checker.visible=enabled;R.revealWalk=result.reveal}
  const full=shot()
  const source=new T.Matrix4(),check=new T.Matrix4()
  let compared=0
  function verify(o){
    if(!o.visible)return
    if(o.matrixAutoUpdate)source.compose(o.position,o.quaternion,o.scale)
    else source.copy(o.matrix)
    check.multiplyMatrices(o.parent.matrixWorld,source)
    if(o.matrixWorldAutoUpdate&&!check.equals(o.matrixWorld))throw Error('matrix mismatch '+o.name)
    compared++
    for(const child of o.children)verify(child)
  }
  for(const root of R.surveyRoots)verify(root)
  return {...result,...subtract(hidden,full),direct:subtract(plain,body),trace:subtract(body,full),compared}
}
async function run(){
  const [tag,...subset]=process.argv.slice(2)
  assert(tag&&/^[\w-]+$/.test(tag))
  const dir=path.join(__dirname,'../.build',tag)
  fs.mkdirSync(dir,{recursive:true})
  const data={results:[],errors:[]}
  const save=()=>fs.writeFileSync(path.join(dir,'coverage.json'),JSON.stringify(data,null,2))
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport:{width:1440,height:810}})
  p.on('pageerror',e=>data.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text().slice(-480))})
  p.on('response',r=>{if(r.status()>=400)data.errors.push(r.url())})
  try{
    await p.goto('http://127.0.0.1:8124/?suite=1')
    await p.waitForFunction(()=>window.dev&&document.body.dataset.ready==='true',null,{timeout:69000})
    const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t)
    for(const quality of ['auto','eco','high']){
      await key('h');await p.click('#help-layer [data-quality="'+quality+'"]',{timeout:8000});await key('Escape')
      assert.equal(await p.evaluate(()=>dev.R.quality),quality)
      for(const name of subset.length?subset:['lang','wuzhuang','chang','yuhu','su','ji','lei','bao','wushan','ruan','willow','bai','ping','court']){
        await key('m');await p.click('#list [data-place="'+name+'"]')
        await wait(1550)
        for(let j=0;j<4;j++){
          if(j){
            await p.mouse.move(490,397);await p.mouse.down()
            await p.mouse.move(787,j===2?515:j===3?281:396,{steps:12});await p.mouse.up()
            await p.mouse.wheel(0,j%2?-130:144);await wait(690)
          }
          const id=quality+'-'+name+'-'+j
          await p.screenshot({path:path.join(dir,id+'.jpg'),type:'jpeg',quality:91})
          const state=await p.evaluate(measure)
          data.results.push({quality,name,id,...state});save()
          console.log(id,state.pixels,state.height,state.trace?.pixels)
          assert.deepEqual(data.errors,[])
        }
      }
    }
    for(const row of data.results){
      assert(row.visible&&row.follow&&row.pixels>=23&&row.height>=8,JSON.stringify(row))
      assert(row.compared>10)
    }
    data.pass=true
  }finally{save();await b.close()}
}
module.exports=measure
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})

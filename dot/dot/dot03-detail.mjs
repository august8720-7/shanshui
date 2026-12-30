// Lens-locked closeups of the original in-game scene. This exercises
// the live shaders and actual simulated poses at a known global clock.
// No post-edit; crop is entirely optical (field of view chosen in metres).
import {start} from '../tests/browser.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const {BASE='http://127.0.0.1:3000/',OUT='QA03/vignettes',W='1088',H='680',Q='high',ARGS='',PLAN='skiff,helm,barge,tea'}=process.env
const {page,browser}=await start(+W,+H)
const errors=[],report=[],off=BASE.startsWith('file:')
mkdirSync(OUT,{recursive:true})
const book=()=>writeFileSync(OUT+'/report.json',JSON.stringify({report,errors,off},null,2))
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,270))})
page.on('request',r=>{if(off&&/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))})
page.on('requestfailed',r=>errors.push(r.url().slice(0,129)))
page.setDefaultTimeout(160000)
try{
 if(off)await page.context().setOffline(true)
 await page.goto(BASE+'?view=moon&time=afternoon&studio=1&quality='+Q+'&clean=1'+ARGS,{waitUntil:'load'})
 await page.waitForSelector('body[data-ready=true]')
 for(const key of PLAN.split(',')){
  const F=await page.evaluate(async key=>{
   const {ex,R,w,ui,refined,fleet,wildlife}=dev
   const [name,sky='afternoon',season='autumn',clock='13.5',shadows='']=key.split(':')
   const t=+clock
   if(shadows)R.uniforms.penumbra.value=shadows==='off'?0:1
   if(ex.inFollow)ex.setFollow(false)
   ex.stopRoute();ex.goto('moon')
   if(R.time!==sky)ui.sky(sky)
   if(R.season!==season)ui.season(season,true)
   dev.time=t
   let eye,aim,fov,referTo='boat'
   const pivot=fleet.user.root,cam=R.camera,c=cam.position
   const at=(...xyz)=>pivot.localToWorld(c.clone().set(...xyz))
   fleet.update(c,t,ex.ride)
   if(name==='barge'||name==='cabin'){
    const boat=fleet.ships.find(k=>k.big)
    if(!boat)throw Error('absent barge')
    ex.goPoint(boat.x+29,boat.z,'boat')
    fleet.update(c.clone().set(boat.x,3,boat.z),t,ex.ride)
    const local=(...xyz)=>boat.root.localToWorld(c.clone().set(...xyz))
    eye=name==='barge'?local(15.2,5.4,-18.9):local(-6.4,4.8,-8.9)
    aim=name==='barge'?local(0,3.2,.12):local(-1.9,3.5,-3.1)
    fov=name==='barge'?38:48;referTo='barge'
   }else if(name==='bench'||name==='quay'){
    // Independent QA poses on the existing Su Causeway and Music Fountain.
    const b=name==='bench'
    ex.goPoint(...(b?[-680.71056,433.56963]:[1368.67,-1239.9]),'walk',.1)
    eye=c.clone().set(...(b?[-680.71056,1.71,433.56963]:[1365.41781,18.6,-1222.46664]))
    aim=c.clone().set(...(b?[-678.64124,1.526,432.35831]:[1370.27402,1.18,-1238.44464]))
    fov=b?41:57;referTo=b?'seat':'platform'
    cam.near=.12;cam.far=19500
   }else if(name==='egret'||name==='flock'){
    const first=wildlife.flocks[0]
    const centre=c.clone().set(first[0],first[2],first[1])
    ex.goPoint(centre.x-37,centre.z+35,'boat')
    wildlife.update(centre,t)
    const mm=cam.matrixWorld.clone();wildlife.birds.getMatrixAt(0,mm)
    aim=c.clone().setFromMatrixPosition(mm)
    eye=aim.clone().add(name==='egret'?c.clone().set(1.21,-.43,-1.7):c.clone().set(4.5,1,-11))
    fov=name==='egret'?32:44;referTo='flock'
   }else if(name==='willow'){
    ex.goPoint(-1079.15,1872.9,'walk',.143)
    let tree=null,best=Infinity
    w.treeIndex.nearby(ex.p.x,ex.p.z,64,a=>{
     if(a.kind!==1||a.hidden)return
     const d=Math.hypot(a.x-ex.p.x,a.z-ex.p.z)
     if(d<best){best=d;tree=a}
    })
    if(!tree)throw Error('missing tree')
    const {x,y,z,h}=tree
    eye=c.clone().set(x+7.7,y+1.71,z+4.7);aim=c.clone().set(x,y+.48*h,z)
    fov=55;referTo='tree'
   }else if(name==='fish'){
    ex.goto('fish');eye=c.clone();aim=eye.clone().add(cam.getWorldDirection(c.clone()));fov=cam.fov;referTo='fish'
   }else if(name==='skiff'){eye=at(6.8,2.76,-5.91);aim=at(0,1.13,.12);fov=39}
   else if(name==='helm'){eye=at(-2.04,1.47,3.39);aim=at(.19,1.46,2.315);fov=51}
   else if(name==='rower'){eye=at(-1.47,1.655,1.508);aim=at(.184,1.805,2.37);fov=48}
   else if(name==='sail'){eye=at(2.034,2.041,2.63);aim=at(.702,2.066,1.789);fov=42}
   else if(name==='grip'){eye=at(.82,2.07,1.436);aim=at(.21,1.712,2.162);fov=56}
   else if(name==='tea'){eye=at(.108,1.58,-1.273);aim=at(.11,.984,.181);fov=44}
   else if(name==='wake'){eye=at(1.4,2.31,7.5);aim=at(0,1.04,.8);fov=43}
   else throw Error(name)
   cam.position.copy(eye);cam.lookAt(aim);cam.fov=fov;cam.updateProjectionMatrix()
   cam.updateMatrixWorld()
   await refined.settle()
   dev.time=t;dev.paint('walk',true)
   const gl=R.gl.getContext(),m=cam.matrixWorld.elements
   return {key,name,sky,season,clock:t,lens:[...m,fov],referTo,
    gl:gl.getError(),frame:R.canvas.toDataURL('image/jpeg',.957),
    pixels:[R.canvas.width,R.canvas.height],
    triangles:R.gl.info.render.triangles,calls:R.gl.info.render.calls,errors:refined.errors}
  },key)
  const file=key.replaceAll(':','-')+'.jpg'
  writeFileSync(OUT+'/'+file,Buffer.from(F.frame.split(',')[1],'base64'));delete F.frame
  report.push({...F,file});book();console.log(file,F.triangles,F.calls)
  assert.equal(F.gl,0);assert.deepEqual(errors,[])
 }
 console.log('PASS',report.length)
}finally{book();await browser.close()}

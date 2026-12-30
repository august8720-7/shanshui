import {start} from '../../tests/browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {W='1110',H='690',BASE=process.argv[2]||'http://127.0.0.1:3000/',OUT=process.argv[3]||'QA/yuhu-dressing',LIMIT='corner,winter,afternoon,entrance,gate,bend,porch,gallery,bridge,lantern,shore,moon,river,north',COMPARE='1',QUALITY='high',WARM='0'}=process.env
fs.mkdirSync(OUT,{recursive:true})
const {browser,page}=await start(+W,+H)
const print=(...a)=>console.log(new Date().toISOString(),...a)
const validate=[]
page.on('pageerror',e=>validate.push(e.message))
page.on('console',m=>{if (m.type()==='error')validate.push(m.text().slice(0,500))})
page.on('response',r=>{if(r.status()>=400)validate.push(r.url())})
try{
 print('Starting',BASE)
 await page.goto(BASE+'?view=wuzhuang&time=day&studio=1&clean=1&quality='+QUALITY,{waitUntil:'load',timeout:100000})
 await page.waitForSelector('body[data-ready=true]',{timeout:180000})
 print('ready')
 const shots=[
 ['corner',[-1107.7,1837.1],true,'day'],
 ['winter','lang',true,'day'],
 ['afternoon',[-1078.20,1864.9],true,'afternoon'],
 ['entrance','wuzhuang',false,'day'],
 ['gate',[-1078.20,1864.90],true,'day'],
 ['bend','wuzhuang',true,'day'],
 ['porch','lang',false,'day'],
 ['gallery','lang',true,'day'],
 ['bridge','baybridge',true,'day'],
 ['lantern','lang',false,'night'],
 ['shore',[-1084.69,1845.51],true,'afternoon'],
 ['twilight','wuzhuang',false,'sunset'],
 ['dock',[-1017.66,1771.15,3.0,25,-12,65],false,'afternoon'],
 ['moon',[-1016.22,1768.32,2.77,-23,4,58],false,'night'],
 ['river',[-1014.06,1763.88],true,'day'],
 ['north',[-1077.35,1853.73,2.62,-1,-10,64],false,'afternoon']
 ]
 for(const [name,position,follow,sky] of shots){
  if(LIMIT&&!LIMIT.split(',').includes(name))continue
  const poses=[]
  const setup=await page.evaluate(async ({position,follow,sky,season})=>{
    const {ex,R,refined}=dev
    if(R.season!==season)dev.weather.set(season)
    ex.setFollow(false)
    if(typeof position==='string')ex.goto(position)
    else ex.goPoint(position[0],position[1],'walk')
    ex.setFollow(follow)
    if(typeof position!=='string'&&position.length===6)dev.view(...position,sky,13.5)
    else R.setTime(sky)
    dev.time=13.5;dev.triggerFrame=false
    refined.update()
    await refined.settle()
    return {pos:ex.displayCamera.position.toArray().map(t=>t.toFixed(1)),assets:refined.errors}
  }, {position,follow,sky,season:name==='winter'?'winter':'summer'})
  assert.deepEqual(setup.assets,[])
  print(name,setup)
  for(const enable of (COMPARE==='1'?[false,true]:COMPARE==='before'?[false]:[true])){
   const r=await page.evaluate(({enable,position,sky})=>{
    const {ex,R}=dev
    const g=R.scene.getObjectByName('浴鹄湾 · Dot02')
    if(!g||g.children.length!==4)throw new Error('Dot02 Yuhu group missing or partial')
    g.visible=enable
    dev.time=13.5;dev.triggerFrame=false
    if(typeof position!=='string'&&position.length===6)dev.view(...position,sky,13.5)
    else dev.paint(ex.mode,true)
    const cam=ex.displayCamera
    const png=R.canvas.toDataURL('image/png').slice(22)
    const data={position:cam.position.toArray(),orientation:cam.quaternion.toArray(),projection:cam.projectionMatrix.toArray(),time:dev.time}
    return {png,data,calls:R.gl.info.render.calls,triangles:R.gl.info.render.triangles,units:g?.children?.length}
   },{enable,position,sky})
   const file=OUT+'/'+name+'-'+(enable?'b':'a')+'.png'
   fs.writeFileSync(file,Buffer.from(r.png,'base64'))
   print(file,r.calls,r.triangles,r.units)
   poses.push(r.data)
   if(WARM==='1')await page.waitForTimeout(250)
  }
  if(poses.length>1){
   assert.deepEqual(...poses)
   assert(!fs.readFileSync(OUT+'/'+name+'-a.png').equals(fs.readFileSync(OUT+'/'+name+'-b.png')),'No rendered change at '+name)
  }
  fs.writeFileSync(OUT+'/'+name+'.json',JSON.stringify(poses,null,2))
 }
 assert.deepEqual(validate,[])
}finally{await browser.close()}


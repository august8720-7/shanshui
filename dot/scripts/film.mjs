// Real-time-engine shots. All movement comes from the 3D camera, articulated
// character, water and sky shaders in the same executable as the interactive tour.
import fs from 'node:fs'
import path from 'node:path'
import {start} from '../tests/browser.mjs'
const seq=[
 ['南岸望桥',4.5,'day','浴鹄湾'],
 ['穿过西廊',3.5,'day','霁虹桥'],
 ['水上看桥',3.5,'day','浴鹄湾'],
 ['六桥烟柳',4,'afternoon','苏堤'],
 ['沿堤漫步',4.5,'day','压堤桥'],
 ['碑亭临湖',3,'day','苏堤春晓'],
 ['池畔游鱼',3,'day','花港观鱼'],
 ['一湖两堤',4,'day','西湖全景'],
 ['湖上泛舟',4,'afternoon','外西湖'],
 ['长桥回望',4.5,'sunset','雷峰夕照'],
 ['湖滨夜色',4.5,'night','音乐喷泉'],
 ['月映石塔',4,'night','三潭印月']
]
const story=process.env.FULL!=='1'
const width=+(process.env.W||(story?832:1600)),height=+(process.env.H||(story?468:900))
const dir=process.env.SHOTS||'../scratch/'+(story?'story':'film')
fs.mkdirSync(dir,{recursive:true})
const rate=+(process.env.FPS||24)
const shots=process.env.ONLY?.split(',').map(Number)
fs.writeFileSync(path.join(dir,'timeline.json'),JSON.stringify({fps:rate,width,height,seq}))
const {browser,page}=await start(width,height)
const homepage=process.env.BASE||'http://127.0.0.1:3000/'
const started=Date.now()
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
async function capture({index,u,length,sky,quality}){
 const game=window.dev,{ex,w,R}=game
 const D=Math.PI/180,j=length*u
 if(!game.filmInit){
  R.setQuality(quality);game.filmInit=true
  if(quality==='high'){
   R.mirrorRT.setSize(Math.round(R.w*.6),Math.round(R.h*.6))
   R.detail=83;R.uniforms.detailRadius.value=83
  }else R.gl.setPixelRatio(1)
 }
 if(game.shot!==index){
  ex.stopRoute();ex.resetMove();ex.third=false;ex.goto('chang',true)
  game.shot=index
  if(index===4){ex.startRoute('su');ex.route.playing=false;ex.third=true}
  if(index===8){ex.begin('boat',381,763,-167*D,-.095,52);ex.third=true}
  R.setTime(sky)
 }
 const animate=(x,z,y,yaw,pitch,fov,at,kind='walk')=>{
  game.time=at
  const c=R.camera
  c.position.set(x,y,z);c.rotation.set(pitch*D,-yaw*D,0,'YXZ')
  c.near=y>180?y*.021:.12;c.far=19500;c.fov=fov;c.updateProjectionMatrix()
  game.paint(kind,true)
 }
 const smooth=u*u*(3-2*u),p=.56*u+.44*smooth
 switch(index){
  case 0:animate(-999.45+1.32*p,1860.34-.35*p,2.892,-4.8+12.64*p,-.45,39.6-2.5*p,11.8+j);break
  case 1:{
   const q=ex.trips.yuhu.at(400.48+j*1.45)
   animate(q.x,q.z,w.floor(q.x,q.z)+1.737+.009*Math.sin(j*9.3),62.52+.8*p,2.8,57.7,9+j);break
  }
  case 2:animate(-962.1-j*2.21,1783.4-j*.89,2.41+.027*Math.cos(j*1.51),-34.41+p*10.22,1.1,45,9+j);break
  case 3:animate(-741.33-j*3.5,-103.37-j*7.44,46.6-4.4*p,-57.34-9.4*p,-18.41,52,6+j);break
  case 4:{
   const stride=2.02
   ex.seek(1791.14+j*stride)
   ex.pitch=-.137;ex.fov=56
   ex.speed=stride;ex.gait=1;ex.step=j*stride*2*Math.PI/1.36
   game.time=11+j;ex.updateCamera(0);game.paint('walk',true);break
  }
  case 5:animate(-832.86-2.37*p,-131.52+.628*p,2.908,-105.78-.63*p,7.65,55.7,14+j);break
  case 6:animate(-602.65,1298.15,4.073,-87.5+10.8*p,-28.7-2.2*p,49.8,12.8+j);break
  case 7:animate(1851-j*24,3313-j*54,3180-135*p,-32.1+2.7*p,-43.6,49.34,6+j,'air');break
  case 8:{
   const yaw=-168.6*D
   ex.p.x=381+Math.sin(yaw)*j*6;ex.p.z=763-Math.cos(yaw)*j*6
   ex.boatDir=yaw;ex.yaw=yaw-.066+.1*p
   ex.pitch=-.037;ex.fov=55;ex.speed=6;game.time=15+j
   ex.updateCamera(0);game.paint('boat',true);break
  }
  case 9:animate(792.37,1020.9,2.911,-130.3+11.32*p,1.47+.51*p,46.1,11+j);break
  case 10:animate(1374.1,-1263.4,2.95,-126+4.95*p,7.4,57.2-1.97*p,17.25+j);break
  case 11:animate(-166.22-.29*j,595.61+.43*j,1.896+.017*Math.sin(j*1.42),-126.85+6.4*p,1.26,43-2.8*p,40+j);break
 }
 if(game.refined?.pending.size){
  await game.refined.settle()
  game.paint(index===7?'air':index===8?'boat':'walk',true)
  if(game.refined.errors.length)throw Error(JSON.stringify(game.refined.errors))
 }
 game.triggerFrame=false
 const data=R.canvas.toDataURL('image/jpeg',.965).split(',')[1]
 return {data,count:R.gl.info.render.triangles}
}
try{
 await page.goto(homepage+'?studio=1&clean=1',{waitUntil:'load',timeout:120000})
 await page.waitForSelector('body[data-ready="true"]',{timeout:135000})
 console.log('Film',width,height,rate,'setup',Date.now()-started)
 let base=0
 for(const [index,[title,length,sky]] of seq.entries()){
  const lines=Math.round(length*rate)
  if(!shots||shots.includes(index)){
   const frames=story?(process.env.KEYS||'0,0.5,1').split(',').map(Number):Array.from({length:lines},(_,i)=>i/(lines-1))
   let last=Date.now(),samples=0
   console.log('Begin',index,title,base)
   for(const [i,u] of frames.entries()){
    const filename=story?String(index).padStart(2,'0')+'-'+String(i)+'.jpg':String(base+i).padStart(5,'0')+'.jpg'
    const file=path.join(dir,filename)
    if(!story&&fs.existsSync(file)&&fs.statSync(file).size>5000)continue
    const result=await page.evaluate(capture,{index,u,length,sky,quality:process.env.QUALITY||(story?'auto':'high')})
    if(!result.data||result.data.length<4500||errors.length)throw Error('Bad frame '+filename+' '+errors.join())
    fs.writeFileSync(file,Buffer.from(result.data,'base64'))
    samples++
    if(story||samples%15===0||i===lines-1){
     console.log('Frame',filename,result.count,'tri',Math.round((Date.now()-last)/samples),'ms/f',Math.round((Date.now()-started)/1000),'sec')
    }
   }
  }
  base+=lines
 }
 console.log('Complete',base,'frames,',(Date.now()-started)/1000,'seconds.')
}finally{await browser.close()}

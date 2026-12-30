import {gathering,updateWalker} from './dot03-people.js'
import {Model} from './mesh.js'
import {installNight,attachNight} from './wl-night/public.js'
import {contactUpdate} from './dot03-contact.js'
import {finish05} from '../field/dot05-buildings/index.js'
import {bridgeFinish05} from '../field/dot05-bridge/index.js'
import {pavingGap} from './dot03-gutter.js'
import {Herbarium} from './dot03-herbarium.js'
import {plantRoom} from './dot03-prune.js'
import {trackLandings} from './dot03-landings.js'
import {WeatheredLedge} from './dot03-ledge.js'
import {WalkMargins} from './dot03-margins.js'
import {FramePacer} from './dot03-response.js'
import {HillGarden} from './dot03-thicket.js'
import {Tea} from './dot03-tea.js'
import {installPassages} from './dot03-passage.js'
import {PondSeasons} from './dot03-lotus.js'
import {Glen} from './dot03-glen.js'
import {floorPaint,installPavingMask} from './dot03-soil.js'
import {frameArrival} from './dot03-arrivals.js'
import {TreeScreen} from './dot03-screen.js'
import {heritage} from '../field/dot03-heritage/index.js'
import {RefinedModels} from './refined.js'
import {bindSlots} from './slots.js'
import {decode} from './world.js'
import {materials,fileUrl,contactTexture} from './textures.js'
import {quickGround,distantCity} from './detail.js'
import {terrain,paths} from './landscape.js'
import {dot02Yuhu} from '../field/dot02-yuhu/index.js'
import {southGate} from './dot02-walk.js'
import {yuhuDetails} from '../field/dot-yuhu/index.js'
import {Renderer} from './renderer.js'
import {rad,clamp,max,min} from './math.js'
import {monuments} from './districts.js'
import {city} from './city.js'
import {forest,Groves} from './trees.js'
import {prepareFocus,focus,labels} from './focus.js'
import {gardens,Understory} from './gardens.js'
import {Seasons} from './seasons.js'
import {Fountain,playFountain} from './fountain.js'
import {Wildlife} from './wildlife.js'
import {Fleet} from './boats.js'
import {Walkers,groundSlope,strideLength} from './visitors.js'
import {Soundscape} from './audio.js'
import {UI} from './ui.js'
import {Explorer} from './explore.js'
import {input} from './input.js'
import {byId} from './places.js'
import {gateYaw} from './dot03-shoulder.js'
const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
const nightMode=import.meta.env?.VITE_XH_NIGHT==='1'
if(nightMode)installNight(Explorer,UI,contactUpdate,params)
const pilot=window.__wetlandPilot===true||!!window.__embedded
if(pilot){
 if(!params.has('view'))params.set('view','wuzhuang')
 if(!params.has('camera'))params.set('camera','25d')
 if(!params.has('time'))params.set('time','afternoon')
 if(!params.has('season')&&!params.has('tour'))params.set('season','autumn')
}
if(params.get('view')==='gate'&&!params.has('season'))params.set('season','autumn')
const liveProbe=params.get('studio')==='live'
const studio=params.has('studio')&&!liveProbe
const tick=()=>new Promise(res=>requestAnimationFrame(res))
async function progress(f,txt){
 $('fill').style.width=f+'%';$('status').textContent=txt
 await new Promise(resolve=>setTimeout(resolve,8))
}
async function fetchBytes(name){
 if(window.__embedded?.[name]){
  const s=window.__embedded[name].split(',')[1],raw=atob(s),a=new Uint8Array(raw.length)
  for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i)
  return a
 }
 const file=await fetch(fileUrl(name))
 if(!file.ok)throw new Error('资源未能载入 '+name)
 return new Uint8Array(await file.arrayBuffer())
}
async function init(){
 const canvas=$('lake')
 // Limit expensive multi-sampling only on a CPU rasterizer. Keep MSAA on hardware.
 const probe=document.createElement('canvas')
 probe.width=probe.height=1
 const test=probe.getContext('webgl2',{powerPreference:'high-performance'})
 if(!test)throw new Error('WebGL 2')
 const ext=test.getExtension('WEBGL_debug_renderer_info')
 const soft=!!ext&&/SwiftShader|llvmpipe|software/i.test(test.getParameter(ext.UNMASKED_RENDERER_WEBGL))
 test.getExtension('WEBGL_lose_context')?.loseContext()
 const gl=canvas.getContext('webgl2',{antialias:!soft,alpha:false,powerPreference:'high-performance'})
 if(!gl)throw new Error('WebGL 2')
 await progress(12,'展开西湖')
 const [tex,bytes]=await Promise.all([materials(!!import.meta.env.VITE_XH_HD),fetchBytes('lake.bin')])
 await progress(29,'勾勒湖岸与群山')
 const w=decode(bytes)
 const pavingMask=installPavingMask(w,tex.cover)
 tex.floorPaint=floorPaint()
 prepareFocus(w);tex.contact=contactTexture(w)
 const R=new Renderer(canvas,tex,gl)
 R.uniforms.xhTide.value=params.get('shoal')==='0'?0:1
 R.uniforms.penumbra.value=params.get('penumbra')==='0'?0:1
 labels(R)
 await progress(46,'铺设堤桥与步道')
 const ground=terrain(w,R.mats)
 const bridges=paths(w,R.mats,true)
 R.scene.add(ground,bridges)
 R.setGround(ground,w,quickGround,distantCity)
 if(['eco','auto','high'].includes(params.get('quality')))R.setQuality(params.get('quality'))
 await progress(56,'搭建亭台与楼阁')
 const foreground=focus(w,R.mats,true),historic=monuments(w,R.mats)
 const architecturalFinish=params.get('look')!=='dot04'&&params.get('finish05')!=='0'&&params.get('heritage')!=='0'
  ?finish05(w,historic,{mats:R.mats,focus:foreground,ends:false,ridges:params.get('ridges05')==='1'}):null
 R.scene.add(foreground,historic)
 const blocks=city(w,R.mats,{streets:params.get('streets')!=='0',stream:params.get('stream')!=='0',crowns:params.get('crowns')!=='0',heritage:params.get('heritage')!=='0'})
 R.scene.add(blocks);R.streets=blocks.xhStreets
 await progress(70,'栽柳植荷')
 const groves=new Groves(w,R.mats,{classic:params.get('trees')==='park',art05:params.get('look')!=='dot04'&&params.get('trees05')!=='0'&&params.get('trees')!=='park'}),understory=new Understory(w,R.mats,params.get('look')!=='dot04'&&params.get('trees05')!=='0')
 const garden=gardens(w,R.mats)
 const ponds=params.get('pond')==='park'?null:new PondSeasons(garden,R.mats)
 if(ponds)R.scene.add(ponds.root)
 R.scene.add(garden,forest(w,R.mats),groves.root,understory.root)
 if(params.get('glen')!=='0'){
  groves.glen=new Glen(w,R.mats)
  R.scene.add(groves.glen.root)
 }
 if(params.get('thicket')!=='0'){
  groves.hills=new HillGarden(w,R.mats,params.get('look')!=='dot04'&&params.get('trees05')!=='0')
  R.scene.add(groves.hills.root)
 }
 const weather=new Seasons(w,R,groves,garden)
 await progress(82,'游船入湖')
 const fountain=new Fountain(),wildlife=new Wildlife(w,R,{birds:params.get('birds')!=='park'}),fleet=new Fleet(w,R,{craft:params.get('craft')!=='park'}),people=new Walkers(w,R.mats),sound=new Soundscape()
 R.crowd.enabled=params.get('passers')!=='0'
 R.scene.add(fleet.root,people.root,wildlife.root,fountain.root)
 const leafFloors=[]
 if(params.get('yuhuDetail')!=='0'){
  R.scene.add(yuhuDetails(w,R.mats))
  if(params.get('yuhu02')!=='0')leafFloors.push(dot02Yuhu(w,R.mats))
 }
 if(params.get('heritage')!=='0')leafFloors.push(heritage(w,R.mats,{refined:()=>R.refined}))
 const bridgeDetails=leafFloors.find(part=>part.name==='湖上造物 · Dot03')
 const bridgeFinish=params.get('look')!=='dot04'&&params.get('finish05')!=='0'&&params.get('bridge05')!=='0'&&params.get('heritage')!=='0'
  ?bridgeFinish05(bridges,{w,heritage:bridgeDetails}):null
 for(const part of leafFloors)R.scene.add(part)
 R.reveal=params.get('cut')!=='0'
 if(params.get('prune')!=='0')R.plantRoom=plantRoom(w,R.scene)
 const tea=params.get('tea')==='0'?null:new Tea(w,R.scene,R.mats,understory)
 if(params.get('treeScreen')!=='0')R.treeScreen=new TreeScreen(R.scene,groves,tea)
 const leaves=params.get('leafFall')==='0'?null:new Herbarium(w,R.mats,leafFloors)
 if(leaves)R.scene.add(leaves.root)
 const margins=params.get('margins')==='0'?null:new WalkMargins(w,R.mats)
 if(margins)R.scene.add(margins.root)
 const ledge=params.get('ledge')==='0'?null:new WeatheredLedge(w,R.mats)
 if(ledge){
  R.scene.add(ledge.root)
  if(groves.hills)groves.hills.ledge=ledge
 }
 const modules=bindSlots(R.scene)
 const landings=params.get('pads')==='0'?null:trackLandings(w,R.scene)
 const apron=params.get('inset')==='0'||params.get('heritage')==='0'?null:pavingGap(w,R,landings)
 if(apron)R.scene.add(apron.root)
 R.index()
 R.classicFrame=params.get('framing')==='dot03'
 R.classicPlayer=params.get('actor')==='classic'
 R.classicWalk=params.get('stride')==='park'
 const ex=new Explorer(w,R)
 if(params.get('passage')!=='0')installPassages(w,ex,R)
 const game={R,w,ex,tea,leaves,pavingMask,architecturalFinish,bridgeFinish,sound,weather,modules,fountain,groves,understory,people,fleet,wildlife,time:13.5,triggerFrame:true,panUntil:0}
 game.refined=R.refined=new RefinedModels(game,fetchBytes,params.get('models')==='0',()=>{
  if(!studio)game.triggerFrame=true
 })
 const ui=game.ui=new UI(game)
 input(game)
 if(nightMode)attachNight(game,{Model,gathering,updateWalker,groundSlope,strideLength})
 if(params.has('view')&&byId[params.get('view')])ex.goto(params.get('view'))
 if(params.get('view')==='gate'||pilot&&params.get('view')==='wuzhuang'&&!new URLSearchParams(location.search).has('view')&&!params.has('tour'))ex.goPoint(southGate.x,southGate.z,'walk',gateYaw)
 if(params.has('tour')&&ex.trips[params.get('tour')])ex.startRoute(params.get('tour'))
 if(params.has('time')&&['day','afternoon','sunset','night'].includes(params.get('time')))ui.sky(params.get('time'))
 if(params.has('season'))ui.season(params.get('season'),true)
 if(params.get('mode')==='air')ex.viewAir()
 if(!params.has('view')&&!params.has('tour'))ex.checkVisits(true)
 const follow=params.get('camera')
 if(follow==='25d'||follow==='ortho'){
  if(params.get('view')==='gate'||pilot&&!new URLSearchParams(location.search).has('view')&&!params.has('tour'))ex.follow.gate()
  ex.follow.projection=follow==='ortho'?'ortho':'tele'
  ex.setFollow(true)
  if(!studio&&!ex.follow.entry&&params.has('view'))frameArrival(ex)
 }
 await progress(93,'照亮湖面')
 function paint(mode=ex.mode,full=false){
  const time=game.time,c=R.camera
  // Streaming follows the subject in long-lens / orthographic play, not the camera boom.
  const subject=c.userData.followAnchor||c.position
  groves.update(subject,R.detail,mode==='air'&&c.position.y>270)
  groves.glen?.update(subject,R.detail,mode==='air'&&c.position.y>150,full)
  groves.hills?.update(subject,R.detail,mode==='air'&&c.position.y>210,full)
  apron?.update()
  leaves?.update(subject,R.season,R.detail,mode==='air'&&c.position.y>47,full||studio)
  margins?.update(subject,R.detail,mode==='air'&&c.position.y>146,full||studio)
  understory.update(subject,full||studio)
  tea?.update(subject,R.detail,mode==='air'&&c.position.y>124)
  ledge?.update(subject,R.detail,mode==='air'&&c.position.y>205,full||studio)
  R.mulch.update(subject,groves.hills,tea,R.detail,mode==='air'&&c.position.y>180)
  R.tide.update(w,understory,subject)
  weather.update(subject)
  ponds?.update(subject,R.season,R.detail,mode==='air'&&c.position.y>162)
  people.update(subject,time,ex.mode==='walk'&&!ex.deckView?ex.p:null)
  R.crowd.update(people,subject,R.uniforms,R.detail)
  fleet.update(subject,time,ex.ride)
  wildlife.update(subject,time)
  R.currents.update(R,fleet,wildlife,subject,time,ex.ride)
  fountain.update(subject,time,R.time)
  playFountain(sound,ex,fountain.root.visible,time)
  R.render(time,mode,full,ex.displayCamera)
  // Report the lens submitted to WebGL, not an intention set on pointer-down.
  const actual=ex.inFollow?'high':ex.mode!=='walk'?ex.mode:ex.deckView?'deck':ex.third?'shoulder':'eye'
  if(canvas.dataset.lens!==actual)canvas.dataset.lens=actual
 }
 function frame(dt,full=false){
  game.time+=dt
  ex.tick(dt,game.time)
  sound.update(ex,R.time)
  ui.update()
  paint(ex.mode,full)
 }
 function view(x=792.35,z=1020.83,y=2.91,yaw=-127,pitch=1.3,fov=49,sky='sunset',t=13.5){
  R.setTime(sky)
  const c=R.camera
  c.position.set(x,y,z);c.rotation.set(pitch*rad,-yaw*rad,0,'YXZ')
  c.near=max(.12,y>180?y*.025:.12);c.far=19500;c.fov=fov;c.updateProjectionMatrix()
  game.time=t;paint(y>270?'air':'walk',true)
 }
 if(studio||liveProbe||import.meta.env.DEV)window.dev=Object.assign(game,{view,paint,frame})
 if(studio&&params.has('clean')){$('app').classList.add('studio');ui.clean()}
 frame(0,true)
 if(studio){await game.refined.settle();if(game.refined.bytes)paint(ex.mode,true)}
 await tick();await tick()
 $('fill').style.width='100%'
 $('load').classList.add('done');document.body.dataset.ready='true'
 if(studio)$('load').hidden=true
 // Update position independently of the rendering budget. Never queue multiple large
 // draws on software WebGL; input, map navigation and UI remain responsive between frames.
 const cadence=game.framePacer=new FramePacer()
 let last=performance.now(),prev=last,pending=null
 game.triggerFrame=false
 function loop(now){
  requestAnimationFrame(loop)
  if(document.hidden||ui.modal||ui.taking){last=now;return}
  const moving=!!(ex.keys.size||ex.target||ex.auto||ex.route?.playing||ex.stick.x||ex.stick.y||ex.velocity||game.panUntil>now)
  if(studio&&!game.triggerFrame&&!moving&&!(ex.inFollow&&ex.follow.inMotion)){last=now;return}
  const dt=clamp((now-last)/1000,0,.32)
  last=now
  const slices=Math.max(1,Math.ceil(dt/.047))
  for(let i=0;i<slices;i++){
   game.time+=dt/slices
   ex.tick(dt/slices,game.time)
  }
  if(pending){
   if(gl.clientWaitSync(pending,0,0)===gl.TIMEOUT_EXPIRED)return
   gl.deleteSync(pending);pending=null
  }
  if(!game.triggerFrame&&now-prev<(R.soft&&!moving?124:R.mobile?20:15.1))return
  const limited=cadence.observe(now,moving,R,studio)
  R.setMotion(limited)
  prev=now
  game.triggerFrame=false
  sound.update(ex,R.time)
  ui.update()
  paint()
  if(R.soft&&!studio){pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush()}
 }
 requestAnimationFrame(loop)
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failure(new Error('WebGL 2'))})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
}
function failure(e){
 console.error(e)
 const panel=$('load')
 panel.hidden=false;panel.classList.remove('done')
 const msg=$('status');msg.innerHTML=(String(e).includes('WebGL')?'<b>需要 WebGL 2 图形支持</b><br>请用新版 Chrome 或 Edge，开启硬件加速后重试。':'未能载入西湖，请重新打开。')+'<br><button>重新载入</button>'
 msg.querySelector('button').onclick=()=>location.reload()
}
init().catch(failure)

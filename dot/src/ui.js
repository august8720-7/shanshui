import {stationAt} from './dot03-clock.js'
import {wireScrub,describeScrub,routeSpeed,cyclePace} from './dot03-scrub.js'
import {wireFinder} from './dot03-wayfinder.js'
import {LabelSafeZone,seat,boxFor} from './dot03-labels.js'
import {frameArrival,sightline,lookAtSite} from './dot03-arrivals.js'
import * as T from 'three'
import {seasons} from './seasons.js'
import {saveKeepsake} from './stamps.js'
import {skies} from './renderer.js'
import {interfaceHTML,libraryHTML,tips,makeList} from './templates.js'
import {icon} from './icons.js'
import {Atlas} from './atlas.js'
import {mountLakeOverview} from './dot04-atlas.js'
import {places,byId,lookouts,peakMarkers} from './places.js'
import {measure} from './explore.js'
import {clamp,hypot,max,min,rad} from './math.js'

const $=s=>document.querySelector(s)
const list=s=>document.querySelectorAll(s)
function set(el,v){if(el.textContent!==v)el.textContent=v}
function txt(btn,name,key,size){btn.innerHTML=icon(key,size);btn.setAttribute('aria-label',name);btn.title=name}
export class UI{
 constructor(game){
  const {w,ex,R}=game
  this.game=game;this.w=w;this.ex=ex;this.R=R
  $('#hud').innerHTML=interfaceHTML();$('#layers').innerHTML=libraryHTML()
  this.modal=null;this.hide=false;this.pins=true;this.mapRoute=null;this.pageImmersion=false;this.routeStopsOpen=false
  this.atlas=new Atlas(w,ex,this)
  this.overview=mountLakeOverview(this)
  this.sky(R.time);this.tab='places'
  this.activePins=new Map()
  this.v3=new T.Vector3()
  this.audioButton=$('[data-act="sound"]')
  this.area=$('#area');this.tip=$('#tip');this.clockLabel=$('#length')
  this.slider=$('#position');this.target=$('#target')
  this.walkerFocus=$('#walker-focus')
  this.viewControl=$('[data-act="view"]')
  this.viewHint='';this.hasLooked=false
  this.forwardControl=$('[data-act="forward"]')
  ex.onTouchScreen=matchMedia('(pointer:coarse)').matches
  this.homeNorth=$('#turn-home');this.arrowNorth=this.homeNorth.querySelector('i')
  this.footsteps=$('#footsteps');this.dots=[]
  this.extra={fountain:$('[data-act="fountain"]'),tower:$('[data-act="tower"]'),bell:$('[data-act="bell"]'),route:$('[data-act="miniRoute"]')}
  ex.events=(k,v)=>this.event(k,v)
  this.connect()
  this.updateStatic()
  this.update(true)
 }
 event(k,v){
  if(k==='note')this.note(v)
  if(k==='switch'||k==='route'||k==='camera')this.updateStatic()
  if(k==='visit')this.overview?.refresh(true)
  if(k==='arrive'){
   this.game.triggerFrame=true
   if(v.id==='bell')this.game.sound.bell()
  }
  if(k==='target')this.target.hidden=false
 }
 viewLabel(){
  const ex=this.ex,btn=this.viewControl
  const entry=ex.inFollow&&!this.hasLooked&&!ex.route&&Math.hypot(ex.p.x+1079.15,ex.p.z-1872.9)<1.21
  const visit=sightline(ex)
  const beneath=ex.inFollow&&ex.follow.covered
  const label=visit?.label|| (ex.mode==='air'?'全湖':entry?'近看门楼':beneath?'看廊下':ex.inFollow?'近身':ex.third?'平视':'跟随')
  if(label===this.viewHint)return
  this.viewHint=label
  const role=visit?'从当前位置'+label:ex.mode==='air'?'回到全湖视角':entry?'近看门楼，切到近身跟随':beneath?'屋面挡住人物，切到廊下近肩':ex.inFollow?'近身跟随':ex.third?'切到第一人称平视':'切到第三人称跟随'
  txt(btn,role+(ex.onTouchScreen?'':' (V)'),visit?'eye':ex.mode==='air'?'scan':ex.third&&!ex.inFollow?'eye':'person',19)
  const span=document.createElement('span')
  span.textContent=label;btn.append(span)
  if((entry||visit||beneath)&&!ex.onTouchScreen){const key=document.createElement('kbd');key.textContent='V';btn.append(key)}
  btn.classList.toggle('look-first',entry||!!visit||beneath)
 }
 forwardLabel(){
  const ex=this.ex,b=this.forwardControl
  if(!b)return
  const visible=!this.R.classicFrame&&ex.inFollow&&(ex.route||ex.follow.userOrbit||ex.follow.mode==='north'||!ex.follow.entry&&!ex.follow.visit)
  b.hidden=!visible
  if(!visible)return
  const aligned=ex.follow.mode==='route'||ex.follow.mode==='forward'
  const lab=ex.route?'沿游线看前方':'看向人物前方'
  const value=String(aligned)
  if(b.getAttribute('aria-pressed')!==value)b.setAttribute('aria-pressed',value)
  if(b.title!==lab+' (T)'){b.title=lab+' (T)';b.setAttribute('aria-label',b.title)}
 }
 updateStatic(){
  const ex=this.ex
  $('#app').classList.toggle('air',ex.mode==='air')
  for(let b of list('[data-mode]'))b.setAttribute('aria-pressed',String(ex.mode===b.dataset.mode))
  this.tip.innerHTML=ex.route?(ex.route.model.stops?.length?'拖动或点站名预览':'拖动进度预览')+' · WASD 接管 · U 隐藏界面':ex.inFollow?'点路行走 · WASD 移动 · 拖动画面转向 · 滚轮缩放':tips(ex)
  const follow=$('[data-act="follow25"]')
  follow.hidden=ex.mode!=='walk'||!!ex.deckView
  follow.setAttribute('aria-pressed',String(ex.inFollow))
  follow.textContent='2.5D'
  follow.setAttribute('aria-label',ex.inFollow?'回到平视或跟随':'2.5D 高位斜俯视跟随')
  const project=$('[data-act="projection25"]')
  $('#projection-setting').hidden=!ex.inFollow
  this.forwardLabel()
  const axial=ex.follow.projection==='ortho'
  project.textContent=axial?'透视':'正交'
  project.setAttribute('aria-label',axial?'切到弱透视':'切到正交视角')
  if(!ex.inFollow&&ex.third)this.hasLooked=true
  this.viewLabel()
  const bookmark=ex.follow.visit
  const zoom=ex.inFollow&&bookmark?.wide&&!bookmark.closing&&ex.follow.liveSpan>39&&this.R.w>275&&this.R.h>305
  this.walkerFocus.hidden=!zoom
  if(zoom){
   const v=this.v3.copy(ex.displayCamera.userData.character).project(ex.displayCamera)
   const x=clamp((v.x+1)*this.R.w*.5,63,this.R.w-63)
   const y=clamp((1-v.y)*this.R.h*.5-15,85,this.R.h-96)
   this.walkerFocus.style.left=x+'px';this.walkerFocus.style.top=y+'px'
  }
  this.overview?.refresh(true)
  for(let b of list('[data-quality]'))b.classList.toggle('selected',b.dataset.quality===this.R.quality)
  const fx=$('#optics-switch')
  fx.disabled=this.R.quality==='eco'
  fx.setAttribute('aria-checked',String(this.R.lightFX&&!fx.disabled))
  fx.parentElement.querySelector('b').textContent=fx.disabled?'柔光（流畅模式关闭）':'接触阴影与柔光'
  $('#pin-switch').setAttribute('aria-checked',String(this.pins))
  const route=ex.route
  $('.voyage').hidden=!route
  if(!route){this.scrub?.cancel();this.tripStops(false)}
  $('#trip-stop-toggle').hidden=!route?.model.stops?.length
  if(route){
   set($('#route-name'),route.model.title)
   const speed=$('#speed')
   set(speed,routeSpeed(route))
   const distance=(route.pace??route.model.speed)*route.factor
   const human=route.human&&!route.preview||route.model.segment
   const text=(human?'按人物步速':route.preview?'原工程快览':'自动游览')+' · '+distance.toFixed(2)+' 米/秒'+(route.model.id==='bridges'?'，临桥放慢':'')+' · 点击换档'
   speed.title=text;speed.setAttribute('aria-label',text)
   txt($('[data-act="pause"]'),route.playing?'暂停游览':'继续游览',route.playing?'pause':'play',15)
   $('#stops').innerHTML=(route.model.stops||[]).map(s=>`<button data-seek="${s.d}">${s.name}</button>`).join('')
  }
  this.update(true)
 }
 season(id,quiet=false){
  if(!Object.prototype.hasOwnProperty.call(seasons,id))return
  this.game.weather.set(id)
  this.sky(this.R.time)
  if(!quiet)this.note(seasons[id].notice)
 }
 sky(id){
  this.R.setTime(id);const details=skies[id]
  $('#time-switch').innerHTML=icon(details.icon,21)+details.label+icon('down',15)
  $('#time-switch').title='当前'+seasons[this.R.season].title+' · '+details.label+'，切换时段与季节'
  for(const b of list('[data-season]')){
   b.classList.toggle('selected',b.dataset.season===this.R.season)
   b.setAttribute('aria-pressed',String(b.dataset.season===this.R.season))
  }
  $('#app').dataset.day=id
  for(const button of list('[data-sky]')){
   button.classList.toggle('selected',button.dataset.sky===id)
   button.setAttribute('aria-pressed',String(button.dataset.sky===id))
  }
  this.closeSky();this.game.triggerFrame=true
 }
 closeSky(){
  $('#sky-menu').hidden=true
  $('#time-switch').setAttribute('aria-expanded','false')
 }
 note(text){
  const el=$('#note')
  set(el,text);el.classList.add('in')
  clearTimeout(this.noteTimer)
  this.noteTimer=setTimeout(()=>el.classList.remove('in'),2100)
 }
 show(name){
  this.closeSky();this.clearKeys()
  if(!this.modal)this.previous=document.activeElement
  for(const a of list('.dimmer'))a.hidden=a.id!==name+'-layer'
  this.modal=name;$('#hud').inert=true
  const layer=$('#'+name+'-layer')
  layer.querySelector('.close-button,button[data-act=close]')?.focus({preventScroll:true})
 }
 close(){
  if(this.modal==='map')this.atlas?.target?.(null)
  for(const layer of list('.dimmer'))layer.hidden=true
  $('#hud').inert=this.hide
  if(this.modal==='photo'&&this.photoUrl){
   URL.revokeObjectURL(this.photoUrl);this.photoUrl=null;$('#snap').removeAttribute('src')
  }
  this.modal=null;this.previous?.focus({preventScroll:true});this.previous=null
  this.game.triggerFrame=true
  this.closeSky()
 }
 closeMap(){this.close()}
 openMap(tab='places'){
  this.show('map')
  this.atlas.home()
  this.setTab(tab)
 }
 setTab(tab){
  this.tab=tab
  for(const b of list('[data-tab]')){
   const active=b.dataset.tab===tab
   b.classList.toggle('chosen',active)
   b.setAttribute('aria-pressed',String(active))
  }
  this.atlas.hover=null;this.atlas.filter=null
  $('#spot-find').hidden=tab!=='places';$('#spot-search').value=''
  $('#spot-count').textContent=places.length+' 景';$('#spot-empty').hidden=true
  $('#visited').innerHTML='十景印记 '+this.ex.ten+' / 10 '+icon('right',13)
  $('#list').innerHTML=makeList(this.ex,tab);$('#list').scrollTop=0
  this.mapRoute=tab==='trips'?(this.ex.route?.model.id||'yuhu'):null
  this.atlas.draw()
 }
 go(id){
  if(this.ex.goto(id)){
   this.ex.resumeGroundLens()
   frameArrival(this.ex)
   this.updateStatic()
   this.close()
  }
 }
 clearKeys(){
  this.game.cancelInputs?.()
  const ex=this.ex;ex.keys.clear();ex.stick.x=ex.stick.y=0
  if($('#joystick i'))$('#joystick i').style.transform=''
 }
 clean(){
  this.close();this.hide=!this.hide
  $('#app').classList.toggle('clean',this.hide)
  $('#restore').hidden=!this.hide;$('#hud').inert=this.hide
  if(!this.hide)this.update(true)
 }
 async audio(){
  try{
   const active=await this.game.sound.toggle()
   txt(this.audioButton,active?'关闭环境音':'开启环境音',active?'audio':'muted',21)
   this.audioButton.setAttribute('aria-pressed',String(active))
   this.note(active?'已开启湖边环境音':'已静音')
  }catch{this.note('当前浏览器无法播放环境音')}
 }
 reflectFullScreen(){
  const active=!!document.fullscreenElement||this.pageImmersion
  const label=active?'退出全屏 (F)':'全屏漫步 (F)'
  $('#app').classList.toggle('immersion',active)
  for(const b of list('[data-act="full"],[data-act="helpFull"]')){
   if(b===this.viewControl)continue
   if(b.closest('#hud')){
    txt(b,label,active?'shrink':'fullscreen',19)
   }else{
    set(b.querySelector('span')||b,active?'退出全屏':'全屏漫步')
   }
   b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(active));b.title=label
  }
  this.R.resize()
  this.game.triggerFrame=true
 }
 async full(){
  if(document.fullscreenElement){
   try{await document.exitFullscreen()}catch{this.note('可按 Esc 退出全屏')}
   return
  }
  if(this.pageImmersion){this.pageImmersion=false;this.reflectFullScreen();return}
  try{
   if(!document.documentElement.requestFullscreen)throw new Error('unavailable')
   await document.documentElement.requestFullscreen({navigationUI:'hide'})
   if(!document.fullscreenElement)throw new Error('not entered')
  }catch{
   this.pageImmersion=true;this.reflectFullScreen()
   this.note('已进入页面沉浸模式')
  }
 }
 photo(){
  if(this.taking||this.modal)return
  this.taking=true
  const {R,ex}=this
  this.closeSky()
  const name=ex.currentArea().title+' · '+seasons[R.season].title+' · '+skies[R.time].label
  try{
   const dpr=R.gl.getPixelRatio(),w=R.w,h=R.h
   const d=Math.max(dpr,Math.min(2,1920/Math.max(w,h)))
   R.gl.setPixelRatio(d);R.gl.setSize(w,h,false)
   const subject=R.camera.userData.followAnchor||R.camera.position
   this.game.understory.update(subject,true)
   R.tide.update(this.game.w,this.game.understory,subject)
   R.render(this.game.time,ex.mode,true,ex.displayCamera)
   R.canvas.toBlob(blob=>{
    this.taking=false
    if(!blob){this.note('拍摄失败，请重试');return}
    this.photoUrl=URL.createObjectURL(blob);$('#snap').src=this.photoUrl
    $('#save').href=this.photoUrl;$('#save').download='西湖漫游 · '+name+'.png'
    set($('#caption'),name);this.show('photo')
   },'image/png')
  }catch{
   this.taking=false;this.note('拍摄失败，请重试')
  }finally{
   R.resize();R.render(this.game.time,ex.mode,true,ex.displayCamera)
  }
 }
 tripStops(open=!this.routeStopsOpen){
  this.routeStopsOpen=open
  $('.voyage').classList.toggle('show-stops',open)
  const t=$('#trip-stop-toggle')
  t.setAttribute('aria-expanded',String(open))
  t.setAttribute('aria-label',open?'收起站点':'展开站点')
  set(t,open?'收起':'站点')
  this.game.triggerFrame=true
 }
 pause(){
  const r=this.ex.route
  if(!r){
   if(this.ex.target){this.ex.target=null;this.ex.guide.clear();this.note('已停下');return}
   this.ex.auto=!this.ex.auto;this.ex.target=null
   this.note(this.ex.auto?'自动前进 · 再按一次停止':'已停止前进')
  }else{r.playing=!r.playing;this.updateStatic()}
 }
 action(key){
  const ex=this.ex
  if(key!=='sky')this.closeSky()
  switch(key){
   case 'map':this.modal==='map'?this.close():this.openMap();break
   case 'globalMap':
    if(this.modal==='map')this.close()
    else {this.openMap('places');this.atlas.home()}
    break
   case 'help':this.show('help');break
   case 'sound':this.audio();break
   case 'clean':this.clean();break
   case 'photo':this.photo();break
   case 'print':saveKeepsake(this.w,ex);break
   case 'full':case 'helpFull':if(this.modal==='help')this.close();this.full();break
   case 'optics':this.R.lightFX=!this.R.lightFX;this.updateStatic();break
   case 'nearWalker':ex.follow.walkInto();this.game.triggerFrame=true;break
   case 'follow25':
    ex.setFollow(!ex.inFollow)
    if(ex.inFollow&&!ex.route&&!ex.follow.userOrbit){
     if(Math.hypot(ex.p.x+1079.15,ex.p.z-1872.9)<1.12){ex.follow.gate();ex.updateCamera(0)}
     else frameArrival(ex)
     this.updateStatic()
    }
    break
   case 'projection25':ex.toggleProjection();break
   case 'forward':
    if(ex.inFollow&&!this.R.classicFrame){
     ex.follow.faceForward(ex.bodyDir,ex.route);this.R.invalidate=true;this.forwardLabel()
    }
    break
   case 'north':if(ex.inFollow){ex.follow.releaseEntry();ex.follow.north();this.note('镜头朝北');this.R.invalidate=true};break
   case 'view':this.hasLooked=true;if(!lookAtSite(ex))ex.toggleView();break
   case 'home':this.go('chang');break
   case 'sky':{
    let el=$('#sky-menu');el.hidden=!el.hidden
    $('#time-switch').setAttribute('aria-expanded',String(!el.hidden));break
   }
   case 'close':this.close();break
   case 'pins':this.pins=!this.pins;this.updateStatic();break
   case 'basemap':{
    const layer=$('[data-act=basemap]')
    this.atlas.satellite=!this.atlas.satellite
    layer.setAttribute('aria-pressed',String(this.atlas.satellite))
    set(layer.querySelector('span'),this.atlas.satellite?'导览图':'卫星图')
    $('.chart-visual').classList.toggle('satellite',this.atlas.satellite)
    this.atlas.draw()
    break
   }
   case 'center':this.atlas.center();break
   case 'expandMap':this.atlas.rescale(1.52);break
   case 'contractMap':this.atlas.rescale(1/1.52);break
   case 'fit':this.atlas.home();break
   case 'stop':ex.stopRoute();ex.resetMove();break
   case 'auto':case 'pause':this.pause();break
   case 'tripStops':this.tripStops();break
   case 'speed':if(ex.route){
    const r=ex.route,v=cyclePace(r)
    this.updateStatic()
    this.note((r.preview?'原工程快览':r.model.mode==='boat'?'船游 '+v:'步行 '+v)+' · '+((r.pace??r.model.speed)*r.factor).toFixed(2)+' 米/秒')
   }break
   case 'boost':ex.sprint=!ex.sprint;break
   case 'miniRoute':if(ex.nearGate)ex.startGallery();else if(this.localRoute)ex.startStroll(this.localRoute);break
   case 'fountain':{
    const show=this.game.fountain
    if(this.R.time!=='night'){this.sky('night');show.on=true}
    else show.on=!show.on
    this.note(show.on?(this.game.sound.enabled?'湖滨音乐喷泉 · 虚拟夜场':'喷泉已点亮 · 开启环境音可听配乐'):'喷泉已暂停')
    this.update(true);break
   }
   case 'tower':if(ex.deckView)ex.leaveDeck();else ex.towerView(ex.currentArea().id);break
   case 'bell':if(this.game.sound.enabled)this.game.sound.bell();else this.audio().then(()=>this.game.sound.bell());break
  }
  this.game.triggerFrame=true
 }
 connect(){
  const ex=this.ex
  document.addEventListener('click',e=>{
   const target=e.target
   if(target.classList.contains('dimmer'))this.close()
   const btn=target.closest('button')
   if(!btn)return
   const d=btn.dataset
   if(d.act)this.action(d.act)
   else if(d.sky)this.sky(d.sky)
   else if(d.season)this.season(d.season)
   else if(d.mode){ex.switch(d.mode);this.closeSky()}
   else if(d.tab)this.setTab(d.tab)
   else if(d.place)this.go(d.place)
   else if(d.quality){
    this.R.setQuality(d.quality)
    this.updateStatic()
   }else if(d.start||d.leg){
    ex.startStroll(d.start||d.leg);if(d.leg)ex.seek(+d.progress)
    this.close()
   }else if(d.seek){
    ex.seek(+d.seek)
    if(this.routeStopsOpen&&matchMedia('(orientation:portrait) and (max-width:620px) and (max-height:680px)').matches){
     this.tripStops(false)
     $('#trip-stop-toggle').focus({preventScroll:true})
    }
   }
   this.game.triggerFrame=true
   if(e.detail)btn.blur()
  })
  document.addEventListener('pointerdown',e=>{
   if(!e.target.closest('#sky-menu,#time-switch'))this.closeSky()
  })
  wireFinder(this,places)
  $('#list').addEventListener('pointerover',e=>{
   if(e.pointerType==='touch')return
   const spot=e.target.closest('[data-place]')?.dataset.place
   const trip=e.target.closest('[data-trip]')?.dataset.trip
   if(spot&&this.atlas.hover!==spot){this.atlas.hover=spot;this.atlas.draw()}
   if(trip&&this.mapRoute!==trip){this.mapRoute=trip;this.atlas.draw()}
  })
  this.scrub=wireScrub(this)
  document.addEventListener('fullscreenchange',()=>{
   this.pageImmersion=false
   this.reflectFullScreen()
  })
  window.addEventListener('resize',()=>{
   this.R.resize()
   if(this.modal==='map')this.atlas.draw()
   this.game.triggerFrame=true
  })
  window.addEventListener('blur',()=>{this.clearKeys()})
  document.addEventListener('visibilitychange',()=>{
   this.clearKeys();this.game.sound.quiet=document.hidden;this.game.sound.sync()
  })
 }
 occluded(origin,x,y,z,d,id){
  // A pin for a remote landmark should only appear if its sightline is clear.
  if(!this.sightlines)this.sightlines={}
  const last=this.sightlines[id]
  if(last&&origin.distanceToSquared(last.pos)<.64)return last.value
  const check=()=>{
   for(let j=2;j<d-8;j+=j<75?1.9:6.5){
    const t=j/d,a=origin.x+t*(x-origin.x),b=origin.z+t*(z-origin.z),h=origin.y+t*(y-origin.y)
    if(this.w.ground(a,b)>h)return true
    const house=this.w.building(a,b)
    if(house&&house.y+house.h>h)return true
   }
   return false
  }
  const value=check()
  this.sightlines[id]={value,pos:origin.clone()}
  return value
 }
 markers(){
  const {R,ex}=this,W=R.w,H=R.h,air=ex.mode==='air',top=air&&ex.radius>1450
  const used=[],active=new Set(),choices=[]
  const v=this.v3
  const fp=R.camera.position
  const peaks=ex.deckView?.id==='peaks'
  const area=ex.currentArea().id
  if(this.pins)for(const p of (peaks?peakMarkers:places)){
   let [x,y,z]=p.marker
   const d=hypot(x-fp.x,z-fp.z)
   if(!air&&!peaks){
    const far=['lei','bao','wushan'].includes(p.id)
    if(d<21||d>(far?1360:320)||area===p.id)continue
    if(!far&&!['su','yuhu','ji','hu','moon','chang','duan','baybridge','island','bell','yue'].includes(p.id))continue
    if(p.id==='bell'&&d>50)continue
    if(d>80&&this.occluded(fp,x,y,z,d,p.id))continue
   }
   if(top&&(p.local||['baybridge','bai','ruan','west','peaks','bell','island','xiling'].includes(p.id)))continue
   v.set(x,y,z).project(ex.displayCamera)
   if(v.z<=-1||v.z>=1)continue
   const sx=(v.x+1)*W*.5,sy=(1-v.y)*H*.5
   if(sx<48||sx>W-48||sy<(air?65:117)||sy>H-(ex.route?218:air?(H<505?54:98):118)||sx<224&&sy<(H<505?90:142)||sx>W-345&&sy<(H<505?85:125))continue
   if(W<650&&sx<149&&sy<249)continue
   if(W<=740&&H>W&&sx>W-211&&sy>H-304)continue
   if(H<=550&&W>H&&sx>W-194&&sy>H-227)continue
   if(sx>W-196&&sy>H-195)continue
   let score=1.8*abs01(v.x)+d/1400
   if(p.id==='lei'&&d<1300)score-=1.38
   if(['yuhu','su'].includes(p.id))score-=.93
   choices.push({p,sx,sy,score,d})
  }
  choices.sort((a,b)=>a.score-b.score)
  let obstacles=[]
  if(choices.length){
   this.labelZone??=new LabelSafeZone($('#hud'))
   obstacles=this.labelZone.frame(W,H)
  }
  for(const {p,sx,sy,d} of choices){
   if(used.length>=(air?(W<600?5:12):peaks?2:1))break
   if(used.some(({x,y})=>Math.abs(sx-x)<102&&Math.abs(sy-y)<56))continue
   const text=({lei:'雷峰塔',su:'苏堤',duan:'断桥',moon:'三潭印月'})[p.id]||p.title
   const fit=seat({x:Math.round(sx),y:Math.round(sy),...boxFor(text,air,peaks,W,H)},W,H,obstacles)
   if(!fit)continue
   obstacles.push(fit.body,fit.anchor)
   used.push({x:sx,y:sy})
   let b=this.activePins.get(p.id)
   if(!b){
    b=document.createElement(peaks?'span':'button');b.className='marker'
    if(!peaks){b.dataset.place=p.id;b.title='前往'+p.title}
    else b.style.pointerEvents='none'
    $('#markers').append(b);this.activePins.set(p.id,b)
   }
   const html=peaks?p.title:(air?'':icon(p.id==='lei'||p.id==='bao'?'pagoda':'pin',16))+text+(air?'':'<small>'+Math.round(d)+' m</small>')
   if(b.dataset.last!==html){b.innerHTML=html;b.dataset.last=html}
   b.classList.toggle('overhead',air)
   b.style.left=fit.cx+'px';b.style.top=fit.cy+'px';b.style.setProperty('--leader-x',fit.dx+'px')
   b.hidden=false;active.add(p.id)
  }
  for(const [id,b] of this.activePins)if(!active.has(id))b.hidden=true
  this.homeNorth.hidden=!ex.inFollow||ex.follow.entry&&!ex.follow.userOrbit||(Math.abs(Math.sin(ex.follow.yaw*.5))<.012&&!ex.follow.userOrbit)
  if(!this.homeNorth.hidden)this.arrowNorth.style.transform='rotate('+(-ex.follow.yaw)+'rad)'
  this.drawPath(ex,R)
  if(ex.target){
   v.set(ex.target.x,ex.mode==='boat'?.03:ex.w.floor(ex.target.x,ex.target.z)+.06,ex.target.z).project(ex.displayCamera)
   this.target.style.left=((v.x+1)*W*.5)+'px';this.target.style.top=((1-v.y)*H*.5)+'px';this.target.hidden=v.z>1
  }else this.target.hidden=true
 }
 drawPath(ex,R){
  const show=!!(ex.inFollow&&ex.target&&ex.guide.goal)
  this.footsteps.toggleAttribute('hidden',!show)
  if(!show)return
  let i=0
  for(const q of ex.guide.dots(ex.p)){
   const v=this.v3.set(q.x,q.y,q.z).project(ex.displayCamera)
   if(Math.abs(v.x)>.993||Math.abs(v.y)>.993||v.z>1)continue
   let el=this.dots[i]
   if(!el){
    el=document.createElementNS('http://www.w3.org/2000/svg','ellipse')
    this.footsteps.append(el);this.dots.push(el)
   }
   const scale=clamp(18/ex.follow.liveSpan,.6,1.2)
   el.setAttribute('cx',String((v.x+1)*.5*R.w));el.setAttribute('cy',String((1-v.y)*.5*R.h))
   el.setAttribute('rx',String(2.16*scale));el.setAttribute('ry',String(1.64*scale))
   el.style.opacity=String(.85-.3*q.d/24)
   i++
  }
  while(i<this.dots.length)this.dots[i++].style.opacity='0'
 }
 update(force=false){
  if(this.hide&&!force)return
  const {ex}=this
  this.viewLabel()
  this.forwardLabel()
  const bookmark=ex.follow.visit
  const zoom=ex.inFollow&&bookmark?.wide&&!bookmark.closing&&ex.follow.liveSpan>39&&this.R.w>275&&this.R.h>305
  this.walkerFocus.hidden=!zoom
  if(zoom){
   const v=this.v3.copy(ex.displayCamera.userData.character).project(ex.displayCamera)
   const x=clamp((v.x+1)*this.R.w*.5,63,this.R.w-63)
   const y=clamp((1-v.y)*this.R.h*.5-15,85,this.R.h-96)
   this.walkerFocus.style.left=x+'px';this.walkerFocus.style.top=y+'px'
  }
  if(this.overview)this.overview.refresh(force);else this.atlas.miniDraw(force)
  const loc=ex.currentArea()
  set(this.area,loc.title)
  const air=ex.mode==='air'
  const vista=lookouts[loc.id]
  this.extra.tower.hidden=air||!vista||ex.mode==='boat'||!!ex.route
  if(vista)set(this.extra.tower.querySelector('span'),ex.deckView?vista.end:vista.start)
  this.extra.fountain.hidden=air||loc.id!=='fountain'||!!ex.route
  set(this.extra.fountain.querySelector('span'),this.R.time==='night'&&this.game.fountain.on?'暂停喷泉':'点亮喷泉')
  this.extra.bell.hidden=air||loc.id!=='bell'
  const local=ex.mode==='boat'&&loc.id==='yuhu'?'cove':ex.mode==='boat'&&['su','renfeng','stele'].includes(loc.id)?'bridges':loc.local||{su:'su',yuhu:'yuhu',baybridge:'yuhu',bai:'bai',duan:'bai'}[loc.id]||(!air&&ex.mode==='boat'?'lake':null)
  this.localRoute=local
  this.extra.route.classList.toggle('gate-walk',ex.nearGate)
  this.extra.route.hidden=!!ex.route||!local||air
  if(local)set(this.extra.route.querySelector('span'),ex.nearGate?'走到霁虹桥':{su:'走遍六桥',yuhu:'游览浴鹄湾',bai:'漫步白堤',lake:'环湖游船',cove:'水上看桥',bridges:'船看六桥'}[local])
  $('[data-act="boost"]').classList.toggle('selected',!!ex.sprint)
  $('[data-act="auto"]').classList.toggle('selected',!!ex.auto)
  if(ex.route){
   const r=ex.route
   set(this.clockLabel,describeScrub(this,r))
   const markers=list('[data-seek]')
   const {nearest}=stationAt(r.model,r.d)
   for(const b of markers){
    b.classList.toggle('reached',r.d>=+b.dataset.seek)
    if(+b.dataset.seek!==nearest?.d){if(b.hasAttribute('aria-current'))b.removeAttribute('aria-current');continue}
    if(b.getAttribute('aria-current')!=='step'){
     b.setAttribute('aria-current','step')
     const belt=b.parentElement
     if(belt.scrollWidth>belt.clientWidth+2&&b.offsetWidth<belt.clientWidth){
      const left=b.getBoundingClientRect().left-belt.getBoundingClientRect().left
      if(left<0||left+b.offsetWidth>belt.clientWidth)belt.scrollLeft+=left+(b.offsetWidth-belt.clientWidth)*.5
     }
    }
   }
  }
  this.markers()
 }
}
function abs01(v){return Math.abs(v)}

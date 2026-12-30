import {nearBridgeRate} from './dot03-clock.js'
import {shoeLevel} from './dot03-landings.js'
import {FootResponse,walkRate,jogRate} from './dot03-response.js'
import {contactUpdate} from './dot03-contact.js'
import {ShoulderRig,gateYaw} from './dot03-shoulder.js'
import {LocalGuide} from './dot03-guide.js'
import * as T from 'three'
import {TAU,PI,rad,clamp,sin,cos,abs,min,max,mix,smooth,hypot,atan2,bearing,turn,ease,onLine,edgeDist} from './math.js'
import {visitor,strideLength,groundSlope} from './visitors.js'
import {places,byId,itineraries,cruiseWaypoints,coveWaypoints,lookouts} from './places.js'
import {circuitStops} from './circuit.js'
import {suBridges} from './focus.js'
import {nearGate,approach} from './dot02-walk.js'
import {Follow25,playerVisibility} from './follow25.js'
import {insideBounds} from './world.js'

export const modes={walk:'漫步',boat:'游船',air:'鸟瞰'}
export const measure=v=>v<1000?Math.round(v)+' 米':(v/1000).toFixed(2)+' 公里'
export const formatTime=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export function makeCruise(points=cruiseWaypoints,closed=true){
 const path=closed?points.slice(0,-1):points
 const curve=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)),closed)
 curve.arcLengthDivisions=2200
 const length=curve.getLength()
 const knots=curve.getSpacedPoints(Math.ceil(length/4))
 return {length,knots,at(d){return curve.getPointAt(clamp(d/length))}}
}
// Interpolate safe lateral offsets from the measured northbound causeway.
// This open sightseeing line stays on the east (Outer West Lake) side.
function bridgesFromWater(w,walk){
 const controls=[],targets=[]
 function append(d,off){
  const p=onLine(w.routes.su,d,off)
  controls.push([p.x,p.z])
 }
 append(173,44.8)
 const offsets=[32.1,37.9,38.2,31.9,35.7,33.1]
 for(let i=0;i<walk.stops.length;i++){
  const s=walk.stops[i],off=offsets[i]
  append(s.d-39,off+2.5);append(s.d,off);append(s.d+38,off+1.96)
  targets.push({focus:s,name:s.name,point:controls.at(-2)})
  const end=walk.stops[i+1]?.d
  if(end)for(let d=s.d+105;d<end-83;d+=92)append(d,49.4+3.5*cos(d*.024))
 }
 append(2627,45.1)
 const path=makeCruise(controls,false)
 const stops=targets.map(({focus,name,point})=>{
  const dist=d=>{const p=path.at(d);return hypot(p.x-point[0],p.z-point[1])}
  let d=0
  for(let k=10;k<path.length;k+=10)if(dist(k)<dist(d))d=k
  for(let delta=5;delta>.001;delta*=.5){
   if(dist(d+delta)<dist(d))d+=delta
   if(dist(d-delta)<dist(d))d-=delta
  }
  return {name,d,x:point[0],z:point[1],tx:focus.x,tz:focus.z}
 })
 return {...path,stops}
}
function nearestBridge(route){
 return route.model.stops.reduce((a,b)=>abs(route.d-a.d)<abs(route.d-b.d)?a:b)
}
function baseline(w){
 const all={}
 for(let meta of itineraries){
  if(meta.id==='bridges'){all[meta.id]={...meta,...bridgesFromWater(w,all.su)};continue}
  if(meta.mode==='boat'){all[meta.id]={...meta,...makeCruise(meta.id==='cove'?coveWaypoints:cruiseWaypoints)};continue}
  const path=w.routes[meta.id],length=path[0].total
  const at=d=>onLine(path,clamp(d,0,length))
  const knots=path.map(e=>({x:e.x,z:e.z}));knots.push(at(length))
  const stops=[]
  if(meta.id==='su'||meta.id==='bai'){
   for(const p of w.paths){
    if((meta.id==='su'?!suBridges.includes(p.name):!['断桥','锦带桥'].includes(p.name)))continue
    const q=onLine(p.segments,p.arch?.c??p.len*.5)
    const e=path.find(b=>edgeDist(b,q.x,q.z)<.06)
    if(e)stops.push({d:e.d+hypot(q.x-e.x,q.z-e.z),name:p.name,x:q.x,z:q.z})
   }
   stops.sort((a,b)=>a.d-b.d)
  }else if(meta.id==='loop'){
   for(const [name,i] of circuitStops){
    const e=path[i]
    stops.push({name,d:e.d,x:e.x,z:e.z})
   }
  }else if(meta.id==='yuhu'){
   for(const [name,x,z] of [['南岸',-1005.93,1864.32],['西岸',-1059,1758],['廊亭',-1032,1772],['霁虹桥',-990,1737],['东岸',-942,1738]]){
    const e=path.reduce((a,b)=>edgeDist(a,x,z)<edgeDist(b,x,z)?a:b)
    const d=e.d+clamp(e.dx*(x-e.x)+e.dz*(z-e.z),0,e.len)
    const p=at(d);stops.push({d,name,x:p.x,z:p.z})
   }
  }
  all[meta.id]={...meta,length,knots,at,stops}
 }
 return all
}
export class Explorer{
 constructor(w,R){
  this.w=w;this.R=R;this.keys=new Set();this.stick={x:0,y:0}
  this.events=()=>{}
  this.trips=baseline(w)
  this.avatar=visitor(R.mats,0,{player:true,classic:R.classicPlayer})
  this.avatar.root.name='我的角色';R.scene.add(this.avatar.root)
  this.avatar.root.visible=false
  this.response=new FootResponse()
  this.guide=new LocalGuide(w);this.shoulder=new ShoulderRig()
  this.follow=new Follow25();this.follow.classic=R.classicFrame;this.following=false;this.followCamera=null;this.walkHigh=false;this.walkLens='eye'
  this.pilot=visitor(R.mats,0,{player:true,pilot:true,classic:R.classicPlayer});this.pilot.root.visible=false;R.scene.add(this.pilot.root)
  this.pilotVisibility=R.classicFrame?playerVisibility(this.pilot.root,R.scene):()=>{}
  this.third=false;this.deckView=false;this.height=0;this.step=0;this.gait=0
  this.p={x:0,z:0};this.fov=50;this.pitch=0;this.yaw=0;this.speed=0
  this.boatDir=0;this.bodyDir=0;this.route=null;this.mode='walk'
  this.pivot={x:-315,z:-55};this.radius=5100
  this.focus=places[0];this.visited=new Set()
  this.lastVisit=0;this.visitedThisSession=new Set();this.lastContact=-100
  try{this.visited=new Set(JSON.parse(localStorage.getItem('xihu-footprints')||'[]'))}catch{}
  this.goto('chang',true)
 }
 get inFollow(){return this.following&&this.mode==='walk'&&!this.deckView}
 get displayCamera(){return this.followCamera||this.R.camera}
 get center(){return this.mode==='air'?this.pivot:this.deckView||this.p}
 get ride(){return this.mode==='boat'?{...this.p,dir:this.boatDir,speed:this.speed}:null}
 get ten(){return places.filter(a=>a.ten&&this.visited.has(a.id)).length}
 emit(k,v){this.events(k,v)}
 notice(text){this.emit('note',text)}
 resetMove(){
  this.keys.clear();this.stick.x=this.stick.y=0
  this.response.reset()
  this.guide.clear();this.target=null;this.speed=0;this.auto=false;this.velocity=0
 }
 begin(mode,x,z,yaw,pitch,fov,focus=null){
  this.resetMove()
  this.deckView=false;this.follow.releaseEntry();this.follow.resetFraming();this.shoulder.reset()
  this.p.x=x;this.p.z=z;this.mode=mode
  if(mode!=='walk')this.following=false
  this.yaw=this.boatDir=this.bodyDir=yaw
  this.pitch=pitch;this.fov=fov
  this.height=this.w.floor(x,z);this.focus=focus||this.closest().place
  this.gait=0;this.lastVisit=-1e4
  this.R.invalidate=true
  this.updateCamera(0)
  this.emit('switch',mode)
 }
 safePoint(x,z,mode,maxDist=900){
  const boat=mode==='boat',w=this.w
  if(boat){
   return w.nearest(x,z,true,maxDist,(a,b)=>w.navigable(a,b,4.4))
  }
  return w.nearest(x,z,false,maxDist)
 }
 goto(id,init=false){
  const a=typeof id==='string'?byId[id]:id
  if(!a)return false
  const mode=a.mode||'walk'
  const q=this.safePoint(a.x,a.z,mode)
  if(!q){this.notice('这里暂时无法落脚，请选附近的岸线');return false}
  this.stopRoute();this.third=false
  const yaw=(a.id==='chang'&&this.R.camera.aspect<.95?-116.6:a.yaw)*rad
  this.begin(mode,q.x,q.z,yaw,a.pitch*rad,a.fov||51,a)
  // The temporary constructor camera is not a place the player visited.
  if(!init){this.emit('arrive',a);this.checkVisits(true)}
  return true
 }
 goPoint(x,z,prefer,yaw=this.yaw){
  if(!insideBounds(x,z)){this.notice('请在西湖和周边游览区内选择位置');return false}
  const mode=prefer||(this.w.lake(x,z)&&!this.w.path(x,z,true)?'boat':'walk')
  let q=this.safePoint(x,z,mode,95),actual=mode
  if(!q&&mode==='boat'&&!prefer){
   q=this.safePoint(x,z,'walk',40);actual='walk'
  }
  if(!q){this.notice(mode==='boat'?'水面太窄，请在开阔水面上船':'请选择较近的岸边');return false}
  this.stopRoute();this.third=false
  this.begin(actual,q.x,q.z,yaw,.01,54)
  this.emit('arrive',this.currentArea())
  this.checkVisits(true);return true
 }
 overviewDistance(){
  const aspect=this.R.camera.aspect
  return min(8580,(this.R.h<505?6650:5630)*max(1,.879/aspect)*(aspect<.68?.82:1))
 }
 viewAir(whole=true){
  if(this.mode!=='air'){
   this.lastGround={...this.p,yaw:this.yaw,pitch:this.pitch,fov:this.fov,mode:this.mode,third:this.third,following:this.inFollow}
  }
  this.stopRoute();this.resetMove()
  this.following=false
  this.deckView=false;this.mode='air'
  this.yaw=whole?0:this.yaw;this.pitch=(whole?-78:-43)*rad
  this.pivot=whole?{x:-326,z:this.R.h<505?355:122}:{...this.p}
  this.radius=whole?this.overviewDistance():265;this.autoFit=whole
  this.fov=whole&&this.R.camera.aspect<.68?63:53
  this.updateCamera(0);this.emit('switch','air');this.R.invalidate=true
 }
 switch(mode){
  if(this.mode===mode){
   if(mode==='air')this.viewAir()
   else this.toggleView()
   return
  }
  if(mode==='air'){this.viewAir();return}
  const prev=this.mode
  let q,yaw=this.yaw,pitch=mode==='boat'?.007:0,fov=52
  const last=this.lastGround
  if(prev==='air'&&last&&last.mode===mode&&this.radius>1000){
   q={x:last.x,z:last.z}
   yaw=last.yaw;pitch=last.pitch;fov=last.fov;this.third=last.third;this.following=last.following===true
  }else{
   const check=prev==='air'&&this.radius>1000&&last?last:this.center
   q=this.safePoint(check.x,check.z,mode)
   if(!q){this.notice('附近没有适合通行的位置，试试从地图选择景点');return}
   if(mode==='boat'){
    let far=null
    // Launch facing navigable water, not the bank.
    for(let i=0;i<36;i++){
     const a=yaw+i*TAU/36
     let n=0
     for(let d=2;d<=96;d+=3){
      if(!this.w.navigable(q.x+sin(a)*d,q.z-cos(a)*d,4.1))break
      n++
     }
     const score=n-abs(turn(yaw,a))*3.6
     if(!far||score>far.score)far={score,a}
    }
    yaw=far.a;pitch=-.04
   }
   this.third=false
  }
  this.stopRoute();this.begin(mode,q.x,q.z,yaw,pitch,fov)
  // A boat has its own camera. Coming ashore should not cost someone
  // their last explicit walking lens; returning to a saved aerial anchor
  // is instead an exact restoration, including its original orientation.
  if(mode==='walk'&&!(prev==='air'&&last?.mode===mode&&this.radius>1000))this.resumeGroundLens()
  if(prev!=='air')this.notice(mode==='boat'?'已上船，可自由划行或选择游线':'已在附近岸边下船')
  this.checkVisits(true)
 }
 resumeGroundLens(){
  if(this.mode!=='walk'||this.deckView||this.R.classicWalk)return
  if(this.walkHigh&&!this.inFollow){this.setFollow(true);return}
  if(!this.walkHigh&&this.walkLens==='shoulder'&&!this.third){
   this.third=true;this.pitch=-.164;this.fov=59
   this.shoulder.reset()
   this.updateCamera(0);this.R.invalidate=true
   this.emit('camera',true)
  }
 }
 setFollow(on=true){
  if(this.mode!=='walk'||this.deckView)return
  this.shoulder.reset();this.following=on;this.walkHigh=on
  this.walkLens=on?'high':this.third?'shoulder':'eye'
  if(!on)this.follow.releaseEntry()
  this.updateCamera(0);this.R.invalidate=true
  this.emit('camera',this.third)
 }
 toggleProjection(){
  if(!this.inFollow)return
  this.follow.projection=this.follow.projection==='ortho'?'tele':'ortho'
  this.updateCamera(0);this.R.invalidate=true
  this.emit('camera',this.third)
 }
 toggleView(){
  this.shoulder.reset()
  if(this.mode==='air'){this.viewAir();return}
  if(this.deckView)this.leaveDeck()
  if(this.inFollow){
   this.third=true;this.yaw=this.bodyDir;this.pitch=-.127;this.fov=56
   this.setFollow(false);this.notice(this.onTouchScreen?'近身跟随 · 点「平视」换视角':'近身跟随 · 再按 V 看平视');return
  }
  this.third=!this.third
  if(this.mode==='walk')this.walkLens=this.third?'shoulder':'eye'
  const gate=!this.third&&this.mode==='walk'&&hypot(this.p.x+1079.15,this.p.z-1872.9)<1.12&&Math.abs(turn(this.yaw,.143))<.47
  this.pitch=this.third?-.164:gate?.385:.015;this.fov=this.third?59:gate?74:52
  this.notice(this.third?'跟随视角':'第一人称视角')
  this.emit('camera',this.third)
 }
 towerView(id='lei'){
  const site=lookouts[id],a=byId[id]
  if(!site||!a)return
  this.stopRoute()
  this.third=false
  this.begin('walk',a.x,a.z,site.yaw*rad,site.pitch*rad,site.fov,a)
  this.deckView={...site,id}
  this.updateCamera(0);this.emit('camera',false)
  this.notice(site.name+' · 拖动环顾四周')
 }
 leaveDeck(){
  if(!this.deckView)return
  this.goto(this.deckView.id)
 }
 stopRoute(){
  if(this.route){this.route=null;this.stopName='';this.emit('route',null)}
 }
 get nearGate(){return this.mode==='walk'&&!this.deckView&&nearGate(this.p)}
 startGallery(){
  if(!this.nearGate)return false
  const model=approach(this.w,this.trips.yuhu,this.p)
  if(!model){this.notice('前方步道暂不可通行');return false}
  this.stopRoute();this.resetMove()
  if(this.inFollow){
   // Keep the current lens but let someone arriving from the reverse
   // direction see where the walk goes. A user-set orbit always wins.
   if(!this.follow.userOrbit&&Math.abs(turn(this.follow.yaw,gateYaw))>2){
    this.follow.orbitGoal=gateYaw;this.follow.orbitYaw=gateYaw
   }
   this.follow.releaseEntry()
  }
  this.route={model,d:0,factor:1,playing:true,manual:0}
  if(this.inFollow&&!this.R.classicFrame&&!this.follow.userOrbit)this.follow.faceForward(this.bodyDir,this.route)
  this.emit('route',this.route)
  this.R.invalidate=true
  return true
 }
 // Existing saved tours can retain their authored speed. Starting from
 // the map or a local walking button chooses the player's natural stride;
 // neither action ever changes an imported trip object.
 startStroll(id,fraction=0){
  if(!this.trips[id])return
  this.startRoute(id,fraction,!this.R.classicWalk)
  this.resumeGroundLens()
 }
 startRoute(id,fraction=0,stroll=false){
  const model=this.trips[id];if(!model)return
  const d=model.length*clamp(fraction),p=model.at(d),q=model.at(min(d+4,model.length))
  this.stopRoute();this.third=false
  this.begin(model.mode,p.x,p.z,bearing(p.x,p.z,q.x,q.z),.01,56)
  const human=stroll&&model.mode==='walk'
  this.route={model,d,factor:1,playing:true,manual:0,human,preview:false,pace:human?walkRate:model.speed}
  if(id==='bridges'){this.fov=48;this.advance(0,true);this.updateCamera(0)}
  this.emit('route',this.route)
  this.checkVisits(true)
 }
 seek(d){
  const r=this.route
  if(!r)return
  r.d=clamp(d,0,r.model.length-.12);r.manual=0
  this.advance(0,true);if(this.inFollow)this.updateCamera(0);this.R.invalidate=true
 }
 advance(dt,snap=false){
  const r=this.route,t=r.model
  const bridge=t.id==='bridges'?nearestBridge(r):null
  const pace=bridge?nearBridgeRate(bridge.d-r.d):1
  const vel=r.playing&&!r.dragging?(r.pace??t.speed)*r.factor*pace:0
  r.d=min(t.length,r.d+dt*vel)
  const here=t.at(r.d),ahead=t.at(min(t.length,r.d+(this.mode==='boat'?10:2.68)))
  const rear=t.at(max(0,r.d-(this.mode==='boat'?2.4:1.18)))
  const a=bearing(rear.x,rear.z,ahead.x,ahead.z)
  this.p.x=here.x;this.p.z=here.z
  this.boatDir=a
  // Turn the shoulders with the feet rather than an architectural landmark
  // several metres ahead. The camera retains its longer, quieter lead.
  let gaitYaw=a
  if(t.mode==='walk'&&(this.third||this.inFollow)){
   const from=t.at(max(0,r.d-.185)),to=t.at(min(t.length,r.d+.427))
   if(hypot(to.x-from.x,to.z-from.z)>.014)gaitYaw=bearing(from.x,from.z,to.x,to.z)
  }
  this.bodyDir=(this.third||this.inFollow)&&!snap?this.bodyDir+turn(this.bodyDir,gaitYaw)*(1-Math.exp(-dt*(12+2*(r.factor-1)))):gaitYaw
  this.speed=vel
  if(snap)this.height=this.w.floor(here.x,here.z)
  let look=a
  const arc=t.escort&&this.third&&!this.inFollow?t.escort(r.d):0
  look+=arc
  if(bridge){
   const face=bearing(here.x,here.z,bridge.tx,bridge.tz)
   const weight=1.-smooth(13,99,abs(bridge.d-r.d))
   look=a-.47+turn(a-.47,face)*weight
  }
  if(r.manual>.001)r.manual-=dt
  else if(r.playing||snap){
   const idle=3.1+.47*(r.factor-1)
   // Bound lag in metres, not in seconds, along the two authored camera
   // arcs. Otherwise changing walking speed drags the boom into the next
   // lamppost or seat before the shoulder turns the corner.
   const rate=arc?mix(idle,max(idle,min(46,vel/.132)),smooth(.1*rad,7*rad,abs(arc))):idle
   this.yaw+=turn(this.yaw,look)*(snap?1:1-Math.exp(-dt*rate))
  }
  if(snap)this.pitch=this.third?-.164:.01
  else if(t.segment&&!this.inFollow&&r.manual<=.001&&r.playing){
   this.pitch=ease(this.pitch,this.third?-.136:-.012,2,dt)
  }
  if(t.stops){
   const key=t.stops.find(p=>abs(p.d-r.d)<(t.segment?4:17))
   if(key&&this.stopName!==key.name){
    this.stopName=key.name;this.notice(key.name)
   }
  }
  if(r.d>=t.length-.001){
   this.stopRoute();this.speed=0;this.notice(t.title+' · 游览结束');this.emit('complete',t)
  }
 }
 closest(){
  let best=Infinity,place
  const {x,z}=this.center
  for(let a of places){
   const d=min(hypot(x-a.x,z-a.z),hypot(x-a.marker[0],z-a.marker[2]))
   if(d<best){best=d;place=a}
  }
  return {place,d:best}
 }
 currentArea(){
  if(this.mode==='air')return {title:this.radius>1600?'西湖全景':this.closest().place.title}
  const {x,z}=this.p
  if(this.deckView)return {title:this.deckView.name,id:this.deckView.id}
  if(this.route?.model.id==='bridges'){
   const bridge=nearestBridge(this.route)
   return {title:abs(bridge.d-this.route.d)<65?'苏堤 · '+bridge.name:'苏堤东侧',id:'su'}
  }
  if(this.nearGate)return byId.wuzhuang
  if(this.mode==='walk'){
   for(const p of places){
    if(!p.local)continue
    if(hypot(x-p.x,z-p.z)<(p.id==='stele'?5.8:8)||hypot(x-p.marker[0],z-p.marker[2])<6)return p
   }
  }
  if(this.mode==='walk'){
   const k=this.w.path(x,z,false,-1.7)?.p
   if(k?.name==='苏堤')return byId.su
   if(k?.name==='白堤')return byId.bai
   if(k?.name&&suBridges.includes(k.name))return {title:'苏堤 · '+k.name,id:'su'}
  }
  if(x< -865&&x> -1112&&z>1627&&z<1929){
   if(x>-1040&&x<-936&&z>1710&&z<1790&&this.mode==='walk')return byId.baybridge
   return byId.yuhu
  }
  const {place,d}=this.closest()
  if(d<143)return place
  if(this.mode==='boat'){
   if(z< -1160&&x<300)return {title:'北里湖'}
   if(x< -860&&z> -710&&z<625)return {title:'西里湖'}
   if(x< -560&&z>1030)return {title:'小南湖'}
   return {title:'外西湖'}
  }
  if(x< -289&&x> -857&&z< -812&&z> -1220)return {title:'孤山'}
  if(x>1146&&z<300)return {title:'湖滨'}
  return d<315?place:{title:'西湖风景区'}
 }
 checkVisits(silent=false){
  if(this.mode==='air')return
  const {x,z}=this.p
  for(let a of places){
   if(min(hypot(a.x-x,a.z-z),hypot(a.marker[0]-x,a.marker[2]-z))>(a.ten?70:49))continue
   if(!this.visited.has(a.id)){
    this.visited.add(a.id);this.visitedThisSession.add(a.id)
    try{localStorage.setItem('xihu-footprints',JSON.stringify([...this.visited]))}catch{}
    if(!silent&&a.ten)this.notice('游览印记 · '+a.title+'  '+this.ten+'/10')
    this.emit('visit',a)
   }
  }
 }
 rotate(dx,dy){
  if(this.inFollow)return
  if(this.mode==='air'){
   this.yaw+=dx*.0062;this.pitch=clamp(this.pitch+dy*.004,-1.55,-.258)
  }else{
   const k=this.fov/55
   this.yaw-=dx*.0044*k
   this.pitch=clamp(this.pitch+dy*.00405*k,-1.31,1.33)
   if(this.route)this.route.manual=3.84
  }
 }
 zoom(amount){
  if(this.inFollow){this.follow.zoom(amount);this.updateCamera(.03)}
  else if(this.mode==='air'){this.radius=clamp(this.radius*Math.exp(amount*.00131),42,8700);this.autoFit=false}
  else this.fov=clamp(this.fov+amount*.031,26,79)
  this.R.invalidate=true
 }
 pan(dx,dy){
  if(this.mode!=='air')return
  const d=1.01*this.radius/this.R.h
  this.pivot.x=clamp(this.pivot.x-(dx*cos(this.yaw)-dy*sin(this.yaw))*d,-2790,2030)
  this.pivot.z=clamp(this.pivot.z+(-dx*sin(this.yaw)-dy*cos(this.yaw))*d,-2300,2170)
 }
 pick(clientX,clientY){
  const c=this.displayCamera,ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(clientX/this.R.w*2-1,1-clientY/this.R.h*2),c)
  const origin=ray.ray.origin,dir=ray.ray.direction
  if(dir.y>=-.002)return null
  // Intersect the height field iteratively; use the actual deck altitude above water.
  let d=-origin.y/dir.y
  for(let k=0;k<8;k++){
   const x=origin.x+dir.x*d,z=origin.z+dir.z*d
   const h=this.w.lake(x,z)&&!this.w.path(x,z,true)?0:this.w.floor(x,z)
   const q=(h-origin.y)/dir.y
   if(q<=0||!Number.isFinite(q))return null
   if(abs(q-d)<.02)break
   d=mix(d,q,.83)
  }
  return {x:origin.x+dir.x*d,z:origin.z+dir.z*d}
 }
 click(clientX,clientY){
  const q=this.pick(clientX,clientY)
  if(!q||this.deckView)return
  if(this.mode==='air'){this.goPoint(q.x,q.z);return}
  const w=this.w,d=hypot(this.p.x-q.x,this.p.z-q.z)
  if(this.mode==='walk'&&w.lake(q.x,q.z)&&!w.path(q.x,q.z,true)){
   if(this.inFollow){
    this.notice((import.meta.env?.VITE_XH_NIGHT==='1'?'前方是水面，可在全湖地图选择船游路线':'前方是水面，可点「游船」切换上船'));return
   }
   if(d<140)this.goPoint(q.x,q.z,'boat',this.yaw)
   else this.notice('点近处水面上船，或按 M 打开地图')
   return
  }
  if(this.mode==='boat'&&w.walkable(q.x,q.z)){
   if(d<136)this.goPoint(q.x,q.z,'walk',this.yaw)
   else this.notice((import.meta.env?.VITE_XH_NIGHT==='1'?'要下船请靠岸点步道，也可从全湖地图选岸上景点':'靠近岸边再下船，或选择漫步'))
   return
  }
  const reach=this.mode==='boat'?265:78
  if(d>reach||d<.4){if(d>reach)this.notice('远处景点可从游览地图直达');return}
  const target=this.mode==='walk'?this.guide.set(this.p,q):q
  if(!target){this.target=null;this.notice('这里没有可走的近路，试试点步道');return}
  this.stopRoute();this.target=target;this.auto=false;this.emit('target',target)
 }
 tick(dt,time){
  const pressed=k=>this.keys.has(k)?1:0,fast=pressed('ShiftLeft')||pressed('ShiftRight')||this.sprint
  let forward=pressed('KeyW')+pressed('ArrowUp')-pressed('KeyS')-pressed('ArrowDown')+this.stick.y
  let side=pressed('KeyD')-pressed('KeyA')+this.stick.x
  let swivel=pressed('ArrowRight')-pressed('ArrowLeft')
  if(this.inFollow){side+=swivel;swivel=0}
  const vert=pressed('KeyE')-pressed('KeyQ')
  if(this.inFollow&&vert)this.follow.orbit(-vert*dt*312,0)
  if(forward||side||swivel||(!this.inFollow&&vert)){
   if(this.deckView&&abs(forward)+abs(side))this.leaveDeck()
   if(this.route)this.stopRoute()
   if(forward||side){if(this.target)this.guide.clear();this.target=null;this.auto=false}
  }
  if(this.auto)forward=1
  if(this.route)this.advance(dt)
  else if(this.mode==='air'){
   this.yaw+=swivel*dt*1.23
   this.pan(-side*this.R.h*dt*.496,forward*this.R.h*dt*.496)
   if(vert)this.zoom(-vert*dt*985)
  }else if(this.deckView){
   this.yaw+=swivel*dt*1.35
  }else{
   const boat=this.mode==='boat'
   if(boat){swivel+=side;side=0}
   this.yaw+=swivel*dt*(boat?1.41:1.78)
   const norm=max(1,hypot(forward,side))
   let angle=this.inFollow&&!boat?(this.night?.shore?.walkHeading()??this.follow.yaw):this.yaw
   let speed=boat?fast?17:7.93:this.R.classicWalk&&!this.inFollow?(fast?8.82:3.23):(fast?jogRate:walkRate)
   const direct=!boat&&!this.target&&!this.R.classicWalk
   if(this.target){
    const point=boat?this.target:(this.guide.next(this.p)||this.target)
    const dx=point.x-this.p.x,dz=point.z-this.p.z,d=hypot(dx,dz)
    const final=boat||this.guide.at>=this.guide.points.length-1
    if(final&&d<(boat?.31:.096)){this.guide.clear();this.target=null}
    else{
     speed=min(speed,final?d*4.37:d/max(.0001,dt))
     angle=atan2(dx,-dz);forward=1;side=0
     if(!this.inFollow||boat)this.yaw+=turn(this.yaw,angle)*(1-Math.exp(-dt*6))
    }
   }
   if(direct)speed=this.response.drive(side,forward,speed,dt)
   else this.response.reset()
   const v=speed/norm
   if(boat){
    this.velocity=ease(this.velocity,forward*v,forward?3.48:5.71,dt)
    if(abs(this.velocity)<.025)this.velocity=0
    if(forward||swivel)this.boatDir+=turn(this.boatDir,angle)*(1-Math.exp(-dt*4.52))
    angle=this.boatDir
   }
   const dx=boat?this.velocity*sin(angle)*dt:(side*cos(angle)+forward*sin(angle))*dt*v
   const dz=boat?-this.velocity*cos(angle)*dt:(side*sin(angle)-forward*cos(angle))*dt*v
   let bx=this.p.x,bz=this.p.z
   if(abs(dx)+abs(dz)>.00001){
    if(!boat&&!this.inFollow)this.bodyDir+=turn(this.bodyDir,atan2(dx,-dz))*(1-Math.exp(-9*dt))
    const moved=this.w.move(this.p,dx,dz,boat)
    if(!moved){
     this.response.reset()
     if(!this.target||boat||!this.guide.goal){this.target=null;this.auto=false;this.velocity=0}
     if(time-this.lastContact>3.2){
      const near=this.w.bankDist(this.p.x,this.p.z)<.73
      if(boat||near){this.lastContact=time;this.notice(boat?(import.meta.env?.VITE_XH_NIGHT==='1'?'请朝低岸踏步靠停，不要从桥下或栏杆侧上岸。':'已靠近岸边，可选择漫步下船'):(import.meta.env?.VITE_XH_NIGHT==='1'?'前方是水面，可在全湖地图选择船游路线':'前方是水面，可切换游船'))}
     }
    }
   }
   this.speed=dt?hypot(bx-this.p.x,bz-this.p.z)/dt:0
   if(!boat&&this.target&&this.guide.goal&&!this.guide.watch(this.p,dt,this.speed)){
    this.guide.clear();this.target=null;this.notice('路被挡住了，请点附近步道')
   }
   if(this.inFollow&&this.speed>.07)this.bodyDir+=turn(this.bodyDir,atan2(this.p.x-bx,bz-this.p.z))*(1-Math.exp(-12*dt))
  }
  if(time-this.lastVisit>.36){
   this.checkVisits();this.lastVisit=time
  }
  this.updateCamera(dt)
 }
 poseWalker(h,focus,floor,run,dt){
  if(h.custom)floor=shoeLevel(this.w,focus.x,focus.z,floor)
  h.root.position.set(focus.x,floor+.004,focus.z);h.root.rotation.y=-this.bodyDir
  this.breath=(this.breath||0)+dt*1.72
  const aim=this.inFollow?this.follow.yaw:this.yaw
  const look=this.speed>.009?aim:this.bodyDir
  h.pose(this.step,this.gait,run,groundSlope(this.w,focus.x,focus.z,this.bodyDir),{
   w:this.w,p:focus,floor,heading:this.bodyDir,breath:this.breath,look
  })
  if(!h.custom){
   const lift=sin(this.breath)*.008*(1-this.gait)
   h.torso.position.y+=lift
   for(const a of h.arms)a.upper.position.y+=lift*.75
  }
  contactUpdate(this.R,h,this.w,focus,floor,this.bodyDir)
 }
 updateCamera(dt){
  const c=this.R.camera,boat=this.mode==='boat',air=this.mode==='air'
  let {yaw,pitch}=this,bonus=0
  const aspect=c.aspect
  const focus=this.p
  this.followCamera=null
  this.pilot.root.visible=this.inFollow
  if(this.inFollow){
   const floor=this.w.floor(focus.x,focus.z),run=clamp((this.speed-2.21)/1.5)
   this.gait=ease(this.gait,clamp(this.speed/1.66),this.speed>.07?14:22,dt||.06)
   this.step+=dt*this.speed*TAU/strideLength(run)
   this.poseWalker(this.pilot,focus,floor,run,dt)
   this.avatar.root.visible=false
   this.pilotVisibility(this.R.classicFrame,focus,floor)
   this.followCamera=this.follow.update(c,this.w,focus,floor,dt,!dt,this.route,this.bodyDir,this.R.h)
   const data=this.followCamera.userData
   data.character||=new T.Vector3()
   data.character.set(focus.x,floor+.89,focus.z)
   return
  }
  c.userData.followDistance=0;c.userData.followAnchor=null;c.userData.character=null
  this.pilotVisibility(false);contactUpdate(this.R,null)
  this.avatar.root.visible=!boat&&!air&&this.third&&!this.deckView
  if(air){
   if(this.autoFit){
    this.radius=this.overviewDistance()
    this.fov=aspect<.68?63:53
   }
   const k=cos(pitch)*this.radius,g=this.w.ground(this.pivot.x,this.pivot.z)
   const x=this.pivot.x-sin(yaw)*k,z=this.pivot.z+cos(yaw)*k
   const y=max(this.w.ground(x,z)+19,g-sin(pitch)*this.radius)
   c.position.set(x,y,z)
   pitch=-atan2(y-g,k)
   c.near=max(.45,(y-this.w.ground(x,z))*.023)
   c.far=21500
  }else if(this.deckView){
   const {x,y,z,r}=this.deckView
   c.position.set(x+sin(yaw)*r,y,z-cos(yaw)*r)
   c.near=.071;c.far=13900
   pitch=clamp(pitch,-1.37,.78)
  }else{
   const floor=this.w.floor(focus.x,focus.z)
   this.height=dt?ease(this.height,floor,32,dt):floor
   this.height=max(this.height,floor-.076)
   this.gait=ease(this.gait,clamp(this.speed*.8),14,dt||.08)
   const run=clamp((this.speed-2.21)/(this.R.classicWalk?2.42:1.5))
   this.step+=dt*min(this.speed,5)*TAU/strideLength(run)
   const wobble=sin(this.step*2)*.015*this.gait
   const hy=this.height+1.719+wobble
   let x=focus.x,z=focus.z,y=hy
   if(this.third){
    const r=this.route
    const cap=r&&!boat&&r.manual<=.001?r.model.arcade?.(r.d):undefined
    const pose=this.shoulder.solve(this.w,focus,this.height,yaw,pitch,dt,boat,aspect,cap)
    ;({x,z,y,pitch}=pose)
    if(!boat&&r&&aspect<.93&&this.R.h<696){
     pitch=Math.max(-1.37,pitch-.16*(1-smooth(469,695,this.R.h)))
    }
    bonus=pose.extraFov
    if(!boat){
     const h=this.avatar
     h.root.visible=pose.visible
     this.poseWalker(h,focus,floor,run,dt)
     if(pose.visible&&!this.R.classicFrame){
      c.userData.character=(this.avatarFocus||=new T.Vector3()).set(focus.x,floor+.96,focus.z)
     }
    }

   }else if(boat){
    // Standing viewpoint at the open bow, forward of the canopy.
    const port=this.route?.model.id==='bridges'?.47:0
    const bow=port?2.78:2.56
    x+=sin(this.boatDir)*bow-cos(this.boatDir)*port
    z-=cos(this.boatDir)*bow+sin(this.boatDir)*port
    y=1.967+.02*sin(performance.now()*.00138)
   }
   c.position.set(x,y,z);c.near=.122;c.far=12400
  }
  c.rotation.set(pitch,-yaw,0,'YXZ')
  c.fov=clamp(this.fov+bonus+(air?0:max(0,1.25-aspect)*23),25,83)
  c.updateProjectionMatrix();c.updateMatrixWorld()
 }
}

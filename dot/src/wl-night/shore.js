import {berths} from './berths.js'

const pi=Math.PI,rad=pi/180,bound=(v,a,b)=>Math.max(a,Math.min(v,b))
const norm=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const yaw=(x,z)=>Math.atan2(x,-z)
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const ease=(a,b,r,t)=>b+(a-b)*Math.exp(-r*t)
const mix=(a,b,t)=>a+(b-a)*t
const smooth=(t)=>{t=bound(t,0,1);return t*t*(3-2*t)}
const along=(p,m,o=0)=>({x:p.x+p.nx*m+p.nz*o,z:p.z+p.nz*m-p.nx*o})
export const neutral={forward:0,side:0}
const facing=(d,h)=>d.nx*Math.sin(h)-d.nz*Math.cos(h)
export const shoreLimits={dockSearch:16.6,boatLateral:2.15,angle:34*rad,stepSpeed:1.69,boatMargin:4.052}
export function makeBerths(anchors=berths){
 return anchors.map(([id,name,x,z,nx,nz,setback,pathId])=>{
  const d={id,name,x,z,nx,nz,setback,pathId,angle:yaw(nx,nz)}
  d.float=along(d,-setback);d.first=along(d,.51);d.land=along(d,2.38);d.bow=along(d,-setback+1.66)
  return d
 })
}

export function onBank(w,d){
 if(!d||!w.navigable(d.float.x,d.float.z,shoreLimits.boatMargin))return false
 const nearPath=w.path(d.land.x,d.land.z)
 if(!nearPath||nearPath.p.type===1||nearPath.p.type===3||nearPath.p.rise>.4)return false
 const slope=w.floor(d.land.x,d.land.z)-w.floor(d.first.x,d.first.z)
 const tall=w.floor(d.first.x,d.first.z)
 if(!Number.isFinite(tall)||tall<.77||tall>1.46||Math.abs(slope)>.4)return false
 const check=(m,o)=>{
  const p=along(d,m,o)
  const deck=w.path(p.x,p.z,true)
  return w.walkable(p.x,p.z,.26)&&!w.building(p.x,p.z)&&!(deck&&(deck.p.type===3||deck.p.rise>.35))
 }
 for(const m of [.46,.66,.91,1.21,1.54,1.85,2.19,2.42]){
  if(!check(m,0))return false
 }
 if(!check(1.28,-.28)||!check(1.28,.28))return false
 // A structural rail, building, or anchored narrow deck is not a landing.
 for(const m of [-1.3,-.65,-.18,.23]){
  const p=along(d,m),deck=w.path(p.x,p.z,true)
  if(w.collision(p.x,p.z,false,.31)||w.building(p.x,p.z)||deck&&(deck.p.type===3||deck.p.rise>.35))return false
 }
 return !w.passage?.crosses?.(d.first.x,d.first.z,d.land.x,d.land.z)
}
function clearSteps(w,a,b){
 const n=Math.max(1,Math.ceil(norm(a,b)/.23))
 for(let i=0;i<=n;i++){
  const f=i/n,x=mix(a.x,b.x,f),z=mix(a.z,b.z,f)
  if(!w.walkable(x,z,.21)||w.building(x,z))return false
 }
 return !w.passage?.crosses?.(a.x,a.z,b.x,b.z)
}
export function clearChannel(w,a,b){
 const n=Math.max(1,Math.ceil(norm(a,b)/.43))
 for(let i=1;i<=n;i++){
  const f=i/n,x=mix(a.x,b.x,f),z=mix(a.z,b.z,f)
  if(!w.navigable(x,z,shoreLimits.boatMargin))return false
 }
 return true
}
// The visible Park01/G landscape can add plant, rail and hand-fitted
// contacts after the plain map is decoded. Keep the original anchors as
// intent, then fit a physical step on the *same* shoreline in the loaded
// world. This never clears a tree, overwrites a model, or crosses a bridge.
export function fitBerths(w,records=makeBerths(),radius=10.0){
 return records.map(d=>{
  if(onBank(w,d)&&clearChannel(w,along(d,-7.1),d.float))return d
  const pool=new Set()
  for(const [x,z] of [[d.x,d.z],[d.x+5,d.z],[d.x-5,d.z],[d.x,d.z+5],[d.x,d.z-5]])for(const e of w.shore.at(x,z))pool.add(e)
  const local=[]
  for(const e of pool){
   if(e.len<.34)continue
   const near=bound((d.x-e.x)*e.dx+(d.z-e.z)*e.dz,0,e.len)
   for(let s=Math.max(.15,near-radius);s<Math.min(e.len-.1,near+radius);s+=.36){
    const x=e.x+e.dx*s,z=e.z+e.dz*s,r=Math.hypot(x-d.x,z-d.z)
    if(r>.40+radius)continue
    let nx=-e.dz,nz=e.dx
    if(nx*d.nx+nz*d.nz<0){nx=-nx;nz=-nz}
    if(nx*d.nx+nz*d.nz<.88||!w.lake(x-.64*nx,z-.64*nz)||w.lake(x+.59*nx,z+.59*nz))continue
    for(const setback of [4.13,4.31,4.53]){
     const check=makeBerths([[d.id,d.name,x,z,nx,nz,setback,d.pathId]])[0]
     if(!onBank(w,check)||!clearChannel(w,along(check,-7.1),check.float))continue
     local.push({value:check,score:r+(1-(nx*d.nx+nz*d.nz))*12+(setback-4.13)*1.3})
     break
    }
   }
  }
  const winner=local.sort((a,b)=>a.score-b.score)[0]?.value
  if(winner){winner.adjusted=norm(winner,d);winner.source={x:d.x,z:d.z};return winner}
  return null
 }).filter(Boolean)
}
export function pickApproach(w,all,p,h,intent=neutral,opts={}){
 if(intent.forward<.22&&!opts.target)return null
 if(Math.abs(intent.side)>.28&&!opts.target)return null
 let result=null,best=1e4
 for(const d of all){
  const dx=p.x-d.x,dz=p.z-d.z,normal=dx*d.nx+dz*d.nz,lateral=dx*d.nz-dz*d.nx
  const range=norm(p,d.float)
  if(normal>-d.setback+.09||range>(opts.target?27:shoreLimits.dockSearch)||!Number.isFinite(range))continue
  if(!opts.target&&(Math.abs(lateral)>shoreLimits.boatLateral||facing(d,h)<Math.cos(shoreLimits.angle)))continue
  const bearing=yaw(d.float.x-p.x,d.float.z-p.z)
  if(!opts.target&&range>.4&&Math.abs(turn(h,bearing))>Math.min(1.14,shoreLimits.angle+.30))continue
  if(opts.target&&norm(opts.target,d.land)>6.0)continue
  const score=range+Math.abs(lateral)*2+(opts.target?norm(opts.target,d.land):0)
  if(score>=best||!onBank(w,d)||!clearChannel(w,p,d.float))continue
  result=d;best=score
 }
 return result
}

function getKeys(ex){
 const key=k=>ex.keys.has(k)?1:0
 return {
  forward:bound(key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')+ex.stick.y,-1,1),
  side:bound(key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')+ex.stick.x,-1,1)
 }
}
const pseudo=(w,d,m)=>{
 const q=along(d,m),shore=w.floor(d.first.x,d.first.z)
 if(m>=.51)return w.floor(q.x,q.z)
 if(m<=-.72)return mix(.56,.694,smooth((m+d.setback-1.66)/(d.setback-2.38)))
 return mix(.694,shore,smooth((m+.72)/1.23))
}

export function mountShore(game,api={}){
 const {w,ex,R}=game,all=fitBerths(w),wrap=document.createElement('div')
 wrap.id='wl-dock-cue';wrap.setAttribute('role','status');wrap.hidden=true
 wrap.innerHTML='<i aria-hidden="true">◇</i><div><strong></strong><span></span></div>'
 const hud=document.getElementById('hud')
 const marker=document.createElement('button')
 marker.id='wl-dock-marker';marker.type='button';marker.className='pearl';marker.hidden=true
 marker.innerHTML='<svg width="14" height="14" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><path d="m3 9 6-5 6 5M9 4v10M5 14h8"/></svg><span>上岸点</span>'
 hud.append(wrap,marker)
 const labelPos=ex.pilot.root.position.clone()

 const heading=wrap.querySelector('strong'),description=wrap.querySelector('span')
 const ui=()=>game.ui
 let phase=null,selected=null,parked=null,cueUntil=0,nextProbe=0,readonlyOffer=null
 let markerBerth=null,lastMarker='';
 let cooldownUntil=0,needRelease=false,sessionMsg=null,lastCue=''
 let noticeAt=-99,resumeLens=false,walkOut=null
 const cue=(title,body)=>{
  const msg=title?title+'|'+body:''
  if(msg===lastCue)return
  lastCue=msg;wrap.hidden=!title
  if(title){heading.textContent=title;description.textContent=body}
 }
 const invalidate=()=>{R.invalidate=true;game.triggerFrame=true;if(phase)game.panUntil=performance.now()+200}
 const idle=()=>{if(!sessionMsg)cue('', '')}
 const say=(text,body,t,duration=2.7)=>{
  sessionMsg=[text,body];cueUntil=t+duration
  cue(text,body)
 }
 function park(d){
  return {d,x:d.float.x,z:d.float.z,dir:d.angle,speed:0}
 }
 function wipe(reason){
  if(phase?.kind==='float')ex.velocity=Math.min(Math.max(0,phase.speed),1.55)
  if(reason!=='interrupted'&&reason!=='view')parked=null
  phase=null;selected=null;readonlyOffer=null;sessionMsg=null;cueUntil=0;nextProbe=0;needRelease=false;resumeLens=false;walkOut=null
  cue('','');markerBerth=null;marker.hidden=true
 }
 function externalBegin(){wipe('location')}
 function resetVisit(){
  ex.target=null;ex.guide.clear();ex.auto=false;ex.velocity=0
  ex.stopRoute();ex.response.reset()
 }
 function initiate(d,t,intent,fromClick=false){
  resetVisit()
  phase={kind:'float',d,clicked:fromClick,speed:bound(ex.speed||0,0,8.15),t}
  selected=d
  say('正在靠岸','继续向前；松开、回拉或转向可取消。',t,2.8)
  invalidate()
 }
 function drift(dt,t,intent){
  const p=phase,d=p.d
  if(p.clicked&&(intent.forward<-.12||Math.abs(intent.side)>.15)){wipe('interrupted');return false}
  if(!p.clicked&&(intent.forward<.16||Math.abs(intent.side)>.34)){wipe('interrupted');return false}
  if(ui().modal||ui().taking){wipe('interrupted');return false}
  const to=d.float,dist=norm(ex.p,to)
  if(dist>.025){
   // Brake smoothly over the last few metres. A substep can never put
   // the hull through a coast seam or across an active bridge collider.
   const target=bound(Math.sqrt(2*2.2*dist),.25,4.05)
   p.speed=ease(p.speed,target,p.speed>target?5.4:3.65,dt)
   const s=Math.min(dist,p.speed*dt),step=s/dist
   const goal={x:mix(ex.p.x,to.x,step),z:mix(ex.p.z,to.z,step)}
   if(!w.navigable(goal.x,goal.z,shoreLimits.boatMargin)){wipe('interrupted');return false}
   const goalYaw=dist>1.22?yaw(to.x-ex.p.x,to.z-ex.p.z):d.angle
   ex.boatDir+=turn(ex.boatDir,goalYaw)*(1-Math.exp(-dt*4.8))
   ex.yaw=ex.boatDir
   ex.p.x=goal.x;ex.p.z=goal.z;ex.speed=s/Math.max(.001,dt);ex.velocity=p.speed
   ex.updateCamera(dt);invalidate()
   return true
  }
  // Both feet are still in the boat. Hold the last small intentional input
  // long enough for the hull to settle and face the landing before stepping.
  p.settle=(p.settle||0)+dt
  ex.boatDir+=turn(ex.boatDir,d.angle)*(1-Math.exp(-dt*6.2))
  ex.yaw=ex.boatDir;ex.velocity=0;ex.speed=0
  if(p.settle>.31&&Math.abs(turn(ex.boatDir,d.angle))<.14&&onBank(w,d)){
   startStep(d,t,false)
  }else if(p.settle>.56&&!onBank(w,d)){
   wipe('interrupted')
  }
  ex.updateCamera(dt);invalidate();return true
 }
 function startStep(d,t,goingAboard){
  walkOut=null;parked=park(d)
  const bow=-d.setback+1.66,land=2.38
  phase={kind:'step',d,t,goingAboard,from:goingAboard?Math.max(.40,Math.min(land,(ex.p.x-d.x)*d.nx+(ex.p.z-d.z)*d.nz)):bow,
   to:goingAboard?bow:land,priorSpeed:Math.max(0,ex.speed),sign:goingAboard?-1:1,progress:0}
  const h=goingAboard?d.angle+pi:d.angle
  ex.mode='walk';ex.pitch=0;if(!goingAboard)ex.bodyDir=d.angle;ex.yaw=h
  ex.speed=0;ex.gait=.14;ex.step=0
  ex.follow.visit=null;ex.follow.entry=false;ex.follow.freeVista=false
  ex.follow.trail.cancel();ex.follow.clearance.reset()
  ex.follow.mode='free';ex.follow.userOrbit=true
  ex.follow.lead=0
  ex.pilot.root.visible=true;ex.avatar.root.visible=false
  ex.response.reset()
  const j=along(d,phase.from)
  if(goingAboard){
   phase.start={...ex.p}
   phase.alignLateral=(phase.start.x-j.x)*d.nz-(phase.start.z-j.z)*d.nx
  }
  if(!goingAboard){ex.p.x=j.x;ex.p.z=j.z}
  phase.floor=pseudo(w,d,phase.from);ex.height=phase.floor
  say(goingAboard?'正在登船':'正在上岸','沿着贴岸踏步走。',t,2.7)
  invalidate()
 }
 function step(dt,t,intent){
  const p=phase,d=p.d,len=Math.abs(p.to-p.from),was=p.progress
  p.progress=Math.min(len,p.progress+shoreLimits.stepSpeed*dt)
  const a=bound(p.progress/Math.max(.01,len),0,1),m=mix(p.from,p.to,a),q=along(d,m)
  if(p.alignLateral){
   const n=along(d,m,p.alignLateral*(1-smooth(a*3.0)))
   q.x=n.x;q.z=n.z
  }
  // A transient replacement may itself load during approach. Give the
  // visitor the last verified position rather than crossing an occluder.
  if(m>.56&&!w.walkable(q.x,q.z,.20)&&onBank(w,d)===false){
   const safe=p.goingAboard?p.start:d.first
   if(safe&&w.walkable(safe.x,safe.z,.26)){ex.p.x=safe.x;ex.p.z=safe.z}
   else {ex.mode='boat';ex.p.x=parked.x;ex.p.z=parked.z;ex.yaw=ex.boatDir=parked.dir;parked=null}
   phase=null;cooldownUntil=t+1.6;cue('','')
   ex.emit('switch',ex.mode);invalidate();return true
  }
  ex.bodyDir+=turn(ex.bodyDir,p.goingAboard?d.angle+pi:d.angle)*(1-Math.exp(-dt*9.8))
  ex.p.x=q.x;ex.p.z=q.z
  const nextFloor=pseudo(w,d,m),maxClimb=1.44*Math.max(.001,dt)
  p.floor+=bound(nextFloor-p.floor,-maxClimb,maxClimb)
  ex.height=p.floor
  ex.speed=Math.max(0,(p.progress-was)/Math.max(.001,dt))
  ex.step+=2*pi*(p.progress-was)/1.36
  ex.gait=ease(ex.gait,1,12,dt)
  if(a>=1){
   change(p,t,intent);ex.updateCamera(dt);invalidate();return true
  }
  ex.updateCamera(dt);invalidate();return true
 }
 function change(p,t,intent){
  const d=p.d
  phase=null;cooldownUntil=t+1.42
  if(p.goingAboard){
   ex.mode='boat';ex.p.x=parked.x;ex.p.z=parked.z
   ex.follow.lift=0;resumeLens=true
   ex.yaw=ex.boatDir=d.angle
   ex.velocity=0;ex.speed=0;ex.gait=0
   needRelease=intent.forward>.11
   parked=null
   say('已登船','S 或摇杆下拉离岸；A / D 转向。',t,4.0)
  }else{
   ex.mode='walk';ex.velocity=0
   ex.response.v=intent.forward>.21?1.26:0
   if(intent.forward>.21&&Math.abs(intent.side)<.24)walkOut={dir:d.angle,look:ex.follow.orbitGoal??ex.follow.yaw}
   say('已上岸','继续走；朝停船方向返回可再登船。',t,3.0)
  }
  ex.height=w.floor(ex.p.x,ex.p.z)
  ex.emit('switch',ex.mode);ex.emit('arrive',ex.currentArea())
  ex.checkVisits(true)
 }
 function abeam(intent){
  return Math.abs(intent.forward)>=.12||Math.abs(intent.side)>=.12
 }
 // Hold the world-space vector for the input already in progress. After
 // release, steering/turning, a map jump or a new destination, the standard
 // camera-relative WASD path handles the next intent as before.
 function walkHeading(){
  if(!walkOut)return undefined
  const a=getKeys(ex),look=ex.follow.orbitGoal??ex.follow.yaw
  if(ex.mode!=='walk'||ex.route||ex.target||a.forward<.16||Math.abs(a.side)>.24||
   Math.abs(turn(walkOut.look,look))>.18||ui().modal||ui().taking){
   walkOut=null;return undefined
  }
  return walkOut.dir
 }
 function tick(dt,t){
  if(walkOut)walkHeading()
  if(ex.mode==='air'||game.night?.air?.active){idle();markerBerth=null;return false}
  const intent=getKeys(ex)
  if(phase?.kind==='step')return step(dt,t,intent)
  if(phase?.kind==='float')return drift(dt,t,intent)
  if(t>cueUntil){sessionMsg=null;if(!selected&&!readonlyOffer)idle()}
  if(needRelease){
   if(intent.forward<.12)needRelease=false
   else{
    ex.velocity=0;ex.speed=0;ex.updateCamera(dt)
    return true
   }
  }
  if(ex.route||ui().modal||ui().taking||ui().hide||!(dt>0)){
   selected=null;readonlyOffer=null;markerBerth=null;idle();return false
  }
  if(t<cooldownUntil)return false
  if(t<nextProbe)return false
  nextProbe=t+.12
  if(ex.mode==='boat'){
   readonlyOffer=null
   selected=pickApproach(w,all,ex.p,ex.boatDir,{forward:1,side:0})
   markerBerth=selected??all
    .filter(d=>norm(ex.p,d.float)<26)
    .sort((a,b)=>norm(ex.p,a.float)-norm(ex.p,b.float))
    .find(d=>onBank(w,d)&&clearChannel(w,ex.p,d.float))??null
   if(selected){
    if(intent.forward>.22&&Math.abs(intent.side)<.26){
     initiate(selected,t,intent);return drift(dt,t,intent)
    }
    cue(selected.name,'船头朝岸，继续向前即可上岸。')
   }else if(markerBerth){
    cue('附近有可上岸的位置','沿岸向「上岸点」慢靠；也可直接点它。')
   }else idle()
  }else if(ex.mode==='walk'){
   selected=null;markerBerth=null
   if(!parked||norm(ex.p,parked.d.land)>54){
    const d=all.filter(d=>norm(ex.p,d.land)<47).sort((a,b)=>norm(ex.p,a.land)-norm(ex.p,b.land)).find(d=>onBank(w,d))
    parked=d?park(d):null
   }
   const d=parked?.d
   if(d){
    const dx=ex.p.x-d.x,dz=ex.p.z-d.z,normal=dx*d.nx+dz*d.nz,lateral=dx*d.nz-dz*d.nx
    const angle=ex.inFollow?ex.follow.yaw:ex.yaw
    const move=yaw(intent.side*Math.cos(angle)+intent.forward*Math.sin(angle),intent.side*Math.sin(angle)-intent.forward*Math.cos(angle))
    const ok=normal>=.22&&normal<=2.52&&Math.abs(lateral)<.47&&onBank(w,d)
    readonlyOffer=ok?d:null
    if(ok){
     if(abeam(intent)&&facing(d,move)<-.88){
      resetVisit();startStep(d,t,true);return step(dt,t,intent)
     }
     cue(d.name,'靠近停船并朝它继续走，可登船。')
    }else idle()
   }else{readonlyOffer=null;idle()}
  }
  return false
 }
 function click(x,y){
  if(phase?.kind==='step')return true
  if(phase?.kind==='float'){wipe('interrupted');return true}
  if(ex.mode!=='boat'&&ex.mode!=='walk')return false
  const p=ex.pick(x,y)
  if(!p)return false
  if(ex.mode==='walk'){
   const d=parked?.d
   if(d&&norm(ex.p,d.land)<2.2&&norm(p,d.float)<3.2&&onBank(w,d)&&clearSteps(w,ex.p,d.first)){
    resetVisit();startStep(d,game.time,true);return true
   }
   return false
  }
  if(!w.walkable(p.x,p.z,.16))return false
  const d=pickApproach(w,all,ex.p,ex.boatDir,neutral,{target:p})
  if(d){
   initiate(d,game.time,neutral,true)
  }else if(game.time-noticeAt>1.12){
   noticeAt=game.time;ex.notice('这里不能上岸，请朝附近低岸踏步靠停。')
  }
  return true
 }
 function paintMarker(){
  const d=phase?.kind==='float'?phase.d:markerBerth
  if(!d||ex.mode!=='boat'||ex.route||ui().modal||ui().taking||ui().hide||game.night.air?.active){
   marker.hidden=true;return
  }
  labelPos.set(d.first.x,w.floor(d.first.x,d.first.z)+.5,d.first.z).project(ex.displayCamera)
  const x=(labelPos.x+1)*R.w*.5,y=(1-labelPos.y)*R.h*.5
  if(labelPos.z>1||x<34||x>R.w-34||y<43||y>R.h-65){marker.hidden=true;return}
  marker.style.left=x+'px';marker.style.top=(y-14)+'px'
  if(lastMarker!==d.id){lastMarker=d.id;marker.setAttribute('aria-label','靠岸：'+d.name)}
  marker.hidden=false
 }
 marker.addEventListener('click',()=>{
  const d=markerBerth
  if(ex.mode==='boat'&&!phase&&d&&onBank(w,d)&&clearChannel(w,ex.p,d.float)){
   initiate(d,game.time,neutral,true);R.canvas.focus({preventScroll:true})
  }
 })
 function pose(dt){
  if(phase?.kind!=='step')return false
  const p=phase,floor=p.floor??pseudo(w,p.d,p.from)
  ex.pilot.root.visible=true;ex.avatar.root.visible=false
  ex.poseWalker(ex.pilot,ex.p,floor,0,dt)
  ex.pilotVisibility(R.classicFrame,ex.p,floor)
  const cam=ex.followCamera=ex.follow.update(R.camera,w,ex.p,floor,dt,!dt,null,ex.bodyDir,R.h)
  cam.userData.character||=ex.pilot.root.position.clone()
  cam.userData.character.set(ex.p.x,floor+.89,ex.p.z)
  return true
 }
 return {
  tick,click,pose,paintMarker,walkHeading,externalBegin,cancel:wipe,isStepping:()=>phase?.kind==='step',
  get moored(){return phase?.kind==='step'?parked:ex.mode==='walk'?parked:null},
  get state(){return phase?.kind??'idle'},
  get selected(){return selected},get activeBerths(){return all},
  retainLens(){const out=resumeLens;resumeLens=false;return out}
 }
}

/* Explicit, reversible 3D overview. World metres are local, as in the source. */
const pi=Math.PI
const bound=(n,a,b)=>Math.max(a,Math.min(b,n))
const extent=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-2780&&x<=2010&&z>=-2310&&z<=2190
const norm=(x,z)=>Math.hypot(x,z)
const atan=(x,z)=>Math.atan2(x,-z)
const title='上帝视角'
const walkLabel='点可走地面前往 · 拖动环顾 · 滚轮 / 双指缩放'
export const aerialCopy={
 range:'这里在漫游范围外，换个位置试试',
 water:'这里是水面。要乘船，可从全湖地图选船游路线',
 blocked:'这里是建筑、陡坡或障碍，请点附近的空地或步道'
}
function openStep(w,x,z){
 if(!extent(x,z)||!w.walkable(x,z,.32))return false
 const y=w.floor(x,z),path=w.path(x,z)
 // Measured at the whole-footprint scale, rather than requiring the
 // nearest path centre. Allow normal stairs on a surveyed path only.
 const delta=path?.r>.33?.41:.28,rad=.41
 if(!Number.isFinite(y))return false
 let clear=0
 for(let i=0;i<8;i++){
  const a=i*pi/4,xx=x+rad*Math.cos(a),zz=z+rad*Math.sin(a)
  if(w.walkable(xx,zz,.18)&&Math.abs(w.floor(xx,zz)-y)<delta)clear++
 }
 return clear>=(path?.r>.28?5:7)
}
export function pickLanding(w,x,z,touch=false){
 if(!extent(x,z))return {reason:'range'}
 const deck=w.path(x,z,true)
 if(w.lake(x,z)&&!(deck&&deck.r>.25)&&!w.building(x,z,true))return {reason:'water'}
 if(openStep(w,x,z))return {x,z,y:w.floor(x,z),shift:0,path:w.path(x,z)?.p.name||null}
 // Never move a candidate across a wall or out of a raw water hit. Only
 // repair a small clicking uncertainty immediately around the same spot.
 if(w.building(x,z)||w.passage?.contains?.(x,z)||w.collision(x,z,false,.05))return {reason:'blocked'}
 const origin=w.floor(x,z),radius=touch?2.45:2.05
 for(let r=.45;r<radius+.001;r+=.40)for(let i=0;i<12;i++){
  const a=(i*.5235987756+r*.79),xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r
  if(!openStep(w,xx,zz)||Math.abs(w.floor(xx,zz)-origin)>.47||w.passage?.crosses?.(x,z,xx,zz))continue
  let clear=true
  for(let k=1;k<=Math.ceil(r/.27);k++){
   const f=k/Math.ceil(r/.27),a1=x+(xx-x)*f,b1=z+(zz-z)*f
   if(w.building(a1,b1)||w.collision(a1,b1,false,.16)||(w.lake(a1,b1)&&!w.path(a1,b1,true))){clear=false;break}
  }
  if(clear)return {x:xx,z:zz,y:w.floor(xx,zz),shift:r,path:w.path(xx,zz)?.p.name||null}
 }
 return {reason:'blocked'}
}

const opts=['yaw','pitch','fov','bodyDir','boatDir','height','mode','third','deckView','following','walkHigh','walkLens','step','gait','lastVisit','stopName','lastGround','lastContact']
export function preserveTour(ex){
 return {
  location:{...ex.p},state:Object.fromEntries(opts.map(f=>[f,ex[f]])),
  route:ex.route?{...ex.route,dragging:false}:null
 }
}
function restore(ex,s){
 Object.assign(ex,s.state)
 Object.assign(ex.p,s.location)
 ex.route=s.route
 // The route reference may have changed, but the actual lens did not.
 // Restoring its pointer avoids treating a resume as a new auto-takeover.
 if(ex.follow.trail?.route)ex.follow.trail.route=s.route
 ex.updateCamera(0)
 ex.emit('switch',ex.mode);ex.emit('route',ex.route)
 ex.R.invalidate=true
}
const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" width="19" height="19" aria-hidden="true"><path d="M3 8.8 12 4l9 4.8L12 14 3 8.8Z"/><path d="m3 13 9 5 9-5M3 17.5 12 22l9-4.5"/></svg>'
export function mountAerial(game,originalAir){
 const {w,R,ex,ui}=game,canvas=R.canvas,app=document.getElementById('app')
 const root=document.createElement('div')
 root.id='wl-overview-controls'
 root.innerHTML=`
  <button id="wl-overview-toggle" type="button" class="pearl" aria-label="上帝视角 (O)" title="上帝视角 (O)" aria-pressed="false">${icon}<span>上帝视角</span><kbd>O</kbd></button>
  <section id="wl-overview-bar" aria-label="上帝视角操作" hidden>
   <div class="wl-air-message"><strong>上帝视角 <small id="wl-air-origin"></small></strong><span id="wl-overview-hint" role="status">${walkLabel}</span></div>
   <div class="wl-air-zoom"><button type="button" data-wl-air="closer" aria-label="拉近">+</button><button type="button" data-wl-air="farther" aria-label="拉远">−</button></div>
   <button type="button" data-wl-air="return" class="wl-air-return">返回漫游</button>
  </section><span id="wl-overview-target" aria-hidden="true" hidden></span><i id="wl-overview-veil" aria-hidden="true"></i>`
 document.getElementById('hud').append(root)
 const toggle=root.querySelector('#wl-overview-toggle'),bar=root.querySelector('#wl-overview-bar')
 const origin=root.querySelector('#wl-air-origin'),returnButton=root.querySelector('[data-wl-air=return]')
 const hint=root.querySelector('#wl-overview-hint'),pin=root.querySelector('#wl-overview-target'),veil=root.querySelector('#wl-overview-veil')
 const draw=R.render
 R.render=function(time,mode,...rest){
  if(mode!=='air'||!saved||!R.uniforms?.hazeDensity)return draw.call(this,time,mode,...rest)
  const fog=R.uniforms.hazeDensity,normal=fog.value
  // Survey mode must still show the green slopes, stone points and target
  // coasts. Apply only a scoped overhead attenuation, never to the walk.
  fog.value=normal*bound(.87-R.camera.position.y/8400,.23,.90)
  try{return draw.call(this,time,mode,...rest)}finally{fog.value=normal}
 }
 let saved=null,focusBefore=null,pointTime=-Infinity,expire=0,previous
 const inputBlocked=()=>ui.taking||ui.hide||ui.modal||!!game.night?.shore?.isStepping?.()
 const fade=()=>{
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)veil.animate?.([{opacity:.33},{opacity:0}],{duration:185,easing:'ease-out'})
 }
 const updateState=active=>{
  app.classList.toggle('wl-overview-active',active)
  fade()
  toggle.setAttribute('aria-pressed',String(active))
  bar.hidden=!active;pin.hidden=true;hint.textContent=walkLabel
  canvas.setAttribute('aria-label',active?'西湖上帝视角。点可走地面前往，拖动环顾，滚轮或双指缩放，Esc 回原处。':'高位斜俯视西湖。WASD 移动，拖动环顾，滚轮缩放，M 打开全湖地图。')
  game.triggerFrame=true
 }
 const after=()=>{
  game.night?.social?.clear?.()
  game.night?.shore?.cancel?.('view')
  clearTimeout(expire)
  updateState(false)
 }
 function enter(){
  if(saved||inputBlocked())return false
  saved=preserveTour(ex);focusBefore=document.activeElement
  const old=ex.currentArea().title
  origin.textContent='原处：'+old;returnButton.title='返回漫游 · '+old
  returnButton.setAttribute('aria-label','返回漫游，回到 '+old)
  game.night?.social?.clear?.();game.night?.shore?.cancel?.('view')
  originalAir.call(ex,true)
  // Aerial inertia is independent of the previous lens and of player speed.
  updateState(true);canvas.focus({preventScroll:true})
  return true
 }
 function leave(restorePoint=true){
  if(!saved)return false
  const s=saved; saved=null
  if(restorePoint){restore(ex,s);(focusBefore?.isConnected?focusBefore:toggle).focus({preventScroll:true})}
  after()
  game.triggerFrame=true
  return true
 }
 function reject(reason){
  hint.textContent=aerialCopy[reason]||aerialCopy.blocked
  clearTimeout(expire)
  expire=setTimeout(()=>{if(saved)hint.textContent=walkLabel},2100)
  return false
 }
 function choose(clientX,clientY,touch){
  if(!saved||inputBlocked())return false
  const q=ex.pick(clientX,clientY)
  if(!q)return reject('range')
  const hit=pickLanding(w,q.x,q.z,touch)
  if(hit.reason)return reject(hit.reason)
  const old=saved.state
  // Discard the previous itinerary only after validation. The programmatic
  // destination here is <3 metres from the human's click, never a node warp.
  const heading=Number.isFinite(ex.yaw)?ex.yaw:old.bodyDir
  leave(false)
  ex.stopRoute();ex.begin('walk',hit.x,hit.z,heading,0,51)
  const f=ex.follow
  f.orbitYaw=f.orbitGoal=heading
  f.pitch=f.pitchGoal=-.738
  f.span=f.liveSpan=22.8;f.bias=f.lead=f.shift=0;f.lift=0
  f.mode='free';f.userOrbit=true;f.freeVista=false
  ex.updateCamera(0)
  ex.emit('arrive',ex.currentArea())
  ex.notice('已到达 · 可继续漫步')
  ex.checkVisits(true);ex.R.invalidate=true
  ex.R.canvas.focus({preventScroll:true})
  return true
 }
 function preview(e){
  if(!saved||e.pointerType==='touch'||e.buttons||ui.modal)return
  const now=performance.now()
  pin.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'
  if(now-pointTime<100)return
  pointTime=now
  const q=ex.pick(e.clientX,e.clientY)
  const valid=q&&!pickLanding(w,q.x,q.z,false).reason
  pin.hidden=false;pin.toggleAttribute('data-valid',!!valid)
 }
 toggle.addEventListener('click',()=>saved?leave():enter())
 bar.addEventListener('click',e=>{
  const k=e.target.closest('button')?.dataset.wlAir
  if(k==='return'){leave();return}
  if(k==='closer'||k==='farther'){ex.zoom(k==='closer'?-350:350);game.triggerFrame=true;canvas.focus({preventScroll:true})}
 })
 canvas.addEventListener('pointermove',preview)
 canvas.addEventListener('pointerdown',e=>{pin.hidden=true;previous=e.pointerType})
 canvas.addEventListener('pointerleave',()=>{pin.hidden=true})
 function viewKeys(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.defaultPrevented)return
  if(e.code==='Escape'&&saved&&!ui.modal&&!ui.taking){
   leave();e.preventDefault();e.stopPropagation();return
  }
  if(e.code!=='KeyO'||e.repeat||e.target?.closest?.('input,textarea,select,[contenteditable]'))return
  if(saved?!ui.modal:!inputBlocked()){
   if(saved)leave();else enter()
   e.preventDefault();e.stopPropagation()
  }
 }
 window.addEventListener('keydown',viewKeys,true)
 return {
  get active(){return !!saved},enter,leave,choose:(x,y)=>choose(x,y,previous==='touch'),
  externalBegin(mode){
   // An atlas location or tour started while in this view is intentional.
   if(saved&&mode!=='air')leave(false)
  }
 }
}

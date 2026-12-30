import {clamp,hypot,max} from './math.js'
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
const shortcuts={KeyM:'globalMap',KeyH:'help',Slash:'help',KeyF:'full',KeyV:'view',KeyB:'follow25',KeyP:'projection25',KeyN:'north',KeyT:'forward',KeyC:'photo',KeyU:'clean',Space:'pause',KeyR:'trips'}
export function input(game){
 const {ex,R,ui}=game,el=R.canvas
 const pointers=new Map()
 let pressed=null,previous,pinch=0,joy=null
 const sep=()=>{const [a,b]=pointers.values();return hypot(a.x-b.x,a.y-b.y)}
 const center=()=>{let x=0,y=0;for(const p of pointers.values()){x+=p.x;y+=p.y}return [x/pointers.size,y/pointers.size]}
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.defaultPrevented)return
  const k=e.code
  if(k==='Escape'){
   game.cancelInputs()
   if(document.fullscreenElement&&!ui.modal&&document.querySelector('#sky-menu').hidden&&!ui.hide)return
   if(!document.querySelector('#sky-menu').hidden)ui.closeSky()
   else if(ui.modal)ui.close()
   else if(ui.hide)ui.clean()
   else if(ui.routeStopsOpen)ui.tripStops(false)
   else if(ui.pageImmersion){ui.pageImmersion=false;ui.reflectFullScreen()}
   else if(ex.route)ui.action('stop')
   else if(ex.deckView)ex.leaveDeck()
   else if(ex.mode==='air')ex.switch(ex.lastGround?.mode||'walk')
   else ex.resetMove()
   game.triggerFrame=true;return
  }
  if(ui.modal){
   if(k!=='Tab'&&e.target.closest('#spot-search'))return
   if((k==='KeyM'&&ui.modal==='map')||(k==='KeyH'&&ui.modal==='help'))ui.close()
   if(k==='Tab'){
    const box=document.getElementById(ui.modal+'-layer')
    const links=[...box.querySelectorAll('button:not([hidden]),a[href],input,summary')].filter(a=>a.getClientRects().length)
    if(links.length){
     const i=links.indexOf(document.activeElement),next=i+(e.shiftKey?-1:1)
     e.preventDefault();links[(next+links.length)%links.length].focus()
    }
   }
   return
  }
  if(e.target.closest('input')&&k.startsWith('Arrow'))return
  if(k==='Space'&&document.activeElement?.tagName==='BUTTON')return
  if(movement.has(k)){
   if(pressed)pressed.noTap=true
   ex.keys.add(k);game.triggerFrame=true;e.preventDefault();return}
  if(e.repeat)return
  if(k==='KeyR'){ui.openMap('trips');return}
  if(k==='Digit1'||k==='Digit2'||k==='Digit3'){ex.switch(['walk','boat','air'][Number(k.slice(-1))-1]);game.triggerFrame=true}
  else if(shortcuts[k]){ui.action(shortcuts[k]);e.preventDefault()}
 })
 window.addEventListener('blur',()=>{ex.resetMove();game.triggerFrame=true})
 window.addEventListener('keyup',e=>{ex.keys.delete(e.code)})
 el.addEventListener('contextmenu',e=>e.preventDefault())
 el.addEventListener('pointerdown',e=>{
  if(ui.modal||ui.taking||e.button>2)return
  el.focus({preventScroll:true})
  el.setPointerCapture(e.pointerId)
  const p={x:e.clientX,y:e.clientY}
  pointers.set(e.pointerId,p)
  if(pointers.size>=2){pressed=null;pinch=sep();previous=center();return}
  pressed={...p,noTap:joy!==null||ex.keys.size>0,max:0,pan:e.button===2||e.button===1||e.shiftKey,time:performance.now()}
 })
 el.addEventListener('pointermove',e=>{
  const old=pointers.get(e.pointerId)
  if(!old)return
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pointers.size>=2){
   const d=sep(),p=center()
   if(pinch>4&&d>4)ex.zoom(Math.log(pinch/d)*620)
   if(previous)ex.pan(p[0]-previous[0],p[1]-previous[1])
   previous=p;pinch=d
  }else if(pressed){
   const dx=e.clientX-old.x,dy=e.clientY-old.y
   pressed.max=max(pressed.max,hypot(e.clientX-pressed.x,e.clientY-pressed.y))
   if(ex.mode==='air'&&pressed.pan)ex.pan(dx,dy)
   else if(ex.inFollow){
    if(pressed.max>=5){ex.follow.orbit(dx,dy);R.invalidate=true}
   }
   else ex.rotate(dx,dy)
  }
  game.panUntil=performance.now()+217
  game.triggerFrame=true
 })
 const release=e=>{
  if(!pointers.has(e.pointerId))return
  const p=pressed
  pressed=null;pointers.delete(e.pointerId)
  if(pointers.size>=2){pinch=sep();previous=center()}
  else if(pointers.size===1){
   // Continue orbit with the remaining finger, never reinterpret it as a
   // tap-to-walk command. Zoom only uses contacts captured by the canvas.
   const [last]=pointers.values()
   pressed={...last,noTap:true,max:5,pan:false,time:performance.now()}
   pinch=0;previous=null
  }else{pinch=0;previous=null}
  if(e.type==='pointerup'&&p&&!p.noTap&&joy===null&&!ui.modal&&!ui.taking&&p.max<5&&!p.pan&&performance.now()-p.time<650)ex.click(e.clientX,e.clientY)
  game.triggerFrame=true
 }
 el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release)
 el.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))release(e)})
 el.addEventListener('wheel',e=>{
  e.preventDefault();ex.zoom(clamp(e.deltaY,-200,200));game.panUntil=performance.now()+240;game.triggerFrame=true
 },{passive:false})
 const pad=document.querySelector('#joystick'),handle=pad.querySelector('i')
 function movePad(e){
  if(joy!==e.pointerId)return
  const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
  const r=b.width*.305,ratio=max(r,hypot(x,y))
  const magnitude=hypot(x,y),fraction=clamp((magnitude/r-.083)/.917)
  const gain=(.52+.48*fraction)*fraction/max(.001,magnitude)
  ex.stick.x=x*gain;ex.stick.y=-y*gain
  handle.style.transform='translate('+(r*ex.stick.x)+'px,'+(-r*ex.stick.y)+'px)'
  game.triggerFrame=true
 }
 pad.addEventListener('pointerdown',e=>{
  if(joy!==null||e.button!==0||ui.modal||ui.taking)return
  if(pressed)pressed.noTap=true
  joy=e.pointerId;pad.setPointerCapture(joy);movePad(e)
 })
 pad.addEventListener('pointermove',movePad)
 function up(e){if(e.pointerId===joy){joy=null;ex.stick.x=ex.stick.y=0;handle.style.transform='';game.triggerFrame=true}}
 pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up)
 pad.addEventListener('lostpointercapture',up)
 // Mode sheets and OS cancellation must clear the *owners*, not only
 // the last joystick value. An older touch cannot re-enter a closed map.
 game.cancelInputs=()=>{
  const owned=[...pointers.keys()],padFinger=joy
  pointers.clear();pressed=null;pinch=0;previous=null;joy=null
  ex.response.reset();ex.keys.clear();ex.stick.x=ex.stick.y=0;handle.style.transform=''
  for(const n of owned)if(el.hasPointerCapture(n))el.releasePointerCapture(n)
  if(padFinger!==null&&pad.hasPointerCapture(padFinger))pad.releasePointerCapture(padFinger)
  game.triggerFrame=true
 }
 window.addEventListener('blur',game.cancelInputs)
 window.addEventListener('pagehide',game.cancelInputs)
 screen.orientation?.addEventListener?.('change',game.cancelInputs)
}

// Dot03 · physical metres and direct, reversible timeline scrubbing.
// A drag holds the trip still and returns to its previous playback state.
// Keyboard adjustment never blurs after the first arrow. Do not take
// ownership of a canvas or joystick pointer from a second finger.
import {shiftClock,wireRail,stationAt} from './dot03-clock.js'
import {measure} from './explore.js'
import {walkRate} from './dot03-response.js'
export function routeSpeed(r){
 return r.preview?'原速':r.factor+'×'
}
export function cyclePace(r){
 // A fifth position on foot is the legacy rapid tour. It is never called
 // natural pace, and its exact route-specific rate remains in the data.
 if(r.human&&r.factor===8){
  r.pace=r.model.speed;r.factor=1;r.preview=true
 }else if(r.preview){
  r.pace=walkRate;r.factor=1;r.preview=false
 }else r.factor=({1:2,2:4,4:8,8:1})[r.factor]||1
 return routeSpeed(r)
}
export function wireScrub(ui){
 const bar=ui.slider,ex=ui.ex,game=ui.game
 const rail=wireRail(ui)
 let pointer=null,active=null
 const stop=()=>{
  if(active)active.dragging=false
  rail.hide();active=null;pointer=null;game.triggerFrame=true
 }
 const release=e=>{
  if(e.pointerId!==pointer)return
  stop()
  // A click should give WASD / arrows back to the landscape. A Tab focus
  // uses key events, not pointer release, and is intentionally retained.
  bar.blur()
 }
 const seek=d=>{
  if(!ex.route)return
  ex.seek(d);ui.update(true)
  game.triggerFrame=true
 }
 bar.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!ex.route||pointer!==null)return
  pointer=e.pointerId;active=ex.route;active.dragging=true
  rail.point(e.clientX)
  game.triggerFrame=true
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,release,true)
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 bar.addEventListener('input',()=>{if(ex.route)seek(ex.route.model.length*bar.valueAsNumber/1000)})
 bar.addEventListener('keydown',e=>{
  const trip=ex.route
  if(!trip||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  const step=e.shiftKey?15:2
  const arrow={ArrowLeft:-step,ArrowDown:-step,ArrowUp:step,ArrowRight:step}[e.key]
  const delta={Home:-Infinity,End:Infinity,PageUp:trip.model.length*.05,PageDown:-trip.model.length*.05}[e.key]
  if(delta===undefined&&arrow===undefined)return
  e.preventDefault();e.stopPropagation();rail.hide()
  seek(arrow!==undefined?shiftClock(trip,arrow):trip.d+delta)
 })
 return {cancel:stop,rail}
}
export function describeScrub(ui,r){
 const s=ui.slider
 if(!s.matches(':active')&&!r.dragging)s.value=(r.d*1000/r.model.length).toFixed(2)
 const arrived=r.model.length-r.d<=.246
 const text=measure(arrived?r.model.length:r.d)+' / '+measure(r.model.length)
 const {nearest,past,next}=stationAt(r.model,r.d)
 const hint=nearest?'，靠近'+nearest.name:next?'，下一站'+next.name:past?'，已过'+past.name:''
 const left=ui.scrub?.rail?.update(r,arrived)
 const alt=r.model.title+'，'+text+hint+(left?'，'+left:'')
 if(s.getAttribute('aria-valuetext')!==alt)s.setAttribute('aria-valuetext',alt)
 return text
}


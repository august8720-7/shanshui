// Voyage-relative time. This is neither local civil time nor a wall-clock
// performance claim. Integrate the same gradual approach to the six
// bridges as Explorer; don't divide the whole trip by an open-water speed.
import {smooth,mix} from './math.js'

export const nearBridgeRate=metres=>mix(.34,1,smooth(16,80,Math.abs(metres)))
// A highlighted stop means *here*, not the last one passed. The
// itinerary buttons, distance readout, six-bridge place header and
// screen-reader label share one proximity rule.
export function stationAt(t,d){
 let nearest=null,past=null,next=null
 let gap=t.id==='bridges'?65:t.segment?4:t.mode==='boat'?55:17
 for(const stop of t.stops||[]){
  if(stop.d<=d)past=stop
  else if(!next)next=stop
  const delta=Math.abs(stop.d-d)
  if(delta<gap){gap=delta;nearest=stop}
 }
 return {nearest,past,next}
}
const timetables=new WeakMap()
function table(t){
 if(t.id!=='bridges'||!t.stops?.length)return null
 const known=timetables.get(t)
 if(known?.length===t.length&&known.stops===t.stops)return known
 const n=Math.ceil(t.length/.25),step=t.length/n
 const data=new Float64Array(n+1)
 // Distance in metres equivalent to running at the nominal speed.
 for(let i=1;i<=n;i++){
  const at=(i-.5)*step
  let delta=Infinity
  for(const stop of t.stops)delta=Math.min(delta,Math.abs(at-stop.d))
  data[i]=data[i-1]+step/nearBridgeRate(delta)
 }
 const v={length:t.length,stops:t.stops,n,step,data}
 timetables.set(t,v);return v
}
export function railTime(model,metres){
 const v=table(model)
 const m=Math.max(0,Math.min(model.length,metres))
 if(!v)return m
 const ix=m/v.step,k=Math.min(v.n-1,Math.floor(ix))
 return mix(v.data[k],v.data[k+1],ix-k)
}
export function shiftClock(trip,seconds){
 const t=trip.model,pace=trip.pace??t.speed
 const v=table(t)
 const aim=railTime(t,trip.d)+seconds*pace
 if(!v)return Math.min(t.length,Math.max(0,aim))
 if(aim<=0)return 0
 if(aim>=v.data[v.n])return t.length
 let lo=0,hi=v.n
 while(hi>lo+1){const mid=(lo+hi)>>1;if(v.data[mid]<=aim)lo=mid;else hi=mid}
 return (lo+(aim-v.data[lo])/(v.data[hi]-v.data[lo]))*v.step
}
export function tripTime(r,d=r.d){
 const t=r.model,rate=(r.pace??t.speed)*(r.factor||1)
 const start=railTime(t,d),all=railTime(t,t.length)
 return {position:start/rate,rest:(all-start)/rate,total:all/rate}
}
export function clockText(seconds){
 const s=Math.ceil(Math.max(0,seconds))
 const pair=n=>String(n).padStart(2,'0'),h=Math.floor(s/3600)
 return (h?h+':':'')+pair(Math.floor(s/60)%60)+':'+pair(s%60)
}
export function wireRail(ui){
 const bar=ui.slider,ex=ui.ex,rail=bar.parentElement
 const ticks=rail.querySelector('.route-ticks'),peek=rail.querySelector('.route-peek')
 const eta=document.getElementById('remaining')
 let model=null,last='',lastTip=''
 const rebuild=t=>{
  model=t;ticks.replaceChildren()
  let low=-1
  for(const stop of t.stops||[]){
   const f=stop.d/t.length
   if(f<.016||f>.984||f-low<.026)continue
   const i=document.createElement('i')
   i.style.left=(f*100).toFixed(3)+'%';i.dataset.d=stop.d
   ticks.append(i);low=f
  }
 }
 function update(r,arrived){
  if(model!==r.model)rebuild(r.model)
  const seconds=tripTime(r).rest
  const left=arrived?'已抵达':'余 '+clockText(seconds)
  if(left!==last){
   last=left
   eta.textContent=left
  }
  for(const q of ticks.children)q.classList.toggle('passed',+q.dataset.d<=r.d)
  return left
 }
 function hide(){
  peek.hidden=true;lastTip=''
 }
 function point(x){
  const r=ex.route
  if(!r||!Number.isFinite(x))return hide()
  const b=bar.getBoundingClientRect()
  const inset=8
  const f=Math.min(1,Math.max(0,(x-b.left-inset)/Math.max(1,b.width-2*inset)))
  const t=r.model,d=f*t.length,seconds=tripTime(r,d)
  let hint=f<=.005?'起点':f>=.995?'终点':''
  const stop=stationAt(t,d).nearest
  if(stop)hint=stop.name
  const tip=clockText(seconds.position)+' · '+(hint||(d>=1000?(d/1000).toFixed(2)+' 公里':Math.round(d)+' 米'))
  peek.hidden=false
  if(tip!==lastTip){peek.textContent=tip;lastTip=tip}
  peek.style.left='clamp(21px,'+(inset+f*(b.width-inset*2))+'px,calc(100% - 21px))'
 }
 bar.addEventListener('pointermove',e=>{
  if(e.isPrimary&&(e.pointerType==='mouse'||e.buttons))point(e.clientX)
 })
 bar.addEventListener('pointerleave',hide)
 bar.addEventListener('blur',hide)
 return {hide,point,update}
}

import {denied} from './routes.mjs'
const tag='shan-3'
const pos=n=>Math.round(n*1000)/1000
export function readEntry(trip,fragment){
 const u=new URLSearchParams(fragment.replace(/^#/,''))
 const {graph}=trip
 const from=(e,d,sign=1,gate='east',offset=0)=>{
   if(!e||e.limited||!Number.isFinite(d)||!Number.isFinite(offset))return false
   return trip.restore({id:e.id,d,offset,sign,gate})
 }
 if(u.has('start'))return trip.start(u.get('start'))
 if(u.has('place')){
   const name=u.get('place'),pin=trip.index.get(name)
   // Old vantage links may point at an off-trail pine. Keep the visitor
   // on its nearest open trail, with no new entrance or link to the pin.
   if(pin?.kind==='vignette'&&pin.target?.edge&&!pin.block){
     const {edge,d}=pin.target
     return from(edge,d,d<edge.length*.5?1:-1)
   }
   return trip.restart(name)
 }
 if(u.has('walk')){
   const names=u.get('walk').split(',')
   if(names.length<2||names.length>4||names.some(n=>!graph.at(n)||denied.has(n)))return false
   const list=[]
   for(let i=1;i<names.length;i++){
     const a=names[i-1],b=names[i]
     if(graph.edges.some(e=>e.limited&&(e.a===a&&e.b===b||e.a===b&&e.b===a)))return false
     const path=graph.fastest(a,b,true)
     if(!path?.length)return false
     list.push(...path)
   }
   let d=Number(u.get('d')||0)
   if(!Number.isFinite(d)||d<0)return false
   for(const {edge,sign} of list){
     if(d<=edge.length){
       const ok=from(edge,sign>0?d:edge.length-d,sign)
       if(ok)trip.go(names.at(-1),false)
       return ok
     }
     d-=edge.length
   }
   return false
 }
 if(u.has('ride')){
   const name=u.get('ride'),t=Number(u.get('at')||0)
   const e=graph.opened.find(e=>e.mode==='lift'&&(e.id===name||e.label===name))
   return !!e&&t>=0&&t<=1&&from(e,e.length*t,u.get('down')==='1'?-1:1,e.id==='east'?'east':'south')
 }
 if(u.has('path')){
   const e=graph.byId.get(u.get('path'))
   const d=Number(u.get('m')||0),sign=u.get('way')==='-'?-1:1
   const offset=Number(u.get('side')||0),gate=u.get('gate')||'east'
   if(!e||e.limited||!Number.isFinite(d)||d<0||d>e.length+.001)return false
   if(!from(e,Math.min(e.length,d),sign,gate,offset))return false
   const stop=graph.byId.get(u.get('until'))
   const at=Number(u.get('metre'))
   if(stop&&!stop.limited&&['approach','trail'].includes(stop.mode)&&at>=0&&at<=stop.length+.001){
     trip.go({edge:stop,d:Math.min(at,stop.length),name:stop.label||trip.guide.locate(stop,at,1)},false)
     return true
   }
   const dest=u.get('to')
   if(dest&&trip.index.get(dest)?.target&&!denied.has(dest))trip.go(dest,false)
   return true
 }
 return !fragment
}
function address(q){
 const u=new URLSearchParams()
 u.set('path',q.id);u.set('m',pos(q.d))
 if(q.sign<0)u.set('way','-')
 if(Math.abs(q.offset)>.0005)u.set('side',pos(q.offset))
 if(q.gate!=='east')u.set('gate',q.gate)
 if(q.goal?.id&&Number.isFinite(q.goal.d)){
   u.set('until',q.goal.id);u.set('metre',pos(q.goal.d))
 }else if(q.goal?.name)u.set('to',q.goal.name)
 return '#'+u
}

// The address has only the route and metres. Full precision and view
// settings stay on this browser history entry. A fresh tab starts outside
// the gate, a refresh or a trip back from the gallery keeps one's place.
// Auto walking never silently resumes after returning to the tab.
export function bookmarks(trip,view){
 let api,dirty=false,signature='',last=0,serial=0,canGoBack=false,applying=false
 let pendingNotice=''
 function status(){
   const state=history.state
   return state?.kind===tag&&state.hash===location.hash?state:null
 }
 function move(source=null){
   applying=true
   const ok=source&&trip.restore(source.trip)
   if(ok){
     if(source.breadcrumbs?.length){
       trip.travelled=source.breadcrumbs.slice(-1400).map(([x,z,s])=>({x,z,s}))
     }
     view.reset(true)
     view.restore(source.view)
     canGoBack=!!source.back
   }else{
     canGoBack=false
     const hash=location.hash
     view.reset(true)
     if(!readEntry(trip,hash)){
       trip.start('east')
       pendingNotice='这处起点或线路不可用，已回到东大门。'
     }else if(hash)pendingNotice='已恢复游览位置'
   }
   if(api){
     api.release()
     api.historyState(canGoBack)
     notice()
   }
   dirty=true;applying=false
 }
 function notice(){
   if(pendingNotice)api.toast(pendingNotice)
   pendingNotice=''
 }
 function store(push=false,force=false){
   if(applying||view.mode)return
   const q=trip.snapshot(),lens=view.save()
   const sig=JSON.stringify([q,lens])
   if(sig===signature&&!push&&!force){last=performance.now();dirty=false;return}
   const hash=address(q)
   const breadcrumbs=trip.travelled.map(p=>[p.x,p.z,p.s])
   const state={kind:tag,trip:q,view:lens,hash,breadcrumbs,back:canGoBack||push}
   try{
     history[push?'pushState':'replaceState'](state,'',hash)
     canGoBack=state.back;signature=sig;dirty=false;last=performance.now()
   }catch{
     // Standalone file preview or a constrained embedded browser can deny
     // history writes. Continue playing and retry only after a user action.
     last=performance.now();dirty=false
     if(!serial++)api?.toast('浏览器暂不能记住位置，本次可继续游览。')
   }
 }
 function restart(name,gate=false){
   store(false,true)
   const good=gate?trip.start(name):trip.restart(name)
   if(!good)return false
   view.reset(true)
   store(true,true)
   api.historyState(canGoBack)
   return true
 }
 function back(){
   if(!canGoBack)return false
   history.back();return true
 }
 function revisit(){
   if(view.mode)view.leave()
   api?.closePanels()
   const previous=status()
   move(previous)
   if(!previous)store(false,true)
   else api?.toast('已回到 '+trip.here())
 }
 const previous=status()
 move(previous)
 trip.onChange(()=>{dirty=true})
 let here=location.hash
 addEventListener('popstate',()=>{revisit();here=location.hash})
 addEventListener('hashchange',()=>{if(location.hash!==here){revisit();here=location.hash}})
 addEventListener('pagehide',()=>store(false,true))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)store(false,true)})
 return {restart,back,get canGoBack(){return canGoBack},
   connect(ui){api=ui;api.historyState(canGoBack);notice()},
   store:()=>store(false,true),
   frame(now){
     if(!view.mode&&(now-last>1240||dirty&&now-last>371))store()
   }}
}

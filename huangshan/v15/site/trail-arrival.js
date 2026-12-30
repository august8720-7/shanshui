// Stop at the last point of the surveyed graph. Never animate through a
// missing approach, across a closure, from a platform to an accommodation,
// or through an unmodelled transfer. Previews and view changes are explicit.
import {gapEnd,edgeName} from './boundaries.js'
const nextLeg={
  '石笋矼':'黑虎松','黑虎松':'北海','北海':'团结松','团结松':'排云型旅',
  '排云型旅':'丹霞峰','飞来石':'光明顶','迎客松':'玉屏站'
}
export function arrivalOptions(names,policy,position,by){
 const n=names.at(-1),p=by.get(n)
 const stop=gapEnd(n),gap=Math.round(p?.gap||0)
 const at=stop?'禁止跨空白，按已绘段返回':gap>2?'距标记约 '+gap+' m · 入口待核':'已绘路端 · 按现场指引'
 const note=n==='丹霞峰'?'日出按实地放行及能见度安排。':n==='排云型旅'?'已绘路端与住宿入口不是同一点。':''
 const view={at,note,label:edgeName(n),acts:[]}
 if(stop||!p||policy.why(n)){
   if(stop)view.acts.push({label:'定位待核路段',key:'closed'})
   return view
 }
 if(p.kind!=='junction')view.acts.push({label:n==='排云型旅'?'看酒店':n==='丹霞峰'?'看峰顶':'看这里',key:'point'})
 if(n==='丹霞峰'){view.acts.push({label:'日出推演',key:'sun'});return view}
 if((n==='排云型旅'&&names.includes('丹霞峰'))||n==='光明顶'){
    view.acts.push({label:'比下山走法',key:'compare'});return view
 }
 if(n==='鳌鱼洞'){
    view.at='前山接驳未核，不要跨空白'
    view.acts.push({label:'核对云梯',key:'closed'});return view
 }
 const line=policy.terminals.get(n)
 if(line&&line.b===n&&!policy.stop(n)){
   view.acts.push({label:'看下行索道',key:'lift',line});return view
 }
 const m=nextLeg[n]
 if(m&&!names.includes(m)&&!policy.why(m)){
   const leg=policy.plan([n,m])
   if(leg&&leg.at(0).distanceTo(position)<.61)view.acts.push({label:'预演到'+m,key:'next',m,minutes:leg.minutes})
 }
 return view
}
export function trailArrival({$,by,policy,go,showLift,openSun,openPlan,planner}){
 const panel=document.createElement('div')
 panel.id='landing';panel.hidden=true
 panel.setAttribute('role','group');panel.setAttribute('aria-label','到达图上路端')
 document.body.append(panel)
 let active=false,stamp='',dest=''
 function hide(){
   stamp='';panel.hidden=true
   if(active&&$('#next'))$('#next').textContent='下一站'
   active=false
 }
 function update(reached,names,r){
   if(!reached||!r){if(active)hide();return}
   const key=names.join('|')
   if(key===stamp)return
   active=true;stamp=key;dest=names.at(-1)
   const v=arrivalOptions(names,policy,r.at(r.length),by)
   const next=$('#next')
   if(!v.acts.length){panel.hidden=true;active=false;return}
   next.textContent='到达'
   panel.classList.toggle('hold',gapEnd(dest)||dest==='鳌鱼洞')
   panel.hidden=false;panel.replaceChildren()
   const header=document.createElement('div')
   const notice=document.createElement('span')
   notice.textContent=v.at;notice.setAttribute('aria-live','polite')
   const done=document.createElement('button')
   done.textContent='×';done.setAttribute('aria-label','收起路端提示');done.id='landingClose'
   done.onclick=()=>{panel.hidden=true;next.focus({preventScroll:true})}
   header.append(notice,done)
   const buttons=document.createElement('div')
   for(const a of v.acts){
     const b=document.createElement('button')
     b.dataset.arrival=a.key;b.textContent=a.label
     if(a.minutes)b.title='按已绘步道约 '+a.minutes+' 分钟，先看路线'
     else if(v.note)b.title=v.note
     b.onclick=()=>{
       if(a.key==='point')go(dest)
       if(a.key==='next'&&policy.plan([dest,a.m]))planner(dest,a.m)
       if(a.key==='sun')openSun()
       if(a.key==='closed')openPlan('closures=steps')
       if(a.key==='compare')openPlan('descent')
       if(a.key==='lift'&&!policy.stop(dest))showLift(a.line,null,true)
     }
     buttons.append(b)
   }
   panel.append(header,buttons)
 }
 function reveal(){if(!active)return false;panel.hidden=false;return true}
 return {hide,update,reveal}
}


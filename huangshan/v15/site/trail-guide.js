import {trailLocator} from './overview-v14.js'
// Trail geometry and route history come from walk.js, never from a drawn shortcut.
// We show north-up regional context, then a more local window at junctions.
const R=Math.round
const isSplit=n=>/^路口\d/.test(n), iso=n=>/公厕|方向岔路|门前岔路|东侧岔路|登阶口/.test(n)
const clean=n=>isSplit(n)?'岔路 '+n.slice(2):n
const nameOf=k=>({'steps':'石阶','cliff':'栈道','bridge':'桥梁','walk':'石板路'})[k]||'山径'
const bearing=(x,z)=>['北','东北','东','东南','南','西南','西','西北'][(R(Math.atan2(x,-z)*4/Math.PI)+8)%8]
export const turnName=n=>Math.abs(n)>145?'折返':Math.abs(n)<24?'直行':(Math.abs(n)<47?'稍向':'向')+(n>0?'右':'左')
const norm=(q)=>{q.y=0;return q.normalize()}
const vector=(p,q)=>norm(q.clone().sub(p))
export function trailGuide({$,T,V,network,by,blocked,geo,lines,camera,onInspect}){
 let route=null,d=0,legEnds=[],names=[],forks=[],valueId=''
 const locator=trailLocator({$,V,network,by,blocked,geo,lines,camera})
 const cue=$('#cue'),holder=$('#guideOverlay'),ink=holder.getContext('2d')
 function destination(b,i){
   const now=route.stops[i],routeNext=route.stops[i+1]
   if(b===routeNext?.name){
     for(let j=i+1;j<route.stops.length;j++){
       const n=route.stops[j].name
       if((!isSplit(n)&&!iso(n))||j===route.stops.length-1)return clean(n)
     }
   }
   let u=now.name,v=b,seen=new Set([u])
   for(let j=0;j<24;j++){
     if(!isSplit(v)&&!iso(v))break
     if(seen.has(v))break;seen.add(v)
     const opts=network.adj.get(v)?.filter(k=>!seen.has(k.b)&&!network.excluded(k.road.e,blocked))
     if(opts?.length!==1)break
     u=v;v=opts[0].b
   }
   return clean(v)
 }
 function build(r){
   route=r;valueId='';legEnds=[];names=[];forks=[]
   if(!r)return
   for(let i=0;i<r.stops.length;i++){
     let stop=r.stops[i],p=r.at(stop.d),last=r.stops[i-1],next=r.stops[i+1],leg=r.legs[i]
     let u=last?vector(r.at(stop.d-Math.min(6,stop.d-last.d)),p):null
     const branches=(network.adj.get(stop.name)||[]).map(b=>{
       const h=b.road.pts
       const a=b.rev?h.at(-1):h[0],c=b.rev?h[Math.max(0,h.length-3)]:h[Math.min(2,h.length-1)]
       const x=c.x-a.x,z=c.z-a.z
       const heading=u?R(Math.atan2(u.x*z-u.z*x,u.x*x+u.z*z)*180/Math.PI):0
       const shut=!!network.excluded(b.road.e,blocked)
       const planned=!shut&&leg?.b===b.b&&r._roads[i]===b.road
       return {b:b.b,road:b.road,heading,bearing:bearing(x,z),angle:Math.atan2(x,-z),shut,from:last?.name===b.b,planned,label:destination(b.b,i)}
     })
     const hint=branches.find(x=>x.planned)
     const choice=stop.exits?.length>=3 || (branches.some(b=>b.shut)&&branches.length>=3)
     const show=leg&&i>0&&(choice||Math.abs(leg.turn)>128||r.stops.at(-1).name===stop.name)
     const name=stop.name
     const record={...stop,name,choice,show,branches,hint,p,i,leg,approach:u}
     if(show)forks.push(record)
     if(!isSplit(name)&&!iso(name))names.push(record)
     legEnds.push(record)
   }
   locator.build(r,legEnds)
   let mins=0
   for(let l of r.legs){l.time=mins;mins+=l.minutes}
   route.totalM=mins
   cue.hidden=true;clearChoices()
 }
 function nextHighlight(m,onlyNamed=false){
   let pts=onlyNamed?names:legEnds
   return pts.find(s=>s.d>m+1&&(!isSplit(s.name)||s.choice))?.d??route.length
 }
 function nearest(m){
   const j=legEnds.findIndex(l=>l.d>m+.00001),id=j<0?legEnds.length-2:Math.max(0,j-1)
   return legEnds[id]
 }
 function clearChoices(){
    prevEye=null;prevRotation=null;locator.invalidate()
 }
 function line(ctx,data,fn,stroke,width,dash=[]){
   if(!data.length)return
   ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath()
   let started=false
   for(let p of data){const v=fn(p);if(!v){started=false;continue}if(!started)ctx.moveTo(...v);else ctx.lineTo(...v);started=true}
   ctx.stroke();ctx.setLineDash([])
 }
 function update(m,p,u,play,arm=null){
   d=m
   const s=nearest(d),i=s.i,tip=legEnds[i+1],after=legEnds[i+2],l=s.leg
   const dist=tip.d-d,nextName=names.find(n=>n.d>d+.01)?.name||route.stops.at(-1).name
   const turn=forks.find(n=>n.d>=d-.8&&n.d-d<30)
   const reached=d>=route.length-.05,prev=legEnds[i]
   const active=turn&&!reached,localHint=active&&turn.hint
   if(active){
     const dir=turnName(turn.leg.turn),target=localHint?.label||clean(turn.leg.b),n=Math.max(0,R(turn.d-d)),id=[turn.i,target,n].join(':')
     cue.hidden=false
     if(id!==valueId){
       valueId=id
       cue.innerHTML='<i><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+(Math.abs(turn.leg.turn)>145?'M9 31V14a8 8 0 0 1 16 0v12l-6-6m6 6 6-6':Math.abs(turn.leg.turn)<24?'M18 30V5m-9 9 9-9 9 9':'M10 30V19q0-7 7-7H31M24 5l7 7-7 7')+'" transform="'+(turn.leg.turn<0?'translate(36 0) scale(-1 1)':'')+'"/></svg></i><span><b>'+(n?n+' m 后':'现在')+dir+'</b><small>朝 '+target+' · '+turn.branches.filter(b=>!b.shut).length+' 个方向</small></span><em>看岔口 ›</em>'
       cue.onclick=()=>onInspect(turn)
     }
   }else{cue.hidden=true;valueId=''}
   locator.update(d,p,u,i,arm)
   return {l,s,i,tip,dist,nextName,reached,active:!!active,remaining:Math.max(0,route.totalM-l.time-Math.min(l.minutes,(d-l.d)/(l.length||1)*l.minutes)),kind:l.type==='cliff'?'栈道':nameOf(l.type)}
 }
 // Short painted chevrons are projected from the deck itself; clipping spaces
 // follow the real camera rather than a generic left/right HUD arrow.
 let prevEye=null,prevRotation=null,prevD=-90,prevW,prevH,prevFov,prevView
 function deck(camera,eye){
   if(holder.hidden||!route)return
   const w=innerWidth,h=innerHeight,pixel=Math.min(devicePixelRatio||1,1.7)
   if(prevEye&&prevEye.distanceToSquared(camera.position)<1e-7&&prevRotation.angleTo(camera.quaternion)<.0003&&Math.abs(prevD-d)<.003&&prevW===w&&prevH===h&&prevFov===camera.fov&&prevView===camera.view?.offsetY)return
   prevEye=camera.position.clone();prevRotation=camera.quaternion.clone();prevD=d;prevW=w;prevH=h;prevFov=camera.fov;prevView=camera.view?.offsetY
   if(holder.width!==Math.round(w*pixel)||holder.height!==Math.round(h*pixel)){holder.width=Math.round(w*pixel);holder.height=Math.round(h*pixel)}
   ink.setTransform(pixel,0,0,pixel,0,0);ink.clearRect(0,0,w,h)
   function screen(a){const q=a.clone().project(camera);if(q.z<0||q.z>1||Math.abs(q.x)>1.08||Math.abs(q.y)>1.08)return null;return [(q.x+1)*w/2,(1-q.y)*h/2]}
   let dist=eye?3.43:3.29
   for(let j=0;j<(eye?3:4);j++){
      const t=d+dist
      if(t+.55>=route.length)break
      const p=route.at(t),q=route.at(t+.56),u=vector(route.at(t-.2),q)
      q.y+=.064
      p.y+=.072
      const left=screen(p.clone().add(V(-u.z*.31,0,u.x*.31))),right=screen(p.clone().add(V(u.z*.31,0,-u.x*.31))),ahead=screen(q)
      dist+=eye?1.93:2.5
      if(!ahead||!left||!right)continue
      if(!eye){
        const at=screen(route.at(d).add(V(0,1.1,0)))
        if(at&&[ahead,left,right].some(k=>Math.abs(k[0]-at[0])<h*.076&&k[1]>at[1]-.157*h&&k[1]<at[1]+.16*h))continue
      }
      const theta=Math.hypot(left[0]-right[0],left[1]-right[1])
      if(theta>112||theta<8)continue
      const size=Math.max(2.35,Math.min(7.8,theta*.17))
      ink.globalAlpha=[.95,.86,.66,.44][j]
      line(ink,[left,ahead,right],p=>p,'#143a30cc',size+2.8)
      line(ink,[left,ahead,right],p=>p,'#ffdf90',size)
   }
   ink.globalAlpha=1
 }
 return {build,update,deck,clearChoices,nextHighlight,nearest,hide:()=>{clearChoices();cue.hidden=true;holder.hidden=true;prevEye=null;locator.hide()},show:()=>{holder.hidden=false;prevEye=null;locator.show()}}
}

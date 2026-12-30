// Pause at a real graph node, and turn the camera separately from choosing a
// path. Nothing in this module synthesizes a shortcut or a new destination.
import {ordinary} from './boundaries.js'
import {roadContext} from './pick-scene.js'
import {meters} from './transit-policy.js'
const {min,max,hypot,atan2,sin,cos,tan,PI,abs}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const clean=n=>n.replace(/^路口(\d+)$/,'岔路 $1')
const nearby=({geo,by},record)=>{
   if(!geo)return ''
   const near=[...by.values()].filter(o=>!o.closed&&o.name!==record.name&&['peak','sight','hotel','station'].includes(o.kind)).map(o=>{
     const q=geo(o.lon,o.lat),x=q.x-record.p.x,z=q.z-record.p.z,dist=hypot(x,z)
     return {name:o.name,dist,dir:['北','东北','东','东南','南','西南','西','西北'][(Math.round(atan2(x,-z)*4/PI)+8)%8]}
   }).filter(o=>o.dist>1&&o.dist<185).sort((a,b)=>a.dist-b.dist)[0]
   return near?near.dir+'侧 · '+near.name+'　直线 '+meters(near.dist):''
}
const floorName=type=>({steps:'石阶',cliff:'栈道',walk:'步道',bridge:'桥面'}[type]||'步道')
export function forkPlan({network,policy,by,blocked},node,branch){
 const way=branch.road
 if(branch.shut||network.excluded(way.e,blocked))return null
 if(branch.planned)return {primary:true,name:branch.label,d:node.d}
 // Prefer a pair of public, actually connected terminals. A numbered road
 // junction is not a landmark for the two-dimensional walk planner.
 const link=roadContext({network,by,route:{blocked,policy}},way,way.e.a===node.name?0:way.length)
 if(!link.r)return null
 const verify=(r,names)=>{
    if(!r)return null
    const k=r._roads.indexOf(way)
    if(k<0||r.legs[k].a!==node.name||r.legs[k].b!==branch.b)return null
    const d=r.legs[k].d
    const next=r.at(d)
    if(hypot(node.p.x-next.x,node.p.z-next.z)>.002||abs(node.p.y-next.y)>.21)return null
    const terminal=names.at(-1)
    if(!ordinary(by.get(terminal))||policy.why(terminal))return null
    return {r,d,names,name:terminal,remaining:r.length-d}
 }
 const option=verify(link.r,link.names)||verify(link.opposite,link.names.slice().reverse())
 // If a side path only says "next junction", prefer the nearest recognizable
 // landmark on a real public route sharing this exact outbound half-edge.
 if(!option||by.get(option.name)?.kind!=='junction')return option
 let best=null
 for(const entry of by.values()){
    if(!['hotel','sight','peak','station'].includes(entry.kind)||!ordinary(entry)||policy.why(entry.name))continue
    const names=[option.names[0],entry.name],other=verify(policy.plan(names),names)
    if(!other||other.r._roads.some((r,k)=>r.e.way===713332494&&other.r.legs[k].end>other.d)||other.remaining>option.remaining+570||best&&other.remaining>=best.remaining)continue
    best=other
 }
 return best||option
}
export function approachTurn(k){
 let d=k.heading
 return k.from?'来路':abs(d)>147?'后方':abs(d)<23?'直行':(d<0?'左':'右')+(abs(d)<68?'前方':abs(d)>114?'后方':'侧')
}
export function forkArms({network,policy,by,blocked},record){
 return record.branches.map(b=>{
    const next=forkPlan({network,policy,by,blocked},record,b)
    const target=next?clean(next.name):b.label
    const path=network.adj.get(record.name).find(n=>n.road===b.road)
    const point=d=>network.alongRoad(path.road,path.rev?path.road.length-d:d)
    const ref=point(0),lead=point(min(5.73,b.road.length*.79))
    let x=lead.x-ref.x,z=lead.z-ref.z
    let axis=atan2(x,z),run=hypot(x,z)
    let tilt=clamp(atan2(lead.y-ref.y,max(.23,run))-.145,-1.01,.851)
    return {...b,next,target,path,point,ref,axis,tilt,tag:approachTurn(b)}
 }).sort((a,b)=>a.heading-b.heading)
}
const turn=(a,b,t)=>a+t*atan2(sin(b-a),cos(b-a))
export function junctionView({$,V,geo,network,policy,by,blocked,camera,ctrl,height,quit,choose,reset}){
 let record=null,paths=[],index=0,theta=0,tilt=0
 const board=$('#branch'),holder=$('#guideOverlay'),ink=holder.getContext('2d')
 const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 function open(s){
    paths=forkArms({network,policy,by,blocked},s)
    if(!paths.length)return false
    record=s
    const n=paths.length,lead=max(0,paths.findIndex(p=>p.planned))
    index=lead
    document.body.classList.add('viewFork')
    board.hidden=false
    board.setAttribute('role','region')
    board.setAttribute('aria-label','在岔路口辨认方向')
    const local=nearby({by,geo},s)||'岔口人眼 · 方向相对来路'
    board.innerHTML='<div class="forkHead"><div><small>'+local+'</small><strong>'+clean(s.name)+'</strong></div><button id="choiceX" aria-label="退出岔口，返回原位">回原位 ×</button></div><div class="forkOptions"></div><div class="forkAction"><span aria-live="polite" id="forkFocus"></span><button class="solid" id="forkGo">沿原路走</button></div>'
    const list=board.querySelector('.forkOptions')
    list.style.setProperty('--n',n===4?2:min(3,n));list.classList.toggle('cross',n===4)
    list.innerHTML=paths.map((p,i)=>{
       const b=p.planned?'本路线':p.shut?(p.road.e.closed?(/待核|未核/.test(p.road.e.closed)?'待核':'管制'):'模拟封路'):p.next?p.tag:'仅看方向'
       const label='看向'+p.target+'，'+b+'，'+p.bearing+'，相对来路'+p.tag
       return '<button aria-label="'+label+'" class="'+(p.shut?'shut':p.planned?'chosen':'')+'" data-branch="'+i+'"><span><i style="transform:rotate('+p.heading+'deg)">↑</i>'+b+'</span><b>'+p.target+'</b></button>'
    }).join('')
    $('#choiceX').onclick=quit
    $('#forkGo').onclick=()=>{const a=paths[index];if(a.next)choose(record,a)}
    list.querySelectorAll('[data-branch]').forEach((e,i)=>e.onclick=()=>look(i))
    look(lead,true)
    return true
 }
 function look(i,initial=false){
    reset()
    index=(i+paths.length)%paths.length
    const a=paths[index]
    if(initial||motion()){theta=a.axis;tilt=a.tilt}
    board.querySelectorAll('[data-branch]').forEach((e,j)=>e.setAttribute('aria-pressed',String(index===j)))
    let state=a.planned?'原路线':a.shut?(a.road.e.closed?'通行受限':'模拟封路'):a.next?'改走此段':'接驳待核'
    $('#forkGo').textContent=a.planned?'继续走':a.next?'改走这边':'不能选'
    $('#forkGo').disabled=!a.next
    $('#forkFocus').innerHTML='<b>'+a.bearing+' · '+a.tag+' · '+floorName(a.road.e.type)+'</b><small>'+(a.planned?'朝 '+a.target:a.next?'至 '+a.target+' '+meters(a.next.remaining):state+' · 不作通行建议')+'</small>'
 }
 function close(){
   record=null;paths=[]
   document.body.classList.remove('viewFork')
   board.hidden=true;board.replaceChildren()
   ink.clearRect(0,0,holder.width,holder.height)
 }
 function position(f,yaw,pitch){
   const a=paths[index],p=record.p
   const gain=motion()?1:min(1,f*.87)
   theta=turn(theta,a.axis,gain);tilt=turn(tilt,a.tilt,gain)
   let dir=theta+yaw,inc=clamp(tilt+pitch,-1.08,1)
   const u=V(sin(dir),0,cos(dir))
   camera.position.copy(p);camera.position.y=max(p.y+1.62,height(p.x,p.z)+1.45)
   ctrl.target.copy(camera.position).addScaledVector(u,4)
   ctrl.target.y+=tan(inc)*4
   camera.lookAt(ctrl.target)
   return {p,u}
 }
 function draw(){
    if(!record)return
    const w=innerWidth,h=innerHeight,scale=min(1.7,devicePixelRatio||1)
    if(holder.width!==Math.round(w*scale)||holder.height!==Math.round(h*scale)){holder.width=Math.round(w*scale);holder.height=Math.round(h*scale)}
    ink.setTransform(scale,0,0,scale,0,0);ink.clearRect(0,0,w,h)
    const path=paths[index]
    if(!path.next)return // Closed or unverified arms never get a travel arrow.
    ink.lineJoin=ink.lineCap='round'
    for(let i=0;i<3;i++){
       const d=3.08+i*1.87
       if(d+.49>=path.road.length-.01)break
       const u=path.point(d),v=path.point(d+.49),f=v.clone().sub(u)
       f.y=0;f.normalize();u.y+=.078;v.y+=.078
       const a=[u.clone().add(V(-f.z*.28,0,f.x*.28)),v,u.clone().add(V(f.z*.28,0,-f.x*.28))].map(q=>q.project(camera))
       if(a.some(q=>q.z<0||q.z>=1||abs(q.x)>.991||abs(q.y)>.987))continue
       const spans=a.map(q=>[(q.x+1)*.5*w,(1-q.y)*.5*h])
       const width=hypot(spans[0][0]-spans[2][0],spans[0][1]-spans[2][1])
       if(width<9||width>135)continue
       ink.globalAlpha=1-i*.194
       ink.beginPath();spans.forEach(([x,y],i)=>i?ink.lineTo(x,y):ink.moveTo(x,y))
       for(let k=0;k<2;k++){
          ink.lineWidth=clamp(width*.144,2,8)+(k?0:2.25)
          ink.strokeStyle=k?'#fdd682':'#213c33ce';ink.stroke()
       }
    }
    ink.globalAlpha=1
 }
 return {open,close,position,draw,get arm(){return record?paths[index]:null},get active(){return !!record},move:i=>look(index+i)}
}


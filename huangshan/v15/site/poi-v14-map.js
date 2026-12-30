// 3D/atlas display only. Geographic anchors remain in the original metre frame.
// Cluster membership depends on screen separation, not graph connectivity.
import {poiIndex,poiData,poiAlerts} from './poi-v14-data.js'
const cap=(v,a,b)=>Math.min(b,Math.max(a,v))
const rankNames='丹霞峰 猴子观海 始信峰 迎客松 飞来石 西海大峡谷 松谷禅林 云谷寺 天都峰 温泉景区 钓桥庵 观音峰 清凉台 海心亭 梦笔生花 石笋矼 鳌鱼峰 白鹅岭 排云亭 新国线换乘中心 立马桥 半山寺 百步云梯 大王松 团结松 黑虎松 老道口 人字瀑 步仙桥 群峰顶 狮子峰 莲花峰 观瀑亭 西海大峡谷北口 三溪口 天鹅桥 龙爪松 石笋峰 光明顶山庄 探海松'.split(' ')
const rank=new Map(rankNames.map((n,i)=>[n,i]))
export const capOrder=o=>rank.get(o.name)??(o.kind==='peak'?49:o.figure&&o.kind!=='service'?53:o.kind==='sight'||o.kind==='vignette'?58:o.kind==='station'?62:o.kind==='hotel'?70:78)
const byImportance=(a,b)=>capOrder(a)-capOrder(b)
const rect=(x,y,w,h)=>({left:x,top:y,right:x+w,bottom:y+h})
const seg=(a,b,x,y)=>(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)
const crosses=(a,b,c,d)=>seg(a,b,c.x,c.y)*seg(a,b,d.x,d.y)<0&&seg(c,d,a.x,a.y)*seg(c,d,b.x,b.y)<0
const touches=(a,b,p=4)=>a.left<b.right+p&&a.right+p>b.left&&a.top<b.bottom+p&&a.bottom+p>b.top
const inside=(b,{x,y},p=0)=>x>b.left-p&&x<b.right+p&&y>b.top-p&&y<b.bottom+p
function hits(a,b,r){
 if(Math.max(a.x,b.x)<=r.left||Math.min(a.x,b.x)>=r.right||Math.max(a.y,b.y)<=r.top||Math.min(a.y,b.y)>=r.bottom)return false
 const u=(b.x-a.x)||1e-7,v=(b.y-a.y)||1e-7
 const x=(r.left-a.x)/u,X=(r.right-a.x)/u,y=(r.top-a.y)/v,Y=(r.bottom-a.y)/v
 return Math.max(0,Math.min(x,X),Math.min(y,Y))<Math.min(1,Math.max(x,X),Math.max(y,Y))
}
function project(p,camera,w,h){
 const q=p.clone().project(camera)
 if(q.z>=1||q.z<=-1)return null
 const x=(q.x+1)*w/2,y=(1-q.y)*h/2
 return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null
}
export function composeClusters(points,r){
 const buckets=[],limit=r*r
 for(const p of points){
   let best=null,dist=limit
   for(const a of buckets){
     const u=p.x-a.x,v=p.y-a.y,d=u*u+v*v
     if(d<dist&&(p.o.area===a.o.area||d<limit*.27)){dist=d;best=a}
   }
   if(best)best.members.push(p.o)
   else buckets.push({...p,members:[p.o]})
 }
 return buckets
}
// Each label is attached to ONE named anchor. The count lists OTHER nearby
// records; a cluster centre never becomes the click target of a walking route.
export function packPins({anchors,W,H,boxes,controls,compact,home,selected,widthOf,intersects,cables=[]}){
 const used=boxes.filter(r=>r.right>r.left&&r.bottom>r.top).slice(),out=[]
 const upper=Math.max(5,Math.min(compact?7:16,Math.round(W*H/(compact?51000:79500))))
 const h=compact?25:27,dirs=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1],[.55,-1],[-.55,-1],[.55,1],[-.55,1]]
 for(const p of anchors){
   if(out.length>=upper)break
   if(controls.some(r=>inside(r,p,1)))continue
   const covered=used.find(r=>inside(r,p,2))
   if(covered&&!p.trail&&(!home||capOrder(p.o)>15))continue
   const count=p.members.length,w=Math.ceil(widthOf(p.o.name))+(compact?13:16)+(count>1?(count>9||p.trail?32:25):0)
   if(w>W*.5)continue
   let win=null
   for(const pad of (home?[9,23,39,58,78,99,118]:[8,19,31,48,67])){
     if(win&&pad>win.score+14)break
     for(const [u,v] of dirs){
       const x=Math.round(p.x+u*(w*.5+pad)-w/2),y=Math.round(p.y+v*(h*.5+pad)-h/2)
       if(x<6||x+w>W-6||y<5||y+h>H-7)continue
       const b=rect(x,y,w,h)
       if(used.some(r=>touches(r,b,compact?3:5))||inside(b,p,4)||intersects?.(x,y,w,h))continue
       const q={x:cap(p.x,x+3,x+w-3),y:cap(p.y,y+3,y+h-3)}
       const length=Math.hypot(q.x-p.x,q.y-p.y)
       if(length<5||length>(compact?124:141))continue
       let score=length+(u*v?3:0)+(u*(p.x-W*.46)<0?4:0)+(v*(p.y-H/2)<0?4:0)
       if(win&&score>win.score)continue
       if(cables.some(ab=>hits(ab[0],ab[1],b)))continue
       if(covered&&inside(covered,q,2)||controls.some(r=>hits(p,q,r)))continue
       for(const other of out){
          if(crosses(other.p,other.q,p,q))score+=90
          if(hits(other.p,other.q,b))score+=97
       }
       for(const r of used){
          if(r!==covered&&hits(p,q,r))score+=80
          if(r.u!==undefined&&!r.region&&crosses({x:r.px,y:r.py},{x:r.u,y:r.v},p,q))score+=31
       }
       if(win&&score>win.score)continue
       for(const a of anchors)if(a!==p&&inside(b,a,3))score+=capOrder(a.o)<16?20:5
       if(!win||score<win.score)win={p,q,x,y,w,h,b,score,covered:!!covered}
     }
   }
   if(win&&(win.score<(compact?165:147)||selected===p.o.name)){
     out.push(win);used.push(win.b)
   }
 }
 return out
}
// Camera above the sampled terrain with a clear centreline. This is a viewing
// offset only. There is no connection to routing, availability or travel time.
export function photoPose(o,height,bias=1){
 const a=o.x,b=o.z
 const target=[a,height(a,b)+4,b]
 const scale=(o.kind==='hotel'||o.kind==='service'?135:o.kind==='peak'?206:142)*bias
 let win
 for(const t of [0,-.39,.39,.79,-.79,1.25,-1.25,2,-2,Math.PI]){
   const x=scale*Math.sin(t),z=scale*Math.cos(t)
   let h=scale*.97,lowest=Infinity
   for(let i=1;i<=32;i++){
     const f=i/32,terrain=height(a+f*x,b+f*z)
     h=Math.max(h,(terrain-target[1]+Math.min(10,2+f*17))/f)
   }
   h=Math.max(h,height(a+x,b+z)-target[1]+36)
   for(let i=1;i<=24;i++){
     const f=i/24
     lowest=Math.min(lowest,target[1]+h*f-height(a+f*x,b+f*z))
   }
   const score=h+Math.abs(t)*scale*.13+Math.max(0,2-lowest)*35
   if(!win||score<win.score)win={target,offset:[x,h,z],score,lowest}
 }
 return win
}
export function mapInk({$,V,camera,labels,height,cloud,open,group,lines}){
 const sheet=document.createElement('div'),pad=document.createElement('canvas')
 sheet.id='poiLayer';sheet.setAttribute('role','group');sheet.setAttribute('aria-label','可点选的小景和周边地名')
 pad.setAttribute('aria-hidden','true')
 pad.id='poiInk'
 $('#labels').before(pad);$('#labels').after(sheet)
 const brush=pad.getContext('2d'),pool=[],m=new Map(labels.filter(l=>l.kind!=='region'&&l.kind!=='lift').map(l=>[l.name,l]))
 const routeLabel=poiIndex.get('轩辕云道')
 const eastMarks=poiData.filter(p=>p.geom==='along')
 const routeMid=(()=>{
   const steps=cloud.map((v,i)=>i?v.distanceTo(cloud[i-1]):0),len=steps.reduce((a,b)=>a+b,0)
   let d=len*.52
   for(let i=1;i<cloud.length;i++){
      if(d<=steps[i])return cloud[i-1].clone().lerp(cloud[i],d/steps[i])
      d-=steps[i]
   }
   return cloud[0]
 })()
 const pts=poiData.filter(o=>o.geom==='point').sort(byImportance).map(o=>{
   const l=m.get(o.name)
   return {o,p:l?.point||V(o.x,height(o.x,o.z)+2,o.z),l}
 })
 

 // Reuse the main canvas's single tap classifier via pickScene. No new overlay
 // catches drags, wheel changes, two-finger zooms, or movement in walking mode.
 const canvas=$('main canvas'),tip=document.createElement('div'),ring=document.createElement('i')
 tip.className='poiTip';ring.className='poiTipRing'
 tip.hidden=ring.hidden=true
 tip.setAttribute('aria-hidden','true');ring.setAttribute('aria-hidden','true')
 sheet.append(tip,ring)
 let targets=[],rail=[],busy=[],hovering='',stillAt=''
 const clearTip=()=>{
    if(!hovering)return
    tip.hidden=ring.hidden=true;hovering=''
    canvas?.classList.remove('poiAim')
 }
 function nearest(x,y,coarse){
    if(sheet.hidden||!targets.length||!canvas)return
    if(busy.some(b=>inside(b,{x,y},1)))return
    let aim=null,r=coarse?13:6.5
    for(const p of targets){
       const d=Math.hypot(p.x-x,p.y-y)
       if(d<r){r=d;aim=p}
    }
    // A tap right on a cable, rather than right on a dot, keeps its old action.
    if(aim&&r>3.75&&rail.some(([a,b])=>hits(a,b,rect(x-2,y-2,4,4))))return
    return aim
 }
 function onMapDot(x,y,coarse){
    const aim=nearest(x,y,coarse)
    if(!aim)return false
    clearTip()
    const list=coarse?targets.filter(p=>p!==aim&&Math.hypot(p.x-x,p.y-y)<13).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)):[]
    if(list.length)group(aim.o,[aim.o,...list.map(p=>p.o)])
    else open(aim.o.name)
    return true
 }
 canvas?.addEventListener('pointermove',e=>{
    if(e.buttons||e.pointerType!=='mouse'||sheet.hidden)return clearTip()
    const aim=nearest(e.clientX,e.clientY,false)
    if(!aim)return clearTip()
    const {x,y,o}=aim
    if(hovering===o.name)return
    hovering=o.name
    tip.textContent=o.name+(o.closed?' · '+poiAlerts[o.risk][0]:'')
    tip.hidden=ring.hidden=false
    canvas.classList.add('poiAim')
    tip.classList.toggle('danger',!!o.closed)
    tip.dataset.poiHint=o.name
    ring.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'
    const W=innerWidth,H=innerHeight,w=tip.offsetWidth,h=tip.offsetHeight
    const offsets=[[0,-1],[0,1],[1,0],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]]
    let k=null
    for(const [u,v] of offsets){
       const left=cap(x+u*(w/2+14)-w/2,5,W-w-5),top=cap(y+v*(h/2+14)-h/2,5,H-h-5)
       const b=rect(left,top,w,h)
       if(inside(b,aim,5))continue
       const score=busy.filter(r=>touches(b,r,3)).length
       if(!k||k.score>score)k={left,top,score}
       if(!score)break
    }
    if(k)tip.style.transform='translate('+Math.round(k.left)+'px,'+Math.round(k.top)+'px)'
 })
 canvas?.addEventListener('pointerleave',clearTip)
 canvas?.addEventListener('pointerdown',clearTip)
 window.addEventListener('blur',clearTip)

 function hide(){
   if(sheet.hidden)return
   clearTip();targets=[];busy=[];rail=[];stillAt='';pad.hidden=sheet.hidden=true
 }
 function paint({boxes,controls,mode,dist,selected,labelsOn,ride,follow,flight,pressed,ctrl,hotels,lifts,home,intersects,trace,trails}){
   const axis=!!trace&&!!$('#poiDetail')&&!$('aside').hidden
   if(!labelsOn||ride||follow||!axis&&(mode!=='all'||dist<140||dist>75500)){hide();return}
   const w=innerWidth,h=innerHeight,tiny=w<=850||h<456,ratio=Math.min(2,Math.max(1,devicePixelRatio||1))
   clearTip();pad.hidden=sheet.hidden=false
   if(pad.width!==Math.ceil(ratio*w)||pad.height!==Math.ceil(ratio*h)){pad.width=Math.ceil(ratio*w);pad.height=Math.ceil(ratio*h)}
   const c=brush
   c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
   c.lineJoin='round';c.lineCap='round'
   const circle=(x,y,r,fill,stroke,width=1.25)=>{
     c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();c.lineWidth=width;c.strokeStyle=stroke;c.stroke()
   }
   if(axis){
      const projected=cloud.map(q=>project(q,camera,w,h)).filter(Boolean)
      const path=()=>{c.beginPath();projected.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y))}
      if(projected.length===cloud.length){
         path();c.strokeStyle='#172f32b0';c.lineWidth=9;c.stroke()
         path();c.strokeStyle='#ffe4a2';c.lineWidth=4;c.setLineDash([6.5,6.5]);c.stroke();c.setLineDash([])
         for(const q of [projected[0],projected.at(-1)])circle(q.x,q.y,4,'#143b35','#ffefc8',2)
      }
   }
   // If the camera is moving, continue to project the anchors but don't repack
   // many labels on every drag frame. Orbit, walk and plan retain native UI.
   const points=[]
   for(const {o,p,l} of pts){
      if(o.name===selected||l&&!l.e.hidden||o.kind==='gate'||o.kind==='hotel'&&!hotels||o.kind==='station'&&!lifts)continue
      if(dist<2000&&p.distanceTo(ctrl.target)>dist*.98)continue
      const u=project(p,camera,w,h)
      if(!u||u.x<5||u.x>w-5||u.y<5||u.y>h-5)continue
      if(controls.some(r=>inside(r,u,2)))continue
      points.push({...u,o})
   }
   const screenRadius=axis?12:home?(tiny?13:26):dist>4900?(tiny?15:20):dist>2200?15:11
   const anchors=composeClusters(points,screenRadius)
   if(!axis&&trails&&routeMid&&dist>1550){
     const q=project(routeMid,camera,w,h)
     if(q&&q.x>=6&&q.x<=w-6&&q.y>=6&&q.y<=h-6&&!controls.some(r=>inside(r,q,2))){
       anchors.splice(tiny?1:3,0,{...q,o:routeLabel,members:[routeLabel,...eastMarks],trail:true})
     }
   }
   const viewKey=[...camera.projectionMatrix.elements,...camera.matrixWorldInverse.elements].join('/')
   const moving=pressed&&stillAt!==viewKey
   if(!pressed)stillAt=viewKey
   const active=!moving&&!flight&&(!axis||dist>820)
   c.font=(tiny?'600 11px':'600 12px')+' system-ui,"Microsoft YaHei",sans-serif'
   const measured=s=>c.measureText(s).width
   const cables=[]
   if(active&&lifts&&dist>1300){
      for(const l of lines){
         let prev=null
         for(let i=0;i<=14;i++){
           const cur=project(l.at(i/14),camera,w,h)
           if(cur&&prev)cables.push([prev,cur])
           prev=cur
         }
      }
   }
   const packed=active?packPins({anchors:anchors.filter(p=>dist<4000||!['station','service','hotel'].includes(p.o.kind)||p.members.length>1),W:w,H:h,boxes,controls,compact:tiny,home,selected,widthOf:measured,intersects,cables}):[]
   let num=0
   for(const entry of packed){
     const {p,q,x,y,w:width,h:height}=entry
     const n=p.members.length,red=p.o.closed
     const color=red?'#ffdace':'#fff4d2'
     c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y)
     c.lineWidth=2.35;c.strokeStyle='#16352fb8';c.stroke()
     c.lineWidth=.93;c.strokeStyle=color;c.stroke()
     let el=pool[num++]
     if(!el){
        el=document.createElement('button');el.type='button';el.className='spot'
        const text=document.createElement('span'),more=document.createElement('b')
        el.append(text,more)
        el.onclick=()=>{const {o,members,trail}=el.place;if(members.length>1&&!trail)group(o,members);else open(o.name)}
        sheet.append(el);pool.push(el)
     }
     el.hidden=false;el.place=p
     const key=p.o.name+'|'+n
     if(el.memo!==key){
       el.memo=key;el.dataset.spot=p.o.name
       el.dataset.count=String(n)
       el.classList.toggle('danger',!!red);el.classList.toggle('lane',!!p.trail)
       el.firstChild.textContent=p.o.name
       el.lastChild.hidden=n<=1;el.lastChild.textContent=p.trail?(n-1)+'景':n>1?'+'+(n-1):''
       const title=p.o.name+(p.trail?' 及沿线 '+(n-1)+' 景':n>1?'和附近 '+(n-1)+' 处':'')+(red?' · '+poiAlerts[p.o.risk][0]:'')
       el.setAttribute('aria-label',title);el.title=title
     }
     el.style.cssText='width:'+width+'px;height:'+height+'px;transform:translate('+x+'px,'+y+'px)'
   }
   for(let i=num;i<pool.length;i++)pool[i].hidden=true
   const marked=new Set(packed.map(q=>q.p.o.name)),taken=[]
   for(const p of points){
      const sel=marked.has(p.o.name)
      if(!sel&&taken.some(q=>Math.abs(q.x-p.x)<4&&Math.abs(q.y-p.y)<4))continue
      if(boxes.some(b=>inside(b,p,1)))continue
      taken.push(p)
      const red=p.o.closed
      const color=red?'#b45542':p.o.kind==='hotel'?'#b9732c':p.o.kind==='service'?'#517587':'#105340'
      const r=sel?3.2:dist<3000?2.4:tiny?1.4:1.9
      circle(p.x,p.y,r+.9,'#11333069','#11333030',1)
      circle(p.x,p.y,r,color,red?'#ffd7c6':'#fff7dc',sel?1.65:1.2)
   }
   busy=boxes.concat(packed.map(entry=>entry.b))
   rail=cables
   targets=active?taken.filter(pt=>!busy.some(b=>inside(b,pt,5))):[]
   const trail=packed.find(x=>x.p.trail)
   if(trail){
      const x=trail.p.x,y=trail.p.y
      circle(x,y,2.6,'#d2aa5c','#ffeac1',1.4)
   }
   if(selected&&mode==='all'&&!axis){
     const l=m.get(selected),q=l&&project(l.point,camera,w,h)
     if(q){circle(q.x,q.y,7,'#ef9b315f','#ffefcb',1.4);circle(q.x,q.y,3.8,'#7f3a25','#fff0c7',1.5)}
   }
   
 }
 hide()
 return {paint,hide,onMapDot}
}

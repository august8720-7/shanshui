// Dot04 · a north-up map in the walking margin. This uses the very same
// georeferenced painting and paths as the editable Atlas. Never hard-code
// screen locations, route progress or map transforms in the HUD.
import {icon} from './icons.js'
import {stationAt} from './dot03-clock.js'
import {places} from './places.js'

const points=new Map(places.map(x=>[x.id,x])),memo=new WeakMap()
const pointOf=id=>points.get(id)
function distances(route){
 let hit=memo.get(route)
 if(hit)return hit
 let d=0,last=null
 const cumulative=route.knots.map(p=>{
  if(last)d+=Math.hypot(p.x-last.x,p.z-last.z)
  last=p;return d
 })
 const scale=route.length/Math.max(.01,d)
 hit=cumulative.map((v,i)=>route.knots[i].d??v*scale)
 memo.set(route,hit)
 return hit
}
const tourBounds=[-2380,-1970,1290,2130]
const landmarks=[
 ['duan','断桥',2],['lei','雷峰塔',2],['su','苏堤',0],['hu','湖心亭',2],
 ['yuhu','浴鹄湾',0],['ji','湖滨',2],['bao','宝石山',0],['bai','白堤',2],
 ['lotus','曲院',0],['moon','三潭',2]
]

export function fitChart(w,h,bounds=tourBounds,pad=7){
 const [left,top,right,bottom]=bounds
 const s=Math.min((w-2*pad)/(right-left),(h-2*pad)/(bottom-top))
 const ox=(w-s*(right-left))*.5-left*s,oy=(h-s*(bottom-top))*.5-top*s
 return {s,X:x=>ox+s*x,Z:z=>oy+s*z}
}
const rounded=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)}
const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y
const units=m=>m<0?'':m>=1000?(m/1000).toFixed(m<10000?1:0)+' 公里':Math.round(m)+' 米'
const set=(el,t)=>{if(el.textContent!==t)el.textContent=t}
function visitor(g,x,y,yaw,facing){
 g.save();g.translate(x,y)
 g.strokeStyle='#fbf8e4';g.fillStyle='#21695b'
 g.lineWidth=1.4
 g.save();g.rotate(facing)
 g.fillStyle='#1f776754'
 g.beginPath();g.moveTo(0,0);g.arc(0,0,23,-Math.PI/2-.45,-Math.PI/2+.45);g.closePath();g.fill()
 g.restore()
 g.rotate(yaw)
 const d=5.2
 g.beginPath();g.moveTo(0,-8.5);g.lineTo(d,d);g.lineTo(0,2.5);g.lineTo(-d,d);g.closePath()
 g.fill();g.stroke();g.restore()
}
export function paintChart(g,base,w,h,data){
 const {p,yaw,heading,route,local,next}=data
 const focus=local?[p.x-230,p.z-245,p.x+230,p.z+245]:tourBounds
 const {s,X,Z}=fitChart(w,h,focus,local?0:7)
 g.fillStyle='#dbe6da';g.fillRect(0,0,w,h)
 g.drawImage(base,X(-2880),Z(-2560),5120*s,5120*s)
 const routePaint=route?.model
 if(routePaint?.knots?.length){
  const knots=routePaint.knots,marks=distances(routePaint)
  const scratch=(end,color,width)=>{
   g.strokeStyle=color;g.lineWidth=width;g.lineCap=g.lineJoin='round';g.beginPath()
   for(let i=0;i<knots.length;i++){
    const q=knots[i]
    if(end!==null&&marks[i]>end)break
    if(i===0)g.moveTo(X(q.x),Z(q.z));else g.lineTo(X(q.x),Z(q.z))
   }
   if(end!==null){const e=routePaint.at(end);g.lineTo(X(e.x),Z(e.z))}
   g.stroke()
  }
  scratch(null,'#f7f3d2',3.25);scratch(null,'#a35a3e',1.65)
  if(route.d>0)scratch(route.d,'#345f50',2.1)
  const stops=routePaint.stops||[]
  for(const a of stops){
   const x=X(a.x),y=Z(a.z)
   if(!Number.isFinite(x+y)||x<3||x>w-3||y<3||y>h-3)continue
   const glint=a===next
   g.beginPath();g.arc(x,y,glint?3.2:2.14,0,Math.PI*2)
   g.fillStyle=glint?'#ce874d':'#b3a67f';g.strokeStyle='#fffbe7';g.lineWidth=1
   g.fill();g.stroke()
  }
 }
 const x=X(p.x),y=Z(p.z)
 const occupy=[{x:x-12,y:y-10,w:24,h:21},{x:w-20,y:0,w:20,h:25},{x:0,y:h-21,w:53,h:21}]
 g.textBaseline='middle';g.font=(w<136?'600 8px':'600 9px')+' "Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 for(const [id,name,side] of landmarks){
  if(!local&&w<136&&!['duan','lei','yuhu'].includes(id))continue
  if(!local&&w<195&&['hu','bao','bai','lotus','moon'].includes(id))continue
  const label=pointOf(id)
  if(!label)continue
  const px=X(label.marker[0]),py=Z(label.marker[2])
  if(px<6||px>w-6||py<6||py>h-6)continue
  const boxW=g.measureText(name).width+7
  const positions=side?[[px+4,py-6],[px-boxW-4,py-6],[px-boxW*.5,py+5]]:[[px-boxW-4,py-6],[px+4,py-6],[px-boxW*.5,py+5]]
  const box=positions.map(([x,y])=>({x,y,w:boxW,h:13})).find(q=>q.x>3&&q.y>1&&q.x+q.w<w-3&&q.y+q.h<h-2&&!occupy.some(b=>intersects(q,b)))
  if(!box)continue
  occupy.push(box)
  g.fillStyle='#eef1ddee';rounded(g,box.x,box.y,box.w,box.h,4);g.fill()
  g.fillStyle='#2a594f';g.fillText(name,box.x+3,box.y+7)
  g.beginPath();g.arc(px,py,1.65,0,Math.PI*2);g.fill()
 }
 if(x>=0&&x<=w&&y>=0&&y<=h)visitor(g,x,y,yaw,heading)
 else {
  // Peripheral districts should still give an honest direction indicator.
  const bx=Math.min(w-8,Math.max(8,x)),by=Math.min(h-8,Math.max(8,y))
  const dir=Math.atan2(x-bx,by-y)
  visitor(g,bx,by,dir,dir)
 }
 g.textAlign='center';g.font='bold 8px sans-serif';g.fillStyle='#17483e'
 g.fillText('N',w-12,8);g.beginPath();g.moveTo(w-12,12);g.lineTo(w-9,19);g.lineTo(w-15,19);g.fill()
 const length=(local?50:500)*s
 g.textAlign='left';g.lineWidth=.9;g.strokeStyle='#225549'
 g.beginPath();g.moveTo(7,h-8);g.lineTo(7,h-6);g.lineTo(7+length,h-6);g.lineTo(7+length,h-8);g.stroke()
 g.fillStyle='#245248';g.font='500 7px sans-serif';g.fillText(local?'50 m':'500 m',7,h-12)
 return {player:[x,y],scale:s}
}

export function mountLakeOverview(ui){
 const ex=ui.ex,atlas=ui.atlas,hud=document.querySelector('#hud')
 const box=document.createElement('section')
 box.id='lake-overview';box.className='atlas-dock'
 box.setAttribute('aria-label','随行全湖地图')
 box.innerHTML=`
 <button type="button" class="atlas-detail-open" data-act="globalMap">
   <span class="atlas-title">${icon('map',16)}<b>全湖地图</b><kbd>M</kbd></span>
   <canvas aria-hidden="true" width="1" height="1"></canvas>
   <span class="atlas-state"><i aria-hidden="true"></i><b>当前位置</b></span>
 </button>
 <button type="button" class="atlas-zoom-toggle" aria-label="切换局部地图" aria-pressed="false">局部</button>
 <p class="atlas-next" hidden></p>`
 hud.classList.add('with-overview')
 hud.append(box)
 const canvas=box.querySelector('canvas'),open=box.querySelector('.atlas-detail-open'),detail=box.querySelector('.atlas-state b')
 const zoom=box.querySelector('.atlas-zoom-toggle'),hint=box.querySelector('.atlas-next'),title=box.querySelector('.atlas-title b')
 const g=canvas.getContext('2d',{alpha:false});let old=null,local=false,dirty=true
 function refresh(force=false){
  if(box.hidden||ui.hide||ui.modal)return
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  const p=ex.center,yaw=ex.mode==='air'?ex.yaw:ex.mode==='boat'?ex.boatDir:ex.bodyDir,heading=ex.inFollow?ex.follow.yaw:ex.yaw
  const route=ex.route,loc=ex.currentArea().title
  const next=route&&stationAt(route.model,route.d).next
  const dpr=Math.min(1.8,devicePixelRatio||1),b=Math.round(w*dpr),a=Math.round(h*dpr)
  const change=canvas.width!==b||canvas.height!==a
  if(change){canvas.width=b;canvas.height=a;dirty=true}
  set(detail,loc)
  const subtitle=next?'下一站 '+next.name+' · '+units(next.d-route.d):''
  hint.hidden=!subtitle
  if(subtitle)set(hint,subtitle)
  const aria=(local?'打开全湖地图。局部位置：':'打开全湖地图。当前位置：')+loc+(subtitle?'。'+subtitle:'')
  if(open.getAttribute('aria-label')!==aria)open.setAttribute('aria-label',aria)
  if(!force&&!dirty&&old&&old.route===route&&Math.abs(Math.sin((old.yaw-yaw)/2))<.025&&Math.abs(Math.sin((old.heading-heading)/2))<.025&&Math.hypot(old.x-p.x,old.z-p.z)<(local?.73:2.8))return
  dirty=false;old={x:p.x,z:p.z,yaw,heading,route}
  g.setTransform(b/w,0,0,a/h,0,0)
  const result=paintChart(g,atlas.base,w,h,{p,yaw,heading,route,local,next})
  canvas.dataset.position=result.player.map(v=>v.toFixed(2)).join(',')
  canvas.dataset.scale=result.scale.toFixed(6)
 }
 zoom.addEventListener('click',()=>{
  local=!local;dirty=true
  box.classList.toggle('is-local',local)
  zoom.setAttribute('aria-pressed',String(local));zoom.setAttribute('aria-label',local?'切回全湖地图':'切换局部地图')
  set(zoom,local?'全湖':'局部');set(title,local?'附近地图':'全湖地图')
  refresh(true)
 })
 const resize=new ResizeObserver(()=>{dirty=true;refresh(true)})
 resize.observe(canvas)
 refresh(true)
 return {refresh,dispose(){resize.disconnect();box.remove();hud.classList.remove('with-overview')}}
}

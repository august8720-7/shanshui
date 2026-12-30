import {TAU,PI,max,min,floor,rng,sin,cos,clamp,hypot} from './math.js'
import {locateLabel,paintPosition} from './dot03-wayfinder.js'
import {places} from './places.js'
const labels=[
 ['西  湖',266,-294,28],['西里湖',-1105,75,13],['北里湖',-216,-1450,13],
 ['孤山',-462,-1012,13],['小南湖',-655,1610,12],['西山',-2041,916,12]
]
function contour(g,f,close=true){
 g.moveTo(f[0],f[1])
 for(let k=2;k<f.length;k+=2)g.lineTo(f[k],f[k+1])
 if(close)g.closePath()
}
function rounded(g,x,y,w,h,r=9){
 g.beginPath();g.roundRect(x,y,w,h,r)
}
const near=(r,x,y,d=0)=>x>r.left-d&&x<r.right+d&&y>r.top-d&&y<r.bottom+d
function textStyle(sz){return '600 '+sz+'px "Noto Serif CJK SC","Songti SC","STSong","Microsoft YaHei",serif'}
export function paintBase(w){
 const base=document.createElement('canvas'),size=2560
 base.width=base.height=size
 const c=base.getContext('2d',{alpha:false}),r=rng(61610)
 c.fillStyle='#eee9d9';c.fillRect(0,0,size,size)
 c.setTransform(.5,0,0,.5,1440,1280)
 c.lineJoin=c.lineCap='round'
 const {height,half,step}=w.info
 const elevation=document.createElement('canvas')
 elevation.width=elevation.height=half*2+1
 const eg=elevation.getContext('2d'),pixels=eg.createImageData(half*2+1,half*2+1)
 for(let i=0;i<height.length;i++){
  const h=height[i]*.01,x=(i%(half*2+1)-half)*step,z=(floor(i/(half*2+1))-half)*step
  const dense=x<1100&&z>-2120||h>10
  const t=clamp(h*.0045),relief=clamp((height[i-1]-height[i+1]+height[i-half*2-1]-height[i+half*2+1])*.008,-24,24)
  const q=r(-2.1,2.1)+relief
  pixels.data.set([dense?223-111*t+q:242+q,dense?228-73*t+q:236+q,dense?201-67*t+q:219+q,255],i*4)
 }
 eg.putImageData(pixels,0,0)
 c.imageSmoothingQuality='high'
 c.drawImage(elevation,-half*step,-half*step,(half*2+1)*step,(half*2+1)*step)
 c.lineWidth=1.9
 c.fillStyle='#68957c19'
 for(const t of w.trees){
  c.beginPath();c.arc(t.x,t.z,t.h*.962,0,TAU);c.fill()
 }
 c.fillStyle='#c2b7a09c'
 for(const b of w.houses){c.beginPath();contour(c,b.f);c.fill()}
 for(const pool of w.water){
  c.beginPath()
  for(const f of pool)contour(c,f)
  c.lineWidth=5;c.strokeStyle='#689e9188';c.stroke()
  const grad=c.createLinearGradient(-1500,-1500,1500,1880)
  grad.addColorStop(0,'#a8ced0');grad.addColorStop(.5,'#86bec1');grad.addColorStop(1,'#97c9c3')
  c.fillStyle=grad;c.fill('evenodd')
  c.save();c.clip('evenodd')
  c.strokeStyle='#f4edd440';c.lineWidth=18;c.stroke()
  c.strokeStyle='#f4edd465';c.lineWidth=6;c.stroke()
  c.restore()
 }
 for(let p of w.paths){
  c.beginPath();contour(c,p.f,false)
  c.strokeStyle=p.type===1?'#fbf5e6':p.type>=2?'#fff5ca':'#ffffefb0'
  c.lineWidth=max(2.8,p.w*1.35)
  c.stroke()
 }
 for(let path of [w.routes.su,w.routes.bai,w.routes.yuhu]){
  c.beginPath();c.moveTo(path[0].x,path[0].z)
  for(const p of path)c.lineTo(p.bx,p.bz)
  c.strokeStyle='#c2945e';c.lineWidth=5.25;c.stroke()
 }
 return base
}
function drawYou(g,x,y,yaw,large=false){
 g.save();g.translate(x,y);g.rotate(yaw)
 const l=large?39:48
 const f=g.createRadialGradient(0,0,4,0,0,l)
 f.addColorStop(0,'#155f53aa');f.addColorStop(1,'#155f5300')
 g.fillStyle=f;g.beginPath();g.moveTo(0,0);g.arc(0,0,l,-2.22,-.93);g.fill()
 g.shadowColor='#0f453c56';g.shadowBlur=5;g.shadowOffsetY=1.5
 g.fillStyle=large?'#186653':'#176251';g.strokeStyle='#ffffef';g.lineWidth=2;g.lineJoin='round'
 g.beginPath();g.moveTo(0,-12);g.lineTo(8,8);g.lineTo(0,4.5);g.lineTo(-8,8);g.closePath()
 g.fill();g.stroke();g.restore()
}
export class Atlas{
 constructor(w,ex,ui){
  this.w=w;this.ex=ex;this.ui=ui
  this.base=paintBase(w)
  this.imagery=ui.R.tex.catchment.image;this.satellite=false
  this.el=document.querySelector('#atlas')
  this.mini=document.querySelector('#mini')
  this.controls()
  this.x=-317;this.z=-56;this.zoom=1
  this.last={};this.hot=[];this.hover=null;this.pointers=new Map()
  this.connect()
 }
 controls(){
  const chart=this.el.parentElement,library=chart.nextElementSibling
  const layers=chart.querySelector('.chart-basemap'),zoom=chart.querySelector('.chart-zoom')
  const dock=document.createElement('div');dock.className='atlas-tools'
  chart.insertBefore(dock,layers);dock.append(layers,zoom)
  this.locator=zoom.querySelector('[data-act="center"]')
  const confirm=document.createElement('div');confirm.className='atlas-destination';confirm.hidden=true
  confirm.innerHTML='<span><b>已选地图位置</b><small>前往将结束当前游线</small></span><button type="button">去这里</button><button type="button" aria-label="取消地图选点">取消</button>'
  const [go,cancel]=confirm.querySelectorAll('button')
  go.onclick=()=>{
   const p=this.destination
   if(p&&this.ex.goPoint(p.x,p.z))this.ui.closeMap()
   this.target(null)
  }
  cancel.onclick=()=>{
   this.target(null);this.draw()
   this.locator.focus({preventScroll:true})
  }
  library.querySelector('#list').before(confirm)
  this.confirm=confirm
 }
 target(point){
  this.destination=point
  this.confirm.hidden=!point
 }
 connect(){
  const el=this.el
  const point=e=>{const a=el.getBoundingClientRect();return {x:e.clientX-a.x,z:e.clientY-a.y}}
  const midpoint=()=>{
   const [a,b]=this.pointers.values()
   return {u:(a.x+b.x)*.5,v:(a.z+b.z)*.5,r:hypot(a.x-b.x,a.z-b.z)}
  }
  el.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   el.setPointerCapture(e.pointerId)
   const p=point(e);this.pointers.set(e.pointerId,p)
   if(this.pointers.size>=2){
    this.drag=null;this.pinch=midpoint();return
   }
   this.drag={...p,id:e.pointerId,bx:this.x,bz:this.z,dist:0}
  })
  el.addEventListener('pointermove',e=>{
   const a=point(e),t=this.drag
   if(this.pointers.has(e.pointerId))this.pointers.set(e.pointerId,a)
   if(this.pointers.size===2&&this.pinch){
    const m=midpoint(),a=this.pinch
    this.pinch=m;this.rescale(m.r/max(3,a.r),a.u,a.v,m.u,m.v);return
   }
   if(t){
    t.dist=max(t.dist,hypot(a.x-t.x,a.z-t.z))
    if(t.dist>3){this.x=t.bx-(a.x-t.x)/this.scale;this.z=t.bz-(a.z-t.z)/this.scale;this.draw()}
    el.style.cursor='grabbing'
   }else{
    const q=this.hit(a.x,a.z,10)
    el.style.cursor=q?'pointer':'crosshair'
    if(this.hover!==q){this.hover=q;this.draw()}
   }
  })
  el.addEventListener('pointerup',e=>{
   this.pointers.delete(e.pointerId)
   const t=this.drag;this.drag=null;this.pinch=null
   if(!t||e.pointerId!==t.id||t.dist>5)return
   const a=point(e),q=this.hit(a.x,a.z,e.pointerType==='touch'?15:9)
   if(q==='@here')this.center()
   else if(q)this.ui.go(q)
   else{
    const x=this.x+(a.x-this.width/2)/this.scale,z=this.z+(a.z-this.height/2)/this.scale
    if(this.ex.route){
     this.target({x,z});this.draw()
    }else if(this.ex.goPoint(x,z))this.ui.closeMap()
   }
  })
  el.addEventListener('pointercancel',e=>{this.drag=null;this.pinch=null;this.pointers.delete(e.pointerId)})
  el.addEventListener('lostpointercapture',e=>{this.pointers.delete(e.pointerId);if(this.drag?.id===e.pointerId)this.drag=null})
  el.addEventListener('wheel',e=>{
   e.preventDefault()
   const p=point(e)
   this.rescale(Math.exp(-e.deltaY*.00141),p.x,p.z)
  },{passive:false})
 }
 hit(x,z,r=9){
  const caption=this.hot.find(a=>!a.pin&&near(a,x,z))
  if(caption)return caption.id
  let best=null,d=r
  for(const a of this.hot){
   if(!a.pin)continue
   const m=hypot(x-a.x,z-a.y)
   if(m<d){d=m;best=a.id}
  }
  return best
 }
 rescale(f,u=this.width*.5,v=this.height*.5,atU=u,atV=v){
  const prev=this.zoom
  this.zoom=clamp(prev*f,.75,8.5)
  const k=prev/this.zoom,ox=this.width*.5,oy=this.height*.5
  this.x+=(u-ox-(atU-ox)*k)/this.scale
  this.z+=(v-oy-(atV-oy)*k)/this.scale
  this.draw()
 }
 home(){this.target(null);this.x=-317;this.z=-56;this.zoom=1;this.draw()}
 center(){const p=this.ex.center;this.target(null);this.x=p.x;this.z=p.z;this.zoom=2.32;this.draw()}
 draw(){
  const el=this.el,W=el.clientWidth,H=el.clientHeight
  if(!W||!H)return
  this.x=clamp(this.x,-2430,1740);this.z=clamp(this.z,-2080,1900)
  this.width=W;this.height=H
  // On an exceptionally short chart, reserve the tip of the position
  // arrow at both ends. The small allowance fades out as the chart grows.
  const endCap=clamp((220-H)*.14,0,8)
  const d=min(2,devicePixelRatio||1),s=min(W/4670,(H-endCap)/4540)*this.zoom
  this.scale=s
  if(el.width!==Math.round(W*d)||el.height!==Math.round(H*d)){el.width=Math.round(W*d);el.height=Math.round(H*d)}
  const g=el.getContext('2d')
  const X=x=>(x-this.x)*s+W/2,Z=z=>(z-this.z)*s+H/2
  g.setTransform(d,0,0,d,0,0)
  g.clearRect(0,0,W,H);g.fillStyle='#e2e4d3';g.fillRect(0,0,W,H)
  if(this.satellite){
   g.save();g.filter='brightness(1.48) saturate(1.22)';g.drawImage(this.imagery,X(-7680),Z(-7680),15360*s,15360*s);g.restore()
   g.fillStyle='#1f3d3126';g.fillRect(0,0,W,H)
  }else g.drawImage(this.base,X(-2880),Z(-2560),5120*s,5120*s)
  // Muted chart grid, north badge and scale line.
  g.lineWidth=.65;g.strokeStyle='#18473b11';g.beginPath()
  const gap=s>.4?200:500
  for(let x=-3000;x<3100;x+=gap){g.moveTo(X(x),0);g.lineTo(X(x),H);g.moveTo(0,Z(x));g.lineTo(W,Z(x))}
  g.stroke();g.textAlign='center';g.textBaseline='middle'
  for(const [text,x,z,size] of labels){
   if(size<15&&(W<550||s<.12))continue
   g.font=textStyle(size*(W<490?.78:1))
   g.fillStyle=this.satellite?'#fff9ebd9':'#34636a9e';g.fillText(text,X(x),Z(z))
  }
  const r=this.ui.mapRoute||this.ex.route?.model.id
  const activeLine=!this.ui.mapRoute&&this.ex.route?this.ex.route.model:this.ex.trips[r]
  if(activeLine)this.drawLine(g,activeLine,X,Z,true)
  const visual=el.parentElement,frame=el.getBoundingClientRect()
  const selectors='.chart-hint,.chart-zoom,.chart-basemap,.compass,.chart-visual>small,#map-layer .close-button'
  const occupied=[...document.querySelectorAll(selectors)].filter(a=>a.offsetWidth).map(a=>{
   const box=a.getBoundingClientRect()
   return {left:box.left-frame.left-3,top:box.top-frame.top-3,right:box.right-frame.left+3,bottom:box.bottom-frame.top+3}
  })
  const metres=s>.51?100:s>.21?250:500
  const l=metres*s,sx=W<370?13:23,cy=H-(W<370?15:25)
  occupied.push({left:sx-7,top:cy-24,right:sx+l+34,bottom:cy+4})
  this.hot=[]
  const font=W<500?11:12.5
  const collecting=this.ui.tab==='marks'
  const user=this.ex.center,loc=this.ex.currentArea(),inAir=this.ex.mode==='air'
  const caption=(inAir?'镜头中心':'在此')+' · '+loc.title
  const pos={x:X(user.x),y:Z(user.z)}
  const visible=pos.x>=10&&pos.x<=W-10&&pos.y>=13&&pos.y<=H-10&&
   !occupied.some(r=>near(r,pos.x,pos.y,10))
  visual.toggleAttribute('data-player-hidden',!visible)
  const locate=visible?'定位到当前位置':'当前点不在可见区域，点此定位到'+loc.title
  if(this.locator.title!==locate){this.locator.title=locate;this.locator.setAttribute('aria-label',locate)}
  g.font=textStyle(font)
  const tag=visible?locateLabel(g,W,H,pos,occupied,caption,W<500):null
  if(tag)this.hot.push({...tag,id:'@here'})
  if(visible)this.hot.push({pin:true,x:pos.x,y:pos.y,id:'@here',left:pos.x-7,right:pos.x+7,top:pos.y-7,bottom:pos.y+7})
  this.hereLabel=tag
  const mapInstruction=caption+'。'+(visible?'':'当前点不在可见区域，可用定位按钮。')+'点地标直达；拖动平移，滚轮或双指缩放。'
  if(this.el.getAttribute('aria-label')!==mapInstruction)this.el.setAttribute('aria-label',mapInstruction)
  // Seat symbols before labels. A later POI dot must never stamp over
  // another name just because its drawing command came last.
  const candidates=[]
  for(const p of places){
   if(collecting&&!p.ten)continue
   if(this.filter&&!this.filter.has(p.id))continue
   // The ground-level arrival waypoint is deliberately separate.
   const x=X(p.marker[0]),y=Z(p.marker[2]),pinned=this.hover===p.id,text=p.id==='su'?'苏堤':p.title
   if(x<5||x>W-5||y<5||y>H-5||(!this.filter&&!pinned&&(p.local||p.id==='baybridge')&&this.zoom<2.15))continue
   if(!collecting&&!inAir&&p.id===loc.id&&Math.hypot(x-pos.x,y-pos.y)<19&&!this.filter)continue
   if(occupied.some(r=>r.dot!==true&&x>r.left-5&&x<r.right+5&&y>r.top-5&&y<r.bottom+5))continue
   const mark={left:x-5,top:y-5,right:x+5,bottom:y+5,id:p.id,dot:true}
   candidates.push({p,x,y,pinned,text,mark});occupied.push(mark)
  }
  this.pinBoxes=[]
  for(const {p,x,y,pinned,text,mark} of candidates){
   const active=(collecting?this.ex.visited.has(p.id):pinned)||this.hover===p.id
   g.font=textStyle(font)
   const w=g.measureText(text).width+17,h=font+11
   let rect=null
   for(let [dx,dy] of [[7,-h/2],[-w-7,-h/2],[-w/2,-h-9],[-w/2,9],[8,-h],[-w-8,-h]]){
    const a={left:x+dx,top:y+dy,right:x+dx+w,bottom:y+dy+h,id:p.id}
    if(a.left<2||a.right>W-2||a.top<2||a.bottom>H-2)continue
    if(!occupied.some(b=>b!==mark&&a.left<b.right+1&&a.right>b.left-1&&a.top<b.bottom+1&&a.bottom>b.top-1)){rect=a;break}
   }
   const visited=this.ex.visited.has(p.id)
   g.fillStyle=pinned?'#156457':visited?'#3e7c68':'#476455'
   g.strokeStyle='#fff8e2';g.lineWidth=1.72
   g.beginPath();g.arc(x,y,pinned?5.4:4.1,0,TAU);g.fill();g.stroke()
   this.hot.push({left:x-7,top:y-7,right:x+7,bottom:y+7,id:p.id,pin:true,x,y});this.pinBoxes.push(mark)
   if(!rect)continue
   occupied.push(rect);this.hot.push(rect);this.pinBoxes.push(rect)
   rounded(g,rect.left,rect.top,w,h,7)
   g.fillStyle=active?(collecting&&visited?'#ae402b':'#155447'):'#fffdf1eb';g.fill()
   g.fillStyle=active?'#fff8e9':'#234e42'
   g.fillText(text,rect.left+w*.5,rect.top+h*.5)
  }
  if(activeLine?.stops&&this.zoom>=1.6){
   g.font=textStyle(11)
   for(const q of activeLine.stops){
    const x=X(q.x),y=Z(q.z)
    if(x<6||x>W-6||y<6||y>H-6||occupied.some(r=>near(r,x,y,4)))continue
    const tw=g.measureText(q.name).width
    g.fillStyle='#a75a36';g.beginPath();g.arc(x,y,3.8,0,TAU);g.fill()
    for(const [cx,yy] of [[x+tw*.5+7,y],[x-tw*.5-7,y],[x,y+12]]){
     const box={left:cx-tw*.5-2,top:yy-7,right:cx+tw*.5+2,bottom:yy+7}
     if(box.left<2||box.right>W-2||box.top<2||box.bottom>H-2||occupied.some(b=>box.left<b.right&&box.right>b.left&&box.top<b.bottom&&box.bottom>b.top))continue
     occupied.push(box)
     g.lineWidth=2.6;g.strokeStyle='#fff6dd';g.strokeText(q.name,cx,yy)
     g.fillText(q.name,cx,yy);break
    }
   }
  }
  if(this.destination){
   const a=this.destination,x=X(a.x),y=Z(a.z)
   g.strokeStyle='#fff6e2';g.lineWidth=4.5
   g.beginPath();g.arc(x,y,8,0,TAU);g.stroke()
   g.strokeStyle='#aa5738';g.lineWidth=2;g.stroke()
   g.beginPath();g.arc(x,y,2.35,0,TAU);g.fillStyle='#aa5738';g.fill()
  }
  g.font=textStyle(font)
  paintPosition(g,tag,pos.x,pos.y)
  if(visible)drawYou(g,pos.x,pos.y,this.ex.inFollow?this.ex.bodyDir:this.ex.yaw,true)
  g.lineWidth=1.32;g.strokeStyle=g.fillStyle=this.satellite?'#fff9eb':'#345b50';g.font='500 10px sans-serif'
  g.beginPath();g.moveTo(sx,cy-4);g.lineTo(sx,cy);g.lineTo(sx+l,cy);g.lineTo(sx+l,cy-4);g.stroke()
  const lx=sx+l*.5
  g.textAlign='left';g.fillText(metres+' 米',max(sx-1,lx-10),cy-12)

 }
 drawLine(g,t,X,Z,big=false){
  if(!t)return
  g.beginPath();g.lineJoin='round';g.lineCap='round'
  t.knots.forEach((p,i)=>i?g.lineTo(X(p.x),Z(p.z)):g.moveTo(X(p.x),Z(p.z)))
  g.strokeStyle='#fff7d7';g.lineWidth=big?6:5;g.stroke()
  g.strokeStyle='#bd6543';g.lineWidth=big?3.4:2.5;g.stroke()
 }
 miniDraw(force=false){
  const ex=this.ex,{x,z}=ex.center,yaw=ex.inFollow?ex.bodyDir:ex.yaw
  const a=this.last,angle=ex.inFollow?ex.follow.yaw:yaw
  if(!force&&Math.abs(angle-a.angle)<.008&&a.x!==undefined&&hypot(a.x-x,a.z-z)<.28&&Math.abs(a.yaw-yaw)<.008&&ex.mode===a.mode&&a.route===ex.route)return
  this.last={x,z,yaw,mode:ex.mode,route:ex.route,angle}
  const el=this.mini,g=el.getContext('2d')
  if(el.width!==366){el.width=366;el.height=366}
  const n=150,scale=ex.mode==='air'?.029:ex.mode==='boat'?.179:.355
  const X=i=>(i-x)*scale+75,Z=j=>(j-z)*scale+75
  g.setTransform(366/n,0,0,366/n,0,0)
  g.clearRect(0,0,n,n);g.fillStyle='#d9dfc6';g.fillRect(0,0,n,n)
  g.drawImage(this.base,X(-2880),Z(-2560),5120*scale,5120*scale)
  if(ex.route)this.drawLine(g,ex.route.model,X,Z)
  for(const p of places){
   const dx=X(p.marker[0]),dy=Z(p.marker[2])
   if(hypot(dx-75,dy-75)<16||hypot(dx-75,dy-75)>63)continue
   g.beginPath();g.arc(dx,dy,3.35,0,TAU);g.fillStyle='#c37247';g.fill()
   g.strokeStyle='#fffae5';g.lineWidth=1.55;g.stroke()
  }
  if(ex.inFollow){
   const wash=g.createRadialGradient(75,75,7,75,75,52)
   wash.addColorStop(0,'#21635380');wash.addColorStop(1,'#21635300')
   g.fillStyle=wash;g.beginPath();g.moveTo(75,75)
   g.arc(75,75,52,angle-PI/2-.52,angle-PI/2+.52);g.fill()
  }
  drawYou(g,75,75,yaw)
 }
}

/** The in-world sign and its interactive map share the real route stops.
 * No network or raster tiles. Screen, keyboard and touch actions end at the
 * same Explorer positions, even when a user replaces a model.
 */
import {icon} from './icons.js'
import {byId} from './places.js'

const designs={
 su:{
  title:'苏堤六桥',caption:'苏堤 　/　 由南向北',button:'六桥导览图',
  rect:[-2250,-1300,3020],scale:500,location:[[-1650,153,'西里湖'],[10,226,'外西湖'],[-540,-1017,'孤山'],[-1020,1186,'花港观鱼']],
  route:'su',boat:'bridges',verbs:['沿堤漫步','船看六桥'],
  tips:['近花港观鱼','桥边望小瀛洲','眺望南北群山','过桥看御碑亭','西望曲院风荷','近岳庙和北山街']
 },
 yuhu:{
  title:'浴鹄湾',caption:'武状元坊 　/　 霁虹桥',button:'浴鹄湾导览图',
  rect:[-1149,1668,250],scale:50,location:[[-991,1808,'浴鹄湾'],[-931,1770,'东岸']],
  route:'yuhu',boat:'cove',verbs:['沿岸漫步','水上看桥'],
  ids:['wuzhuang','yuhu','court','lang','baybridge'],
  tips:['南岸入口的牌坊','柳荫下看整座霁虹桥','沿林间小径去看花窗','穿过廊架与柱列','走到桥心回望水院']
 }
}
const scenes=new Map(Object.entries({
 su:'su',renfeng:'su',stele:'su','field-dawn':'su','field-map':'su','field-record':'su','field-lotus':'su',
 yuhu:'yuhu',baybridge:'yuhu',lang:'yuhu',court:'yuhu',wuzhuang:'yuhu','field-gate':'yuhu','field-opposite':'yuhu'
}))
const create=(kind,cls,txt='')=>{
 const node=document.createElement(kind)
 node.className=cls;node.textContent=txt
 return node
}
const mapPoint=([x0,z0,side],x,z)=>[(x-x0)/side,(z-z0)/side]
const mText=m=>m>=1000?(m/1000).toFixed(1)+' 公里':Math.round(m/10)*10+' 米'
function ground(w,plan){
 const size=1240
 const canvas=create('canvas','trail-canvas')
 canvas.width=size;canvas.height=size
 canvas.setAttribute('aria-hidden','true')
 const context=canvas.getContext('2d')
 const [west,north,extent]=plan.rect
 const x=p=>(p-west)*size/extent,z=p=>(p-north)*size/extent
 context.lineJoin='round';context.lineCap='round'
 context.fillStyle='#e2e5ce'
 context.fillRect(0,0,size,size)
 for(const t of w.trees){
  const cx=x(t.x),cy=z(t.z)
  if(cx < -50 || cx>size+50 || cy < -50 || cy>size+50)continue
  context.beginPath()
  context.arc(cx,cy,Math.min(t.h*size/extent*1.6,25),0,Math.PI*2)
  context.fillStyle=extent>500?'#8da97828':'#76955238';context.fill()
 }
 function path(coords,loop){
  context.moveTo(x(coords[0]),z(coords[1]))
  for(let k=2;k<coords.length;k+=2)context.lineTo(x(coords[k]),z(coords[k+1]))
  if(loop)context.closePath()
 }
 context.fillStyle='#d2c3aa'
 for(const b of w.houses){
  context.beginPath();path(b.f,true);context.fill()
 }
 for(const pool of w.water){
  context.beginPath()
  for(const f of pool)path(f,true)
  context.fillStyle='#9cc7c0';context.strokeStyle='#6ca197';context.lineWidth=3
  context.stroke();context.fill('evenodd')
  context.save();context.clip('evenodd')
  for(const [k,alpha] of [[52,.14],[28,.15],[12,.26]]){
   context.lineWidth=k;context.strokeStyle='rgba(249,247,226,'+alpha+')';context.stroke()
  }
  context.restore()
 }
 for(const p of w.paths){
  context.beginPath();path(p.f,false)
  context.lineWidth=Math.max(2,p.w*size/extent)
  context.strokeStyle=p.type===1?'#f3ead8':'#fff9eaf0'
  context.stroke()
 }
 function trail(key,stroke,edge){
  const segs=w.routes[key]
  context.beginPath();context.moveTo(x(segs[0].x),z(segs[0].z))
  for(const e of segs)context.lineTo(x(e.bx),z(e.bz))
  context.strokeStyle='#fff9e5';context.lineWidth=edge+8;context.stroke()
  context.strokeStyle=stroke;context.lineWidth=edge;context.stroke()
 }
 if(plan.route==='su')trail('bai','#9c794c',4)
 trail(plan.route,'#ae4b32',10)
 context.font='bold 38px "Noto Serif CJK SC","Microsoft YaHei",serif'
 context.textAlign='center';context.textBaseline='middle'
 for(const [a,b,n] of plan.location){
  context.strokeStyle='#fcf6e2dd';context.lineWidth=8
  context.strokeText(n,x(a),z(b));context.fillStyle='#2d5a50'
  context.fillText(n,x(a),z(b))
 }
 context.fillStyle='#284f43'
 context.beginPath()
 for(const [u,v] of [[77,82],[102,156],[77,138],[52,156]])context.lineTo(u,v)
 context.closePath();context.fill()
 context.font='bold 33px sans-serif'
 context.fillText('N',77,53)
 const width=plan.scale*size/extent
 context.fillRect(55,1176,width,6);context.fillRect(55,1162,6,20);context.fillRect(55+width-6,1162,6,20)
 context.font='bold 32px sans-serif';context.fillText(plan.scale+' m',55+width/2,1140)
 return canvas
}
function button(prompt,cls,run,title){
 const el=create('button',cls)
 el.type='button';el.innerHTML=prompt
 el.setAttribute('aria-label',title);el.title=title
 el.addEventListener('click',run)
 return el
}
export class Reader{
 constructor(ui){
  this.ui=ui
  this.cache=new Map()
  const layer=this.layer=create('div','dimmer')
  layer.hidden=true
  layer.id='field-layer'
  layer.innerHTML='<section class="trail-card" role="dialog" aria-modal="true" aria-labelledby="trail-heading"><button class="close-button pearl" data-act="close" title="关闭" aria-label="关闭">'+icon('close',19)+'</button><div class="trail-head"><small></small><h2 id="trail-heading"></h2><p></p></div><div class="trail-plate"></div><div class="trail-itinerary"><div class="trail-links"></div><div class="trail-actions"></div></div></section>'
  document.getElementById('layers').append(layer)
  this.open=button(icon('map',17)+'<span></span><kbd>G</kbd>','pearl secondary trail-open',()=>this.show(),'打开周边导览图 (G)')
  this.open.hidden=true
  document.getElementById('extra').prepend(this.open)
  window.addEventListener('keydown',e=>{
   if(e.code!=='KeyG'||e.repeat||e.isComposing||e.metaKey||e.altKey||e.ctrlKey||ui.hide)return
   if(ui.modal==='field')ui.close()
   else if(!ui.modal&&this.area)this.show()
  })
 }
 update(){
  const {ex,game}=this.ui
  const loc=ex.currentArea()
  let near=Infinity
  let focus=null
  if(ex.mode==='walk'&&!ex.route&&!ex.deckView){
   for(const [id,entry] of game.refined.entries){
    if(!id.startsWith('field-')||!scenes.has(id))continue
    const d=Math.hypot(entry.origin.x-ex.p.x,entry.origin.z-ex.p.z)
    if(d<8&&d<near){near=d;focus=entry}
   }
  }
  const area=ex.mode==='walk'&&!ex.route&&!ex.deckView?scenes.get(focus?.id||loc.id):null
  const ready=focus?.active?.level==='near'?focus.id:''
  if(this.open.dataset.near!==ready)this.open.dataset.near=ready
  if(this.area===area)return
  this.area=area
  this.open.hidden=!area
  if(area)this.open.querySelector('span').textContent=designs[area].button
 }
 show(){
  const ui=this.ui,ex=ui.ex
  const key=this.area
  const plan=designs[key]
  if(!plan||ui.modal)return
  ui.clearKeys()
  ex.resetMove()
  const card=this.layer.querySelector('section')
  const map=card.querySelector('.trail-plate')
  const links=card.querySelector('.trail-links')
  const actions=card.querySelector('.trail-actions')
  const trip=ex.trips[plan.route]
  const points=plan.ids?plan.ids.map(id=>({...byId[id],name:byId[id].title})):trip.stops
  card.querySelector('small').textContent=plan.caption
  card.querySelector('h2').textContent=plan.title
  card.querySelector('p').textContent='步行线约 '+mText(trip.length)+'　·　'+(plan.ids?'选择一处景点前往':'选择一座桥，在桥上停留')
  if(!this.cache.has(key))this.cache.set(key,ground(ui.w,plan))
  map.replaceChildren(this.cache.get(key))
  links.replaceChildren()
  map.append(create('span','trail-copy','© OpenStreetMap contributors'))
  function choose(i){
   const s=points[i]
   if(plan.ids){ui.go(s.id);return}
   ex.startRoute(plan.route)
   ex.route.playing=false
   ex.seek(s.d)
   ui.updateStatic()
   ui.close()
  }
  const highlight=(i,on)=>{
   for(const target of card.querySelectorAll('[data-way="'+i+'"]'))target.classList.toggle('is-current',on)
  }
  points.forEach((s,i)=>{
   const order=i+1
   const to=()=>choose(i)
   const tip='前往'+s.name
   const row=button('<i>'+order+'</i><b></b><span></span>'+icon('right',16),'trail-row',to,tip)
   row.querySelector('b').textContent=s.name
   row.querySelector('span').textContent=plan.tips[i]
   const pin=button(String(order),'trail-pin',to,tip)
   const [u,v]=mapPoint(plan.rect,s.x,s.z)
   pin.style.left=u*100+'%';pin.style.top=v*100+'%'
   pin.tabIndex=-1
   pin.setAttribute('aria-hidden','true')
   for(const target of [row,pin]){
    target.dataset.way=i
    for(const name of ['focus','pointerenter'])target.addEventListener(name,()=>highlight(i,true))
    for(const name of ['blur','pointerleave'])target.addEventListener(name,()=>highlight(i,false))
   }
   map.append(pin);links.append(row)
  })
  const [u,v]=mapPoint(plan.rect,ex.p.x,ex.p.z)
  if(u>.02&&v>.02&&u<.98&&v<.98){
   const point=create('span','trail-here')
   point.style.left=u*100+'%';point.style.top=v*100+'%'
   point.title='当前所在位置'
   map.append(point)
  }
  actions.replaceChildren(...[plan.route,plan.boat].map((id,i)=>{
   const a=button(icon(i?'boat':'walk',17)+plan.verbs[i],'trail-go',()=>{ex.startRoute(id);ui.close()},plan.verbs[i])
   a.dataset.path=id
   return a
  }))
  ui.show('field')
  card.scrollTop=0
 }
}

// Paper and satellite share one north-up metre frame. Displayed marks
// never grant passage: every click is resolved against the travel graph.
import {clamp,mix,metres,denied,lines,title} from './routes.mjs'
import vector from './atlas-base.json' with {type:'json'}
import boundsInfo from './atlas-bounds.json' with {type:'json'}
import {buildings} from '../v15/site/models-geometry.js'

const {extent,satellite:satExtent}=boundsInfo
const ink='#153f39',jade='#117052',clay='#aa4127',paper='#fffcef'
const major=['黄山东大门','黄山南大门','黄山北大门','黄山西大门','光明顶','迎客松','始信峰','白亭站','十八罗汉峰站','西海大峡谷','排云亭','慈光阁站','云谷寺站','北门登山步道','北海','飞来石','温泉景区','玉屏站','白鹅岭站','半山寺','九天峰站','东门游客中心','石笋矼','玉屏楼','天海','莲花峰','天都峰','猴子观海','狮子峰','北海宾馆','白云宾馆','松谷禅林','东门交通点','林桥','南廊','白亭站前','云谷寺车场','慈光阁车场','西海饭店','天海站','团结松','丹霞峰','鳌鱼峰']
const hereLabel=name=>name.replace('东大门 · 广场','东门广场').replace(' · 站内','')
const tones={lift:'#037486',bus:'#a66422',trail:jade}
const overlap=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t
const pixels=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p
export function projection(x,z,scale,w,h){
 const screen=(a,b)=>({x:(a-x)*scale+w*.5,y:(b-z)*scale+h*.5})
 const world=(u,v)=>({x:(u-w*.5)/scale+x,z:(v-h*.5)/scale+z})
 return {x,z,scale,w,h,screen,world}
}
export function bounds(data){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(const pt of data){
   const {x,z}=pixels(pt);l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,z);b=Math.max(b,z)
 }
 return {l,r,t,b}
}
const roadData=Object.entries(vector).map(([id,[kind,path]])=>({id,kind,path,area:bounds(path)}))
for(const [id,path] of Object.entries(buildings))if(!vector[id])roadData.push({id,kind:'b',path,area:bounds(path)})
const atlas=new Image(),photo=new Image()
atlas.src='./wander.webp'
export function sheets(onLoad){
 atlas.addEventListener('load',onLoad)
 photo.addEventListener('load',onLoad)
 return ()=>{if(!photo.src)photo.src='./terrain-sentinel-map.webp'}
}

function circle(g,x,y,r,color,border=0,outer=paper){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2)
 if(border){g.strokeStyle=outer;g.lineWidth=border;g.stroke()}
 g.fillStyle=color;g.fill()
}
function box(g,l,t,w,h,r,fill,edge){
 g.beginPath();g.roundRect(l,t,w,h,r);g.fillStyle=fill;g.fill()
 if(edge){g.strokeStyle=edge;g.lineWidth=.72;g.stroke()}
}
function trace(g,proj,path,color,width,dash=[],fill=false){
 if(!path.length)return
 g.beginPath()
 for(let i=0;i<path.length;i++){
  const q=pixels(path[i]),p=proj.screen(q.x,q.z)
  if(!i)g.moveTo(p.x,p.y)
  else g.lineTo(p.x,p.y)
 }
 if(fill){g.closePath();g.fillStyle=fill;g.fill()}
 if(width){g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;g.stroke();g.setLineDash([])}
}

function surface(g,proj,aerial,small){
 const {w,h,scale}=proj
 g.fillStyle=aerial?'#28413a':'#deead0';g.fillRect(0,0,w,h)
 function paint(image,[x,z,X,Z]){
   if(!image.complete||!image.naturalWidth)return false
   const a=proj.world(0,0),b=proj.world(w,h)
   const l=clamp(a.x,x,X),r=clamp(b.x,x,X),t=clamp(a.z,z,Z),u=clamp(b.z,z,Z)
   if(r<=l||t>=u)return false
   const k=image.width/(X-x),v=image.height/(Z-z)
   const s=proj.screen(l,t)
   g.drawImage(image,(l-x)*k,(t-z)*v,(r-l)*k,(u-t)*v,s.x,s.y,(r-l)*scale,(u-t)*scale)
   return true
 }
 if(!aerial||!paint(photo,satExtent))paint(atlas,extent)
 g.fillStyle=aerial?'#103e3521':small?'#fff7e31a':scale<.1?'#fffcdf4d':'#fffde62b'
 g.fillRect(0,0,w,h)
}
function paths(g,p,data,visible){
 const {roads,trip,aerial,small,preview}=data,k=p.scale
 // Quiet unselectable context from local OSM extracts. Neither these
 // strokes nor the aerial texture are queried by route planning.
 for(const q of roadData){
   if(!overlap(q.area,visible))continue
   if(q.kind==='l'||q.kind==='r'){
     trace(g,p,q.path,aerial?'#8acee299':'#62a4b5bd',q.kind==='r'?clamp(k*6.7,.69,49):.81,[],q.kind==='l'?'#7abac7ad':false)
   }else if(k>.079&&q.kind==='h'){
     trace(g,p,q.path,aerial?'#fffbdf68':'#e2dcbcbd',clamp(k*6.67,1,42)+1)
     trace(g,p,q.path,aerial?'#fffbdf73':'#ffffefb5',clamp(k*6.67,1,42))
   }else if(k>.124&&(q.kind==='b'||q.kind==='p')){
     const parking=q.kind==='p'
     const clr=aerial?'#faf2da5e':parking?'#ccc3a584':'#b29c78af'
     trace(g,p,q.path,aerial?'#fff9ddaf':'#705f4163',parking?.63:1,[],clr)
   }
 }
 for(const e of roads){
   if(!overlap(e.area,visible))continue
   const lift=e.mode==='lift',bus=e.mode==='bus',closed=e.limited
   const width=lift?1.92:bus?clamp(k*5.7,2.31,26):clamp(k*e.width,1.5,18)
   const rim=closed?'#fff4df82':aerial?'#233d36ab':'#484d3c82'
   const color=closed?'#74586e':lift?'#225e62':bus?'#f7e4ae':'#fffef3'
   trace(g,p,e.pts,rim,width+1.96)
   trace(g,p,e.pts,color,width,closed?[2,6]:lift?[6,3]:[])
 }
 for(const e of lines)if(denied.has(e.name))trace(g,p,e.xz,'#75576c',1.71,[4,6])
 if(trip.travelled.length>1){
   trace(g,p,trip.travelled,'#fff5d7ed',small?4.05:5.53)
   trace(g,p,trip.travelled,'#d46a18',small?2.46:3.32)
   trace(g,p,trip.travelled,'#fff3c7',small?1.41:1.81,[.12,small?7:9])
 }
 const active=preview??trip.trail()
 for(const route of active){
   const path=route.path
   if(!path.length||!overlap(bounds(path),visible))continue
   const col=route.limited?'#8f563e':tones[route.mode]||jade
   trace(g,p,path,paper,small?5.3:7.45)
   trace(g,p,path,col,small?3.41:4.38,route.limited?[2,6]:route.mode==='lift'?[7,3]:route.illustration&&k>.26?[8,2.4]:[])
 }
 return active
}

function mark(g,p,heading,eye,small){
 g.save();g.translate(p.x,p.y);g.rotate(eye)
 const outer=small?43:69
 const r=g.createRadialGradient(0,0,4,0,0,outer)
 r.addColorStop(0,'#0c5348a1');r.addColorStop(1,'#0c534805')
 g.beginPath();g.moveTo(0,0);g.arc(0,0,outer,-2.196,-.944);g.closePath();g.fillStyle=r;g.fill()
 g.rotate(heading-eye)
 g.shadowColor='#45261b66';g.shadowBlur=7;g.shadowOffsetY=2
 circle(g,0,0,small?11.7:15,'#fffef5',small?2.45:3.37,'#22615499')
 g.shadowColor='transparent'
 g.scale(small?.79:1.023,small?.79:1.023)
 g.beginPath();g.moveTo(0,-10.831);g.lineTo(-7.24,6.21);g.lineTo(0,3.14);g.lineTo(7.24,6.21);g.closePath()
 g.fillStyle='#0f5847';g.fill();g.restore()
}
export function prepare(trip){
 const marks=[]
 const ordered=[...major,...[...trip.index.keys()].filter(k=>!major.includes(k))]
 for(const [rank,name] of ordered.entries()){
   const q=trip.index.get(name)
   if(!q||q.kind==='junction'||q.kind==='line')continue
   let {x,z}=q
   if(q.local&&q.target?.key){const v=trip.graph.at(q.target.key);x=v.x;z=v.z}
   const transfer=name==='九天峰站'
   const tag=transfer?'九天峰 · 过站不停':name==='东门游客中心'?'游客中心入口':title(name)
   marks.push({name,x,z,tag,rank,transfer,blocked:transfer?null:q.block,kind:q.kind})
 }
 const roads=trip.graph.edges.map(e=>({...e,area:bounds(e.pts)}))
 return {marks,roads}
}
function symbol(g,q,v,selected,small){
 const color=v.transfer?'#75673c':v.blocked?'#885842':selected?ink:v.kind==='gate'?'#ad582e':v.kind==='station'?'#06676d':ink
 const r=small?3.21:selected?6.73:v.kind==='gate'?6.09:4.89
 const w=small?1.55:2.45
 if(small){circle(g,q.x,q.y,r,color,w);return}
 const {x,y}=q
 g.save();g.lineJoin='round';g.strokeStyle=paper;g.lineWidth=w
 g.fillStyle=color;g.beginPath()
 if(v.kind==='gate'||v.kind==='station')g.roundRect(x-r,y-r,r*2,r*2,v.kind==='gate'?3:1.47)
 else if(v.kind==='peak'){g.moveTo(x,y-r-1.75);g.lineTo(x+r+1,y+r);g.lineTo(x-r-1,y+r);g.closePath()}
 else g.arc(x,y,r,0,Math.PI*2)
 g.stroke();g.fill()
 if(v.blocked){
   g.lineWidth=1.44;g.beginPath();g.moveTo(x-2.88,y-2.88);g.lineTo(x+2.88,y+2.88);g.stroke()
 }else if(v.kind==='gate'||v.kind==='station'){
   g.fillStyle=paper;g.fillRect(x-r*.37,y-r*.37,r*.74,r*.74)
 }
 g.restore()
}
const rect=(x,y,w,h,margin=0)=>({l:x-margin,r:x+w+margin,t:y-margin,b:y+h+margin})
const system='"Microsoft YaHei","PingFang SC",sans-serif'
function playerTag(g,p,name,board){
 const {w,h,busy}=board
 const label='在此  ·  '+hereLabel(name)
 g.font='bold 14px '+system
 const width=Math.min(Math.ceil(g.measureText(label).width)+28,w-22)
 const centerX=clamp(p.x,width/2+9,w-width/2-9)
 const left=centerX-width/2
 let top=p.y-63
 const test=rect(left,top,width,33,4)
 if(top<9||busy.some(b=>overlap(b,test)))top=p.y+29
 if(top+34>h)top=Math.max(6,p.y-63)
 const above=top<p.y
 const tip=clamp(p.x,left+14,left+width-14)
 const edge=top+(above?32:0)
 g.save();g.shadowColor='#4d211552';g.shadowBlur=9;g.shadowOffsetY=2
 box(g,left,top,width,33,10,clay,'#fff6db')
 g.shadowColor='transparent'
 g.fillStyle=clay;g.beginPath();g.moveTo(tip-6,edge);g.lineTo(tip+6,edge)
 g.lineTo(tip,edge+(above?7:-7));g.fill()
 g.fillStyle=paper;g.fillText(label,centerX,top+17,width-12);g.restore()
 board.playerTag=rect(left,top,width,34,4);busy.push(board.playerTag)
}
function pin(g,proj,v,board,main=false){
 const {w,h,small,busy,hits}=board,p=proj.screen(v.x,v.z)
 if(p.x<4||p.x>w-4||p.y<4||p.y>h-4)return
 if(Math.hypot(p.x-board.player.x,p.y-board.player.y)<(small?17:20)&&board.here)return
 const handle=rect(p.x-5,p.y-5,10,10,small?0:1)
 if(board.playerTag&&overlap(board.playerTag,handle))return
 if(!main&&busy.some(b=>overlap(b,handle)))return
 const font=small?11:13
 g.font=(main||v.kind==='gate'?'bold ':'600 ')+font+'px '+system
 const width=Math.ceil(g.measureText(v.tag).width)+(small?9:16),height=small?17:24.5
 const side=small?6.5:9.28,gap=small?1.5:2.18
 const tries=[[side,-height*.5],[-width-side,-height*.5],[-width*.5,-height-side],[-width*.5,side]]
 if(!small)for(const d of [18,35,57]){
   for(const t of [-1,1])for(const k of [0,1,-1]){
     tries.push([t===1?d:-d-width,-height*.5+k*(d+5)])
   }
 }
 for(const [dx,dy] of tries){
   const x=p.x+dx,y=p.y+dy
   const r=rect(x,y,width,height,gap)
   if(r.l<4||r.t<4||r.r>w-4||r.b>h-4||busy.some(b=>overlap(b,r)))continue
   const q={x:clamp(p.x,x+5,x+width-5),y:clamp(p.y,y+6,y+height-6)}
   if(Math.hypot(p.x-q.x,p.y-q.y)>17){
     let collide=false
     for(let i=1;i<6;i++){
       const pt=rect(mix(p.x,q.x,i/6),mix(p.y,q.y,i/6),2,2,2)
       if(busy.some(b=>overlap(b,pt)))collide=true
     }
     if(collide)continue
     g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y)
     g.strokeStyle='#fffcdf';g.lineWidth=2.93;g.stroke();g.strokeStyle='#355e4e';g.lineWidth=1;g.stroke()
   }
   const fill=main?ink:v.kind==='gate'?'#fff9e9fa':'#fffef3ed'
   box(g,x,y,width,height,small?4:6.54,fill,'#41553842')
   g.fillStyle=main?paper:v.blocked?'#8c5644':ink
   g.fillText(v.tag,x+width*.5,y+height*.5+.62)
   hits.push({...r,v});busy.push(r)
   symbol(g,p,v,main,small)
   hits.push({...rect(p.x-7,p.y-7,14,14),v});busy.push(handle)
   return true
 }
 if(main||(!small&&v.rank<34)){
   symbol(g,p,v,main,small)
   hits.push({...rect(p.x-7,p.y-7,14,14),v});busy.push(handle)
 }
 return false
}

// Names sit on the actual wire or centreline, away from stops. Keep
// lettering upright even on westbound and southbound runs.
function legendAlong(g,proj,data,board){
 const {trip,small,roads}=data
 for(const e of roads){
   if(e.mode!=='lift'&&e.mode!=='bus')continue
   if(small&&e!==trip.current.edge&&e.id!==trip.current.edge.id)continue
   if(!small&&e.length*proj.scale<105)continue
   const posts=small?[.19,.35,.51,.63,.79]:[.48,.595,.402,.727,.228,.821,.118]
   const label=e.mode==='bus'?e.label.replace('方向','景交'):e.label
   g.font='bold '+(small?10:12)+'px '+system
   for(const t of posts){
     const d=e.length*t,q=e.at(d),screen=proj.screen(q.x,q.z),p=e.at(d-35),k=e.at(d+35)
     const x=screen.x,y=screen.y
     let ang=Math.atan2(k.z-p.z,k.x-p.x)
     if(Math.abs(ang)>Math.PI/2)ang+=Math.PI
     const wid=g.measureText(label).width+8
     const w=Math.abs(wid*Math.cos(ang))+16,h=Math.abs(wid*Math.sin(ang))+16
     const top=rect(x-w*.5,y-h*.5,w,h)
     if(top.l<8||top.r>proj.w-8||top.t<10||top.b>proj.h-8||board.busy.some(b=>overlap(top,b)))continue
     g.save();g.translate(x,y);g.rotate(ang)
     g.lineWidth=4.46;g.lineJoin='round';g.strokeStyle='#fcf9eadd'
     g.strokeText(label,0,0)
     g.fillStyle=e.mode==='bus'?'#87522a':e.limited?'#715146':'#1b665e';g.fillText(label,0,0)
     g.restore()
     board.busy.push(top)
     const v=trip.index.get(e.label)
     if(v)board.hits.push({...top,v})
     break
   }
 }
}

// The oblique view is an overlay on live 3D, not a second map or a second
// path finder. Route vertices retain their own elevations (including cable).
export function overhead(canvas,trip,view){
 const {roads,marks}=prepare(trip)
 const g=canvas.getContext('2d')
 let board,key=''
 function draw(){
   const pose=view.aerial()
   if(key===pose.key)return
   key=pose.key
   const {w,h,scale,screen,x,z}=pose
   const ratio=clamp(devicePixelRatio,1.5,2)
   if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
     canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
   }
   g.setTransform(ratio,0,0,ratio,0,0)
   g.clearRect(0,0,w,h)
   g.lineJoin='round';g.lineCap='round';g.textAlign='center';g.textBaseline='middle'
   const radius=Math.max(w,h)/scale*1.6
   const clip={l:x-radius,t:z-radius,b:z+radius,r:x+radius}
   const route=(points,c,width,dash)=>{
     let start=false,l=null
     g.beginPath()
     for(const q of points){
       const p=screen(q.x,q.z,q.y+1.35)
       if(p.behind){start=false;continue}
       if(start&&l&&Math.abs(l.x-p.x)+Math.abs(l.y-p.y)<1.17)continue
       if(!start)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y)
       l=p;start=true
     }
     g.setLineDash([]);g.strokeStyle='#17352a81';g.lineWidth=width+1.86;g.stroke()
     g.setLineDash(dash);g.strokeStyle=c;g.lineWidth=width;g.stroke();g.setLineDash([])
   }
   for(const e of roads){
     if(!overlap(clip,e.area))continue
     const lift=e.mode==='lift',bus=e.mode==='bus'
     route(e.pts,e.limited?'#dda694':lift?'#94eff7':bus?'#f5ca83':'#fff5cf',e.limited?1.31:2.18,
       e.limited?[1,6]:lift?[7,4]:[])
   }
   for(const part of trip.trail())route(part.path,'#ffbe54',4.65,part.mode==='lift'?[7,4]:[])
   const q=trip.position(),p=screen(q.x,q.z,q.y+1.35)
   const here=!p.behind&&p.x>0&&p.x<w&&p.y>0&&p.y<h
   const busy=[rect(0,0,305,171),rect(w-281,0,305,146),rect(w/2-306,h-116,612,129)]
   board={w,h,small:false,busy,hits:[],here,player:p}
   if(here){
     busy.push(rect(p.x-20,p.y-20,40,40));playerTag(g,p,trip.here(),board)
   }
   for(const mark of marks){
     if(mark.rank>22&&scale<.127||mark.rank>42&&scale<.251)continue
     const r=screen(mark.x,mark.z)
     if(!r.behind)pin(g,pose,mark,board)
   }
   if(here)mark(g,p,q.heading-pose.bearing,0,false)
 }
 function hit(u,v){
   const q=board?.hits.find(b=>u>=b.l&&u<=b.r&&v>=b.t&&v<=b.b)
   return q?trip.index.get(q.v.name):null
 }
 return {hit,draw,reset(){board=null;key=''}}
}
function compassScale(g,p,dark){
 const {scale,w,h}=p
 const units=[5,10,20,50,100,200,500,1000,2000,5000].filter(q=>q*scale<Math.min(w*.18,112)).at(-1)||5
 const r=units*scale
 g.font='600 11px '+system
 g.strokeStyle=dark?'#244431':'#fffbe2';g.lineWidth=2.34
 const label=units>=1000?units/1000+' 公里':metres(units)
 g.strokeText(label,17+r/2,h-35)
 g.fillStyle=dark?'#ffffed':ink;g.fillText(label,17+r/2,h-35)
 g.strokeStyle=g.fillStyle;g.lineWidth=1.34;g.beginPath();g.moveTo(17,h-29);g.lineTo(17,h-24);g.lineTo(17+r,h-24);g.lineTo(17+r,h-29);g.stroke()
}
function edgeCue(g,proj,player,active,busy){
 const first=active[0]?.path
 if(!first?.length)return
 let q=null
 for(const v of first){
   const s=proj.screen(v.x,v.z)
   if(s.x<13||s.x>proj.w-13||s.y<49||s.y>proj.h-40)break
   q=s
 }
 if(!q||Math.hypot(q.x-player.x,q.y-player.y)<32)return
 if(busy.some(b=>overlap(b,rect(q.x-6,q.y-6,12,12))))return
 g.save();g.translate(q.x,q.y);g.rotate(Math.atan2(q.y-player.y,q.x-player.x))
 g.beginPath();g.moveTo(6,0);g.lineTo(-4,-4);g.lineTo(-4,4);g.closePath()
 g.strokeStyle=paper;g.lineWidth=2.3;g.stroke();g.fillStyle=ink;g.fill();g.restore()
}
export function paintAtlas(g,proj,data){
 const {w,h,scale}=proj
 const {marks,small,trip,selected,eye,aerial}=data
 const center=trip.position(),p=proj.screen(center.x,center.z)
 const here=p.x>=-1&&p.x<=w+1&&p.y>=-1&&p.y<=h+1
 const hits=[],busy=[],board={w,h,small,busy,hits,here,player:p}
 g.lineCap='round';g.lineJoin='round';g.textAlign='center';g.textBaseline='middle'
 surface(g,proj,aerial,small)
 const a=proj.world(-29,-29),b=proj.world(w+29,h+29)
 const active=paths(g,proj,data,{l:a.x,r:b.x,t:a.z,b:b.z})
 if(small){
   busy.push(rect(0,0,w,36),rect(0,h-34,w,34),rect(w-31,0,31,70))
 }else{
   busy.push(rect(w-61,h-212,62,212),rect(w-70,0,70,66),rect(0,0,222,61),rect(0,h-60,133,60))
   if(data.key)busy.push(rect(w-191,0,191,165))
   if(data.edgeRect)busy.push(data.edgeRect)
   if(w>500)busy.push(rect(w/2-161,h-58,322,59))
   compassScale(g,proj,aerial)
 }
 if(here){
   busy.push(rect(p.x-20,p.y-20,40,40))
 }
 let focused=selected||marks.find(q=>q.name===trip.goal?.name)
 if(!selected&&trip.goal?.edge&&!focused){
   const q=trip.goal.edge.at(trip.goal.d)
   focused={...q,name:'沿途选点',tag:title(trip.goal.name),kind:'trail'}
 }
 // Show the next real place to alight even when the destination is
 // another short trail beyond the station. A turning point is not a stop.
 const arrival=trip.current.edge.mode==='lift'&&!small&&!selected?trip.describe().corridor.to:null
 const atStation=arrival&&marks.find(q=>q.name===arrival)
 const pinAt=atStation&&proj.screen(atStation.x,atStation.z)
 const close=pinAt&&here&&Math.hypot(p.x-pinAt.x,p.y-pinAt.y)<23
 if(here&&!small){
   // The passenger tag may otherwise cover the very station that is
   // closest to them. Place the two together at the final few pixels.
   if(pinAt&&!close)busy.push(rect(pinAt.x-13,pinAt.y-13,26,26))
   playerTag(g,p,close?trip.here()+' · '+arrival+'下车':trip.here(),board)
   if(pinAt&&!close)busy.splice(busy.length-2,1)
 }
 if(close)board.alight=arrival
 else if(atStation){
   const stop={...atStation,tag:'下车 · '+atStation.tag}
   board.alight=pin(g,proj,stop,board,true)?arrival:null
 }
 if(focused&&focused.name!==arrival)pin(g,proj,focused,board,true)
 if(!small&&data.line){
   for(const stop of data.line.ends||[]){
     if(stop===focused?.name)continue
     const q=marks.find(m=>m.name===stop)
     if(q)pin(g,proj,q,board,true)
   }
 }
 for(const v of marks){
   if(v.name===focused?.name||v.name===arrival||data.line?.ends?.includes(v.name))continue
   if(v.rank>21&&scale<.104||v.rank>52&&scale<.19)continue
   pin(g,proj,v,board)
 }
 legendAlong(g,proj,data,board)
 if(!small&&scale<.17)regions(g,proj,board,aerial)
 if(here){
   if(small)edgeCue(g,proj,p,active,busy)
   mark(g,p,center.heading+(trip.backing?Math.PI:0),eye,small)
 }
 return board
}
export function keyMap(g,trip,proj,roads){
 const {w,h}=proj
 const p=projection(1650,205,Math.min((w-17)/14700,(h-17)/10700),w,h)
 surface(g,p,false,true)
 g.lineCap='round'
 for(const e of roads)if(!e.limited)trace(g,p,e.pts,e.mode==='bus'?'#8c5a2f':ink,.89)
 const a=proj.world(0,0),b=proj.world(proj.fullWidth,proj.fullHeight)
 const lo=p.screen(a.x,a.z),hi=p.screen(b.x,b.z)
 g.fillStyle='#fffdf254';g.fillRect(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y)
 g.lineWidth=3.23;g.strokeStyle=paper;g.strokeRect(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y)
 g.lineWidth=1.69;g.strokeStyle=clay;g.strokeRect(lo.x,lo.y,hi.x-lo.x,hi.y-lo.y)
 const current=trip.position(),spot=p.screen(current.x,current.z)
 circle(g,spot.x,spot.y,4.23,clay,2.76)
}
export {extent,satExtent}

function regions(g,p,board,aerial){
 const names=[
   [-1947,-2244,'松  谷'],[-2146,716,'西  海'],[638,-1546,'北  海'],
   [1204,2423,'玉  屏'],[4803,-70,'东  海'],[1247,4446,'温  泉'],[3326,1643,'云  谷']
 ]
 for(const [x,z,label] of names){
   const pos=p.screen(x,z)
   const fs=clamp(p.w*.027,16,25)
   g.font='bold '+fs+'px "STSong","SimSun",serif'
   const width=g.measureText(label).width
   for(const [dx,dy] of [[0,0],[0,29],[0,-29],[-56,0],[56,0],[0,54],[-51,-42],[56,-42]]){
     const at=rect(pos.x-width*.5+dx,pos.y-fs*.5+dy,width+10,fs+5,2)
     if(at.l<19||at.r>p.w-24||at.t<29||at.b>p.h-28||board.busy.some(b=>overlap(b,at)))continue
     g.fillStyle=aerial?'#fffae391':'#174a406e'
     g.fillText(label,pos.x+dx,pos.y+dy)
     board.busy.push(at);break
   }
 }
}

// Gazetteer and image crosswalk. Independent of the route graph: a tap on an
// unverified sight can never set a walking start, destination or through point.
import {poiIndex,poiData,poiStats,poiAlerts,extraPOIs,referencePOIs} from './poi-v14-data.js'
import {mapInk,photoPose} from './poi-v14-map.js'
const src=name=>window.__HH?.blob?.(name)||'./'+name
const isWorld=o=>o.geom==='point'||o.geom==='line'
const cloudItem=o=>o.geom==='axis'||o.geom==='along'
const cls=o=>o.closed?'stop':o.geom==='guide'||o.geom==='along'?'paper':o.kind==='hotel'?'inn':''
const short=o=>o.closed?poiAlerts[o.risk][0]:o.geom==='guide'?'仅图示':o.geom==='along'?'沿线待核':o.geom==='axis'?'步道':o.kind==='lift'?'线路':o.kind==='service'?'服务':o.kind==='hotel'?'住宿':o.kind==='station'?'站房':o.kind==='gate'?'入口':o.area
const zones=['东海','北海','西海','峡谷','松谷','天海','玉屏','云谷','温泉','汤口']
const regionNames={峡谷:'西海大峡谷',玉屏:'前山 · 玉屏',云谷:'后山 · 云谷',松谷:'北门 · 松谷',汤口:'汤口 · 山下'}
const keyName=s=>String(s||'').normalize('NFKC').toLowerCase().replaceAll('雲','云').replace(/[\s@·＠｜•—()]/g,'')
const alias=new Map()
for(const o of poiData)for(const a of [o.name,o.figTitle,...o.alias.split(' ')])if(a)alias.set(keyName(a),o.name)
const sheetCfg={
  figure:{name:'图 2',file:'v14-reference-map.png',w:1264,h:1263,scale:1.09,note:'你提供的对照图 · 非导航，箭头不更改行程'},
  paper:{name:'官图',file:'official-full-preview.jpg',w:1639,h:2200,scale:1.34,note:'黄山景区官方导览图 · 圆环只标图中位置'}
}
const fIcon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 4h11l3 3v13H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2 0v16M10.5 9.5H16M10.5 13.5H16"/></svg>'
const pointIcon='<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="5.7"/><circle cx="10" cy="10" r="1.4"/><path d="M10 1v4m9 5h-4m-5 9v-4M1 10h4"/></svg>'
function note(o){
 const [k,v,url]=poiAlerts[o.risk]
 return '<div class="poiAdvice '+(o.closed?'stop':'')+'">'+(o.closed?'<strong>'+k+'　</strong>':'')+v+(url?' <a href="'+url+'" target="_blank" rel="noopener noreferrer">依据 ↗</a>':'')+'</div>'
}
function row(o){
 const preview=o.figure||o.paper
 return '<div class="poiItem"><button data-poigo="'+o.name+'"><i class="'+cls(o)+'"></i><span>'+o.name+'</span><small class="'+cls(o)+'">'+short(o)+'</small></button>'+(preview?'<button data-poiref="'+o.name+'" aria-label="对照图上看'+o.name+'" title="对照图上看">'+pointIcon+'</button>':'<span class="poiNoRef"></span>')+'</div>'
}
const cap=(v,a,b)=>Math.min(b,Math.max(a,v))
function placeCrop(host,o,first,toSheet){
 // The same PNG/JPEG is panned beneath a display-only ring. No cropped copy,
 // reprojection of the guide or transformation into map coordinates is made.
 const available=['figure','paper'].filter(k=>o[k])
 if(!available.length){host.hidden=true;return}
 const state={key:available.includes(first)?first:available[0],k:1,x:0,y:0}
 host.hidden=false
 host.innerHTML='<div class="poiPhoto"><img alt="" draggable="false"><span class="poiHalo"></span><div class="poiZoom"><button data-step="minus" aria-label="缩小对照图">−</button><button data-step="reset" aria-label="回到标注位置">'+pointIcon+'</button><button data-step="plus" aria-label="放大对照图">＋</button></div></div><div class="poiPhotoCaption"><b></b><button class="poiOther"></button><button class="poiSheet">看全图 ↗</button></div><small class="poiPhotoNote"></small>'
 const box=host.querySelector('.poiPhoto'),img=box.querySelector('img'),spot=box.querySelector('.poiHalo')
 const other=host.querySelector('.poiOther'),shape=host.querySelector('.poiSheet'),title=host.querySelector('b')
 const desc=host.querySelector('.poiPhotoNote')
 const plus=host.querySelector('[data-step=plus]'),minus=host.querySelector('[data-step=minus]')
 let drag
 function paint(){
   const cfg=sheetCfg[state.key],anchor=o[state.key]
   const W=box.clientWidth,H=box.clientHeight,s=state.k*cfg.scale
   const w=cfg.w*s,h=cfg.h*s
   const x=cap(W*.49-anchor[0]*s+state.x,Math.min(0,W-w),0)
   const y=cap(H*.49-anchor[1]*s+state.y,Math.min(0,H-h),0)
   img.style.width=w+'px';img.style.height=h+'px';img.style.transform='translate('+x+'px,'+y+'px)'
   spot.style.transform='translate('+(x+anchor[0]*s)+'px,'+(y+anchor[1]*s)+'px)'
   minus.disabled=state.k<=.55;plus.disabled=state.k>=2
 }
 function update(key){
   const cfg=sheetCfg[key],target=key==='figure'?o.figTitle:o.paperTitle
   Object.assign(state,{key,k:1,x:0,y:0})
   const next=available.find(k=>k!==key)
   other.hidden=!next;other.textContent=next?'看'+sheetCfg[next].name:''
   other.onclick=()=>update(next)
   title.textContent=cfg.name+' · '+target
   desc.textContent=(key==='paper'&&o.adjacent?'相关位置，并非同一地物。':'')+cfg.note
   shape.onclick=()=>toSheet(o,key)
   img.src=src(cfg.file);img.alt=target+'在'+cfg.name+'中的位置；不是实测坐标'
   paint()
 }
 box.onpointerdown=e=>{
   if(e.target.closest('button')||e.button!==0)return
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:state.x,oy:state.y}
   box.setPointerCapture(e.pointerId)
 }
 box.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   state.x=drag.ox+e.clientX-drag.x;state.y=drag.oy+e.clientY-drag.y;paint()
 }
 box.onlostpointercapture=()=>{drag=null}
 for(const b of box.querySelectorAll('button'))b.onclick=()=>{
   state.k=b.dataset.step==='reset'?1:cap(state.k*(b===plus?1.32:1/1.32),.55,2)
   state.x=state.y=0;paint()
 }
 update(state.key)
 let watcher
 if(typeof ResizeObserver!=='undefined'){
   watcher=new ResizeObserver(()=>{if(host.isConnected)paint();else watcher.disconnect()})
   watcher.observe(box)
 }
 return ()=>watcher?.disconnect()
}
export function poiAtlas({$,V,geo,height,camera,labels,edges,lines,panel,close,locate,fly,set,home,pin,query,bias,ctrl,blocked}){
 const cloud=edges.filter(e=>e.way===1454160712).flatMap(e=>e.points.map(p=>{
   const {x,z}=geo(...p);return V(x,height(x,z)+3,z)
 }))
 const index=document.createElement('button')
 index.id='spotIndex';index.type='button';index.hidden=true
 index.innerHTML=fIcon+'<span>全山地名</span><em>›</em>'
 index.title='小景、索道、设施与图 2 的位置对照'
 $('#dawnTour').after(index)
 let firstView='figure',lastArea='',figureOnly=false,disposePhoto,trace=false
 const groupMap={'前山':'玉屏','后山':'云谷','北海':'北海','西海':'西海','东海':'东海'}
 for(const l of labels)if(l.kind==='region'){
    const zone=groupMap[l.name]
    l.e.tabIndex=0;l.e.removeAttribute('aria-hidden')
    l.e.classList.add('poiRegion')
    l.e.setAttribute('aria-label','查看'+l.name+'片区地名')
    l.e.title=l.name+' · 展开小景'
    const count=document.createElement('span')
    count.textContent='›';count.setAttribute('aria-hidden','true');l.e.append(count)
    l.e.onclick=()=>{figureOnly=false;list(zone);zoomArea(zone)}
 }
 function fit(points,minimum=780){
   if(!points.length)return
   const xs=points.map(o=>o.x),zs=points.map(o=>o.z),ys=points.map(o=>height(o.x,o.z))
   const X=Math.max(...xs),x=Math.min(...xs),Z=Math.max(...zs),z=Math.min(...zs),Y=Math.max(...ys),y=Math.min(...ys)
   const dx=X-x,dz=Z-z,dy=Y-y,W=innerWidth,H=innerHeight
   const portrait=W<=850&&W<H
   const freeW=portrait?W-50:W-Math.min(W*.49,427),freeH=portrait?Math.max(96,H*.39):Math.max(130,H-175)
   const distance=Math.max(minimum*(portrait?1.32:1),Math.hypot(dx+145,dy*.4)*H/Math.max(100,freeW)/.624,((dz+110)*.93+dy*.4)*H/freeH/.628)
   set('all','')
   fly(V((x+X)*.5,(Y+y)*.5+5,(z+Z)*.5),V(0,distance*.93,distance*.368),.9)
 }
 function zoomArea(zone){
   const members=poiData.filter(o=>o.geom==='point'&&o.area===zone)
   fit(members,1070)
 }
 const nearby=(o,members)=>{
    $('#q').value='';trace=false;lastArea=o.area;figureOnly=false
    panel(o.name+'附近　/　'+members.length+' 处',
       '<div class="poiDeck"><div class="poiActions"><button class="poiPrimary" data-poigo="'+o.name+'">看'+o.name+'</button><button data-list="'+o.area+'">'+o.area+'地名</button></div>'+
       '<p class="poiSub">地图上靠得近，不代表步道相通。点地名查看，点右侧图标核对原图。</p>'+
       '<div class="poiList">'+members.map(row).join('')+'</div></div>')
    bind();fit(members,690)
 }
 const ink=mapInk({$,V,camera,height,labels,cloud,lines,open:locate,group:nearby})
 function matched(list){
    return [...list,...extraPOIs,...referencePOIs].map(o=>{
       const data=poiIndex.get(o.name)
       if(!data)return o
       return {...o,poiAlias:data.alias,poiRegion:data.area}
    })
 }
 function caption(t){
    if(blocked(t.name))return '模拟停运'
    const o=poiIndex.get(t.name)
    if(!o)return t.closed?'暂不规划':t.region||'索道与地轨'
    if(o.closed||o.geom==='guide'||o.geom==='along'||o.geom==='axis')return o.area+' · '+short(o)
    if(o.risk==='one'||o.risk==='stairs')return poiAlerts[o.risk][0]
    return t.region||short(o)
 }
 function list(zone='',keep=false){
   $('#q').value='';trace=false;lastArea=zone
   const setOf=poiData.filter(o=>(!zone||o.area===zone)&&(!figureOnly||o.figure))
   const ordered=setOf.slice().sort((a,b)=>Number(b.name==='排云型旅')-Number(a.name==='排云型旅')||Number(!!b.figure)-Number(!!a.figure))
   const options=['',...zones].map(n=>'<option value="'+n+'"'+(zone===n?' selected':'')+'>'+(regionNames[n]||n||'全山各片区')+'</option>').join('')
   const pt=setOf.filter(o=>o.geom==='point').length,line=setOf.filter(o=>o.geom==='line'||o.geom==='axis').length
   panel('全山地名　/　'+setOf.length+' 项','<div class="poiDeck">'+
      '<div class="poiFilters"><select id="poiArea" aria-label="地名所属区域">'+options+'</select><label><input id="poiOnly" type="checkbox"'+(figureOnly?' checked':'')+'>只看图 2</label></div>'+
      '<div class="poiSummary"><b>'+pt+'</b> 地点　<b>'+line+'</b> 线路　<b>'+(setOf.length-pt-line)+'</b> 沿线或图示</div>'+
      '<p class="poiSub">点地名看位置，右侧 '+pointIcon+' 核对原图。数字代表近邻数。小圆点也能点，地名不代表开放。</p>'+
      '<div class="poiList">'+ordered.map(row).join('')+'</div></div>')
   bind()
   $('#poiOnly').onchange=e=>{figureOnly=e.currentTarget.checked;list(zone,true)}
   $('#poiArea').onchange=e=>{const v=e.currentTarget.value;list(v);if(v)zoomArea(v);else{home();list(v)}}
   if(keep)$('#poiOnly').focus({preventScroll:true})
 }
 function bind(){
   const s=$('section')
   for(const b of s.querySelectorAll('[data-poigo]'))b.onclick=()=>locate(b.dataset.poigo)
   for(const b of s.querySelectorAll('[data-list]'))b.onclick=()=>list(b.dataset.list)
   for(const b of s.querySelectorAll('[data-poiref]'))b.onclick=()=>detail(poiIndex.get(b.dataset.poiref),true)
   for(const b of s.querySelectorAll('[data-poi-navigate]'))b.onclick=()=>location.href='./trip.html'+query()+'#place='+encodeURIComponent(b.dataset.poiNavigate)
 }
 function toSheet(o,key){
   // A separate sheet keeps the original itinerary untouched, including
   // user-simulated bans. Neither paper mode is used for georeferencing.
   const k=key==='paper'?'official':'figure2'
   location.href='./trip.html'+query()+'#place='+encodeURIComponent(o.name)+'&view='+k
 }
 function detail(o,preview=false){
   disposePhoto?.();trace=cloudItem(o)
   const real=o.geom==='point',image=o.figure||o.paper,n=o.name
   const reference=preview||(!isWorld(o)&&!cloudItem(o))
   const native=o.old?.startsWith('原')
   const tag=real?o.how:o.geom==='line'?'索道 / 地轨':o.geom==='axis'?'栈道范围':o.geom==='along'?'沿线 · 单点待核':'原图位置 · 无实测坐标'
   const source=o.source?'<a href="'+o.source+'" target="_blank" rel="noopener noreferrer">'+(cloudItem(o)?'查栈道记录':'查地图记录')+' ↗</a>':''
   const eastLink=o.evidence?'<a href="'+o.evidence+'" target="_blank" rel="noopener noreferrer">查景名依据 ↗</a>':''
   const inspect=real&&!native?'<button id="poiNear" class="poiPrimary">近看位置</button><button id="poiAround">看周边</button><button id="poiPin">全山定位</button>':native?'<button class="poiPrimary" data-poigo="'+n+'">三维查看</button>':cloudItem(o)?'<button id="poiPath" class="poiPrimary">看整段云道</button><button data-poigo="十八罗汉峰站">看上站</button>':''
   const related=o.near&&!cloudItem(o)?'<button data-poigo="'+o.near+'">附近：'+o.near+'</button>':''
   const heading=o.figTitle&&o.name!==o.figTitle?'图 2：'+o.figTitle:tag
   const title='<div class="poiKicker">'+heading+'</div><h2>'+n+'</h2>'
   const figure='<div id="poiPhotoWrap"></div>'
   const cloudList=o.geom==='axis'?'<div class="poiEast">'+poiData.filter(a=>a.geom==='along').map(a=>'<button data-poigo="'+a.name+'">'+a.name+'</button>').join('')+'</div>':''
   const location=o.hint?'<p>'+o.hint+'</p>':''
   const coord=o.geom==='point'?'<span>'+o.lon.toFixed(5)+'°E　'+o.lat.toFixed(5)+'°N</span>':''
   const state=o.geom==='guide'?'无可核实的独立坐标，只在原图标出。':o.geom==='along'||o.geom==='axis'?'金色虚线标出已录云道，列出图 2 的 6 处沿线景名。不是景物的精确位置。':o.geom==='point'&&!native?'仅示地图位置，未补造实景模型或步行终点。':''
   const policy='<div class="poiActions">'+inspect+related+'<button data-list="'+o.area+'">同区地名</button></div>'
   panel(o.area+'　/　'+(o.closed?poiAlerts[o.risk][0]:reference?'图上对照':'位置参考'),
      '<div id="poiDetail" class="poiDeck" data-name="'+n+'">'+title+(reference?figure:'')+policy+
      (state?'<p class="poiSub">'+state+'</p>':'')+cloudList+location+note(o)+(!reference?figure:'')+
      (source||eastLink?'<details class="poiEvidence"><summary>位置依据</summary><p>'+o.how+'</p>'+coord+'<div>'+source+eastLink+'</div></details>':'')+
      '<button class="poiBack" data-list="'+lastArea+'">‹ 返回'+(lastArea||'全山')+'地名</button></div>')
   bind()
   if(image)disposePhoto=placeCrop($('#poiPhotoWrap'),o,firstView,toSheet)
   else $('#poiPhotoWrap').hidden=true
   if(real&&!native){
      const jump=()=>{
        set('orbit',n)
        const a=photoPose(o,height,bias())
        fly(V(...a.target),V(...a.offset),.91)
      }
      $('#poiNear').onclick=jump
      $('#poiAround').onclick=()=>{fit([o],1580);set('all',n,true)}
      $('#poiPin').onclick=()=>{set('all',n);pin()}
      if(!preview)jump()
   }
   if(cloudItem(o)){
     const flyLine=()=>fit(cloud,1510)
     $('#poiPath').onclick=flyLine
     if(!preview)flyLine()
   }
 }
 function visit(n){
   const o=poiIndex.get(n)
   if(!o||o.old.startsWith('原'))return false
   detail(o);return true
 }
 function reference(n){
   const o=poiIndex.get(n)
   if(!o?.figure&&!o?.paper)return
   const link=document.createElement('button')
   link.className='poiCheck';link.type='button';link.dataset.poiref=n
   link.innerHTML=pointIcon+'<span>'+(o.figure&&o.paper?'对照图 2 和官图':o.figure?'看图 2 的位置':'看官图的位置')+'</span><b>›</b>'
   link.onclick=()=>detail(o,true)
   const rail=$('section .sceneLinks')||$('#locate')?.parentElement
   if(rail?.parentElement===$('section'))rail.after(link)
   else $('section').append(link)
 }
 function prepare({mode,labelsOn,follow,ride,isHome}){
   const visible=mode==='all'&&!ride&&!follow&&$('aside').hidden
   if(index.hidden===visible)index.hidden=!visible
   index.classList.toggle('alone',!isHome)
   if(ride||follow||!labelsOn||mode!=='all')ink.hide()
   return index
 }
 index.onclick=()=>{figureOnly=false;list()}
 return {prepare,cardTarget:()=>!$('aside').hidden&&$('#poiDetail')?.dataset.name,onMapDot:ink.onMapDot,tracing:()=>trace,matched,caption,visit,reference,resolve:n=>poiIndex.has(n)?n:alias.get(keyName(n))||n,
   draw:x=>ink.paint({...x,ctrl,trace}),list,stats:poiStats}
}

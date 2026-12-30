import {overhead} from './paper.mjs'
import {atlasUI} from './atlas.mjs'
import {tours} from './journey.mjs'
import {clamp,gap,title,entrances,metres,travelNames,walkable} from './routes.mjs'
import {vec} from './craft.mjs'
const glyphs={
 mountain:'M3 19 11 5l4 7 2-3 5 10ZM8 11l3 2 2-2',
 map:'m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Z M9 3v16m6-14v16',
 home:'m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10',
 left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
 here:'M18 10c0 5-6 10-6 10S6 15 6 10a6 6 0 1 1 12 0m-4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 walk:'m7 20 3-4 1-5 2 4 4 2 1 4m-1-11-3 1-2-3-3 1-2 4m7-9a1.6 1.6 0 1 1-3 0 1.6 1.6 0 1 1 3 0',
 route:'M5 20c-3 0-3-5 0-5h12c5 0 5-6 0-6H7M6 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M22 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 20h12',
 locate:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0m5 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 1v4m0 14v4M1 12h4m14 0h4',
 cloud:'M16 19H7a4 4 0 0 1 0-8 6 6 0 1 1 11 1q4 .5 3 4c-.5 2-2 3-5 3M3 7h3M3 4h6',
 sky:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3v.4',
 close:'M6 6l12 12M18 6 6 18',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 fullscreen:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 orbit:'M3 12a9 6 0 1 0 18 0 9 6 0 1 0-18 0M12 3v18M3 12h18',
 auto:'M7 4v16l13-8Z',pause:'M8 5v14m8-14v14',
 return:'m10 6-6 5 6 5M4 11h10c5 0 6 2 6 7',
 next:'m4 12 15 0-6-6m6 6-6 6',ahead:'m12 20 0-16-6 6m6-6 6 6',
 lift:'m2 7 20-4M12 5v5m-7 9v-7q0-2 2-2h10q2 0 2 2v7q0 2-2 2H7q-2 0-2-2M5 17h14M12 10v7',
 hall:'m2 9 10-6 10 6M4 9h16M6 9v10M18 9v10m-7-7h2v7h-2zM3 20h18',
 layers:'m12 3 10 5-10 5L2 8Zm-9 9 9 5 9-5M3 16l9 5 9-5',
 book:'M12 6c-3-2-6-2-9-2v14c3 0 6 0 9 2 3-2 6-2 9-2V4c-3 0-6 0-9 2v14'
}
export const icon=k=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[k]+'"/></svg>'
const $=id=>document.getElementById(id)
const chip=(id,k,word,cls='')=>'<button id="'+id+'" type="button" class="icon-button '+cls+'" title="'+word+'" aria-label="'+word+'">'+icon(k)+'</button>'
const toggle=(id,name)=>'<button type="button" data-tab="'+id+'">'+name+'</button>'
const escape=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const text=(id,s)=>{const n=$(id);if(n.textContent!==s)n.textContent=s}
const change=(id,s)=>{const n=$(id);if(n.saved!==s){n.innerHTML=s;n.saved=s}}
const act=(id,fn)=>$(id).onclick=fn
const locate=(k,p)=>{k.style.left=p.x+'px';k.style.top=p.y+'px'}
const intro={
 '白亭站':'东海索道下站','石笋矼':'轩辕云道的西端','迎客松':'玉屏楼旁的标志松','光明顶':'气象站与山巅云海',
 '西海大峡谷':'只看峰林，不进封闭步道','东门游客中心':'前庭石阶 · 乘索道前步行','十八罗汉峰站':'东海索道上站 · 轩辕云道入口',
 '丹霞峰':'晨光与西海群峰','排云亭':'登高看西海','始信峰':'山脊与奇松','猴子观海':'北海狮子峰附近','北海':'后山步道汇合处'
}
const picks=['白亭站','十八罗汉峰站','石笋矼','迎客松','光明顶','始信峰','排云亭','飞来石','猴子观海','西海大峡谷']
export function controls(trip,camera,view,memory){
 const hud=$('hud'),canvas=$('mountain')
 hud.innerHTML=`
   <canvas id="overland" hidden></canvas>
   <header class="signet"><div class="title">黄山漫游<em>皖</em></div>
    <button class="position" id="position" title="地图上看我的位置">${icon('here')}<b id="here"></b>${icon('down')}<span id="altitude"></span></button>
    <div class="returns"><a class="pearl suite" href="../" aria-label="返回山水之间">${icon('left')}山水之间</a>
      <button class="pearl" id="previousStop" hidden>${icon('return')}上一处</button></div>
   </header>
   <nav class="topbar" aria-label="游览工具">
    <div class="group">
     <label class="sky-button">${icon('sky')}<select id="sky" aria-label="天气"><option value="day">晴昼</option><option value="dawn">日出</option><option value="dusk">夕照</option><option value="winter">雾凇</option></select>${icon('down')}</label>
     ${chip('full','fullscreen','全屏','chip')}${chip('ask','help','操作帮助 H','chip')}
    </div>
    <div class="group"><button class="pearl ink" id="look">${icon('cloud')}远眺 <kbd>V</kbd></button>
    <button class="pearl" id="air">${icon('orbit')}俯看 <kbd>O</kbd></button></div>
    <div class="group"><button class="pearl" id="journeys">${icon('route')}游线 <kbd>R</kbd></button></div>
   </nav>
   <div id="insetBox"><canvas id="inset"></canvas>
    <button id="mapOpener" aria-label="全山地图 M"><span class="glassHead"><strong>${icon('map')} 全山地图</strong><kbd>M</kbd></span>
       <span id="smallName"></span></button><span class="north">北</span>
   </div>
   <div class="keytips"><kbd>W A S D</kbd><b>移动</b><kbd>拖动</kbd><b>环顾</b><kbd>滚轮</kbd><b>缩放</b><kbd>空格</kbd><b>自动走</b></div>
   ${view.flat?'<a id="three" class="pearl" href="./">三维游览</a>':''}
   <div id="you"><b>你</b><i></i></div>
   <button id="turnCue"></button>
   <aside id="conflict" role="note" hidden>西海饭店北楼 · 步道与楼廓重合，剖视示意<br>现场通道未核实，请勿穿楼。</aside>
   <div id="goBox">
     <button id="frontView" hidden class="pearl">${icon('cloud')}<span>赏景</span></button>
     <div class="panel" id="fork" hidden></div>
     <section class="way panel" id="way">
       <div class="way-meter"><i class="sep"></i><strong id="method"></strong><button id="pace" title="自动游览速度">1×</button></div>
       <div class="way-head"><strong id="aim"></strong><span id="remain"></span></div>
       <div class="way-track"><i id="progress"></i></div>
       <div class="way-sub" id="wayNote"></div>
       <div class="way-foot">
         <button id="flip" class="line-button">${icon('return')}折返</button>
         <button id="routeMap" class="line-button">${icon('map')}路线</button>
         <button id="travel" class="action go"></button>
       </div>
     </section>
   </div>
   <div id="zoomStrip" class="panel">${chip('plus','plus','拉近')}${chip('minus','minus','拉远')}${chip('reset','locate','回正 0')}</div>
   <section class="panel" id="vistaDock" hidden>
    ${chip('prevView','left','上一个视角')}<select id="gallery" aria-label="取景点"></select>${chip('nextView','right','下一个视角')}
    <button class="line-button" id="backToMe" hidden>找回我</button><button class="line-button" id="all3d" hidden>全山</button><button class="line-button" id="map3d" hidden>选地点</button>
    <small>远眺 · 人留在原处</small><button id="backView" class="action">回到原处</button>
   </section>`
 document.body.insertAdjacentHTML('beforeend',`
 <dialog id="atlas" aria-label="全山地图">
   <section class="atlas-panel">
    <div class="heading"><h2>全山地图</h2><button class="dial" id="gateTab">${icon('mountain')}换出发门</button></div>
    <button id="findHere" class="where">${icon('here')}<div><small>你在这里</small><strong id="placeNow"></strong></div><span class="locate">看附近</span></button>
    <button id="liveRoute" type="button"><span id="stageNames"></span><span id="legNow"></span><i><b id="legFill"></b></i></button>
    <div class="seg" id="tabs">${toggle('places','找地点')}${toggle('routes','游览路线')}${toggle('gates','入口')}</div>
    <label class="search" id="searchBox">${icon('search')}<input id="query" type="search" maxlength="42" autocomplete="off" placeholder="搜索景点、索道或车站" aria-label="搜索黄山地点"><span id="total"></span></label>
    <div id="pins"></div>
    <div id="choice" hidden></div>
    <div id="mapFooter">路线与站内通行示意 · 非现场导航 · <a href="./sources.html" target="_blank" rel="noopener">资料与许可</a></div>
   </section>
   <section class="mapFace"><canvas id="paper" aria-label="黄山地形，绿箭头表示你的位置，滚轮缩放，拖动移动地图" tabindex="0"></canvas>
   <div class="chartTools"><span class="north">北</span><button class="pearl" id="layer">${icon('layers')}<span>影像</span></button><button class="pearl" id="outline">全山</button><button class="pearl" id="localMap">附近</button><button class="pearl" id="lookRoute">看全程</button></div>
   <button class="pearl" id="nextEdge" hidden>${icon('ahead')}<span></span></button><span id="pinPulse" hidden></span><button class="context-map" id="contextMap" title="返回全山" hidden><canvas></canvas><span>全山</span></button><button class="pearl" id="locator" hidden>${icon('ahead')}找回我</button>
   <div class="chartScale panel">${chip('homeMap','locate','找回我')}${chip('upScale','plus','放大')}${chip('downScale','minus','缩小')}${chip('resetMap','fullscreen','查看全山')}</div>
   <div class="chartLegend"><i></i>步行<i class="wire"></i>索道<i class="car"></i>景交车<i class="inkLine"></i>来路<i class="faint"></i>受限</div>
   </section>${chip('exitAtlas','close','关闭地图','dialog-close')}
 </dialog>
 <dialog id="help" class="help" aria-label="操作帮助">
   ${chip('exitHelp','close','关闭帮助','dialog-close')}<h2>山间漫游</h2>
   <dl class="helpCard">
     <dt>沿路走</dt><dd>W / S 前进和后退，A / D 在路面左右移动。按住 Shift 快走，拖动看四周，滚轮拉近。按 0 回正。</dd>
     <dt>坐车与索道</dt><dd>沿路线走到站台后，可以接着乘车。空格自动游览或暂停，用方向键可接管。点倍率调速。车站与弯道会减速，高倍率会限制车速。</dd>
     <dt>找到自己</dt><dd>M 开关地图，绿箭头是你，橙线是来路，紫灰虚线是受限段。点「附近」找回自己，点「看全程」找路线和终点。</dd>
     <dt>看风景</dt><dd>R 选游线，V 远眺，O 俯看。俯看时拖动平移，按住 Shift 拖动旋转。U 收起界面，Esc 返回。</dd>
   </dl>
   <h3>画面质量</h3><div class="seg" id="quality"><button data-level="low">流畅</button><button data-level="auto" aria-pressed="true">自动</button><button data-level="high">清晰</button></div>
   <p>黄山地形、线路及建筑依据公开资料。站内、东门前场人行线、换乘和动态景物为游戏示意，时间已压缩。开放情况以现场为准。</p>
   <a href="./sources.html" target="_blank" rel="noopener">地理依据与许可</a>
 </dialog>`)
 const atlas=$('atlas'),help=$('help'),chart=atlasUI(trip),paper=chart.mount($('paper'),place)
 if(view.flat){
   $('three').onclick=()=>{memory.store();$('three').href='./'+location.hash}
   help.querySelector('h2').textContent='平面游览'
   help.querySelector('h3').hidden=true
   $('quality').hidden=true
 }
 const over=overhead($('overland'),trip,view)
 const keys=new Set()
 let mode='places',candidate=null,since=Infinity,activeView=false,drag=null,noticeTimer
 let currentFork,viewDirty=true
 const at=()=>trip.position()
 function toast(message){
   const n=$('notice');n.textContent=message;n.hidden=false;clearTimeout(noticeTimer)
   noticeTimer=setTimeout(()=>n.hidden=true,3000)
 }
 function release(){
   keys.clear();drag=null
 }
 const quiet=state=>hud.classList.toggle('quiet',state??!hud.classList.contains('quiet'))
 const busy=()=>atlas.open||help.open||activeView
 function hold(){
   memory.store();release();trip.freeze(true);quiet(false)
   $('notice').hidden=true
 }
 function back(){
   if(busy())return
   trip.freeze(false);release()
   canvas.focus({preventScroll:true})
 }
 atlas.addEventListener('close',back);help.addEventListener('close',back)
 for(const dialog of [atlas,help])dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return
   const b=dialog.getBoundingClientRect()
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
 })
 function row(q,label,note,pic,tint='',match=false){
   const b=document.createElement('button')
   b.type='button';b.className='mapRow'
   b.dataset.name=q.name;b.classList.toggle('active',match)
   b.innerHTML='<i class="'+tint+'">'+icon(pic)+'</i><span><b>'+escape(label)+'</b><small>'+escape(note)+'</small></span>'+icon('right')
   return b
 }
 // There is one result button per indexed place. Filtering and proximity
 // ordering only move existing entries; the search input keeps a separate
 // undo history for each visit to the map.
 const placeRows=new WeakMap()
 function drawList(){
   const list=$('pins')
   const parts=document.createDocumentFragment()
   const category=label=>{const h=document.createElement('h3');h.textContent=label;parts.append(h)}
   if(mode==='places'){
     const s=$('query').value.trim().toLowerCase()
     const options=[...trip.index.values()].filter(q=>!s||[q.name,...q.aliases||[],q.region].join(' ').toLowerCase().includes(s))
     const rank=q=>q.name===s?-1:picks.includes(q.name)?picks.indexOf(q.name):q.target?Math.floor(32+gap(at(),q)/50):400
     options.sort((a,b)=>rank(a)-rank(b))
     text('total',options.length+' 处')
     if(!options.length)category('没有找到，试试“光明顶”或“索道”')
     else category(s?'搜索结果':'推荐游览')
     for(let i=0;i<options.length;i++){
       const q=options[i]
       if(i===picks.length&&!s)category('附近与其他地点')
       let b=placeRows.get(q)
       if(b){
         b.classList.toggle('active',q===candidate)
         parts.append(b);continue
       }
       const pict=q.kind==='line'||q.kind==='station'?'lift':q.kind==='hotel'||q.kind==='gate'?'hall':q.kind==='peak'||q.kind==='sight'?'mountain':'here'
       const note=q.block||intro[q.name]||(q.kind==='line'?'沿路前往'+q.destination:'')||[q.region,q.target?'可沿路前往':'只看位置'].filter(Boolean).join(' · ')
       b=row(q,title(q.name),note,pict,q.block?'muted':q.kind==='station'?'amber':'')
       b.onclick=()=>place(q);placeRows.set(q,b);parts.append(b)
     }
   }else if(mode==='routes'){
     category('从你所在的位置出发')
     for(const t of tours){
       const sequence=trip.plan(t.end)
       const via=sequence?.steps.filter(s=>s.edge.mode==='lift'||s.edge.mode==='bus').map(s=>s.edge.mode==='lift'?s.edge.label:title(s.to))||[]
       const summary=via.length?via.slice(0,2).concat(t.end).join(' · '):'步行至'+t.end+' · '+metres(sequence?.length||0)
       const b=row(t,t.name,summary,'route','')
       b.onclick=()=>place(trip.index.get(t.end),t)
       parts.append(b)
     }
   }else{
     category('选择入口后，可另开一段游览')
     for(const [k,v] of Object.entries(entrances)){
       const b=row(v,v.name,v.caption,'hall',v.closed?'muted':'amber')
       b.onclick=()=>place(trip.index.get('黄山'+v.name),null,k)
       parts.append(b)
     }
   }
   list.replaceChildren(parts);list.scrollTop=0
 }
 function onMap(){
   const meta=trip.describe(),{edge,d,sign}=trip.current
   const atStart=trip.distance<.5&&edge.id==='court'&&d<.55
   const origin=meta.corridor?.from||meta.from,target=meta.corridor?.to||meta.via
   const from=vicinity(origin)
   const to=vicinity(target)
   const stage=trip.branch?'在此选路':trip.arrived?'已到达':atStart?'东门广场':edge.mode==='lift'?'乘索道':edge.mode==='bus'?'乘景交':'步行'
   const point=atStart?'游客中心入口':to
   const note=atStart?'上台阶后向左，沿南廊去白亭站':
     trip.arrived?(meta.next?'可继续前往'+meta.next:'在地图上选下一站'):
     trip.branch?'选定方向后再继续':
     edge.mode==='lift'&&meta.via.includes('转角')?'前方九天峰只经过，不上下客':
     '距'+meta.via+' '+metres(meta.near)+(trip.goal&&meta.via!==meta.target?' · 全程余 '+metres(meta.dist):'')
   text('stageNames',atStart?stage+' → '+point:stage+'  ·  '+from+' → '+to)
   const exit=!trip.arrived&&exitDirection()
   if(exit)text('stageNames','步行出站  →  '+exit)
   text('legNow',exit?'沿出站指示走到步道入口':note)
   $('legFill').style.transform='scaleX('+clamp(trip.goal?meta.ratio:sign>0?d/edge.length:1-d/edge.length)+')'
   $('liveRoute').hidden=!!candidate||mode!=='places'
 }
 function exitDirection(){
   const {edge}=trip.current
   if(edge.mode!=='platform')return ''
   if(trip.direction!==1){
     const stop=edge.stop
     if(stop?.high===false&&stop.edge.mode==='lift')
       return ({east:'东门游客中心',yuping:'慈光阁车场',yungu:'云谷寺车场'})[stop.edge.id]||''
     return ''
   }
   const lift=edge.stop?.high&&edge.stop.edge.mode==='lift'?edge.stop.edge:
     edge.id.endsWith('-exit')?trip.graph.byId.get(edge.id.slice(0,-5)):null
   if(!lift)return ''
   const walk=trip.queue.find(q=>q.edge.mode==='trail')
   if(walk?.edge.label)return walk.edge.label
   return lift.id==='east'?'轩辕云道':lift.id==='yuping'?'玉屏楼方向':'白鹅岭步道'
 }
 const vicinity=n=>title(n).replace('东大门 · 广场','东门广场')
 const closeChoice=()=>{candidate=null;$('choice').hidden=true;paper.open();highlight(null);onMap()}
 function highlight(q){
   for(const b of $('pins').querySelectorAll('button'))b.classList.toggle('active',!!q&&b.dataset.name===q.name)
 }
 function tabs(tab){
   mode=tab
   for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.tab===mode))
   const input=$('query')
   if(input.value||input.dataset.used){
     const next=input.cloneNode()
     next.value='';delete next.dataset.used
     input.replaceWith(next)
   }
   $('searchBox').hidden=mode!=='places'
   closeChoice();drawList()
 }
 function place(q,tour=null,which=null){
   if(!q)return
   candidate=q
   highlight(tour||q);onMap()
   const plan=trip.plan(q.target),chosen=$('choice')
   paper.show(q,which?null:plan)
   chosen.hidden=false
   const summary=plan?.steps.map(s=>travelNames[s.edge.mode]).filter((k,i,a)=>k!==a[i-1])
   const label=which?entrances[which].name:tour?.name||title(q.tag||q.name)
   const disabled=which?entrances[which].closed:!plan||!plan.steps.length
   const canStart=!which&&!tour&&q.target&&trip.canStart(q.name)&&plan?.length>2.5
   const targetName=title(q.destination||q.name)
   let note=which?(disabled?'此门处于限制范围，仅可查看位置。':'另开一段游览，离开当前行程。'+entrances[which].caption):
      !plan?q.block||'附近没有可确认的步行连接，仅在地图定位。':
      !plan.steps.length?'你已在这里。':
      (tour||q.destination?'前往'+targetName+' · ':'')+metres(plan.length)+' · '+summary.filter((z,j,a)=>j<3||j===a.length-1).join(' → ')+
      (q.name==='黄山东大门'?'。前往游客中心前庭。':q.target.gap>3&&!q.local?'。停在附近步道，距标记约 '+metres(q.target.gap)+'。':'')
   if(q.line?.kind==='lift'&&plan){
     const [a,b]=q.line.ends
     const leg=plan.steps.find(s=>s.edge.id===q.line.id)
     note=leg?(leg.sign>0?a+'乘坐 → '+b+'下车':b+'乘坐 → '+a+'下车')+
           (q.line.id==='east'?'。九天峰不停靠。':'。')+'全程约 '+metres(plan.length):
         (plan.steps.length?'前往'+b+'，全程约 '+metres(plan.length)+'。':'已在'+b+'。')+'从这里无需搭乘该索道。'
   }else if(plan&&!which&&plan.steps.length>0){
     const transit=plan.steps.filter(s=>['lift','bus'].includes(s.edge.mode))
     if(transit.length){
       const seq=transit.map(s=>s.edge.mode==='bus'?title(s.to):s.edge.label)
       note='至'+targetName+' · '+metres(plan.length)+'。途经'+seq.slice(0,5).join('、')+'。'
     }
   }
   const index=view.index?.(q.name)
   chosen.innerHTML='<b>'+escape(label)+'</b>'+chip('closeChoice','close','取消选择','dialog-close')+'<p>'+escape(note)+'</p><div>'+
     (!which&&index>=0?'<button id="seeSpot" class="line-button">远眺</button>':'')+
     (canStart?'<button class="line-button" id="beginHere" title="重新起步，左上角可回到原位置">设为起点</button>':'')+
     (disabled?'':'<button class="action" id="depart">'+(which?'从这里重新出发':'沿路前往')+icon('next')+'</button>')+'</div>'
   act('closeChoice',closeChoice)
   if($('seeSpot'))act('seeSpot',()=>{atlas.close();showView(index)})
   if(canStart)act('beginHere',()=>{
     if(memory.restart(q.name)){
       atlas.close();toast('新起点 · '+title(q.name)+'，点左上角「上一处」可返回')
     }else chosen.querySelector('p').textContent='这里只能查看位置，请选择附近开放的步道。'
   })
   if(!disabled)act('depart',()=>{
     atlas.close()
     if(which){memory.restart(which,true);toast('已从'+entrances[which].name+'重新出发')}
     else {trip.go(q.target,true);view.reset(false);if(tour)trip.trip=tour.name}
     since=performance.now();hud.classList.remove('started')
   })
 }
 function map(tab='places',near=false){
   if(atlas.open){atlas.close();return}
   if(activeView||help.open)return
   hold();text('placeNow',trip.here()+' · '+Math.round(at().y)+' 米')
   atlas.showModal();tabs(tab)
   if(near)paper.focus()
   $('exitAtlas').focus({preventScroll:true})
 }
 for(const btn of $('tabs').children)btn.onclick=()=>tabs(btn.dataset.tab)
 $('searchBox').oninput=e=>{
   e.target.dataset.used='1'
   if(candidate)closeChoice()
   drawList()
 }
 $('searchBox').onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('pins').querySelector('.mapRow')?.click()}
 }
 act('gateTab',()=>tabs('gates'))
 act('previousStop',()=>memory.back())
 act('position',()=>map('places',true))
 act('mapOpener',()=>map())
 act('journeys',()=>map('routes'))
 act('exitAtlas',()=>atlas.close())
 act('findHere',()=>paper.focus())
 act('homeMap',()=>paper.focus())
 act('liveRoute',()=>paper.whole());act('lookRoute',()=>paper.whole())
 act('localMap',()=>paper.focus());act('outline',paper.overview);act('resetMap',paper.overview)
 act('upScale',()=>paper.zoom(1.7));act('downScale',()=>paper.zoom(.57))
 act('layer',()=>{$('layer').lastElementChild.textContent=paper.layer()?'地形':'影像'})
 function ask(){
   if(help.open){help.close();return}
   if(atlas.open||activeView)return
   hold();help.showModal()
 }
 act('ask',ask);act('exitHelp',()=>help.close())
 act('routeMap',()=>{
    map()
    if(trip.goal?.edge){
      const {edge,d,name}=trip.goal,at=edge.at(d)
      const pin=trip.index.get(name)
      if(pin?.target?.edge===edge&&Math.abs(pin.target.d-d)<.01)place(pin)
      else place({name:'沿途选点',tag:name,x:at.x,z:at.z,kind:'trail',target:{edge,d,name}})
    }else if(trip.goal)place(trip.index.get(trip.goal.name))
    else paper.whole()
 })
 act('pace',()=>{
   const steps=[1,2,4,8,16]
   trip.setPace(steps[(steps.indexOf(trip.pace)+1)%steps.length])
   text('pace',trip.pace+'×')
 })
 act('full',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()}
    catch{toast('浏览器没有允许全屏，请按 F11。')}
 })
 for(const b of $('quality').children)b.onclick=()=>{
   view.quality(b.dataset.level)
   for(const other of $('quality').children)other.setAttribute('aria-pressed',String(other===b))
 }
 $('sky').onchange=()=>{view.sky($('sky').value);$('sky').blur()}
 const flip=()=>{trip.reverse();view.reset(false)}
 act('flip',flip)
 function play(){
   if(trip.branch)return
   if(trip.auto)trip.pause()
   else if(trip.arrived&&trip.describe().next)trip.go(trip.describe().next,true)
   else trip.resume()
 }
 act('travel',play);act('turnCue',play)
 function overview(){
   memory.store()
   activeView=view.overview()
   if(activeView)hold();else back()
   updateCameraPanels()
 }
 function showView(index=0){
   memory.store()
   activeView=view.panorama(index)
   if(activeView)hold();else back()
   updateCameraPanels()
 }
 function cycle(i){
   view.cycle(i);updateCameraPanels()
 }
 function updateCameraPanels(){
   const on=!!view.mode
   $('goBox').hidden=on
   $('you').hidden=$('turnCue').hidden=on
   $('vistaDock').hidden=!on
   for(const id of ['overland','backToMe','all3d','map3d'])$(id).hidden=!view.over
   over.reset()
   $('gallery').hidden=!!view.over
   $('prevView').hidden=$('nextView').hidden=!!view.over
   $('vistaDock').querySelector('small').textContent=view.over?'拖动平移 · 按住 Shift 拖动旋转':'远眺 · 人留在原处'
   if(view.mode==='vista')$('gallery').selectedIndex=view.chosen
   $('sky').value=view.weather
   $('journeys').hidden=on;$('ask').hidden=on
   $('air').hidden=on&&!view.over;$('look').hidden=!!view.over
   $('insetBox').hidden=on
   $('position').disabled=on
   if(!on)quiet(false)
 }
 for(const name of view.names)$('gallery').add(new Option(name,name))
 $('gallery').onchange=()=>{view.cycle($('gallery').selectedIndex-view.chosen);$('gallery').blur();updateCameraPanels()}
 act('frontView',()=>{const i=view.index(trip.goal?.name||trip.near());if(i>=0)showView(i)})
 const leave=()=>{view.leave();activeView=false;back();updateCameraPanels()}
 act('backToMe',()=>view.reset());act('all3d',()=>view.all());act('map3d',()=>{leave();map()})
 act('backView',leave);act('look',()=>view.mode?leave():showView());act('air',()=>view.mode?leave():overview())
 act('plus',()=>view.zoom(-1));act('minus',()=>view.zoom(1));act('reset',()=>view.reset())
 const action={
   KeyM:()=>map(),KeyH:ask,Slash:ask,KeyO:overview,KeyV:()=>showView(),KeyR:()=>map('routes'),Digit0:()=>view.reset(),
   Space:play,KeyU:()=>quiet(),Minus:()=>view.zoom(1),Equal:()=>view.zoom(-1)
 }
 addEventListener('keydown',e=>{
   if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return
   const k=e.code
   if(view.flat&&(k==='KeyV'||k==='KeyO'))return
   if(atlas.open||help.open){
     if(e.target.closest('input')&&k!=='Escape')return
     if(k==='Escape'||k==='KeyM'&&atlas.open||k==='KeyH'&&help.open){
       e.preventDefault()
       if(!e.repeat)(atlas.open?atlas:help).close()
     }
     return
   }
   if(e.target.closest('input,textarea,select,[contenteditable]'))return
   if(k==='Space'&&e.target.closest('button,a'))return
   if(activeView){
     if(e.repeat)return
     if(k==='KeyU')quiet()
     if(view.over&&k==='KeyM'){leave();map();e.preventDefault();return}
     if(k==='Escape'||k==='KeyV'||k==='KeyO')leave()
     if(k==='Digit0')view.reset()
     if(k==='ArrowRight'||k==='ArrowLeft')cycle(k==='ArrowRight'?1:-1)
     e.preventDefault();return
   }
   if(k==='Escape'){
     if(hud.classList.contains('quiet'))quiet(false)
     else if(trip.branch)flip()
     else if(trip.auto)trip.pause()
     else if(trip.goal)trip.stop()
     e.preventDefault();return
   }
   if(trip.branch&&/^Digit[1-9]$/.test(k)){
      if(!e.repeat)trip.choose(+k.slice(-1)-1,true)
      e.preventDefault();return
   }
   if(action[k]){if(!e.repeat)action[k]();e.preventDefault();return}
   if(/^(?:Key[WASD]|Arrow\w+|ShiftLeft|ShiftRight)$/.test(k)){
     e.preventDefault()
     if(!e.repeat)keys.add(k)
   }
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',release)
 document.addEventListener('visibilitychange',release)
 document.addEventListener('click',e=>{
   if(e.detail&&e.target.closest('button')&&!e.target.closest('dialog'))e.target.closest('button').blur()
 })
 canvas.onpointerdown=e=>{
   if(e.button!==0||busy()&&!activeView)return
   canvas.focus({preventScroll:true})
   canvas.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
 }
 canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(x,y)<3)return
   drag.moved=true;drag.x=e.clientX;drag.y=e.clientY
   if(view.over&&!e.shiftKey)view.pan(x,y)
   else view.drag(x,y)
 }
 canvas.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return
   if(!drag.moved&&hud.classList.contains('quiet'))quiet(false)
   else if(!drag.moved&&!view.mode)view.tap(e.clientX,e.clientY)
   else if(!drag.moved&&view.over){
     const q=over.hit(e.clientX,e.clientY)
     if(q){leave();map();place(q)}
   }
   drag=null
 }
 canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null
 canvas.onwheel=e=>{e.preventDefault();view.zoom(clamp(e.deltaY*(e.deltaMode===1?16:1)/112,-3,3))}
 function movement(){
   const down=(k,arrow)=>Number(keys.has('Key'+k)||keys.has('Arrow'+arrow))
   return [down('W','Up')-down('S','Down'),down('D','Right')-down('A','Left'),keys.has('ShiftLeft')||keys.has('ShiftRight')]
 }
 function forkOptions(){
   if(currentFork===trip.branch)return
   currentFork=trip.branch
   const panel=$('fork');panel.hidden=!currentFork
   panel.replaceChildren()
   if(!currentFork)return
   const titleEl=document.createElement('strong')
   titleEl.textContent='前方岔口，选一条路';panel.append(titleEl)
   for(const [i,q] of currentFork.exits.entries()){
     const b=document.createElement('button')
     b.innerHTML='<kbd>'+(i+1)+'</kbd>'+escape(q.tip||title(q.to))+'<small>'+metres(q.distance||q.edge.length)+'</small>'+icon('right')
     b.onclick=()=>trip.choose(i);panel.append(b)
   }
 }
 const screen=vec()
 function marker(p,dy){
   screen.set(p.x,p.y+dy,p.z).project(camera)
   return {x:(1+screen.x)*.5*innerWidth,y:(1-screen.y)*.5*innerHeight,z:screen.z}
 }
 let tick=-1
 function travelBar(){
    const {edge,d}=trip.current,meta=trip.describe(),sign=trip.direction
    text('here',meta.name);text('altitude','海拔约 '+Math.round(at().y)+' m')
    text('smallName',meta.name)
    text('method',trip.trip||((edge.mode==='lift'||edge.mode==='bus')?edge.label+' · '+travelNames[edge.mode]:travelNames[edge.mode]+' · '+(edge.illustration?'线路示意':'黄山风景区')))
    const frameName=trip.goal?.name||trip.near()
    const canView=trip.arrived&&view.index(frameName)>=0
    $('frontView').hidden=!canView
    if(canView&&$('frontView').lastElementChild.textContent!=='赏景 · '+frameName)
      $('frontView').lastElementChild.textContent='赏景 · '+frameName
    text('aim',trip.branch?'选择方向':trip.arrived?'已到 '+trip.arrived:meta.target)
    text('pace',trip.pace+'×')
    text('remain',trip.branch?'':trip.arrived?'':'余 '+metres(meta.dist))
    $('progress').style.transform='scaleX('+clamp(trip.goal?meta.ratio:(sign===1?d:edge.length-d)/edge.length)+')'
    const next=meta.next
    let note=trip.arrived?(next?'下一站 · '+title(next):'可折返，或打开地图选择下一处'):('下一处 · '+meta.via+'　'+metres(meta.near))
    if(trip.branch)note='已在岔口停下，请选方向或折返。'
    if(meta.closed)note='前方受限，请沿原路返回。'
    else if(meta.dead)note='这里是本段尽头，可原路返回。'
    if(!trip.branch&&!trip.arrived&&meta.target===meta.via){
      note=edge.mode==='lift'?'沿索道行进 · 可随时暂停环顾':
        edge.mode==='bus'?'景交车 · 途中可以暂停环顾':
        edge.stop?'车门打开后沿指引乘降':'沿当前步道前行'
    }
    if(!trip.branch&&!trip.arrived&&edge.mode==='lift'){
       note=meta.via.includes('转角')?'九天峰只经过 · 在'+meta.corridor.to+'下车':'在'+meta.corridor.to+'下车 · '+metres(sign>0?edge.length-d:d)
       text('method',(trip.auto||trip.velocity?'乘索道':'乘坐已暂停')+' · '+meta.corridor.from+'出发')
    }else if(!trip.branch&&!trip.arrived&&edge.mode==='bus'){
       note=(sign>0?edge.b:edge.a)==='温泉岔口'?(trip.goal?.key==='温泉岔口'||!trip.queue[1]?'温泉岔口选方向 · 不用下车':'经温泉岔口 · 不用下车'):'在'+meta.to+'下车 · '+metres(sign>0?edge.length-d:d)
       text('method',(trip.auto||trip.velocity?'景交车':'乘车已暂停')+' · 从'+meta.from+'出发')
    }else if(!trip.arrived&&edge.id==='court'&&sign>0)note='上台阶后向左 · 沿南廊去白亭站'
    else if(!trip.arrived&&edge.id==='arcade'&&sign>0)note='沿廊直行 · 在南廊转入连廊'
    const exit=!trip.arrived&&exitDirection()
    if(exit){
      text('method','步行出站 · '+meta.name.replace(' · 出站',''))
      note='沿出站指示前往'+exit
      if(!trip.goal)text('aim',exit)
    }
    if(trip.backing)text('method','正在后退 · '+meta.via)
    $('flip').title='折返至'+meta.from+'方向'
    text('wayNote',note)
    $('travel').disabled=!!trip.branch
    const word=trip.auto?'暂停':trip.branch?'等候选择':meta.dead?'原路返回':
      next&&trip.arrived?(['十八罗汉峰站','玉屏站','白鹅岭站'].includes(next)?'乘索道':next==='南门上客处'||next==='北门上客处'||next==='东门前庭'?'出站返程':'继续走'):
      edge.stop?(edge.stop.high===!!(sign>0)?'走出站台':edge.stop.edge.mode==='lift'?'进吊厢':'上车'):
      edge.mode==='lift'?'继续乘索道':walkable(edge)?'自动走':'继续乘车'
    change('travel',icon(trip.auto?'pause':'auto')+word)
    forkOptions()
 }
 trip.onChange(t=>{
   viewDirty=true;chart.refresh()
   if(t==='arrive')toast('已到达 · '+trip.arrived)
   if(t==='plan'||t==='start')since=performance.now()
 })
 function frame(now,eye){
   if(since===Infinity)since=now
   if(now-since>9000)hud.classList.add('started')
   if(view.over)over.draw()
   if(view.mode)return
   if(viewDirty||now-tick>130){travelBar();tick=now;viewDirty=false}
   if(view.flat)return
   chart.mini(now,eye)
   const p=at(),walk=walkable(trip.current.edge)
   const label=marker(p,walk?2.04:3.6)
   $('you').hidden=label.z>1||!walk
   if(walk)locate($('you'),label)
   const {edge,d,sign}=trip.current
   const ahead=edge.at(d+sign*9.2)
   const q=marker(ahead,.25)
   const cue=$('turnCue')
   cue.hidden=!walk||!!edge.stop||trip.auto||trip.branch||!!trip.arrived||trip.velocity>.1||Math.hypot(q.x-label.x,q.y-label.y)<96||q.y>label.y-27&&Math.abs(q.x-label.x)<106||q.y<72||q.y>innerHeight-157||q.x<143||q.x>innerWidth-150||q.z>1
   if(!cue.hidden){
     change('turnCue',icon('ahead')+'沿路前行');locate(cue,q)
   }
 }
 function historyState(show){
   $('previousStop').hidden=!show
   $('sky').value=view.weather
   for(const b of $('quality').children)b.setAttribute('aria-pressed',String(b.dataset.level===view.save().quality))
 }
 function closePanels(){
   if(atlas.open)atlas.close()
   if(help.open)help.close()
   activeView=false;back();updateCameraPanels()
 }
 const conflict=$('conflict')
 const overlap=on=>{if(conflict.hidden===on)conflict.hidden=!on}
 return {frame,movement,overlap,inspect:q=>{map();place(q)},atlas:paper,toast,release,historyState,closePanels,get paused(){return busy()},get mode(){return mode}}
}

/* 行程控制器。地图、播放时钟、滚轮、三维锚点与交通核验指向同一份数据。 */
(()=>{
'use strict'
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)],T=window.HS_PLAN,F=window.HS_FIELD,A=window.HS_MAP,S=window.HS_DAWN
const {cap,fmt,day,full,dur}=T
const el=(name,txt,cls)=>{const v=document.createElement(name);if(txt!=null)v.textContent=txt;if(cls)v.className=cls;return v}
const btn=(txt,cb)=>{const v=el('button',txt);v.type='button';v.onclick=cb;return v}
const lineColor=s=>A.style[s.flag]||(s.halt?'#a53b26':s.kind==='宿'?'#98652e':s.kind==='铁路'?'#426a7a':s.gap?'#a7571c':'#789083')
const km=m=>m>999?(m/1000).toFixed(2)+' km':Math.round(m)+' m'
const kmC=m=>m>999?(m/1000).toFixed(1)+' 公里':Math.round(m)+' 米'
const minutes=(t)=>Math.max(0,Math.ceil(t-.00001))
const small=()=>matchMedia('(max-width:780px),(max-height:530px)').matches
const startOptions=T.defaults(location.search)
let plan=T.itinerary(startOptions),st,rows=[],bars=[],mode='relief',playing=false,raf=0,then=0,speed=1,toastT=0,linkT=0,hand=false,mobileOpen=false,selected='',blockedCarry=[],draft,liveMedia=null,hasFocus=false
const firstTrail=F.r.eastwalk.legs[0][4]
const book=window.HS_PAPER_BOOK
const modes={
 figure2:['你的图 2 · 箭头不改行程','./v14-reference-map.png'],
 relief:['北向地形图',''],
 paper:['官方图 · 圆环标地物，不作定位','./official-original.jpg'],
 reference:['你提供的 2026 对照图','./ref-2026.png'],
 lines:['你提供的线路方向图','./ref-lines.png'],
 ink:['存档批注 · 不随停运变化，旧时刻不适用','./official-route.png']
}
let roam=null
const hub='./winter-check.html'
const home=location.protocol==='file:'?'./index.html':'./'
function card(anchor){
 const options=roam?.active?roam.options:plan.o
 let q=T.query(options)
 const target=$('sunview').open?'sun='+$('skyScrub').value+suffix():roam?.active?roam.anchor():(st?'at='+st.t.toFixed(3)+suffix():'')
 if(target)q+=(q?'&':'?')+'return='+encodeURIComponent(target)
 return hub+q+'#'+anchor
}
function viewKey(){return mode==='paper'?'official':satOn?scanner?.split?'swipe':'satellite':''}
function toWorld(o=plan.o){
   return home+T.ferry(o,roam?.active?roam.resumeClock:st?.t||435,roam?.active?'':st?.s?.key||'',viewKey())
}
function suffix(){return mode==='figure2'?'&view=figure2':mode==='paper'?'&view=official':satOn?scanner?.split?'&view=swipe':'&view=satellite':''}
function section(s){
 if(s.section)return s.section
 if(['dawn','back','morning','firstlight','sun'].includes(s.key))return 'dawn'
 if(s.future||s.key==='south')return 'south'
 if(['tiger','beginning','beihai','pine','stay','monkey','pavilion'].includes(s.key))return 'hotel'
 return 'east'
}
function toast(msg,ms=3600){
 clearTimeout(toastT);if(!msg){$('alertnote').hidden=true;return}$('alertnote').textContent=msg;$('alertnote').hidden=false;toastT=setTimeout(()=>{$('alertnote').hidden=true},ms)
}
$('alertnote').onclick=()=>$('alertnote').hidden=true
function showModal(id){
 pause();roam?.pause();closeSide()
 for(const d of $$('dialog[open]'))if(d.id!==id)d.close()
 const d=$(id);if(!d.open)d.showModal();const inner=d.querySelector('.scrollBody')
 if(inner)inner.scrollTop=0
}
function closeSide(){
 $('side').classList.remove('open');$('shade').hidden=true;$('itineraryOpen').setAttribute('aria-expanded','false')
 if(small())$('side').removeAttribute('aria-modal')
 mobileOpen=false
}
function openSide(){
 if(!small()||roam?.active)return
 pause();$('shade').hidden=false;$('side').classList.add('open');mobileOpen=true
 $('itineraryOpen').setAttribute('aria-expanded','true');$('side').setAttribute('aria-modal','true')
 reveal(st.i);$('sheetclose').focus({preventScroll:true})
}
$('itineraryOpen').onclick=openSide;$('sheetclose').onclick=closeSide;$('shade').onclick=closeSide
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
// Touch can synthesize a click on the backdrop just opened by map pointerup.
let lastDialogPress=null
document.addEventListener('pointerdown',e=>{lastDialogPress=e.target},true)
for(const d of $$('dialog')){
 d.addEventListener('click',e=>{
  if(e.target!==d||lastDialogPress!==d)return
  const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
 })
}
function showBook(source,name,keep=false){
 if(!book.by.has(name))return
 pause();roam?.pause()
 const k=book.best(name,source)
 if(mode!==k)map.show(k)
 map.locate(name,false)
 highlightScope()
 if(keep)save()
}
function bookBadge(k,name){
 const title=$('exploreTitle'),hint=$('exploreHelp')
 if(roam?.current==='explore'){
   const a=book.by.get(name)
   if(['paper','figure2'].includes(k)||a){
     if(!title.dataset.poi){title.dataset.poi=title.textContent;hint.dataset.poi=hint.textContent}
     title.textContent=k==='paper'?'官图 · '+(name||'全幅'):k==='figure2'?'图 2 · '+(name||'对照图'):name
     hint.textContent=k==='figure2'?'按图找位置，箭头不改变行程。':k==='paper'?
       a?.adjacent?'虚线圈标出附近地物，不是精确位置。':'点图上标识看详情，图示不能用来导航。':
       book.isAxis(name)?'金色标出已录步道，不代表目前可通行。':a?.closed?'管制或限制区域，请核对通行条件。':book.extras[name]?'仅标位置，不自动连线到步道。':'点地名看详情，待核路段不连线。'
   }else if(title.dataset.poi){
     title.textContent=title.dataset.poi;hint.textContent=hint.dataset.poi
     delete title.dataset.poi;delete hint.dataset.poi
   }
 }
 if(!['paper','figure2'].includes(k))return
 const badge=$('mapname').querySelector('span')
 const o=book.by.get(name)
 badge.textContent=book.badge(name,k)||modes[k][0]
 badge.title=o?(k==='figure2'?'你提供的对照图，非导航。箭头不改变行程。':o.adjacent?'虚线圈为附近地物，不能作为精确位置。':'原图位置参考，不可据此导航。'):''
}
function paperStatus(){
 if(mode!=='paper')return
 const hd=$('paperHD'),badge=$('mapname').querySelector('span')
 if(map.spotlight){bookBadge(mode,map.spotlight);return}
 const ref=map.paperGuide(st),p=Object.hasOwn(A.paperDots,ref)?ref:''
 const note=({
   '排云型旅':'排云楼宾馆即排云型旅',
   '黄山东大门':'东门游客中心 · 非闸机',
   '东门游客中心':'东门游客中心 · 非闸机',
   '黄山西大门':'西门方向 · 冬封',
   '北海':'北海宾馆一带',
   '九天峰站':'九天峰转角 · 不换乘'
 })[p]
 const title=hd.getAttribute('aria-busy')==='true'?'正在读官图…':note|| (p?'官图 · '+p:ref?'官图无对应符号':hd.getAttribute('aria-pressed')==='true'?'官方图 · 可放大看小字':'官方图 · 不作导航')
 if(badge.textContent!==title)badge.textContent=title
}
let satOn=false,scanner=null,restrictions=null
const budget=window.HS_BUDGET.install({prefs:()=>fromForm(),compare:()=>roam.options,pause:()=>{pause();roam?.pause()}})
const map=A.create($('stage'),$('field'),{
 rule:row=>{restrictions?.show(row);highlightScope()},
 follow:enabled=>{$('follow').setAttribute('aria-pressed',String(enabled))},
 mode:k=>{
  mode=k;const [title,link]=modes[k],paper=mode!=='relief'
  $('officialbtn').setAttribute('aria-pressed',String(paper))
  $('sat').setAttribute('aria-pressed',String(!paper&&satOn))
  $('officialbtn').querySelector('span').textContent=paper?'地形图':'官方图'
  $('mapname').hidden=!paper;$('north').hidden=paper;$('key').hidden=paper||!!restrictions?.active;$('credits').hidden=paper
  $('mapname').querySelector('span').textContent=title;$('saveMap').href=link||'#'
  $('core').disabled=paper&&mode!=='paper';$('follow').disabled=paper&&mode!=='paper'
  $('all').querySelector('span').textContent=paper?'全幅':'全山'
  scanner?.show(!paper)
  bookBadge(mode,map.spotlight)
  highlightScope()
 },
 paper:({available,ready,loading})=>{
   const hd=$('paperHD')
   hd.hidden=mode!=='paper'||!available
   hd.setAttribute('aria-pressed',String(ready));hd.setAttribute('aria-busy',String(loading))
   hd.setAttribute('aria-label',loading?'取消加载高清图':ready?'关闭高清，恢复轻量图':'高清官图，按需加载约 4.3 MB')
   hd.textContent=loading?'取消':ready?'高清 ✓':'高清'
   hd.title=loading?'正在读原图，再点一次取消':ready?'点击恢复轻量预览':'从管委会原图加载高清预览，约 4.3 MB'
   if(mode==='paper')paperStatus()
   if(ready)highlightScope()
 },
 book:bookBadge,
 inspect:name=>name&&inspect(name),
 satelliteReady:ready=>scanner?.ready(ready),
 cloudCenter:(x,z,k)=>scanner?.setCenter(x,z,k),
 error:msg=>toast(msg),wheel:e=>wheel(e)
})
scanner=window.HS_SAT({map,toast,pause:()=>{pause();roam?.pause()},request:(on,split)=>{satelliteLayer(on,split);save()}})
function highlightScope(){
  $('all').setAttribute('aria-pressed',String(map.scene==='all'))
  $('core').setAttribute('aria-pressed',String(map.scene==='core'))
}
function drawTimeline(){
 const container=$('cards'),rail=$('rail')
 container.replaceChildren();rail.replaceChildren();rows=[];bars=[]
 let d=-1
 const {stats,by,o}=plan
 const hotel=by.hotel?fmt(by.hotel.a):''
 const summary=by.halt&&plan.list.length===1?'模拟限制中 · 暂不上山':(hotel?'约 '+hotel+' 到排云 · ':'')+(by.yungu?'云谷下行假设':by.eastdown?'东海返程假设':by.return?'玉屏下行假设':by.halt?(by.hotel?'留店核验':'先调整接驳'):'前山待核实')
 $('sideStat').textContent=summary
 for(const s of plan.list){
   const dayIndex=Math.floor(s.a/1440)
   if(dayIndex!==d){
    d=dayIndex;let head=el('h3',d?'周日 · 12.20':'周六 · 12.19'),stat=stats[d]
    head.append(el('small',stat?.m?'步行 '+kmC(stat.m)+' / '+dur(stat.minutes):'暂不安排步行'));container.append(head)
   }
   const row=btn('',()=>jump(s))
   row.dataset.key=s.key;row.style.setProperty('--accent',lineColor(s));row.setAttribute('aria-label',full(s.a)+' '+s.name)
   const label=el('span',s.name)
   const extra=s.halt?'不继续推算返程':s.key==='hotel'?'丹霞峰下 · 过夜已压缩':s.key==='east'?'东海索道 · 约 30 分钟':s.key==='eastwalk'?'已绘 '+km(s.track.m)+' · '+dur(s.b-s.a):s.key==='sun'?'仅天气允许时':['rock','toRidge','toYungu','toEast'].includes(s.key)?'以下须提前确认全程放行':s.key==='south'?'只留时间，不画假路线':s.key==='yuping'?'假设玉屏放行':s.key==='train'?'参考 G2185':s.key==='interchange'?'换乘 '+(s.b-s.a)+' 分钟':s.key==='tanjia'?'模拟发车 · 80 分钟预算':s.key==='return'?'参考 D5580':''
   if(extra)label.append(el('strong',extra))
   row.append(el('time',fmt(s.a)),el('i'),label);rows.push(row);container.append(row)
   const bar=el('i',null,s.kind==='宿'?'slept':'')
   bar.style.setProperty('--accent',lineColor(s));bar.style.flex=(s.end-s.start)+' 1 0px';rail.append(bar);bars.push(bar)
 }
 $('rail').style.gap=plan.list.length>30?'0px':'1px'
 expanded=null;limits()
 $('pace').textContent=o.rate>1?'慢行 ×1.5':'成人常速';$('paceM').textContent=$('pace').textContent
 $('pace').setAttribute('aria-label','步行配速：'+$('pace').textContent+'，点击切换')
 $('paceM').setAttribute('aria-label',$('pace').getAttribute('aria-label'))
 $('world').href=toWorld(o)
 const skipSun=!plan.flagSun
 $$('[data-go]').forEach(b=>{
   const id=b.dataset.go
   b.disabled=!by[id]&&!(id==='dawn'&&by.sleepIn)&&!(id==='south'&&by.check)
   if(id==='dawn')b.textContent=skipSun?'留店':'日出'
   if(id==='south')b.textContent=by.yungu?'云谷':by.eastdown?'东返':by.halt?'核验':by.return?'玉屏':'前山'
 })
 refreshNotice()
}
function refreshNotice(){
 const o=plan.o,sim=o.bans.length+o.stops.length
 let mobile=innerWidth<650
 $('riskMessage').textContent=sim?'模拟限制 '+sim+' 项 · '+(roam?.active?'请核对现场开放情况。':plan.by.halt?'行程已截断。':'以现场为准。'):
  mobile?'周六雪、周日雾，预报不变建议改期。':'周六预报大雪转中雪，周日有雾。若预报不变，建议改期。'+(o.route==='ifclear'?' 现为玉屏放行假设。':o.route==='eastback'?' 现为东海下行假设。':['ridge','north'].includes(o.route)?' 现为云谷下行假设。':'')
 $('risk').href=card(roam?.active?'sources':st?section(st.s):'east')
}

let expanded=null
const zoomed=() => !!(expanded&&st&&expanded===st.s)
const segmentEnd=s => s.end-.0001
function limits(){
 const s=expanded,input=$('scrub'),toggle=$('precision')
 const detail=Boolean(s)
 toggle.setAttribute('aria-pressed',String(detail))
 toggle.textContent=detail?'两天':'精调'
 toggle.title=detail?'恢复两天时间轴，保留当前位置':'把当前一段展开，按秒微调'
 toggle.setAttribute('aria-label',toggle.title)
 input.min=detail?s.start:0;input.max=detail?segmentEnd(s):plan.max
 input.step=detail?.0001:.05
 input.setAttribute('aria-label',detail?s.name+'，仅调节本段时间':'拖动两天行程，住宿时段已压缩')
 if(st)input.value=st.v
 $('rail').classList.toggle('precision',detail)
 for(let i=0;i<bars.length;++i)bars[i].hidden=detail&&s.i!==i
 $('dock').classList.toggle('precisionZoom',detail)
 $('track').title=detail?'拖动、滚轮或方向键微调这一段，不会跨段。':'拖动或在时间线上滚动，预演实际行程'
 ticks()
}
function preciseSet(v,remember=false){
 if(!zoomed())return
 pause()
 seek(cap(v,expanded.start,segmentEnd(expanded)),!map.lock,true)
 if(remember)save()
}
$('precision').onclick=()=>{
 if(!st||$('precision').disabled)return
 pause()
 expanded=zoomed()?null:st.s
 limits()
 if(expanded&&!map.lock)map.leg(false,false)
 status()
 toast(expanded?'拖动精调这一段，点“两天”恢复全程。':'已恢复两天时间轴，位置不变。',2470)
}
$('scrub').addEventListener('keydown',e=>{
 if(!zoomed()||e.altKey||e.ctrlKey||e.metaKey)return
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,PageDown:-60,PageUp:60}[e.key]
 if(!delta)return
 e.preventDefault()
 const sec=(expanded.end-expanded.start)/((expanded.b-expanded.a)*60)
 preciseSet(st.v+delta*sec*(e.shiftKey?10:1),true)
})
function ticks(){
 const w=$('track').clientWidth-20,by=plan.by,box=$('ticks')
 box.replaceChildren()
 if(w<25)return
 if(plan.list.length<=1){box.append(el('small','计划暂停'));return}
 const points=[], add=(p,name,click,title='',priority=0)=>{
   if(!(Number.isFinite(p)&&p>=0&&p<=1))return
   const a=btn(name,click)
   a.style.left=100*p+'%'
   if(title){a.title=title;a.setAttribute('aria-label',title)}
   points.push({p,a,priority})
 }
 if(zoomed()){
   const s=expanded
   const visit=f=>()=>preciseSet(s.start+f*(s.end-s.start),true)
   add(0,fmt(s.a),visit(0),'回到本段起点 '+fmt(s.a),10)
   add(1,fmt(s.b),visit(1),'到本段末尾 '+fmt(s.b),10)
   if(s.kind==='索道'&&Number.isFinite(s.track?.turn))add(s.track.turn,w<250?'中站':'九天峰转角',visit(s.track.turn),'九天峰转角中站，不安排上下客',9)
   if(s.foot){
     for(const a of s.track.legs){
       if(!s.names.slice(1,-1).includes(a[0]))continue
       const u=s.track.p[a[1]][3]/s.track.p.at(-1)[3]
       add(u,a[0],visit(u),'定位 '+a[0],8)
     }
   }
   if(w>130)for(const u of [.5,.25,.75,.125,.375,.625,.875]){
      const t=s.a+(s.b-s.a)*u
      if(t%1||s.kind==='宿')continue
      add(u,fmt(t),visit(u),full(t),u===.5?5:Math.abs(u-.5)<.3?4:2)
   }
 }else{
   const first=plan.list[0],end=plan.list.at(-1)
   add(0,w<116?fmt(first.a):full(first.a),()=>jump(first),first.name,10)
   add(1,end.halt?'待核':fmt(end.b),()=>{pause();closeSide();seek(plan.max,true);save()},end.halt?'到达核验处':'到达行程结束时刻',10)
   for(const [s,label,rank] of [[by.east,'东海',7],[by.eastwalk,'轩辕云道',3],[by.lunch,'北海',3],[by.hotel,'排云',8],[by.morning||by.sleepIn,'周日',4],[by.sun,'日出',8],[by.rock,'飞来石',4],[by.toRidge,'主脊',4],[by.toYungu,'云谷',4],[by.toEast,'东返',4],[by.south,'前山',5],[by.yuping||by.yungu||by.eastdown,'下山',6],[by.return,'返杭',3]]){
      if(!s||s===first||s===end)continue
      add(s.start/plan.max,label,()=>jump(s),full(s.a)+' '+s.name,rank)
   }
 }
 // Assess the actual local glyph metrics (including zoom and loaded fonts).
 // Always keep endpoints. Conditional waypoints never overlap or shrink.
 for(const {a} of points.slice().sort((a,b)=>a.p-b.p))box.append(a)
 const visible=[]
 for(const v of points)v.rect=v.a.getBoundingClientRect()
 for(const v of points.slice().sort((a,b)=>b.priority-a.priority)){
    if(v.priority<10&&(visible.some(r=>v.rect.left<r.right+9&&v.rect.right>r.left-9)||v.rect.width<1)){v.a.remove();continue}
    visible.push(v.rect)
 }
}


function reveal(i){
 const list=$('cards'),r=rows[i]
 if(!r||!list.clientHeight)return
 const y=r.offsetTop,s=list.scrollTop,h=list.clientHeight
 if(y<s+36||y+r.offsetHeight>s+h-6)list.scrollTop=Math.max(0,y-h*.33)
}
function setFocus(s){
 const canZoom=plan.list.length>1&&!s.halt&&s.kind!=='宿'&&!s.gap
 $('precision').disabled=!canZoom
 if(expanded&&s!==expanded){expanded=null;limits()}
 $('phase').textContent=s.name;$('note').textContent=s.note
 // The central tick disappears before it could collide with an endpoint in
 // narrow views. Keep a real button for both travel directions in the note.
 if(s.kind==='索道'&&Number.isFinite(s.track?.turn)){
   const down=s.flag==='down'
   const b=btn('九天峰转角',()=>jump(s,s.track.turn))
   b.id='passTurn';b.title='定位到转角中站。未核实可上下客，按全程乘坐'
   b.setAttribute('aria-label','跳到'+(down?'下行':'上行')+'九天峰转角站，不安排上下客')
   $('note').replaceChildren(down?'下行约 30 分钟，':'东海上行约 30 分钟，点「',b,down?'不下车。东门非汤口，先问接驳。':'」看过站。中站不安排上下客。')
 }

 $('risk').href=card(section(s))
 rows.forEach((r,i)=>{if(i===s.i)r.setAttribute('aria-current','step');else r.removeAttribute('aria-current');bars[i]?.classList.toggle('arrived',i<=s.i)})
 reveal(s.i)
 $('dateText').textContent=(s.a>=1440?'12.20 ':'12.19 ')+day(s.a)
 $('prev').disabled=s.i===0
 $('next').disabled=s.i===rows.length-1
 $('next').title=s.key==='hotel'?'跳过住宿':'下一段'
 $('play').disabled=plan.list.length===1
 $('scrub').disabled=plan.list.length===1
 const special=$('special');special.hidden=false
 if(s.key==='hotel'){special.textContent='跳过住宿 ›';special.onclick=()=>jump(plan.list[s.i+1])}
 else if(section(s)==='dawn'&&plan.flagSun){special.textContent='日出会被山挡住吗？';special.onclick=openSun}
 else if(s.key==='check'){special.textContent='比较下山路线';special.onclick=()=>roam.descent()}
 else if(s.halt&&s.key==='south'){special.textContent='若主梯放行，看返杭时间 ›';special.onclick=()=>apply({...plan.o,route:'ifclear'},'south')}
 else if(s.key==='south'){special.textContent='查前山管制 ›';special.onclick=()=>location.assign(card('south'))}
 else if(['queue','shuttle','southgate','station','wait','return','homecheck','yuping','eastdown','yungu'].includes(s.key)||s.halt&&plan.by.station){special.textContent='算返程余量 ›';special.onclick=()=>budget.open(plan.o)}
 else if(s.halt&&plan.by.train&&!plan.by.hotel){special.textContent='重算接驳 ›';special.onclick=()=>openBus(plan.o,false)}
 else if(s.halt){special.textContent='调整模拟 ›';special.onclick=openPrefs}
 else if(s.key==='east'){special.textContent='看上站出口 ›';special.onclick=()=>jump(plan.by.connect)}
 else if(['train','interchange','tanjia','gate'].includes(s.key)){special.textContent='算接驳余量 ›';special.onclick=()=>openBus(plan.o,false)}
 else if(s.foot){special.textContent='看这段起伏 ›';special.onclick=()=>summary(s.key)}
 else special.hidden=true
 $('go3').textContent=s.foot?'接着走':s.kind==='索道'?'随缆车看':'到 3D 看'
 $('go3').setAttribute('aria-label',s.foot?'从当前路段里程进入三维行走':s.kind==='索道'?'在三维中接着看当前缆车位置和方向':'前往三维场景查看')
}
function status(){
 paperStatus()
 const {s,t,remain,idx,pt,stage}=st
 const endStep=(zoomed()||s.kind==='索道')&&st.u>=.99999
 const time=endStep?s.b:t
 let txt=s.halt?(plan.by.hotel?'先核实，不推算下山时间':plan.by.train?'换乘未接续，先查班次':'先核实，不推算上山时间'):s.kind==='宿'?'休息至 '+full(s.b):s.kind+' · '+fmt(s.a)+'–'+fmt(s.b)
 if(s.foot){
  const kind={steps:'石阶',walk:'步道',cliff:'栈道',bridge:'桥面'}[stage?.[2]]||'步道'
  txt=kind+' · 余 '+km(remain)+' / '+minutes(s.b-t)+' 分'
  if(!small())txt+=' · 地表约 '+Math.round(pt[2])+' m'
 }else if(s.kind==='索道'){
    const near=typeof s.track.turn==='number'&&Math.abs(st.u-s.track.turn)<.025
    const towards=s.flag==='down'?'下行':'上行'
    txt=endStep?towards+'到站 · '+fmt(s.b):(near?'九天峰转角':towards+' '+Math.min(99,Math.round(st.u*100))+'%')+' · 约 '+fmt(s.b)+' 到站'
 }
 if(s.future&&!s.halt)txt='假设放行 · '+txt
 $('stat').textContent=txt
 const tt=fmt(time)+(zoomed()?':'+String(Math.floor(time*60+.000003)%60).padStart(2,'0'):'')
 $('clock').textContent=tt
 $('scrub').setAttribute('aria-valuetext',day(time)+' '+tt+'，'+s.name)
 if(zoomed())$('rail').style.setProperty('--fraction',(st.u*100)+'%')
 $('world').href=toWorld()
 $('go3').href=T.walkURL(plan,st,false,viewKey()).replace(/^\.\//,home)
}
function seek(value,fly=false,instant=false){
 const before=st?.s
 st=T.state(plan,value)
 if(st.s!==before)setFocus(st.s)
 $('scrub').value=st.v
 status()
 map.draw(st,{fly,instant});highlightScope()
}
function pause(){
 playing=false;cancelAnimationFrame(raf);then=0
 $('play').querySelector('use').setAttribute('href','#i-play')
 $('play').title='播放行程';$('play').setAttribute('aria-label','播放行程')
}
function save(){
 if(roam?.active){roam.save();return}
 if(!st)return
 clearTimeout(linkT)
 if(location.protocol==='file:')return
 const value=st.t<st.s.b&&Math.round(st.t*1000)>=st.s.b*1000?st.t.toFixed(7):st.t.toFixed(3)
 const target=location.pathname+T.query(plan.o)+'#'+($('sunview').open?'sun='+$('skyScrub').value:'at='+value)+suffix()
 try{history.replaceState({},'',target)}catch{}
}
function tick(now){
 if(!playing)return
 if(then){
  const dt=cap((now-then)/1000,0,.16)
  const rate=zoomed()?(expanded.end-expanded.start)/30:8,end=zoomed()?segmentEnd(expanded):plan.max
  const v=Math.min(end,st.v+dt*speed*rate)
  seek(v)
  if(st.v>=end-1e-8||st.s.halt){pause();save();return}
 }
 then=now;raf=requestAnimationFrame(tick)
}
function start(){
 if(playing){pause();save();return}
 if(plan.list.length===1)return
 if(zoomed()&&st.v>=segmentEnd(expanded)-.0001)seek(expanded.start,true)
 else if(st.v>=plan.max||st.s.halt)seek(0,true)
 if(zoomed())toast('本段用 '+(30/speed)+' 秒预演，播完即停。',1850)
 if(!map.lock)map.leg()
 playing=true;then=0
 $('play').title='暂停';$('play').setAttribute('aria-label','暂停行程')
 $('play').querySelector('use').setAttribute('href','#i-pause')
 raf=requestAnimationFrame(tick)
}
function jump(s,offset=0,options={}){
 if(!s)return
 pause();closeSide()
 if(!['paper','relief'].includes(mode))map.show('relief')
 seek(s.start+(s.end-s.start)*cap(offset,0,.99999),true,!!options.instant)
 save()
}
function wheel(e,force=false){
 if(roam?.active)return roam.wheel(e,force)
 if(!force&&!$('scrollstep').checked||e.ctrlKey||e.metaKey)return false
 pause();let a=e.deltaY*(e.deltaMode===1?13:1)
 if(!a)return false
 const delta=Math.sign(a)*cap(Math.abs(a)*.16,.4,32)
 if(!zoomed())seek(st.v+delta,!map.lock,true)
 else preciseSet(st.v+delta*(expanded.end-expanded.start)/420)
 clearTimeout(linkT);linkT=setTimeout(save,220)
 return true
}
$('play').onclick=start
$('tempo').onclick=()=>{speed=speed===1?2:speed===2?4:speed===4? .5:1;$('tempo').textContent=speed+'×';toast(zoomed()?'本段用 '+(30/speed)+' 秒预演，播完即停。':'播放 1 秒 ≈ 行程 '+speed*8+' 分钟，长休息已压缩。',2300)}
$('prev').onclick=()=>jump(st.prev);$('next').onclick=()=>jump(st.next)
$('scrub').onpointerdown=()=>{pause();hand=true}
$('scrub').oninput=e=>{pause();seek(+e.target.value,!map.lock,true)}
$('scrub').onchange=()=>{hand=false;save()}
$('track').addEventListener('wheel',e=>{if(wheel(e,true))e.preventDefault()},{passive:false})
$('track').title='拖动或在时间线上滚动，预演实际行程'
$('cards').addEventListener('wheel',e=>{if(wheel(e))e.preventDefault()},{passive:false})
$('scrollstep').onchange=()=>toast($('scrollstep').checked?'滚轮推进；按住 Ctrl 滚动可缩放。':'滚轮恢复地图缩放和路书浏览。')
$('go3').onpointerdown=()=>{pause();save()}
$('go3').onclick=()=>{if(st)status();save()}
$('world').onclick=()=>{
 pause();roam?.pause()
 const dest=roam?.current==='explore'&&map.spotlight
 $('world').href=toWorld()+(dest?'#place='+encodeURIComponent(dest):'');save()
}
$$('[data-go]').forEach(b=>b.onclick=()=>jump(T.anchor(plan,b.dataset.go)))
$('all').onclick=()=>{map.frameTo('all');highlightScope()}
$('core').onclick=()=>{map.frameTo('core');highlightScope()}
$('plus').onclick=()=>map.zoom(1.55);$('minus').onclick=()=>map.zoom(1/1.55)
$('follow').onclick=()=>{map.leg(true,map.lock&&!map.focus);highlightScope()}
$('officialbtn').onclick=()=>{map.show(mode==='relief'?'paper':'relief');save()}
$('mapExit').onclick=()=>{map.show('relief');save()}
$('paperHD').onclick=()=>{pause();map.readPaper()}
$('menu').onclick=()=>showModal('collection')
function safetyAnchor(){return roam?.active?'sources':section(st.s)}
$('safety').onclick=()=>{save();location.assign(card(safetyAnchor()))}
$('risk').onclick=()=>{save();$('risk').href=card(safetyAnchor())}
for(const a of $$('a[href^="./winter-check.html#"]:not(#risk)')){
 const section=a.hash.slice(1)
 a.onclick=()=>{save();a.href=card(section)}
}
$('sceneBasis').onclick=()=>{
 pause();roam?.pause();save()
 $('sceneBasis').href='./sources.html'+T.query(roam?.active?roam.options:plan.o)+'#map'
}
$('print').onclick=()=>{pause();window.print()}
$$('[data-map]').forEach(b=>b.onclick=()=>{$('collection').close();if(b.dataset.map==='relief')satelliteLayer(false);else map.show(b.dataset.map);save();if(b.dataset.map==='ink')toast('原批注图仅作对照，不适用于模拟关闭或当前通行判断。')})
function satelliteLayer(on,split=false){
 satOn=on;map.show('relief');map.layer('satellite',on)
 scanner.set(on,split)
 $('sat').setAttribute('aria-pressed',String(on))
 $('attrib').textContent=on?'Copernicus · 12.01 真彩':'Copernicus DEM'
 $('sentinel').querySelector('b').textContent=on?'关闭卫星真彩':'卫星真彩 · 可离线'
 map.update()
 if(on&&!split)toast('12 月 1 日卫星真彩 · 10 米级，不是实时路况。',2400)
}
$('sat').onclick=()=>{satelliteLayer(mode!=='relief'||!satOn);save()}
$('sentinel').onclick=()=>{$('collection').close();satelliteLayer(!satOn);save()}
for(const k of ['more','road','ridge','contours','milestones'])$(k).onchange=()=>map.layer(k,$(k).checked)
function apply(next,id=''){
 const prior=st;pause();plan=T.itinerary(next);st=null;map.setPlan(plan);drawTimeline()
 const same=plan.by[prior?.s.key],goal=id?T.anchor(plan,id):same||plan.by.halt||plan.by.south||T.anchor(plan,'hotel')
 if(!same&&prior?.s.flag==='sun'&&!plan.flagSun&&!id)jump(T.anchor(plan,'dawn'))
 else jump(goal,id||!same?0:prior.u)
 if(plan.alerts.length)toast(plan.alerts[0],4500)
}
function setPace(){
 const {o}=plan
 apply({...o,rate:o.rate===1?1.5:1})
 if(!plan.alerts.length)toast(plan.o.rate>1?'步行时长按 1.5 倍重排，慢行不等于可以通行。':'已按成人常速重排。',2600)
}
$('pace').onclick=setPace;$('paceM').onclick=setPace
function fillForm(o){
 const form=$('preform')
 form.elements.namedItem('pace').value=String(o.rate)
 form.elements.namedItem('route').value=o.route
 $('late').value=String(o.delay)
 $('dawnOption').checked=o.dawn
 for(const k of ['shixin','monkey','pavilion'])$(k).checked=o[k]
 $('eastStop').checked=o.stops.includes('east')
 $('yupingStop').checked=o.stops.includes('yuping')
 $('cloudStop').checked=o.stops.includes('yungu')
 $('trailStop').checked=o.bans.includes(firstTrail)
 blockedCarry=o.bans.filter(x=>x!==firstTrail)
 draft={...o};checkDraft()
}
function fromForm(){
 const form=$('preform').elements
 return {...draft,rate:Number(form.namedItem('pace').value),route:form.namedItem('route').value,delay:+$('late').value,dawn:$('dawnOption').checked,
  shixin:$('shixin').checked,monkey:$('monkey').checked,pavilion:$('pavilion').checked,
  bans:[...blockedCarry,...($('trailStop').checked?[firstTrail]:[])],
  stops:[...($('eastStop').checked?['east']:[]),...($('cloudStop').checked?['yungu']:[]),...($('yupingStop').checked?['yuping']:[])]}
}
function checkDraft(){
 const p=T.itinerary(fromForm()),b=p.by
 const more=p.o.bans.length+(p.o.stops.length)
 const link=T.approach(p.o)
 $('busBrief').textContent='假设 '+fmt(link.depart)+' 从黄山北发车，'+(link.why?link.why:'换乘留 '+link.change+' 分，约 '+fmt(link.clear)+' 乘东海索道。')
 $('from3d').textContent=more?'共 '+more+' 项模拟限制，将带回三维。清除模拟不会解除真实管制。':'模拟不等于实际停运；太平索道和西海地轨暂不参与规划。'
 $('clearSimulation').hidden=!more
 $('forecast').textContent=[b.hotel?'周六约 '+fmt(b.hotel.a)+' 到排云。':'',b.yungu?'若获准，拟 '+fmt(b.yungu.a)+' 云谷下行。':b.eastdown?'若获准，拟 '+fmt(b.eastdown.a)+' 东海下行，接驳另核。':b.yuping?'若主梯放行，拟 '+fmt(b.yuping.a)+' 乘玉屏下山。':b.south?'到待核点停止，不推算返程。':'',...p.alerts].join(' ')
}
function openPrefs(){fillForm(plan.o);showModal('prefs')}
$('prefsOpen').onclick=openPrefs
$('preform').onchange=checkDraft
$('preform').onsubmit=e=>{e.preventDefault();const o=fromForm();$('prefs').close();apply(o)}
$('reset').onclick=()=>fillForm({...T.defaults(),bans:draft.bans,stops:draft.stops})
$('exitPrefs').onclick=()=>{const o=fromForm();$('prefs').close();roam.descent(o)}
$('clearSimulation').onclick=()=>fillForm({...fromForm(),stops:[],bans:[]})


// Reference timetable, not live inventory. The traveller can test one actual
// departure; no slot is ever labelled bookable. A failed link stops at the railhead.
let coachDraft=null,fromPrefs=false,savedBeforeBus=null
function openBus(o,staged){
 fromPrefs=staged;coachDraft={...o};savedBeforeBus=staged?{...o}:null
 $('boardTime').value=fmt(o.bus)
 showModal('transit')
 updateBus()
}
function updateBus(){
 const input=$('boardTime'),isValid=input.validity.valid&&/^\d{2}:\d{2}$/.test(input.value)
 $('applyBus').disabled=!isValid
 if(!isValid){
   $('busMessage').textContent='请输入 07:00 至 18:00 之间的发车时间。'
   $('busEndpoints').hidden=true;$('busPace').hidden=true
   $('boardM').textContent='--:--';$('transferM').textContent='待填'
   return
 }
 const [hr,m]=input.value.split(':').map(Number);coachDraft.bus=hr*60+m
 $('busPace').hidden=false
 const q=T.approach(coachDraft),slow=coachDraft.rate>1,blocked=!!q.why
 $('busMessage').textContent=q.why||(q.change<30?'换乘只有 '+q.change+' 分，出站、找站台、排队都在内。遇晚点不要抢行。':'假设黄山北专线按时发车。遇大雪、封路或停运先改计划。')
 $('busMessage').classList.toggle('warn',blocked||q.change<30)
 $('boardM').textContent=fmt(q.depart)
 $('transferM').textContent=q.change>0?'换 '+q.change+' 分':'赶不上'
 $('busEndpoints').hidden=blocked
 $('gateM').textContent=fmt(q.arrival)
 $('liftM').textContent=fmt(q.clear)
 $('hotelM').textContent=fmt(q.direct)
 for(const [id,rate] of [['direct',1],['snow',1.5]]){
  const key=$(id),c=T.approach({...coachDraft,rate})
  key.setAttribute('aria-pressed',String(coachDraft.rate===rate))
  key.querySelector('b').textContent=c.why?'不接续':fmt(c.direct)+' 到店'
  key.querySelector('small').textContent=c.why?(c.margin<0&&c.change>=20?'超出 '+(-c.margin)+' 分':c.change<20?'换车不足':'通行受限'):'留 '+c.margin+' 分'
 }
 $('earlyBus').setAttribute('aria-pressed',String(q.depart===550))
 $('lateBus').setAttribute('aria-pressed',String(q.depart===640))
 $('busTerms').textContent='不计观景支线。专线按 80 分、东门按 '+(45+coachDraft.delay)+' 分、缆车按 30 分，含出站和北海休整。'
 $('applyBus').textContent=fromPrefs?'带回设置':blocked?'看暂停位置':'带入行程'
}
$('boardTime').oninput=$('boardTime').onchange=updateBus
$('earlyBus').onclick=()=>{$('boardTime').value='09:10';updateBus()}
$('lateBus').onclick=()=>{$('boardTime').value='10:40';updateBus()}
$('direct').onclick=()=>{coachDraft.rate=1;updateBus()}
$('snow').onclick=()=>{coachDraft.rate=1.5;updateBus()}
$('editBus').onclick=()=>openBus(fromForm(),true)
$('busSource').onclick=()=>{fromPrefs=false;location.assign(card('sources'))}
$('transit').addEventListener('close',()=>{
 if(fromPrefs){fromPrefs=false;fillForm(savedBeforeBus||draft);showModal('prefs');$('editBus').focus({preventScroll:true})}
})
$('busForm').onsubmit=e=>{
 e.preventDefault()
 if(!$('boardTime').validity.valid)return
 const n={...coachDraft},staged=fromPrefs
 fromPrefs=false;$('transit').close()
 if(staged){fillForm(n);showModal('prefs');$('editBus').focus({preventScroll:true});return}
 const c=T.approach(n)
 apply(n,c.why?'halt':'interchange')
 if(!c.why)toast('已按 '+fmt(c.depart)+' 发车重排。接驳和通行仍须核准。',3100)
}


const liftNotes=[
 '东大门方向。白亭站 → 九天峰转角站 → 十八罗汉峰站。全程在缆车内约 30 分钟。中站不安排上下客；上站至已绘步道约 24 米待确认。',
 '南门经景交至云谷寺；白鹅岭站是山上站。若从排云下山，核实后可比较经光明顶与经黑虎松两案。不能替代东门预约。',
 '南大门慈光阁站 ↔ 玉屏站。本行程只模拟从玉屏下山，前山主梯和玉屏索道都须获准通行。',
 '北门松谷站 ↔ 丹霞站。上站在丹霞峰以西，不代表排云型旅或丹霞峰同时关闭。',
 '排云溪站 ↔ 天海站。这是跟随山坡运行的地轨，有别于架空索道。冬封期间不列入路线。'
]
// 搜索与 #place 共用同一组别名。支持酒店旧名、全角 @ 与东海三站口语简称。
const placeAliases={
 '东海索道上站':'十八罗汉峰站','东海上站':'十八罗汉峰站','十八罗汉峰':'十八罗汉峰站','东海索道上行终点':'十八罗汉峰站',
 '东海索道中站':'九天峰站','东海中站':'九天峰站','九天峰':'九天峰站','东海转角站':'九天峰站','东海索道转角站':'九天峰站','九天峰转角站':'九天峰站','东海转角':'九天峰站',
 '东海索道下站':'白亭站','东海下站':'白亭站','白亭':'白亭站',
 '云谷上站':'白鹅岭站','云谷索道上站':'白鹅岭站','云谷索道下站':'云谷寺站','玉屏上站':'玉屏站','玉屏索道上站':'玉屏站','玉屏索道下站':'慈光阁站',
 '西海大峡谷观光地轨':'西海地轨','太平索道上站':'丹霞站','太平索道下站':'松谷站',
 '排云旅':'排云型旅','排云旅酒店':'排云型旅','排云型旅酒店':'排云型旅','排云楼':'排云型旅','排云楼宾馆':'排云型旅','云野排云型旅':'排云型旅','云野酒店':'排云型旅',
 '东大门':'黄山东大门','南大门':'黄山南大门','西大门':'黄山西大门','北大门':'黄山北大门'
}
function cleanPlace(value){
 return String(value||'').normalize('NFKC').replace(/[\s@·・]/gu,'').replaceAll('雲','云')
}
function realPlace(value){
 const name=cleanPlace(value)
 if(Object.hasOwn(F.p,name)||T.names.includes(name))return name
 return Object.hasOwn(placeAliases,name)?placeAliases[name]:book.resolve(name)||String(value||'').trim()
}
const placeHints=Object.entries(placeAliases).reduce((m,[a,n])=>{(m[n]||=[]).push(a);return m},Object.create(null))
function point(key){
 if(/^[!:]/.test(key)){
   const r=F.net[+key.slice(1)],sim=plan.o.bans.includes(r.id)
   if(key.startsWith(':'))return {title:'已绘'+(window.HS_ROUTES.roadNames[r.type]||'步道'),type:'步道 · OpenStreetMap '+r.w,desc:'点“模拟封闭这段”，检查路线能否合法绕开。模拟只对这段已绘线和本次预演生效。',status:'地图有记录不代表现在开放。',section:'sources',way:r.w}
   return {title:sim?'模拟封路':/待核|限向/.test(r.closed)?'待核路段':'管制路段',type:'步道 · 来源 OSM way '+r.w,desc:sim?'此路段在你的模拟中不可用。可在调整行程内清除模拟。':r.closed,
     status:'图中是保守避开的已绘路段，不是实地封锁线。',section:'south',way:r.w}
 }
 if(key==='观测方向')return {title:key,type:'丹霞峰 · 东偏南',desc:'线条表示日出方向，不是步行路线。地表模型提示约 800 米外有山脊。',status:'日出条件请先向酒店和景区核实。',section:'dawn'}
 const l=T.names.indexOf(key)
 if(l>=0)return {title:key,type:['东海','后山','前山','北门','西海'][l]+' · '+(l===4?'地轨':'架空索道'),desc:liftNotes[l],status:plan.o.stops.includes(T.lifts[l])?'模拟停运 · 当前不参与行程':l===3?'12 月 14–29 日检修停运':l===4?'冬季暂停 · 不进入峡谷':'常规 08:00–16:40，风雪可能调整；仅供本次周末参考。',section:l===0?'east':'south'}
 const p=F.p[key];if(!p)return book.meta(key)
 const k={hotel:'酒店',gate:'大门',station:'站房',peak:'山峰',junction:'岔路',sight:'景点',service:'服务设施'}
 const status=({黄山东大门:'请找谭家桥东门游客中心，东门没有登山替代步道。',东门游客中心:'最后接驳和验票点看现场，不按图钉导航。',松谷站:'太平索道 12 月 14–29 日停运。',丹霞站:'太平索道 12 月 14–29 日停运。',排云型旅:'排云前台 0559-5581558 · 官图旧名「排云楼宾馆」。',西海大峡谷北口:'峡谷冬封，不能从此进入。',西海大峡谷南口:'峡谷冬封，不能从此进入。',九天峰站:'转角站 · 未核实可上下车，按全程乘坐。'})[key]||p.closed||(p.gap?'地图地物中心与已绘路端相距约 '+p.gap+' 米。最后接驳按现场指示。':'未确认实时开放；以现场和官方更新为准。')
 return {title:key==='黄山东大门'?'黄山东大门方向':key,type:p.r+' · '+(key==='黄山东大门'?'方向参考':k[p.type]),desc:p.d,status,section:key==='丹霞峰'?'dawn':key==='排云型旅'?'hotel':p.r.includes('东海')?'east':'south'}
}
function forPlace(k){
 const by=plan.by
 if(k==='九天峰站'&&st?.s?.key==='eastdown'&&by.eastdown)return by.eastdown
 const id={'排云型旅':'hotel','黄山东大门':'gate','白亭站':'east','九天峰站':'east','东海索道':'east','十八罗汉峰站':'connect','丹霞峰':'sun','石笋矼':'tiger','北海':'lunch','黑虎松':'beihai','团结松':'stay','飞来石':'summit','光明顶':'pauseTop','百步云梯':'south','迎客松':'welcome','玉屏索道':'yuping','玉屏站':'queue','慈光阁站':'shuttle','黄山南大门':'station','观测方向':'sun'}[k]
 return by[id]||plan.list.find(s=>s.names?.includes(k))
}
const nearby=window.HS_NEAR.install({
 place:name=>{map.show('relief');map.locate(name,false);map.choose(name)},
 launch:(a,b)=>{$('point').close();roam.openWalk([a,b],roam.options)}
})
// 地点卡外的固定操作条，避免 320 像素窄屏把 3D 返回与核验藏在滚动区下。
const pointBody=$('point').querySelector('.scrollBody')
function pointScrollHint(){
 if(!$('point').open)return
 const b=$('pointPage'),more=pointBody.scrollTop+pointBody.clientHeight<pointBody.scrollHeight-2
 b.hidden=pointBody.scrollHeight<=pointBody.clientHeight+2
 const label=more?'更多 ↓':'回顶 ↑'
 if(b.textContent!==label)b.textContent=label
 b.setAttribute('aria-label',more?'继续阅读地点信息':'回到地点卡片顶部')
 map.clearCardPin(selected,$('point'))
}
$('pointPage').onclick=()=>{
 const more=pointBody.scrollTop+pointBody.clientHeight<pointBody.scrollHeight-2
 pointBody.scrollTop=more?pointBody.scrollTop+Math.max(48,pointBody.clientHeight-30):0
 pointScrollHint()
}
pointBody.addEventListener('scroll',pointScrollHint,{passive:true})
if(window.ResizeObserver){
 const pointResize=new ResizeObserver(()=>requestAnimationFrame(pointScrollHint))
 pointResize.observe(pointBody)
 pointResize.observe($('neighbors'))
 pointResize.observe($('transferSteps'))
}
$('neighbors').addEventListener('toggle',pointScrollHint)
function inspect(key){
 const a=point(key);if(!a)return
 selected=key;pause()
 $('pointName').textContent=a.title;$('pointArea').textContent=a.type;$('pointNote').textContent=a.desc;$('pointStatus').textContent=a.status
 const s=forPlace(key),isReal=!/^[!:]/.test(key)&&key!=='观测方向'
 $('pointHere').hidden=!isReal;$('pointHere').textContent='拉近看'
 $('pointHere').onclick=()=>{$('point').close();map.show('relief');map.locate(key);highlightScope()}
 $('pointGo').hidden=!s;$('pointGo').onclick=()=>{$('point').close();jump(s,key==='九天峰站'&&Number.isFinite(s?.track?.turn)?s.track.turn:0)}
 $('pointCheck').href=card(a.section);$('pointCheck').onclick=()=>{save();$('pointCheck').href=card(a.section)}
 $('point3').hidden=!isReal&&!a.way
 $('point3').textContent=a.way?'核对路段来源 ↗':'三维查看 ↗'
 $('point3').href=a.way?'https://www.openstreetmap.org/way/'+a.way:toWorld()+'#place='+encodeURIComponent(key)
 $('point3').onclick=save
 nearby.inspector(key,roam.options)
 roam?.inspect(key,{s})
 book.decorate(key,(k,n)=>showBook(k,n,true))
 showModal('point');pointScrollHint()
 if(roam?.current==='explore')save()
}
$('point').addEventListener('close',()=>{if(!$('point').open){
   const was=selected,want=new URLSearchParams(location.hash.slice(1)).get('place')
   selected='';map.clear()
   // Closing a native dialog dispatches 'close' asynchronously. Do not
   // replace a new place hash if another location was chosen in the meantime.
   if(roam?.current==='explore'&&want===was)save()
 }})
function results(){
 const host=$('results'),q=cleanPlace($('q').value),canonical=realPlace($('q').value)
 host.replaceChildren()
 const items=[...new Set(['东海索道','排云型旅','丹霞峰','光明顶','玉屏索道','云谷索道',...A.labels,...Object.keys(F.p),...book.names])],found=[]
 for(const n of items){
   const it=point(n);if(!it)continue
   const terms=[cleanPlace(n),...(placeHints[n]||[]),...book.terms(n)]
   const rank=!q?0:n===canonical?-1:terms.some(k=>k.startsWith(q))?0:terms.some(k=>k.includes(q))?1:
     [it.type,it.desc].some(s=>cleanPlace(s).includes(q))?2:3
   if(rank<3)found.push({n,it,rank})
 }
 for(const {n,it,rank} of found.sort((a,b)=>a.rank-b.rank)){
   const b=btn(n,()=>{
     if(book.by.has(n))showBook(mode,n)
     else {map.show('relief');map.locate(n,false)}
     map.clear();map.choose(n)
   })
   if(n==='排云型旅'||n==='丹霞峰'||n==='东海索道')b.style.color='var(--jade)'
   b.dataset.point=n
   if(rank===-1)b.classList.add('match-place')
   b.append(el('small',it.type.split(' · ').at(-1)))
   host.append(b)
 }
 host.scrollTop=0
 if(!host.childElementCount)host.append(el('p','没有对应地点，试试“东海”或“排云”。'))
}
$('look').onclick=()=>{$('q').value='';results();showModal('find');$('q').focus({preventScroll:true})};$('q').oninput=results
// 不在输入法选择候选时误触，移动端点击已有按钮仍可直接打开。
let composingPlace=false
$('q').addEventListener('compositionstart',()=>{composingPlace=true})
$('q').addEventListener('compositionend',()=>{composingPlace=false;results()})
$('find').addEventListener('close',()=>{composingPlace=false})
$('find').addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229||composingPlace||e.altKey||e.ctrlKey||e.metaKey)return
 const rows=$$('#results button'),input=e.target===$('q'),idx=rows.indexOf(e.target)
 if(!rows.length||(!input&&idx<0))return
 if(input&&e.key==='Enter'){
   e.preventDefault()
   if(!cleanPlace(e.target.value))return
   if(rows.length===1||rows[0].classList.contains('match-place'))rows[0].click()
   else rows[0].focus()
   return
 }
 if(!['ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault()
 if(input){(e.key==='ArrowUp'?rows.at(-1):rows[0]).focus();return}
 const next=idx+(e.key==='ArrowDown'?1:-1)
 ;(rows[next]||$('q')).focus()
})
function profile(s){
 const holder=el('div'),canvas=el('canvas')
 canvas.width=1020;canvas.height=325;canvas.style.cssText='display:block;width:100%;height:auto;border-radius:10px;touch-action:none;cursor:ew-resize'
 canvas.setAttribute('aria-label','按步行里程绘制的地表起伏，拖动选择起点。')
 holder.append(el('h3',s.name),canvas)
 const ps=s.track.p,y=ps.map(a=>a[2]),hi=Math.ceil(Math.max(...y)/10)*10,lo=Math.floor(Math.min(...y)/10)*10
 const x=a=>78+910*(a[4]/s.track.m),h=a=>254-210*(a-lo)/Math.max(1,hi-lo)
 const c=canvas.getContext('2d'),b=btn('定位到这一点',()=>{$('summary').close();jump(s,u)})
 let u=st.s===s?st.u:0
 function repaint(){
  c.fillStyle='#f2f3e9';c.fillRect(0,0,1020,325)
  c.font='23px sans-serif';c.textAlign='right';c.textBaseline='middle'
  for(const z of [lo,Math.round((lo+hi)/2),hi]){
    c.fillStyle='#65796c';c.fillText(z,67,h(z));c.strokeStyle='#ccd5c9';c.beginPath();c.moveTo(78,h(z));c.lineTo(991,h(z));c.stroke()
  }
  c.beginPath();c.moveTo(78,254);for(const a of ps)c.lineTo(x(a),h(a[2]))
  c.lineTo(988,254);c.closePath();const grad=c.createLinearGradient(0,37,0,260);grad.addColorStop(0,'#5a9e85');grad.addColorStop(1,'#c7ddc8');c.fillStyle=grad;c.fill()
  c.beginPath();ps.forEach((a,i)=>i?c.lineTo(x(a),h(a[2])):c.moveTo(x(a),h(a[2])))
  c.lineWidth=3;c.strokeStyle='#17584b';c.stroke()
  c.fillStyle='#52615b';c.textAlign='left';c.fillText('0 m',78,290);c.textAlign='right';c.fillText(km(s.track.m),988,290)
  const a=T.state(plan,s.start+u*(s.end-s.start)),pos=x(a.pt)
  c.fillStyle='#aa4827';c.fillRect(pos-1.7,32,3.4,224);c.beginPath();c.arc(pos,h(a.pt[2]),8,0,Math.PI*2);c.fill()
  b.textContent=fmt(a.t)+' · 已走 '+km(a.pt[4])+' · 回到地图查看'
 }
 function hit(e){
  const box=canvas.getBoundingClientRect(),px=(e.clientX-box.left)/box.width*1020,d=cap((px-78)/910,0,1)*s.track.m
  let i=1;while(i<ps.length-1&&ps[i][4]<d)i++
  const a=ps[i-1],z=ps[i],r=cap((d-a[4])/(z[4]-a[4]||1),0,1)
  u=cap((a[3]+(z[3]-a[3])*r)/ps.at(-1)[3],0,.999999)
  repaint()
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);hit(e)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))hit(e)}
 repaint();b.className='solid';b.style.cssText='margin:10px 0 12px'
 holder.append(b,el('p','横轴为距离，纵轴为地表模型高程（米）。沿途累计上升约 '+Math.round(s.track.u)+' 米，下降约 '+Math.round(s.track.d)+' 米。栈道或台阶高度可能与地表不同。'))
 return holder
}
function summary(key){
 const p=$('summaryBody');p.replaceChildren()
 if(roam?.active){
   p.append(el('h3','当前查看的是两日行程'))
   p.append(el('p','自选路线与两日行程分别计算。'))
   if(roam.current==='walk'){const a=btn('查看当前自选路线',()=>$('showRoads').click());a.className='solid';p.append(a)}
 }
 if(key&&plan.by[key]?.foot)p.append(profile(plan.by[key]))
 const total=plan.stats.reduce((v,s)=>v+s.m,0)
 p.append(el('h3','两天已绘步行 '+kmC(total)))
 p.append(el('p','其中约 '+kmC(plan.retraced)+' 为再次经过同一已绘路段。只统计步道，不含铁路、索道、未知接驳和检修范围。'))
 for(const d of [0,1]){
  const f=plan.stats[d];if(!f.m)continue
  p.append(el('h3',(d?'周日':'周六')+' · '+kmC(f.m)+' · '+dur(f.minutes)))
  const table=el('table'),tr=el('tr')
  for(const n of ['步道','距离','上升','下降','分'])tr.append(el('th',n))
  table.append(tr)
  for(const s of plan.list.filter(t=>t.foot&&Math.floor(t.a/1440)===d)){
    const line=el('tr')
    for(const n of [s.name,km(s.track.m),Math.round(s.track.u)+'m',Math.round(s.track.d)+'m',String(s.b-s.a)])line.append(el('td',n))
    table.append(line)
  }
  p.append(table)
 }
 p.append(el('p','同一山道往返时间不同。按地表长度、路面类型和累计爬升下降计算，栈道和崖壁偏差可能很大。单独留出了交通、等候和休息。'))
 const a=el('a','核对算法、来源和缺口说明 ›');a.href=card('sources');p.append(a)
 showModal('summary')
}
$('details').onclick=$('report').onclick=()=>summary()
function drawSky(){
 const c=$('sky').getContext('2d'),t=+$('skyScrub').value,[,az,_,app,ridge,d]=S.sky[t-390]
 const W=c.canvas.width,H=c.canvas.height
 const X=a=>66+(a-100)/36*(W-112),Y=v=>H-90-(v+2)*(H-130)/16
 c.clearRect(0,0,W,H)
 const sky=c.createLinearGradient(0,0,0,H)
 sky.addColorStop(0,t<415?'#556a86':'#8faec1');sky.addColorStop(.58,t<415?'#dbb196':'#f7d7ae');sky.addColorStop(1,'#fbe7b6');c.fillStyle=sky;c.fillRect(0,0,W,H)
 c.save();c.beginPath();c.rect(0,0,W,H-62);c.clip()
 c.font='20px sans-serif';c.textBaseline='middle';c.textAlign='right'
 for(const i of [0,5,10]){
   c.strokeStyle='#fffbe188';c.lineWidth=1.5;c.setLineDash(i===0?[]:[5,6]);c.beginPath();c.moveTo(58,Y(i));c.lineTo(W-20,Y(i));c.stroke()
   c.fillStyle='#243e47';c.fillText(i+'°',51,Y(i))
 }
 c.setLineDash([]);const x=X(az),y=Y(app)
 const glow=c.createRadialGradient(x,y,2,x,y,91);glow.addColorStop(0,'#fff9d5');glow.addColorStop(.5,'#ffc56358');glow.addColorStop(1,'#ffe8a400')
 c.fillStyle=glow;c.fillRect(x-95,y-95,190,190);c.fillStyle='#fff9d5';c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fill()
 c.beginPath();c.moveTo(-2,H);for(const [a,h] of S.ridge)c.lineTo(X(a),Y(h));c.lineTo(W+4,H);c.closePath()
 const mountain=c.createLinearGradient(0,75,0,H-38);mountain.addColorStop(0,'#537473');mountain.addColorStop(1,'#163a38');c.fillStyle=mountain;c.fill();c.strokeStyle='#374f49';c.lineWidth=2;c.stroke()
 const above=app+.27>ridge
 c.beginPath();c.setLineDash([6,8]);c.moveTo(x,20);c.lineTo(x,H-65);c.lineWidth=2;c.strokeStyle='#fff9d4b3';c.stroke()
 c.lineWidth=2.2;c.strokeStyle=above?'#f2aa3b':'#ffe3b2';c.beginPath();c.arc(x,y,13,0,Math.PI*2);c.stroke();c.setLineDash([])
 c.beginPath();c.arc(x,Y(ridge),5.5,0,Math.PI*2);c.fillStyle='#fdf1c4';c.fill()
 c.textAlign='left';c.font='600 23px sans-serif';c.fillStyle='#fef5cb';c.fillText('山脊轮廓  /  地表模型',78,H-96)
 c.restore()
 c.fillStyle='#193a36';c.fillRect(0,H-62,W,62);c.fillStyle='#fcf4da';c.textBaseline='middle';c.font='20px sans-serif'
 c.textAlign='left';c.fillText('方位 100°',32,H-30);c.textAlign='center';c.fillText('东南偏东 · '+Math.round(az)+'°',W/2,H-30);c.textAlign='right';c.fillText('136°',W-32,H-30)
 $('skyClock').textContent=fmt(t)
 $('solar3').href=toWorld()+'#sun='+t
 $('solar3').textContent='去 3D 看 '+fmt(t)
 if($('sunview').open&&!roam.active&&plan.flagSun&&plan.by.morning)seek(T.atClock(plan,1440+t),true,true)
 $('skyRead').textContent=(app<-.78?'太阳还在理论地平线以下。':above?'模型中太阳可能已露出山脊，实际仍可能被云雾遮住。':'模型中太阳仍在山脊后面。')+'此刻太阳中心约 '+app.toFixed(1)+'°，前方约 '+(Math.round(d/50)*50)+' 米处地表仰角约 '+ridge.toFixed(1)+'°。'
}
function openSun(minute){
 $('skyScrub').value=Number.isFinite(minute)?cap(Math.round(minute),390,480):['sun','firstlight'].includes(st?.s.key)?cap(Math.round(st.t-1440),390,480):419
 drawSky();$('skipSun').hidden=!plan.flagSun||roam?.active;showModal('sunview');if(!roam.active)save()
}
$('skyOpen').onclick=openSun;$('skyScrub').oninput=drawSky
$('skyScrub').onchange=()=>{if(!roam.active)save()}
$('sunview').onclose=()=>{if(!$('sunview').open)save()}
$('skipSun').onclick=()=>{$('sunview').close();apply({...plan.o,dawn:false},'dawn')}
function media(title,src){
 $('mediaTitle').textContent=title;showModal('media')
 const frame=el('iframe');frame.title=title;frame.src=src;frame.referrerPolicy='no-referrer';$('mediaBody').replaceChildren(frame)
}
$('dawnArt').onclick=()=>media('云海美术小样 · 非真实地形与天气','./dawn.html')
$('media').onclose=()=>{$('mediaBody').replaceChildren();liveMedia?.();liveMedia=null}
$('satellite').onclick=()=>{
 $('collection').close();satelliteLayer(true,true);save()
}
function changeOptions(options,rebuild=false){
 if(rebuild){apply(options);return}
 plan=T.itinerary(options);refreshNotice()
}
function backToTrip(options,clock,key){
 plan=T.itinerary(options);st=null
 map.setPlan(plan);drawTimeline()
 if(mode!=='relief')map.show('relief')
 $('follow').hidden=false
 const pos=key?T.anchor(plan,key).start:T.atClock(plan,clock||435)
 seek(pos,true,true);map.resize();map.leg(false,false);map.update();save()
 if(plan.alerts.length)toast(plan.alerts[0],4000)
}
roam=window.HS_ROAM.install({map,modal:showModal,toast,planOptions:()=>plan.o,onOptions:changeOptions,returnToTrip:backToTrip,suspend:pause,showScope:highlightScope,tripClock:()=>st?.t||435,suffix,viewKey,closeSide,detailPlace:()=>
 $('point').open&&(Object.hasOwn(F.p,selected)||T.names.includes(selected)||book.by.has(selected))?selected:map.spotlight||null,onRisk:name=>{
  $('follow').hidden=name!=='walk';refreshNotice()
  $('risk').href=card('sources')
}})
restrictions=window.HS_RESTRICTIONS.install({map,modal:showModal,options:()=>roam?.options||plan.o,focusRelief:()=>{
 if(mode!=='relief')map.show('relief')
 toast('')
}})
function restore(){
 pause();for(const d of $$('dialog[open]'))d.close();roam.reset();$('follow').hidden=false
 const raw=location.hash.slice(1),args=new URLSearchParams(raw)
 if(mode!=='relief')map.show('relief')
 plan=T.itinerary(T.defaults(location.search));st=null
 const round=T.recover(plan,location.search,raw)
 const v=round.paper,want=v==='satellite'||v==='swipe'
 if(satOn!==want||scanner.split!==(v==='swipe'))satelliteLayer(want,v==='swipe')
 map.setPlan(plan);drawTimeline()
 if(round.value!=null){
    seek(round.value,true,true)
    if(v==='official')map.show('paper')
    if(round.notice)toast(round.notice,4100)
    save();return
 }
 const bridge=!args.has('from')&&round.from!=null?'&from='+round.from.toFixed(2):''
 if(args.has('closures')){
    roam.enter('explore'+(args.has('from')?'&from='+encodeURIComponent(args.get('from')):bridge),plan.o)
    restrictions.direct(args.get('closures'));return
 }
 if(args.has('sun')&&/^\d{1,4}$/.test(args.get('sun'))){
   const minute=cap(Number(args.get('sun')),390,480)
   if(plan.flagSun&&plan.by.morning)seek(T.atClock(plan,1440+minute),true,true)
   else seek(T.anchor(plan,'dawn').start,true,true)
   openSun(minute);return
 }
 if(args.has('ride')){
    const line=args.get('ride')
    roam.enter('explore'+bridge,plan.o)
    if(T.names.includes(line)){map.locate(line,false);map.choose(line)}
    else toast('未找到这条索道，已回到全山。')
    return
 }
 if(raw==='transfer'){
    seek((plan.by.interchange||plan.by.halt||plan.list[0]).start,true,true)
    openBus(plan.o,false);return
 }
 if(args.has('place')){
   const requested=args.get('place'),name=realPlace(requested)
   roam.enter('explore'+(args.has('from')?'&from='+encodeURIComponent(args.get('from')):bridge),plan.o)
   const paper=args.get('view')==='official'?'paper':args.get('view')==='figure2'?'figure2':''
   if(book.by.has(name)&&paper&&book.source(name,paper)){
     showBook(paper,name,true)
   }else if(Object.hasOwn(F.p,name)||T.names.includes(name)||book.by.has(name)){
     if(book.by.has(name))showBook('relief',name)
     else map.locate(name,false)
     map.choose(name)
   }else toast('没对上这个地名，请点放大镜查找。')
   return
 }
 if(roam.enter(raw+bridge,plan.o)){if(v==='official')map.show('paper');return}
 if(args.has('at')&&Number.isFinite(+args.get('at')))seek(T.atClock(plan,+args.get('at')),true,true)
 else if(raw&&raw!=='official')seek(T.anchor(plan,raw).start,true,true)
 else {seek(0);map.frameTo('all',false)}
 if(raw==='official'||args.get('view')==='official')map.show('paper')
}
window.addEventListener('hashchange',restore)
window.addEventListener('resize',()=>{ticks();refreshNotice();if(!small())closeSide();map.update()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();save()}})
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&mobileOpen){closeSide();return}
 if(e.key==='Escape'&&!$$('dialog[open]').length&&restrictions.active){
   e.preventDefault();$('ruleBack').click();return
 }
 if(e.key==='Escape'&&!$$('dialog[open]').length&&!roam?.active&&zoomed()){$('precision').click();return}
 if($$('dialog[open]').length||e.target.matches('input,button,select,textarea,a,canvas'))return
 if(roam?.keys(e))return
 if(e.code==='Space'){e.preventDefault();start()}
 if(e.key==='ArrowRight'){e.preventDefault();jump(st.next)}
 if(e.key==='ArrowLeft'){e.preventDefault();jump(st.prev)}
})
new ResizeObserver(ticks).observe($('track'))
restore()
})()

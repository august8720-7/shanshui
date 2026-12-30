/* 轻量地图导航：延用同一张画布，转向和海拔定位取同版 3D 步道路网。
 * 2D 即使没有 WebGL，也能查路、逆行预演、比较和模拟封闭。 */
(function(root){
'use strict'
const T=root.HS_PLAN,R=root.HS_ROUTES,F=root.HS_FIELD,D=root.HS_DESCENT
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)]
const el=(n,t,c)=>{const v=document.createElement(n);if(t!=null)v.textContent=t;if(c)v.className=c;return v}
const nameOf=n=>R.aliases[n]||n
const meters=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
const dur=t=>t<1&&t>0?'不足 1 分':t<60?Math.ceil(t)+' 分钟':Math.floor(Math.ceil(t)/60)+' 小时'+(Math.ceil(t)%60?' '+Math.ceil(t)%60+' 分':'')
const rise=(k)=>Math.round(k)+' m'
const trips={east:['十八罗汉峰站','石笋矼','排云型旅'],hotel:['排云型旅','丹霞峰'],A:['十八罗汉峰站','石笋矼'],B:['北海','排云型旅','丹霞峰','排云型旅']}
const stations = {east:'rEast',yungu:'rYungu',yuping:'rYuping'}
const priority='排云型旅 丹霞峰 十八罗汉峰站 石笋矼 北海 白鹅岭站 白云宾馆 光明顶 飞来石 迎客松 玉屏站'.split(' ')
const main=location.protocol==='file:'?'./index.html':'./'
const href=(o,names,d,eye=false,t=435,v='',lens='')=>main+T.ferry(o,t,'',v)+'#walk='+encodeURIComponent(names.join(','))+'&d='+d.toFixed(2)+(eye?'&eye=1':lens==='eye'||lens==='iso'?'&lens='+lens:'')
const clone=o=>({...o,bans:[...o.bans],stops:[...o.stops]})
function install({map,modal,toast,planOptions,onOptions,returnToTrip,suspend,showScope,tripClock,suffix,viewKey,onRisk,closeSide,detailPlace}){
 let backPair=null,state='',o=clone(planOptions()),present=null,compPair=null,metersNow=0,at=null,lastTravel=null,autoStop=true
 let tripResume=0,play=false,anim=0,then=0,rate=32,stopAtNode=null,pending=[],priorNames=null,touch=false
 let retainedLens=''
 let pendingStart=null,timer=0,kilometers=0,chosen=null,top=null,retainedId='',pendingFocus=false
 const getOpts=()=>state?clone(o):clone(planOptions())
 function validMode(hash){return hash==='descent'||hash.startsWith('descent&')||hash==='explore'||hash==='compare'||hash.startsWith('walk=')||hash.startsWith('explore&')||hash.startsWith('compare&')}
 function anchor(){
   const poi=state==='explore'?detailPlace?.():null
   const key=poi?'place='+encodeURIComponent(poi):state==='walk'&&present?'walk='+encodeURIComponent(present.names.join(','))+'&d='+metersNow.toFixed(2)+(retainedLens?'&lens='+retainedLens:''):state
   return key+(['descent','compare'].includes(state)&&!$('dual').hidden&&+$('dualRange').value>0?'&t='+$('dualRange').value:'')+(tripResume>0?'&from='+tripResume.toFixed(2):'')+suffix()
 }
 function save(){
   if(!state||location.protocol==='file:')return
   clearTimeout(timer)
   try{history.replaceState({},'',location.pathname+T.query(o)+'#'+anchor())}catch{}
 }
 function pause(){
   play=false;cancelAnimationFrame(anim);then=0
   $('toggleWalk').textContent=present&&metersNow>=present.track.m-.01?'重播':stopAtNode?'继续':'播放'
   $('toggleWalk').setAttribute('aria-pressed','false')
 }
 function shell(name,options){
   if(!state)tripResume=tripClock()
   pause();suspend();closeSide();toast('');map.duo([])
   backPair=null;$('leaveWalk').textContent='全山'
   const alt=name==='descent',both=name==='compare'||alt
   $('dual').hidden=true
   state=name;o=clone(options);onOptions(o)
   present=null;compPair=null;stopAtNode=null;at=null;chosen=null
   $('app').classList.add('roaming')
   for(const f of ['explore','walk','compare','descent'])$('app').classList.toggle(f,name===f||f==='compare'&&both)
   $('returnTrip').hidden=false
   $('roamBar').hidden=false
   $('roamHome').hidden=name!=='explore';$('rCompare').hidden=!both;$('roamFocus').hidden=name!=='walk'
   $('trailTitle').textContent=name==='explore'?'全山导览':alt?'下山对比':name==='compare'?'两线比较':'步道预演'
   const l=$('key');l.querySelector('.legSat').textContent=alt?'A 光明顶':name==='compare'?'A 排云':'当前路线';l.querySelector('.legSun').textContent=alt?'B 黑虎松':'B 白云'
   $('dualHeading').textContent=alt?'排云 → 云谷上站':'从云谷上站出发'
   $('comparePlan').textContent=alt?'选方案':'自选'
   $('comparePlan').classList.toggle('solid',alt)
   if(map.mode!=='relief')map.show('relief')
   map.blank(R.empty(o));map.update()
   $('world').href=main+T.ferry(o,tripResume,'',viewKey())
   onRisk(name)
 }
 function reset(){
   if(!state)return
   pause();clearTimeout(timer);state='';present=null;at=null;compPair=null;stopAtNode=null
   $('app').classList.remove('roaming','walk','explore','compare','descent');backPair=null;map.duo([]);toast('')
   $('roamBar').hidden=true;$('returnTrip').hidden=true
   $('trailTitle').textContent='我的行程'
   $('key').querySelector('.legSat').textContent='周六'
   $('key').querySelector('.legSun').textContent='周日预案'
   map.update()
 }
 function leave(key){
   if(!state)return
   const o1=getOpts();reset();returnToTrip(o1,tripResume,key)
 }
 $('returnTrip').onclick=()=>leave()
 function showOverview(options,message){
   shell('explore',options)
   $('exploreTitle').textContent=message?'这条路先不走':'先看全山，再选一段走走'
   $('exploreHelp').textContent=message||'点地名定起终点。红线不走，待核路段不连线。'
   $('exploreHelp').style.color=message?'#963e21':''
   layout(()=>map.frameTo('all',false))
 }
 function layout(fn){
   const snapshot=state;map.resize()
   if(fn)fn()
   map.update();showScope();save()
   requestAnimationFrame(()=>{
    if(snapshot!==state)return
    map.resize();map.update();showScope()
    if(state==='walk'&&present)profile()
   })
 }
 function compare(opts=getOpts(),t=0){
   shell('compare',opts)
   compPair=R.compare(o)
   map.blank(compPair.plan)
   let [a,b]=compPair.list
   for(const [i,key] of ['rA','rB'].entries()){
     const e=$(key),r=compPair.list[i],name=i?'B　白云宾馆':'A　排云型旅'
     e.disabled=!!r.error;e.replaceChildren()
     if(r.error){e.append(el('b',name),el('span','暂不通'),el('small',r.error));continue}
     const t=r.track
     let way=r.stopNames.slice(1,-1).filter(n=>n!=='北海宾馆'&&n!=='西海饭店').join('、')
     if(!way)way='已绘山脊步道'
     e.append(el('b',name+''), el('span',meters(t.m)+' · '+t.min+' 分'),el('small','↑'+rise(t.u).replace(' ','')+' 　↓'+rise(t.d).replace(' ','')),el('small','经'+way))
     e.onclick=()=>walkFromCompare(r)
   }
   const text=(a.error||b.error)?'存在封路或停运，不作两线优劣判断。':(()=>{
     const M=b.track.m-a.track.m,U=b.track.u-a.track.u,D=b.track.min-a.track.min
     const m=Math.abs(M)<.5?'两线等长':'白云线'+(M>0?'多走':'少走')+rise(Math.abs(M))
     return m+'，'+(U>=0?'多爬':'少爬')+rise(Math.abs(U))+'，'+(D>=0?'多用':'少用')+Math.abs(D)+' 分。'
   })()
   $('rDifference').textContent=text
   layout(()=>map.fitRoutes(compPair.plan.list.map(s=>s.track.p)))
   simClock(t);save()
 }
 function doubleClock(value){
   if(!compPair||!['descent','compare'].includes(state))return
   const tracks=compPair.list
   const pointer=tracks.map((r,i)=>{
     if(r.error){$('meter'+i).textContent='';return null}
     const step=D.at(r,+value),left=Math.max(0,r.track.m-step.pt[4]),end=step.done
     const where=step.nextName, label=end?'到步道末端':'行进中'
     const status=end?label:'还剩 '+meters(left)
     $('meter'+i).textContent=status
     $('r'+(i?'B':'A')).setAttribute('data-left',status)
     $('meter'+i).title=end?'接驳到门口仍需现场确认':'下一个参照地物：'+where
     return {pt:step.pt,step,r,key:i?'B':'A',flag:i?'other':'sat',done:end}
   })
   $('dualClock').textContent=+value+' 分'
   const msg=pointer.map((x,i)=>!x?null:x.key+' '+$('meter'+i).textContent).filter(Boolean).join('，')
   $('dualRange').setAttribute('aria-valuetext','步行 '+value+' 分钟。'+msg)
   map.duo(pointer)
 }
 function simClock(t){
   const [a,b]=compPair.list
   const run=compPair.list.filter(r=>!r.error)
   $('dual').hidden=run.length<2;for(const id of ['rA','rB'])$(id).removeAttribute('data-left')
   if(run.length<2){map.duo([]);return}
   const top=Math.max(a.track.min,b.track.min)
   $('dualRange').max=top
   $('dualRange').value=T.cap(Math.round(Number(t)||0),0,top)
   doubleClock($('dualRange').value)
 }
 $('dualRange').oninput=e=>doubleClock(e.currentTarget.value)
 $('dualRange').onchange=()=>save()
 function descent(opts=getOpts(),t=0){
   shell('descent',opts)
   compPair=D.pair(o)
   map.blank(compPair.plan)
   const [a,b]=compPair.list
   for(const [i,id] of ['rA','rB'].entries()){
     const e=$(id),r=compPair.list[i],first=i?'B　':'A　'
     e.disabled=!!r.error
     e.replaceChildren()
     e.onclick=null
     if(r.error){e.append(el('b',first+r.title),el('span','暂停此案'),el('small',r.error));continue}
     const t=r.track
     const repeat=r.overlap===null?'周六行程已中断':'重走周六 '+meters(r.overlap)
     e.append(el('b',first+r.title),el('span',meters(t.m)+' · '+t.min+' 分'),el('small','↑'+rise(t.u).replace(' ','')+' 　↓'+rise(t.d).replace(' ','')),el('small',repeat))
     e.onclick=()=>walkFromCompare(r)
   }
   const split=D.split(compPair)
   let summary='只看图上路线，不代表雪天放行。'
   if(!a.error&&!b.error){
     const gap=a.track.u-b.track.u
     const m=split?Math.round(split.meters):0
     const benefit=compPair.historyKnown?(b.overlap-a.overlap):null
     const saved=benefit>0?'少走 '+Math.round(benefit)+' 米回头路，':''
     summary=(m?'同走 '+m+' 米后分开。':'')+'A '+saved+'多爬 '+Math.round(gap)+' 米。'
   }else if(!compPair.plan.list.length)summary='两案都不通。向前台确认下撤，不去停运站碰运气。'
   else summary='有一案受限。另一案也须问清步道、索道和景交。'
   $('rDifference').textContent=summary
   layout(()=>map.fitRoutes(compPair.plan.list.map(s=>s.track.p)))
   simClock(t);save()
 }
 function walkFromCompare(r){
   if(!r||r.error)return
   const t=$('dual').hidden?0:+$('dualRange').value
   const d=t?D.at(r,t).pt[4]:0
   const was=state
   openWalk(r.names,getOpts(),d,d>0)
   if(state!=='walk')return
   backPair={was,t}
   $('leaveWalk').textContent='回比较'
 }
 function optionsForExit(){
   if(!compPair||state!=='descent')return
   const box=$('exitChoices');box.replaceChildren()
   for(const r of [...compPair.list,compPair.east]){
     const title=r.id==='eastback'?'C　东海原侧下山':(r.id==='north'?'B　':'A　')+r.title+' · 云谷下'
     const h=el('section');box.append(h)
     h.append(el('h3',title))
     if(r.error){h.append(el('p',r.error,'danger'));continue}
     const f={...o,route:r.id},p=T.itinerary(f)
     const service=p.by.yungu||p.by.eastdown
     const times=service?'08:30 出发，预计 '+T.fmt(p.by.queue.a)+' 到步道末端。'+(r.rest?'含顶上停留 '+r.rest+' 分。':'')+'另留 45 分接驳排队，约 '+T.fmt(service.a)+' 乘索道。':'目前的行程没有到达排云，不能直接套用。'
     const line=el('p',meters(r.track.m)+' · 步行 '+r.track.min+' 分 · ↑ '+rise(r.track.u)+'　↓ '+rise(r.track.d)+(r.overlap==null?'':' · 重走周六 '+meters(r.overlap)),'tint')
     h.append(line,el('p',times),el('p','酒店和站口分别约有 '+r.hotelGap+'、'+r.gateGap+' 米定位差，不画接驳线。'+(r.id==='eastback'?'需问清轩辕云道能否反向通行；东门接驳另核。':'白鹅岭站下至云谷寺，换景交去汤口。')))
     const actions=el('div',null,'r-links')
     const view=el('button','只看步道')
     view.onclick=()=>{$('exitMenu').close();$('dualRange').value=0;walkFromCompare(r)}
     actions.append(view)
     if(service){
       const choose=el('button','按此预演周日','solid')
       choose.id='exit-'+r.id
       choose.onclick=()=>{
         $('exitMenu').close()
         reset();returnToTrip(f,1950,'south')
         toast('已切换为下山预演。先确认步道、索道及景交；无明确答复留店询问。',4200)
       }
       actions.append(choose)
     }
     h.append(actions)
   }
   modal('exitMenu')
 }
 $('comparePlan').onclick=()=>state==='descent'?optionsForExit():configure(['白鹅岭站','排云型旅'])
 $('cmpHome').onclick=()=>compare()
 $('exitHome').onclick=()=>descent()
 for(const id of ['cmpForm','exitForm'])$(id).onclick=()=>{
   const f=readForm();$('planner').close()
   if(id==='cmpForm')compare(f.o);else descent(f.o)
 }
 $('compareAll').onclick=()=>showOverview(o)
 $('leaveWalk').onclick=()=>{
   if(!backPair){showOverview(o);return}
   const {was,t}=backPair
   if(was==='descent')descent(o,t);else compare(o,t)
 }
 $('exitEdit').onclick=()=>{$('exitMenu').close();configure(['排云型旅','白鹅岭站'])}

 function openWalk(names,opts=getOpts(),d=0,focus=false,lens=''){
   retainedLens=lens==='eye'||lens==='iso'?lens:''
   const r=R.resume(names,opts)
   if(r.error){priorNames=names.filter(n=>F.p[n]);showOverview(opts,r.error);return}
   shell('walk',opts);present=r;priorNames=r.names;map.setPlan(r)
   const t=r.track
   $('roamTitle').textContent=nameOf(r.names[0])+' → '+nameOf(r.names.at(-1))+(r.names[0]===r.names.at(-1)?' · 往返':'')
   if(r.names[0]===r.names.at(-1))$('roamTitle').textContent=nameOf(r.names[0])+' ↔ '+nameOf(r.names[1])
   $('roamStats').textContent=meters(t.m)+' · '+dur(t.min)+' · ↑ '+rise(t.u)+'　↓ '+rise(t.d)+(o.rate>1?' · 慢行':'')
   $('roamRange').max=t.m;$('roamRange').value=0
   $('toggleWalk').textContent='播放'
   layout(()=>{
     seek(d,false,false)
     if(focus)map.leg(false,true);else map.leg(false,false)
   })
   if(r.boundary)toast('仅演示已绘一侧。百步云梯接驳待核，切勿跨过缺口。',4200)
   else if(names.includes('丹霞峰'))toast('预演不代表开放。雪、雾、结冰或未获前台确认时，不登峰。',3600)
 }
 function enter(raw,options){
   if(!validMode(raw))return false
   const a=new URLSearchParams(raw),d=Number(a.get('d'))||0
   if(a.has('walk'))openWalk(a.get('walk').split(','),options,Number.isFinite(d)?Math.max(0,d):0,d>0,a.get('lens'))
   else if(a.has('compare'))compare(options,+a.get('t'))
   else if(a.has('descent'))descent(options,+a.get('t'))
   else showOverview(options)
   if(a.has('from')&&Number.isFinite(Number(a.get('from')))){tripResume=T.cap(Number(a.get('from')),435,2640)
     $('world').href=main+T.ferry(o,tripResume,'',viewKey())
     if(present)$('stepTo3').href=href(o,present.names,metersNow,false,tripResume,viewKey(),retainedLens)
     save()}
   return true
 }
 function currentDistance(){return metersNow}
 function reveal(c,focus=true){
   pause();stopAtNode=c;seek(c.d,false,true)
   map.leg(true,focus);save()
 }
 function seek(d,pin=false,stay=false){
   if(!present)return
   const r=present,t=r.track
   metersNow=T.cap(d,0,t.m);at=r.at(metersNow)
   const curr=r.active(metersNow),edge=r.chain[curr.j]
   const next=r.preview.find(n=>n.d>metersNow+.05)
   if(!stay&&stopAtNode&&Math.abs(stopAtNode.d-metersNow)>.04)stopAtNode=null
   const done=metersNow>=t.m-.05,held=stopAtNode&&Math.abs(stopAtNode.d-metersNow)<.04
   const here=held||curr.d>=metersNow-.55&&curr.fork
   const open=here&&curr.fork?curr:r.choices.find(a=>a.d>metersNow+.04)
   chosen=open||null
   $('openChoices').disabled=!open
   $('openChoices').textContent=here&&open?'看此岔口':'看岔路'
   $('openChoices').dataset.turn=String(!!(here&&open))
   $('nextFork').disabled=done
   $('backFork').disabled=metersNow<.05
   const remain=Math.max(0,t.m-metersNow)
   $('roamRange').value=metersNow
   $('roamRange').setAttribute('aria-valuetext','已走 '+meters(metersNow)+'，剩余 '+meters(remain))
   $('roamMeters').textContent='已走 '+meters(metersNow)
   $('roamClock').textContent=done?'到达':'还需约 '+Math.max(1,Math.ceil((1-at.u)*t.min-1e-6))+' 分'
   $('roamElev').textContent='地表 '+rise(at.pt[2])
   const startGap=F.p[r.names[0]]?.gap,endGap=F.p[r.names.at(-1)]?.gap
   const info=done?endGap>=5?'距地物中心约 '+endGap+' 米，接驳看现场。':'到达已绘路端，最后接驳看现场。':metersNow<2&&startGap>=5?'接驳约 '+startGap+' 米待核 · 已绘段先往'+R.compass(r.nodes[0].outAngle):here&&curr.fork?
    curr.displayName+' · '+curr.instruction+'，往'+nameOf(curr.next):
    next?R.roadNames[edge?.type]+' · '+meters(next.d-metersNow)+' 后'+(next.j===r.chain.length?'到已绘终点':next.fork?next.instruction:'到'+next.displayName):
    '已到步道端点'
   const text=r.boundary?'不越过断点 · '+(done?'到已绘端点':info):info
   $('roamGuide').textContent=text;$('roamGuide').title=text
   $('stepTo3').href=href(o,r.names,metersNow,false,tripResume,viewKey(),retainedLens)
   if(!play)$('toggleWalk').textContent=done?'重播':held?'继续':'播放'
   map.draw(at,{fly:pin,instant:true});profile()
 }
 function profile(){
   if(!present||!at)return
   const canvas=$('roamProfile'),c=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1)
   if(w<3||h<3)return
   if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
   c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h)
   const tr=present.track
   if(!tr.bounds){let l=Infinity,r=-l;for(const p of tr.p){l=Math.min(l,p[2]);r=Math.max(r,p[2])}tr.bounds=[l,r]}
   const [lo,hi]=tr.bounds,x=p=>w*p[4]/tr.m,y=p=>h-5-(h-11)*(p[2]-lo)/Math.max(1,hi-lo)
   if(!tr.profiles)tr.profiles=new Map
   const id=w+':'+h
   if(!tr.profiles.has(id)){
     const p=new Path2D();let last=-10
     for(let i=0;i<tr.p.length;i++){
        const u=tr.p[i],xx=x(u);if(xx-last<.65&&i!==tr.p.length-1)continue
        if(!i)p.moveTo(xx,y(u));else p.lineTo(xx,y(u));last=xx
     }
     const fill=new Path2D(p);fill.lineTo(w,h);fill.lineTo(0,h);fill.closePath()
     if(tr.profiles.size>3)tr.profiles.clear()
     tr.profiles.set(id,{p,fill})
   }
   const {p,fill}=tr.profiles.get(id)
   c.fillStyle='#d3e0c9';c.fill(fill);c.lineWidth=1.6;c.strokeStyle='#688566';c.stroke(p)
   const m=x(at.pt)
   c.save();c.beginPath();c.rect(0,0,m,h);c.clip()
   c.fillStyle='#84b39c';c.fill(fill);c.strokeStyle='#17634c';c.stroke(p);c.restore()
   for(const a of present.choices)if(a.prefer){c.fillStyle='#826333aa';c.fillRect(w*a.d/tr.m-.6,h-5,1.2,5)}
   c.fillStyle='#165341';c.fillRect(m-1.1,0,2.2,h)
 }
 function tick(now){
   if(!play||!present)return
   const dt=then?T.cap((now-then)/1000,0,.18):0;then=now
   const r=present,t=r.track,sp=T.state(r,Math.min(r.max,at.v+dt*rate/60))
   const next=sp.pt[4]
   if(autoStop){
      const hold=r.choices.find(n=>n.prefer&&n.d>metersNow+.005&&n.d<=next+.005)
      if(hold){reveal(hold,true);return}
   }
   seek(next)
   if(next>=t.m-.05){pause();seek(t.m);save();return}
   anim=requestAnimationFrame(tick)
 }
 function toggle(){
  if(!present)return
  if(play){pause();save();return}
  if(metersNow>=present.track.m-.05)seek(0,true)
  play=true;stopAtNode=null;then=0
  $('toggleWalk').textContent='暂停';$('toggleWalk').setAttribute('aria-pressed','true')
  if(!map.lock)map.leg(true,present.track.m>640)
  anim=requestAnimationFrame(tick)
 }
 function hop(next){
   if(!present)return
   const p=present.preview,a=next?p.find(e=>e.d>metersNow+.10):p.slice().reverse().find(e=>e.d<metersNow-.10)
   reveal(a||(next?p.at(-1):p[0]))
 }
 $('toggleWalk').onclick=toggle
 $('walkSpeed').onclick=()=>{rate=rate===32?96:rate===96?1:rate===1?8:32;$('walkSpeed').textContent=rate+'×';toast('预演 1 秒 ≈ 步行 '+rate+' 秒；步行用时估算不变。',2100)}
 $('backFork').onclick=()=>hop(false);$('nextFork').onclick=()=>hop(true)
 $('reverseWalk').onclick=()=>{
   if(!present)return
   const r=present,back=r.names.slice().reverse()
   openWalk(back,o,0,false);toast('从另一端出发，按返程方向重算转弯和时间。',2500)
 }
 $('roamRange').onpointerdown=()=>{pause();touch=true}
 $('roamRange').oninput=e=>{pause();seek(+e.target.value,!map.lock)}
 $('roamRange').onchange=()=>{touch=false;save()}
 $('stepTo3').onpointerdown=()=>{pause();if(present)$('stepTo3').href=href(o,present.names,metersNow,false,tripResume,viewKey(),retainedLens);save()}
 function wheel(e,force=false){
   if(!state)return false
   if(!present||!force||e.ctrlKey||e.metaKey)return false
   pause()
   const delta=e.deltaY*(e.deltaMode===1?15:1)
   seek(metersNow+T.cap(delta*.15,-60,60),!map.lock)
   clearTimeout(timer);timer=setTimeout(save,200)
   return true
 }
 $('roamLine').addEventListener('wheel',e=>{if(wheel(e,true))e.preventDefault()},{passive:false})
 new ResizeObserver(profile).observe($('roamLine'))
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state){pause();save()}})


 function readForm(){
   const opts=getOpts()
   opts.stops=Object.keys(stations).filter(k=>$(stations[k]).checked)
   opts.bans=[...pending];opts.rate=$('rPace').checked?1.5:1
   const names=[$('rFrom').value,$('rVia1').value,$('rowVia2').hidden?'':$('rVia2').value,$('rTo').value].filter(Boolean)
   return {o:opts,names}
 }
 function picker(){
   for(const id of ['rFrom','rVia1','rVia2','rTo']){
    const select=$(id),via=id.startsWith('rVia')
    select.replaceChildren()
    if(via)select.append(new Option('不指定',''))
    const groups=new Map
    const all=R.options(T.defaults())
    for(const name of [...new Set([...priority.filter(n=>all.includes(n)),...all])]){
     const r=priority.includes(name)?'常用地点':F.p[name].r
     if(!groups.has(r)){
       const node=el('optgroup');node.label=r;groups.set(r,node);select.append(node)
     }
     const label=R.aliases[name]?name+'（'+R.aliases[name]+'）':name
     groups.get(r).append(new Option(label,name))
    }
   }
 }
 function formNames(names){
   for(const n of $$('option[data-temp]'))n.remove()
   const half=R.boundary(names)
   if(half){
     const point=names.find(n=>/^路口/.test(n))
     for(const id of ['rFrom','rTo']){
       const t=new Option(nameOf(point)+'（仅核对）',point);t.dataset.temp='yes';$(id).append(t)
     }
   }
   const list=half?names.slice():names.filter(n=>R.options(T.defaults()).includes(n)).slice(0,4)
   if(list.length<2)list.splice(0,list.length,...trips.hotel)
   $('rFrom').value=list[0];$('rTo').value=list.at(-1)
   $('rVia1').value=list.length>=3?list[1]:''
   $('rVia2').value=list.length>=4?list[2]:''
   $('rowVia2').hidden=list.length<4
   $('moreVia').textContent=$('rowVia2').hidden?'＋ 再加一站':'− 去掉第二站'
   updateForm()
 }
 function missing(list){
   const rows=list.filter(n=>F.p[n]?.gap>=5).map(n=>nameOf(n)+'约 '+F.p[n].gap+' 米')
   return rows.length?'地物中心到已绘路端：'+rows.join('、')+'。不补画未知接驳。':''
 }
 function updateForm(){
   const data=readForm(),r=R.resume(data.names,data.o),a=$('choiceResult'),alert=$('routeGaps'),k=pending.length+data.o.stops.length
   $('rClear').hidden=!k
   $('restrictionCopy').textContent=pending.length?'另有 '+pending.length+' 条自选封路。清除模拟不会解除景区公告管制。':'没有自选封闭步道。'
   $('simCount').textContent=k?'· '+k+' 项':''
   $('startRoute').disabled=!!r.error
   a.classList.toggle('blocked',!!r.error)
   a.textContent=r.error||meters(r.track.m)+'　'+dur(r.track.min)+'　↑ '+rise(r.track.u)+'　↓ '+rise(r.track.d)
   alert.textContent=r.error?'换一段已连通的步道；当前没有可预演的路线。':missing(data.names)
   if(r.boundary)alert.textContent='仅核对百步云梯一侧，不连穿未核实范围。'+alert.textContent
   if(!r.error&&r.repeat>4)alert.textContent+=' 约有 '+meters(r.repeat)+' 重复路段。'
   alert.hidden=!alert.textContent
 }
 function configure(names=priorNames||trips.hotel){
   const opts=getOpts()
   pause();pending=[...opts.bans];$('rPace').checked=opts.rate>1;$('rPause').checked=autoStop
   for(const [k,id] of Object.entries(stations))$(id).checked=opts.stops.includes(k)
   $('routeSim').open=opts.bans.length+opts.stops.length>0
   formNames(names);modal('planner')
 }
 $('moreVia').onclick=()=>{
   const open=$('rowVia2').hidden
   $('rowVia2').hidden=!open;if(!open)$('rVia2').value=''
   $('moreVia').textContent=open?'− 去掉第二站':'＋ 再加一站'
   updateForm()
 }
 $('walkForm').onchange=updateForm
 $('walkForm').onsubmit=e=>{
    e.preventDefault()
    const {names,o}=readForm(),r=R.resume(names,o)
    if(r.error){updateForm();return}
    autoStop=$('rPause').checked
    $('planner').close();openWalk(names,o)
 }
 $('rClear').onclick=()=>{pending=[];for(const id of Object.values(stations))$(id).checked=false;updateForm()}
 $('reverseForm').onclick=()=>formNames(readForm().names.reverse())
 $('planAll').onclick=()=>{const f=readForm();$('planner').close();showOverview(f.o)}
 $('openRoam').onclick=()=>$('planner').open?null:configure()
 $('chooseWalk').onclick=()=>configure()
 $('planWalk').onclick=()=>configure()
 $('roadOptions').onclick=()=>configure()
 $('roadLeave').onclick=()=>{$('directions').close();showOverview(o)}
 for(const b of $$('[data-route]'))b.onclick=()=>{
   const ns=trips[b.dataset.route]
   if($('planner').open)formNames(ns)
   else openWalk(ns)
 }
 function changed(opts){
   if(!state){onOptions(opts,true);return}
   if(state==='walk'&&present)openWalk(present.names,opts)
   else if(state==='compare')compare(opts)
   else if(state==='descent')descent(opts)
   else showOverview(opts)
 }
 function setBan(id){
   const f=F.net[id]
   if(!f||f.closed)return
   const opts=getOpts(),was=opts.bans.includes(id)
   opts.bans=was?opts.bans.filter(i=>i!==id):[...opts.bans,id]
   const before=present?.track?.m
   changed(opts)
   const msg=before&&present?' 重算后约 '+meters(present.track.m)+'。':before?' 没有连续替代路。':''
   toast((was?'已撤销这段模拟。':'已封闭这段模拟道路。')+msg,3700)
 }
 function inspect(key,control){
   const id=/^[!:]\d+$/.test(key)?Number(key.slice(1)):-1,edge=F.net[id]
   const opts=getOpts(),why=R.reason(key,opts),show=!why&&!!F.p[key],can=!!edge&&!edge.closed
   $('pointSwitches').hidden=!show&&!can
   $('pointFrom').hidden=!show;$('pointTo').hidden=!show
   $('pointToggle').hidden=!can
   if(show){
      $('pointFrom').onclick=()=>{
       const n=present?.names.at(-1)||'排云型旅'
       $('point').close();configure([key,key===n?(key==='排云型旅'?'丹霞峰':'排云型旅'):n])
      }
      $('pointTo').onclick=()=>{
       const n=present?.names[0]||'排云型旅'
       $('point').close();configure([key===n?(key==='排云型旅'?'十八罗汉峰站':'排云型旅'):n,key])
      }
   }
   if(can){
     $('pointToggle').textContent=opts.bans.includes(id)?'撤销这段模拟封闭':'模拟封闭这段'
     $('pointToggle').onclick=()=>{$('point').close();setBan(id)}
   }
   if(state){
    $('pointGo').hidden=true
    if(control&&control.s){
       $('pointGo').hidden=false;$('pointGo').textContent='看行程'
       $('pointGo').onclick=()=>{$('point').close();leave(control.s.key)}
    }
   }else $('pointGo').textContent='看这一段'
 }
 function compass(c,roads){
   const g=$('forkCompass').getContext('2d'),s=380,m=s*.5
   g.fillStyle='#eef3e8';g.fillRect(0,0,s,s)
   g.lineCap=g.lineJoin='round'
   const stroke=(x,y,r,color,l)=>{g.strokeStyle=color;g.lineWidth=l;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke()}
   for(let r of [67,133])stroke(m,m,r,'#ccd9c9',1.8)
   g.lineWidth=1.5;g.strokeStyle='#aebfaf';g.setLineDash([6,9]);g.beginPath();g.moveTo(m,39);g.lineTo(m,342);g.stroke();g.setLineDash([])
   const central=roads.filter(a=>a.selected)
   const order=roads.filter(a=>!a.selected).concat(central)
   for(const r of order){
     const col=r.selected?'#00644e':r.back?'#b77b2d':'#738b7e'
     const a=r.delta*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),L=r.selected?140:r.back?119:114
     g.beginPath();g.moveTo(m,m);g.lineTo(m+dx*L,m+dy*L)
     if(r.back&&!r.selected)g.setLineDash([12,12])
     g.lineWidth=r.selected?16:9;g.strokeStyle=col;g.stroke();g.setLineDash([])
     if(r.selected){
       g.save();g.translate(m+dx*L,m+dy*L);g.rotate(a);g.beginPath();g.moveTo(-18,13);g.lineTo(0,-12);g.lineTo(18,13)
       g.lineWidth=11;g.strokeStyle=col;g.stroke();g.restore()
     }
   }
   g.beginPath();g.arc(m,m,21,0,Math.PI*2);g.fillStyle='#fffdf2';g.fill();stroke(m,m,21,'#15483c',5)
   g.fillStyle='#183f37';g.beginPath();g.moveTo(m,m-12);g.lineTo(m-9,m+8);g.lineTo(m,m+5);g.lineTo(m+9,m+8);g.closePath();g.fill()
   g.fillStyle='#224a3b';g.font='bold 24px sans-serif';g.textAlign='center';g.fillText('前',m,25)
   g.font='23px sans-serif';g.fillStyle='#82521e';g.fillText('来时',m,361)
   $('forkCompass').setAttribute('aria-label',c.displayName+'：面朝'+R.compass(c.inAngle)+'。'+c.instruction+'。')
 }
 function decision(c){
   if(!c||!present)return
   pause()
   const r=present,rows=R.fork(r,c.j)
   if(!rows)return
   const rem=c.d-metersNow
   $('choiceTitle').textContent=Math.abs(rem)<1?'当前岔路':(rem<0?'刚才的岔路':'前方 '+meters(rem)+' 处分岔')
   $('forkName').textContent=c.displayName+' · '+c.instruction
   const nxt=r.chain[c.j]
   const guide='进入时面朝'+R.compass(c.inAngle)+'，下一段沿'+R.roadNames[nxt.type]+'往'+R.compass(c.outAngle)+'。'
   $('forkDescription').textContent=guide+'图上有 '+rows.length+' 个可走方向，含来路。'
   compass(c,rows)
   const list=$('forkRows');list.replaceChildren()
   for(const row of rows.slice().sort((a,b)=>Number(b.selected)-Number(a.selected))){
     const rowEl=el('div',null,'road'+(row.selected?' chosen':''))
     const arrow=el('span','↑');arrow.style.transform='rotate('+row.delta+'deg)';arrow.style.textAlign='center';arrow.style.fontSize='18px'
     rowEl.append(arrow,el('b',(row.selected?'走这边 · ':row.back?'来路 · ':'')+row.name),el('small',row.kind+' · '+R.compass(row.heading)))
     list.append(rowEl)
   }
   $('forkTo3').href=href(o,r.names,c.d,true,tripResume,viewKey())
   $('walkHere').onclick=()=>{$('choices').close();reveal(c)}
   $('walkerBlock').onclick=()=>{$('choices').close();setBan(nxt.id)}
   modal('choices')
 }
 $('openChoices').onclick=()=>decision(chosen)
 function directions(){
   const r=present;if(!r)return
   const p=$('routeIntro'),t=r.track,h=r.hard
   p.replaceChildren(el('h3',r.stopNames.join(' → ')),el('p',meters(t.m)+' · '+dur(t.min)+' · 约上升 '+rise(t.u)+'，下降 '+rise(t.d)+'。'+(r.repeat>=1?'其中 '+meters(r.repeat)+' 为再次经过同一路段。':'')))
   if(h)p.append(el('p','约在 '+meters(h.d)+' 处，随后 '+meters(h.m)+' 的地表'+(h.dz>0?'上升':'下降')+rise(Math.abs(h.dz))+'。崖边地表与步道可能差异较大。'))
   const gaps=missing(r.names)
   if(gaps)p.append(el('p',gaps,'tint'))
   if(r.stopNames.includes('西海饭店'))p.append(el('p','西海饭店北楼旁，地图中的楼体与步道有局部重合。保持原坐标，别按图穿楼，按现场指引。','danger'))
   if(r.names.includes('丹霞峰'))p.append(el('p','丹霞路段上行与下行分开计时。遇雾、雪或结冰取消登峰。','danger'))
   const list=$('directionList');list.replaceChildren()
   const candidates=r.nodes.filter(n=>n.fork||n.waypoint||!n.j||F.p[n.name])
   const upcoming=candidates.find(a=>a.d>metersNow-.1)
   for(const a of candidates){
      const b=el('button'),f=el('span'),last=a.j===r.chain.length
      b.type='button';b.append(el('b',meters(a.d)),f)
      f.append(el('b',a.displayName+(last?' · 已绘终点':' · '+a.instruction)))
      if(upcoming===a)b.setAttribute('aria-current','step')
      const txt=last?'到达已绘路端':R.roadNames[r.chain[a.j].type]+' · 向'+R.compass(a.outAngle)+' · 往'+nameOf(a.next)
      f.append(el('small',txt))
      b.onclick=()=>{if(a.fork)decision(a);else{$('directions').close();reveal(a)}}
      list.append(b)
   }
   $('steepest').onclick=()=>{$('directions').close();pause();seek(h.d);map.leg(true,true);save()}
   modal('directions')
 }
 $('showRoads').onclick=directions
 function keys(e){
  if(!state)return false
  if(e.code==='Space'){e.preventDefault();toggle()}
  else if(e.key==='ArrowRight')hop(true)
  else if(e.key==='ArrowLeft')hop(false)
  return true
 }
 picker()
 return {get active(){return !!state},get current(){return state},get route(){return present},get selectedChoice(){return chosen},get d(){return metersNow},get options(){return getOpts()},get walking(){return play},get resumeClock(){return tripResume},enter,leave,pause,save,anchor,inspect,keys,wheel,reset,compare,descent,openWalk,showOverview,configure}
}
root.HS_ROAM={install}
})(window);


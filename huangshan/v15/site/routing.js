import {routeLens} from './route-lens.js'
import {trailArrival} from './trail-arrival.js'
import {trailVista} from './trail-vista.js'
import {junctionView} from './fork-lens.js'
import {transitPolicy} from './transit-policy.js'
import {ordinary,edgeName,gapEnd,gapWarning} from './boundaries.js'
import {roamingRig,viewModes,angleDiff} from './camera-v14.js'
import {trailGuide,turnName} from './trail-guide.js'
// Route selection, frame and controls. Only graph edges are walkable; the same
// centreline drives the figure, the projected route and the little inset map.
export function routing({$,T,V,geo,by,places,edges,network,height,toast,panel,close,fly,setMode,camera,ctrl,follow,go,showLift,openSun,openPlan,lines}){
 const blocked=new Set(),presets=[['排云型旅','丹霞峰'],['十八罗汉峰站','石笋矼'],['北海','排云型旅','丹霞峰','排云型旅'],['白鹅岭站','排云型旅'],['白鹅岭站','白云宾馆'],['十八罗汉峰站','排云型旅']]
 let chosen=presets[0],route=null,d=0,play=false,pace=1,eye=false,yaw=0,pitch=0,range=1,manual=0,focus=false,walked=false,view='follow',velocity=0,framePose=null
 const calm=matchMedia('(prefers-reduced-motion: reduce)')
 const rig=roamingRig({V,height,camera,ctrl,reduced:()=>calm.matches})
 let recentView='',eyeExpanded=false
 function syncConsole(){
   const e=$('#foldProfile'),hp=$('#play');if(!e||!hp)return
   e.hidden=view!=='eye';hp.dataset.folded=String(view==='eye'&&!eyeExpanded)
   e.setAttribute('aria-expanded',String(eyeExpanded));e.title=eyeExpanded?'收起海拔与路况':'展开海拔与路况'
   e.setAttribute('aria-label',e.title);e.textContent=eyeExpanded?'收海拔':'海拔'
 }
 function viewState(){
   if(!$('body'))return
   const now=fork.active?'eye':view
   if(recentView===now)return
   recentView=now
   document.body.dataset.walkView=now
   document.body.classList.toggle('eye',now==='eye')
   for(const b of document.querySelectorAll('#walkViews [data-lens]'))b.setAttribute('aria-pressed',String(b.dataset.lens===now))
   syncConsole()
 }
 function clearMove(){manual=velocity=0;keys.clear()}
 function selectView(next){
   if(!focus||fork.active||!viewModes.includes(next)||next===view)return
   view=next;eye=view==='eye';pitch=0;range=1
   // Preserve a sensible look direction when changing a near lens. Isometric
   // starts at the authored diagonal, not at the last switchback heading.
   yaw=view==='iso'||recentView==='iso'?0:yaw
   viewState();if(calm.matches)position(.016,true)
 }
 const round=Math.round,fmt=x=>x>=1000?(x/1000).toFixed(2)+' km':round(x)+' m'
 const split=n=>/^路口\d/.test(n),short=n=>gapEnd(n)?edgeName(n):split(n)?'岔路 '+n.slice(2):n,limit=T.MathUtils.clamp
 const speeds=[1,2,4,8,16,32,64],keys=new Set(),profileSize=272
 const policy=transitPolicy({lines,blocked,by,network}),plan=policy.plan
 const eligible=places.filter(p=>ordinary(p)&&edges.some(e=>!e.closed&&(e.a===p.name||e.b===p.name)))
 const select=(id,val,extra='')=>{
   const choices=eligible.filter(p=>!policy.why(p.name))
   const reserved=choices.some(p=>p.name===val)?'':val?'<option selected '+(policy.why(val)?'disabled ':'')+'value="'+val+'">'+short(val)+(policy.why(val)?' · 受限':'')+'</option>':''
   return '<select id="'+id+'" aria-label="'+extra+'">'+(id.startsWith('via')?'<option value="">不指定</option>':'')+reserved+choices.map(p=>'<option '+(p.name===val?'selected':'')+'>'+p.name+'</option>').join('')+'</select>'
 }
 const summary=r=>r?'<div class="stats"><b>'+fmt(r.length)+'<small>步行</small></b><b>'+r.minutes+' 分<small>坡面估时</small></b><b>↑ '+round(r.up)+'m<small>爬升</small></b><b>↓ '+round(r.down)+'m<small>下降</small></b></div>':'<p class="note">当前无已核实的连通步道。请检查起终点或管制，不跨越缺测路段。</p>'
 let guide=trailGuide({$,T,V,network,by,blocked,onInspect:inspect,geo,lines,camera})
 let beforeFork=null
 const fork=junctionView({$,V,geo,network,policy,by,blocked,camera,ctrl,height,quit:cancelFork,choose:takeFork,reset:()=>{yaw=pitch=0}})
 const actions=(r)=>r?'<div class="row" id="actions"><button id="run" class="solid">开始预演</button><button id="manual">手动走</button><button id="reverse">反向</button></div>':''
 const date='12 月 19–20 日'
 let initialKey='',pastKey='',restored=false,viewMap=null
 const unique=a=>a.filter((n,i)=>n&&n!==a[i-1])
 function currentKey(){return [chosen.join('|'),[...blocked].filter(x=>x.includes('|')).sort().join(';')].join('@')}
 function compact(visible){$('#extra').hidden=$('#viaLabel').hidden=!visible;$('#viaToggle').textContent=visible?'收起途经':'＋ 途经';$('#viaToggle').setAttribute('aria-expanded',visible)}
 function planner(a,b,via){
   const unavailable=[a,via,b].find(n=>n&&policy.why(n))
   if(unavailable){toast(unavailable+' · '+policy.why(unavailable));return}
   if(a&&b&&!eligible.some(p=>p.name===a)){toast(a+' 未接入开放步道，不能规划');return}
   if(b&&!eligible.some(p=>p.name===b)){toast(b+' 未接入开放步道，不能规划');return}
   if(a&&b)chosen=unique([a,via,b].filter(Boolean))
   if(chosen.length<2)chosen=[chosen[0],chosen[0]]
   setMode('plan')
   panel('步道预演　/　不含乘车','<div class="row presets"><button id="A">东海上站</button><button id="B">北海环程</button><button id="C">酒店比较</button></div>'+
    '<div class="pointPair"><label>起点'+select('origin',chosen[0],'行走起点')+'</label><button id="viaToggle">＋ 途经</button><label>终点'+select('end',chosen.at(-1),'行走终点')+'</label></div>'+
    '<div class="pointPair viaPair"><label id="viaLabel">途经'+select('via',chosen.length>2?chosen[1]:'','途经点一')+'</label><label id="extra">再经'+select('via2',chosen.length>3?chosen[2]:'','途经点二')+'</label></div>'+
    '<div id="summary"></div><p class="finePrint">据已绘步道与 30 m 高程估算，不含缺测接驳或停留。<a href="./winter-check.html">冬季管制核对 ↗</a></p>')
   compact(chosen.length>2)
   $('#viaToggle').onclick=()=>compact($('#viaLabel').hidden)
   $('#A').onclick=()=>preset(1);$('#B').onclick=()=>preset(2);$('#C').onclick=compare
   for(let id of ['origin','via','via2','end'])$('#'+id).onchange=()=>{chosen=[$('#origin').value,$('#via').value,$('#via2').value,$('#end').value].filter(Boolean);calculate()}
   calculate()
 }
 function preset(i){chosen=presets[i].slice();planner()}
 const framePlan=routeLens({$,V,fly,camera})
 const focusAll=arr=>framePlan.open(arr)
 function compare(){
   const list=presets.slice(3,5).map(p=>plan(p))
   const [a,b]=list
   let verdict=policy.stop('白鹅岭站')?'<p class="note">'+policy.why('白鹅岭站')+'</p>':''
   if(a&&b){
      const further=a.length>b.length?'排云型旅':'白云宾馆'
      const higher=a.up>b.up?'排云型旅':'白云宾馆'
      const extra=a.minutes-b.minutes
      verdict='<p class="compareTitle">'+further+'多走 <b>'+fmt(Math.abs(a.length-b.length))+'</b>，'+(further===higher?'多爬升':higher+'多爬升')+' <b>'+round(Math.abs(a.up-b.up))+' m</b>。'+(extra===0?'':(extra<0?'排云型旅':'白云宾馆')+'约省 '+Math.abs(extra)+' 分钟。')+'</p>'
   }
   const distinct=(r,other)=>r.stops.map(s=>s.name).filter(n=>!/^路口|公厕|岔路/.test(n)&&!n.includes('公厕')&&!n.includes('岔路')&&!other?.stops.some(k=>k.name===n)).slice(0,5)
   panel('白鹅岭站出发　/　两家酒店',verdict+list.map((r,i)=>'<div class="comparison c'+i+'"><h3><i></i>'+presets[3+i][1]+'</h3>'+summary(r)+(r?'<p>'+['白鹅岭站',...distinct(r,list[1-i])].join(' → ')+'</p><button id="compare'+i+'">预览这条步道</button>':'')+'</div>').join('')+'<p>只比较步行。山地坡面估时非实测，未计索道和未核接驳。</p><button id="editPlan">自选起终点</button>')
   network.compare(list)
   focusAll(list)
   ;[0,1].forEach(i=>{if($('#compare'+i))$('#compare'+i).onclick=()=>preset(i+3)})
   $('#editPlan').onclick=()=>planner()
 }
 const turn=l=>turnName(l.turn)
 function brief(l){return (l.grade>30?'陡坡 · ':'')+({steps:'石阶',cliff:'栈道',bridge:'桥面',walk:'步道'}[l.type]||'山径')}
 function calculate(){
   network.restrict(blocked)
   const key=currentKey(),preserve=initialKey===key&&walked&&route
   if(!preserve){d=0;walked=false}
   initialKey=key
   let r=route=plan(chosen);network.compare([]);network.move(r,d)
   if(network.person)network.person.visible=!!r
   const overlap=r?._roads.some(x=>x.e.way===713332494)
   const gap=chosen.map((n,i)=>({point:by.get(n),role:!i?'起点':i===chosen.length-1?'终点':'途经'+(chosen.length>3?i:'')})).filter(o=>o.point?.gap>2)
   const caution=r&&gap.length?'<p class="edgeHeads">接驳待核 · '+gap.map(({point,role})=>role+'约 '+point.gap+' m').join('，')+'</p>':''
   const marks=(chosen.some(gapEnd)?'<p class="note">'+gapWarning+'。只看当前侧步道，不确定放行时须折返。</p>':'')+(overlap?'<p class="note">西海饭店北侧：步道与旧楼廓重叠，剖视仅用于认路，现场需确认。</p>':'')+(gap.length?'<p class="joinNote">'+gap.map(({point:p})=>p.name+'距已绘步道约 '+p.gap+' 米').filter((s,i,a)=>i===a.indexOf(s)).join('，')+'。不补画未核实的路。</p>':'')
   const east=r?._roads.some(x=>x.e.way===1454160712)
   const placard=east?'<p class="note">轩辕云道全段约 1.4 km，报道步行约 1 小时。按已绘路网估算，雪天不据此赶路。<a href="./winter-check.html#east">核对 ↗</a></p>':''
   const extras=chosen.map(n=>lines.find(l=>l.b===n)).filter(Boolean)
   const transit=extras.length?'<div class="joinLift">'+extras.map(l=>'<button data-lift="'+l.name+'">'+l.name+(l.closed||blocked.has(l.name)?' · 停运':' · 看索道')+' ›</button>').join('')+'</div>':''
   const segments=r?r.stops.filter((s,i)=>!i||i===r.stops.length-1||!split(s.name)&&!/公厕|岔路/.test(s.name)):[]
   const markers=r?'<div class="waypoints">'+segments.slice(0,15).map(s=>'<button data-start="'+s.d+'">'+short(s.name)+'</button>').join('<i>›</i>')+'</div>':''
   const labels=r?r.legs.map((l,i)=>'<div class="stepCard"><b>'+short(l.a)+' → '+short(l.b)+'</b><p>'+(i?turn(l)+' · ':'')+brief(l)+' · '+fmt(l.length)+' · '+Math.max(1,round(l.minutes))+'分 · ↑'+round(l.up)+'m ↓'+round(l.down)+'m</p><div class="row"><button data-jump="'+i+'">从这里走</button><button data-block="'+i+'">模拟关闭</button></div></div>').join(''):''
   const sim=[...blocked].filter(s=>s.includes('|'))
   let alert=sim.length?'<div class="simulation"><span>已模拟封路 '+sim.length+' 段</span><button id="reset">'+(sim.length>1?'撤销全部模拟封路':'撤销模拟封路')+'</button></div>':''
   const held=chosen.find(n=>policy.stop(n))
   const reason=held?'<p class="note">'+held+'：'+policy.why(held)+'</p>':''
   $('#summary').innerHTML=reason+summary(r)+caution+actions(r)+alert+markers+transit+placard+marks+(r?'<details><summary>路段与岔口 · '+r.legs.length+' 段　模拟封路</summary>'+labels+'</details>':'')
   if($('#reset'))$('#reset').onclick=()=>{for(let s of blocked)if(s.includes('|'))blocked.delete(s);calculate();$('aside').scrollTop=0;toast('已撤销模拟封路 · 冬季限制仍保留',2800)}
   if(!r){framePlan.reset();return}
   if(preserve&&d>.1&&d<r.length-.1)$('#run').textContent='继续预演'
   $('#run').onclick=()=>start(true);$('#manual').onclick=()=>start(false);$('#reverse').onclick=()=>{chosen=chosen.slice().reverse();planner()}
   document.querySelectorAll('[data-block]').forEach(e=>e.onclick=()=>{let l=r.legs[e.dataset.block];blocked.add(l.a+'|'+l.b);calculate();toast('已排除此段 · 仅沿现有步道重算')})
   document.querySelectorAll('[data-jump]').forEach(e=>e.onclick=()=>{d=r.legs[e.dataset.jump].d;start(false)})
   document.querySelectorAll('[data-start]').forEach(e=>e.onclick=()=>{d=Number(e.dataset.start);start(false)})
   document.querySelectorAll('[data-lift]').forEach(e=>e.onclick=()=>showLift(lines.find(l=>l.name===e.dataset.lift)))
   focusAll([r])
 }
 const vista=trailVista({$,
   onStart:()=>{
     if(!focus||fork.active||!route||!$('aside').hidden)return null
     play=false;clearMove();points.clear()
     const title=short(chosen.at(-1))+'方向 · '+Math.round(route.at(d).y)+' m'
     const warning=chosen.some(gapEnd)?gapWarning:''
     position(.016)
     return {title,warning,eye,view,yaw,pitch,range}
   },
   onRestore:v=>{
     ;({eye,view,yaw,pitch,range}=v);clearMove();points.clear()
     viewState();position(.016)
   },
   onAim:()=>{yaw=pitch=0;range=1},
   onEye:()=>selectView(view==='eye'?'follow':'eye'),onPhone:()=>view==='eye'
 })
 const landing=trailArrival({$,by,policy,go,showLift,openSun,openPlan,planner})
 function hide(){framePlan.reset();landing.hide();vista.close(false);if(fork.active)restoreFork();play=false;focus=false;clearMove();points.clear();guide.hide();network.compare([]);$('#play').hidden=$('#map').hidden=true;document.body.classList.remove('eye','look-around');delete document.body.dataset.walkView;recentView='';framePose=null;rig.reset();if(network.person)network.person.visible=walked}
 // Inspecting is reversible. Only "继续走" or "改走这边" commits a change.
 function inspect(s){
    if(fork.active||!focus||!route)return
    beforeFork={d,eye,view,yaw,pitch,range}
    if(!fork.open(s)){beforeFork=null;return}
    play=false;clearMove();points.clear()
    d=s.d;eye=true;position(.016,true)
 }
 function restoreFork(){
    if(!beforeFork)return
    ;({d,eye,view,yaw,pitch,range}=beforeFork)
    beforeFork=null;fork.close();guide.clearChoices()
    viewState();rig.reset()
    if(route)network.move(route,d,{seek:true,dt:0,pace:1,direction:1})
 }
 function cancelFork(){
    if(!fork.active)return
    restoreFork();if(focus&&route)position(.016,true)
 }
 function takeFork(s,a){
    if(!fork.active||!a.next||network.excluded(a.road.e,blocked))return
    const choice=a.next
    restoreFork()
    if(choice.primary){yaw=pitch=0;jump(s.d,true);return}
    const check=plan(choice.names)
    if(!check||check._roads.indexOf(a.road)<0||check.at(choice.d).distanceTo(s.p)>.61){
        position(.016,true);toast('接驳未确认，保留原路线');return
    }
    chosen=choice.names.slice();initialKey=currentKey()
    route=check;d=choice.d;start(false)
    toast('已到 '+short(s.name)+' · 往 '+short(choice.name))
 }
 function jump(v,auto=false){restoreFork();d=limit(v,0,route.length);play=auto;clearMove();guide.clearChoices();position(.016,true)}
 function anchor(names,m=0,auto=false,pov=false,lens=null){
    const seg=plan(names)
    if(!seg){toast('未找到已绘通路');return false}
    route=seg;chosen=names.slice();initialKey=currentKey();d=limit(m,0,route.length);view=viewModes.includes(lens)?lens:pov?'eye':'follow';eye=view==='eye';start(auto);return true
 }
 const speedControl=()=>'<label class="speedSlot" title="预演倍速 · 原速按本段坡面估时；设备卡顿时高倍速自动限幅">'+
   '<select id="pace" aria-label="预演倍速，原速按所在路段坡面用时估算">'+
   speeds.map(v=>'<option value="'+v+'"'+(v===pace?' selected':'')+'>'+(v===1?'原速':v+'×')+'</option>').join('')+'</select></label>'
 function interrupt(){
   if(!route||!chosen.some(n=>policy.stop(n)))return false
   const affected=chosen.find(n=>policy.stop(n));hide();follow(false);walked=false
   network.move(null);route=null;d=0;setMode('orbit');toast(affected+' · '+policy.why(affected))
   return true
 }
 function start(auto=false){
   if(fork.active)cancelFork()
   if(interrupt())return
   if(!route){route=plan(chosen);if(!route){toast('没有可走的连续步道');return}}
   if(auto&&d>=route.length-.1)d=0
   landing.hide();setMode('walk');close();follow(true);ctrl.enabled=false;focus=true;play=auto;yaw=pitch=0;walked=true;initialKey=currentKey()
   network.compare([]);network.group.visible=true
   clearMove();direction=1;points.clear();rig.reset();recentView='';let node=$('#play');node.hidden=$('#map').hidden=false
   node.classList.toggle('gapEdge',chosen.some(gapEnd));node.innerHTML='<strong></strong><small></small><b id="eta"></b><div class="heightStrip" id="altitudeStrip"><canvas width="870" height="68" aria-label="拖动海拔曲线跳转"></canvas></div><div class="walkProgress"><input type="range" min="0" step=".01" max="'+route.length+'" aria-label="路线进度"><button id="foldProfile" type="button" aria-controls="altitudeStrip" hidden>海拔</button></div><div id="walkAction" class="row"><button id="back" title="按住后退，S">后退</button><button id="forward" title="按住前进，W">前进</button><button id="runWalk" class="solid">播放</button>'+speedControl()+'<button id="next">下一站</button><button id="return">返程</button></div><div id="walkViews" role="group" aria-label="步行视角"><span aria-hidden="true">视角</span><button id="eye" data-lens="eye" title="人眼视角 · E">人眼</button><button id="chaseV14" data-lens="follow" title="第三人称跟随 · F">跟随</button><button id="isoV14" data-lens="iso" title="等距斜俯视 · B">2.5D</button><button id="alignV14" title="恢复朝向与焦距" aria-label="视角回正">回正</button></div>'
   vista.attach(node)
   $('#runWalk').onclick=()=>{guide.clearChoices();clearMove();if(d>=route.length){d=0;position(.016,true)}play=!play}
   $('#pace').onchange=e=>{
     const value=+e.currentTarget.value
     if(!speeds.includes(value))return
     pace=value
     e.currentTarget.blur()
     if(innerHeight>420&&!fork.active)toast(value===1?'原速 · 按本段坡度估时':'预演 '+value+'× · 岔路会自动放慢')
   }
   for(const b of node.querySelectorAll('[data-lens]'))b.onclick=()=>selectView(b.dataset.lens==='eye'&&eye?'follow':b.dataset.lens)
   $('#alignV14').onclick=()=>{yaw=pitch=0;range=1}
   $('#foldProfile').onclick=()=>{eyeExpanded=!eyeExpanded;syncConsole();drawProfile()}
   viewState()
   $('#next').onclick=()=>landing.reveal()||jump(guide.nextHighlight(d),false)
   $('#return').onclick=()=>{
     if(d<.1){toast('已在出发点，可以直接沿原路线前进');return}
     const reversed=chosen.slice().reverse(),r=plan(reversed)
     if(!r)return toast('暂无已绘返程路线')
     const n=limit(r.length-d,0,r.length)
     if(r.at(n).distanceTo(route.at(d))>1)return toast('返程线与当前位置不符，请从路线预演重新选择')
     chosen=reversed;d=n;route=r;start(true)
   }
   $('#play input').oninput=e=>{d=+e.target.value;if(route.length-d<.11)d=route.length;jump(d)}
   $('#play canvas').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);seek(e)}
   $('#play canvas').onpointermove=e=>{if(e.target.hasPointerCapture(e.pointerId))seek(e)}
   function seek(e){jump(limit(e.offsetX/e.target.clientWidth,0,1)*route.length)}
   for(let s of ['back','forward']){
     let el=$('#'+s);el.style.touchAction='none';const sign=s==='back'?-1:1
     el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);manual=sign;play=false;velocity=0;guide.clearChoices()}
     el.onlostpointercapture=()=>manual=0;el.onclick=e=>{if(e.detail===0)jump(d+sign*.48)}
   }
   guide.build(route);guide.show();createProfile();position(.016,true)
   $('#toast').hidden=true
 }
 addEventListener('keydown',e=>{
   if(!focus||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable=true]'))return
   const k=e.key.toLowerCase()
   if(!fork.active&&k==='h'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&$('aside').hidden){
      e.preventDefault();if(vista.active)vista.close();else vista.open()
      return
   }
   if(vista.active){
      if(['w','s','arrowup','arrowdown'].includes(k)){e.preventDefault();return}
      if(k===' '&&!e.target.matches('button')){e.preventDefault();return}
      if(k==='e'){e.preventDefault();$('#vistaEye').click();return}
      if(k==='+'||k==='='||k==='-'){e.preventDefault();vista.zoom(k==='-'?1.15:.87);return}
   }
   if(fork.active){
      if(['a','arrowleft','d','arrowright'].includes(k)){
         e.preventDefault();fork.move(k==='a'||k==='arrowleft'?-1:1)
      }
      return
   }
   if(['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
      e.preventDefault();keys.add(k)
      if(['w','s','arrowup','arrowdown'].includes(k)){play=false;guide.clearChoices()}
   }
   if(k===' '&&!e.target.matches('button')){e.preventDefault();if(!e.repeat)$('#runWalk').click()}
   if(e.repeat)return
   if(k==='e')selectView(view==='eye'?'follow':'eye')
   else if(k==='f'&&!vista.active)selectView('follow')
   else if(k==='b'&&!vista.active)selectView(view==='iso'?'follow':'iso')
 })
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 addEventListener('blur',()=>{clearMove();points.clear();if(focus)play=false})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){play=false;clearMove();points.clear()}})
 const points=new Map(),canvas=$('main canvas')
 const gap=()=>{if(points.size<2)return 0;const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 function zoom(delta){if(fork.active||!Number.isFinite(delta))return;if(vista.active)return vista.zoom(delta)
   const z=view==='eye'?[.72,1.48]:view==='iso'?[.69,2.05]:[.7,2.35]
   range=limit(range*delta,z[0],z[1])
 }
 canvas.addEventListener('wheel',e=>{if(focus){e.preventDefault();zoom(Math.exp(limit(e.deltaY*(e.deltaMode===1?14:e.deltaMode===2?190:1),-190,190)*.0021))}},{passive:false})
 canvas.addEventListener('pointerdown',e=>{if(focus&&(e.button===0||e.pointerType==='touch')){points.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId)}})
 canvas.addEventListener('pointermove',e=>{
    if(!focus||!points.has(e.pointerId))return
    let old=points.get(e.pointerId),dist=gap()
    points.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(dist>5&&points.size>1){zoom(dist/Math.max(gap(),5));return}
    const s=Math.max(360,innerHeight),speed=(e.pointerType==='touch'?3.60:4.28)/s
    yaw=angleDiff(0,yaw+(e.clientX-old.x)*speed)
    const bound=fork.active?.66:eye?1.08:.545
    pitch=limit(pitch+(e.clientY-old.y)*speed*.80,-bound,bound)
 })
 for(let name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>points.delete(e.pointerId))
 let profile=[],profLayer,profMin,profMax
 function createProfile(){
   profile=Array.from({length:profileSize+1},(_,i)=>route.at(i*route.length/profileSize))
   let ys=profile.map(p=>p.y);profMin=Math.min(...ys);profMax=Math.max(...ys)
   const range=Math.max(1,profMax-profMin);profile.forEach(p=>p.h=65-58*(p.y-profMin)/range)
   const cv=profLayer=document.createElement('canvas');cv.width=870;cv.height=68
   let c=cv.getContext('2d');c.beginPath();c.moveTo(0,68);profile.forEach((a,i)=>c.lineTo(i*870/profileSize,a.h));c.lineTo(870,68)
   c.fillStyle='#879f8c';c.fill();c.lineWidth=2.5;c.strokeStyle='#dce7d2';c.stroke()
   for(const s of route.stops)if(!split(s.name)){let x=870*s.d/route.length;c.fillStyle='#e2e9dd';c.fillRect(x,55,2,13)}
 }
 function drawProfile(){
   let c=$('#play canvas').getContext('2d'),x=limit(d/route.length,0,1)*870
   c.clearRect(0,0,870,68);c.drawImage(profLayer,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='#ffd981c7';c.fillRect(0,0,x,68);c.globalCompositeOperation='source-over'
   c.fillStyle='#ffcc74';c.fillRect(x-2,0,4,68)
 }
 let oldState='',lastM=-.1,direction=1,lastUi=0
 const clean=(name)=>short(name).replace('排云型旅门前岔路','酒店门前').replace('排云亭方向岔路','排云亭方向')
 function position(dt=.016,seek=false){
   network.move(route,d,{dt,seek,pace:play?pace:1,direction})
   let rigView
   if(fork.active){
       framePose=null
       network.person.visible=false
       rigView=fork.position(seek?1:1-Math.exp(-dt*10),yaw,pitch)
   }else{
       rigView=rig.step({route,d,mode:view,yaw,pitch,range,dt,seek,steer:network.steering?.(),aspect:camera.aspect})
       framePose=rigView.projection
       network.person.visible=framePose.first<.69
   }
   viewState()
   const {p,u}=rigView
   let {l,s,tip,dist,i,nextName,active,reached,remaining,kind}=guide.update(d,p,u,play,fork.arm)
   landing.update(reached&&!fork.active,chosen,route)
   const stop=clean(nextName),total=route.totalM,minutes=total-remaining
   let now=remaining>.005?'约 '+Math.ceil(remaining)+' 分':'步道终点'
   let title=reached?'路端 · '+clean(chosen.at(-1)):clean(chosen.at(-1))+' · 余 '+fmt(route.length-d)
   let timeLabel=round(minutes)+' / '+Math.ceil(total)+' 分'
   let info=reached?'止于已绘步道 · 最后接驳看现场指引':(l.grade>30?'陡段 · ':'')+kind+' · 约 '+round(p.y)+' m · '+timeLabel+(active?'':' · 拖动画面环顾')
   if(chosen.some(gapEnd)){
      info=gapWarning
      if(reached&&gapEnd(chosen.at(-1))){title='止于 '+clean(chosen.at(-1));now='不可续行'}
   }
   let key=[now,title,info,play].join(';')
   if(oldState!==key||!$('#play strong').textContent){
     oldState=key;$('#eta').textContent=now;$('#play strong').textContent=title;$('#play small').textContent=info;$('#runWalk').textContent=play?'暂停':reached?'重播':'播放'
   }
   const ms=performance.now()
   if(seek||lastM!==d&&ms-lastUi>32||!$('#play input').dataset.ready){
     lastUi=ms
     lastM=d;$('#play input').value=d;$('#play input').dataset.ready='1'
     $('#play input').setAttribute('aria-valuetext',timeLabel+'，剩余 '+fmt(route.length-d));drawProfile()
   }
 }
 function tick(dt){
   if(fork.active){position(dt);return}
   const w=keys.has('w')||keys.has('arrowup'),s=keys.has('s')||keys.has('arrowdown')
   const left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright')
   if(left!==right)yaw=angleDiff(0,yaw+(+left-+right)*dt*1.56)
   const slow=route.stops.find(st=>st.exits.length>2&&Math.abs(st.d-d)<7.5)
   const l=route.legs.find(x=>d<x.end)??route.legs.at(-1)
   const rate=l.length/(60*l.minutes)
   const sign=Math.sign(manual)||Number(w)-Number(s)
   const dest=play?Math.min(pace*rate,slow?(pace>16?3.9:1.7):28):sign*rate
   const tau=sign||play ? .100 : .088
   if(Math.abs(dest-velocity)>.001)velocity+=(dest-velocity)*(1-Math.exp(-dt/tau))
   else velocity=dest
   // Fast previews on very slow devices must not skip metres at bends.
   // A seek is still exact; ordinary movement stays local (no carryover).
   let next=d+limit(dt*velocity,-1.3,1.3)
   if(play){
     let turn=route.stops.find(st=>st.exits.length>2&&st.d-d>7.5&&st.d-next<7.5)
     if(turn){next=turn.d-7.49;velocity=Math.min(velocity,pace>16?3.9:1.7)}
   }
   const m=limit(next,0,route.length)
   if(Math.abs(m-d)>.0001)direction=Math.sign(m-d)
   d=m
   if(d>=route.length){play=false;if(velocity>0)velocity=0}
   else if(d<=0&&velocity<0)velocity=0
   position(dt)
 }
 return {blocked,policy,vista,framePlan,interrupt,hide,start,planner,tick,preset,anchor,zoom,deck:()=>fork.active?fork.draw():guide.deck(camera,eye),get inspecting(){return fork.active},get projection(){return framePose},get lookAnchor(){return rig.pose?.p||null},pause:()=>{cancelFork();play=false;clearMove()},faceForward:()=>{yaw=pitch=0;range=1;if(focus&&calm.matches)position(.016,true)},current:()=>walked&&route?route.at(d):null,get cursor(){return {d,walked,route,chosen,play,pace,eye,view,range,pitch,yaw}}}
}

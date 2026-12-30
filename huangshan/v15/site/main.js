import {poiAtlas} from './poi-v14.js'
import {extraPOIs} from './poi-v14-data.js'
import {lineLens,keepWire} from './line-lens.js'
import {stillFrame} from './still-frame.js'
import {rimeStudy} from './rime.js'
import {terrainWindow} from './terrain-window.js'
import {scenicMode} from './scenic-mode.js'
import {roadPointer} from './road-pointer.js'
import {qualityBudget} from './frame-budget.js'
import {pickScene,roadInfo} from './pick-scene.js'
import {details,detailAt,neighbours,detailCard} from './vignettes.js'
import {injectPlan} from './station-plan.js'
import {railCard,routeAccent} from './guide-rail.js'
import {stationFrame,cableClearings} from './lift-framing.js'
import {lens} from './label-lens.js'
import {nearList,bearingText} from './transit-policy.js'
import {catalogue} from './place-index.js'
import {ordinary,publicLeg,isMouth} from './boundaries.js'
import {sunrise} from './sunrise.js'
import {hotelBounds} from './hotel-bounds.js'
import {itineraryToken,handover} from './handover.js'
import * as T from './three.module.min.js'
import {OrbitControls} from './OrbitControls.js'
import {places,edges} from './data.js'
import {walk} from './walk.js'
import {terrain} from './terrain.js'
import {lifts} from './lifts.js'
import {models} from './models.js'
import {routing} from './routing.js'
import {nearLight} from './near-light.js'
import {sectionLens} from './section-lens.js'
import {landmarkViews} from './landmark-views.js'
import {cableTour} from './cable-tour.js'
import {stabiliseOrbit,walkProjection} from './camera-v14.js'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],V=(...a)=>new T.Vector3(...a),clamp=T.MathUtils.clamp,geo=(lon,lat)=>({x:(lon-118.16)*96300,z:(30.14-lat)*110900})
const paths={search:'M17 17l5 5 M19 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',book:'M12 6Q9 3 2 4v15q7-1 10 2 3-3 10-2V4q-7-1-10 2v15',fit:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',mt:'M1 20L9 4l5 10 4-6 5 12zM6 10l3 2 2-2',orbit:'M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M2 18Q6 15 12 12T22 6M20 3l3 2-1 4',walk:'M13 5a2 2 0 1 1 .1 0M6 13l2-4 5-2-2 8 5 2v5M13 7l3 5h4M11 15l-5 7',path:'M4 6a2 2 0 1 1 .1 0M20 22a2 2 0 1 1 .1 0M7 4h10a4 4 0 0 1 0 8H7a4 4 0 0 0 0 8h10',hotel:'M2 21h20M5 21V4h14v17M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-5h4v5',lift:'M1 6l22-4M12 4v5M5 9h14l2 6-2 6H5l-2-6zM4 15h16M12 9v6',gate:'M3 21V4h18v17M8 21V9h8v12M1 4h22'}
const icon=k=>'<i><svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg></i>'
$$('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i))
// One preflight and one context, reused by Three.js. Unsupported browsers do
// not enter the WebGL constructor or load the terrain data.
const canvas=document.createElement('canvas')
const renderOptions={antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true,alpha:true}
let context
try{context=canvas.getContext('webgl2',renderOptions)}catch{}
if(!context)window.fail('unsupported')
else try {
const boot=$('#load'),status=(fraction,message)=>{
 if(boot.classList.contains('fallback'))return
 $('#steps').value=fraction
 $('#load p').textContent=message
}
let lostLink=null
const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.12,94000)
const renderer=new T.WebGLRenderer({canvas,context,...renderOptions})
$('main').append(canvas)
canvas.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 if(lostLink)$('#lightFallback').href=lostLink()
 window.fail('lost')
})
const quality=qualityBudget(T,renderer)
const needsRender=stillFrame(T,canvas)
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();quality.resize()}
resize();addEventListener('resize',resize)
const prefersCalm=matchMedia('(prefers-reduced-motion: reduce)')
const ctrl=stabiliseOrbit(OrbitControls,camera,canvas,()=>prefersCalm.matches);ctrl.maxPolarAngle=1.55;ctrl.minDistance=3;ctrl.maxDistance=76000;ctrl.screenSpacePanning=false;ctrl.zoomToCursor=true
status(.04,'读入地形、影像和山林…')
let land=await terrain({T,scene,geo,onProgress:(n,total)=>status(.04+.56*n/total,'读入地形、影像和山林　'+n+' / '+total)}),height=land.height
status(.61,'铺设步道，核对路口…')
const letPaint=()=>new Promise(r=>setTimeout(r,12))
await letPaint()
let args={T,scene,geo,height,places,edges,soil:land.soil},network=walk(args)
status(.75,'搭建站房、酒店和景点…')
await letPaint()
let cable=lifts(args),sites=models(args)
land.setTrails?.(edges,places,cableClearings(cable.lines,height))
status(.9,'绘制第一帧…')
const cullTerrain=terrainWindow({T,scene,land})
const illuminate=nearLight({T,scene,renderer,land,cable,sites})
const frost=rimeStudy({scene,land,network})
const cutting=sectionLens({T,sites,cable,geo,edges})
let selectedDown=false,mapBase=false,mode='all',selected='',flight=null,ride=null,follow=false,labelsOn=true,toastId,t0=performance.now(),prev=t0
const by=new Map(places.map(p=>[p.name,p])),position=p=>{const{x,z}=geo(p.lon,p.lat);return V(x,height(x,z)+2,z)},mobile=()=>innerWidth<=850
const quiet=scenicMode({$})
let routeInk=true
function toast(s,ms=3500){clearTimeout(toastId);$('#toast').textContent=s;$('#toast').hidden=false;toastId=setTimeout(()=>$('#toast').hidden=true,ms)}
function resetSearch(){
 const a=$('#q')
 a.setAttribute('aria-expanded','false')
 a.removeAttribute('aria-activedescendant')
 a.removeAttribute('aria-controls')
}
function panel(title,content){resetSearch();if(follow)route.pause();if(ride)ride.pause?.();$('aside').hidden=false;$('#head span').textContent=title;$('section').innerHTML=content;$('aside').scrollTop=0;quiet.panel()}
function close(){ resetSearch();quiet.reset();$('aside').hidden=true;$('#q').blur()}
$('#close').onclick=close;$('#planar').onclick=planar;const sameItinerary=itineraryToken()
$('#trip').onclick=()=>location.href=(ride||sameItinerary(route.cursor,selected))?toPlan():'./trip.html'+tripQuery()
const route=routing({$,T,V,geo,by,places,edges,network,height,toast,panel,close,fly,setMode,camera,ctrl,follow:v=>follow=v,go:n=>place(n),showLift:lift,
 openSun:()=>{sunriseOpen(419);sunriseReturn='@hike'},
 openPlan:q=>location.href='./trip.html'+tripQuery()+'#'+q,
 lines:cable.lines})
function planar(){location.href=toPlan()}
function toPlan(){
 const {route:r,chosen,d,walked,view}=route.cursor
 let suffix='explore'
 if(ride)suffix='ride='+encodeURIComponent(ride.line.name)+'&at='+ride.progress.toFixed(6)+(ride.down?'&down=1':'')
 else if(poi.cardTarget()||selected)suffix='place='+encodeURIComponent(poi.cardTarget()||selected)
 else if(r&&(mode==='plan'||walked)&&publicLeg(chosen,by))suffix='walk='+chosen.map(encodeURIComponent).join(',')+'&d='+d.toFixed(2)+(view==='eye'||view==='iso'?'&lens='+view:'')
 return './trip.html'+tripQuery()+'#'+suffix
}
let sunriseReturn=''
const exitRise=()=>sunriseReturn==='@hike'?route.start(false):sunriseReturn==='@home'?overview():sunriseReturn?locate(sunriseReturn):place('丹霞峰')
const sunriseView=sunrise({T,V,$,by,geo,land,canvas,aim,network,onPlan:m=>location.href='./trip.html'+tripQuery()+'#sun='+Math.round(m),onExit:exitRise,onHome:()=>overview()})
function sunriseOpen(m=419,aerial=false){
   if(!sunriseView.active)sunriseReturn=selected
   setMode('orbit');selected='';close();ctrl.enabled=false
   sunriseView.open(m,aerial)
}
const sunButton='<button class="sunCall"><svg viewBox="0 0 26 24"><path d="M1 17h24M5 21h16M13 1v5M2 7l4 3M24 7l-4 3M6 17a7 7 0 0 1 14 0"/></svg>丹霞峰日出 · 拖动看山脊遮挡</button>'
function setMode(m){ctrl.clearPending();ctrl.rotateSpeed=m==='all'?.43:.56;quiet.reset();if(sunriseView.active){sunriseView.close();measureLabels()}$('#toast').hidden=true;mapBase=false;mode=m;document.body.dataset.mode=m;camera.fov=40;follow=false;flight=null;ctrl.enabled=true;ctrl.autoRotate=false;ctrl.maxPolarAngle=m==='all'?1.55:1.91;ctrl.mouseButtons.LEFT=m==='all'?T.MOUSE.PAN:T.MOUSE.ROTATE;ctrl.mouseButtons.RIGHT=m==='all'?T.MOUSE.ROTATE:T.MOUSE.PAN;ctrl.touches.ONE=m==='all'?T.TOUCH.PAN:T.TOUCH.ROTATE;$$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));if(ride){ride.dispose();ride=null;document.body.classList.remove('riding')}if(m!=='walk')route.hide();if(m==='plan'||m==='walk')selected=''}
function aim(a,b){ctrl.target.copy(a);camera.position.copy(b);camera.lookAt(a)}
function fly(a,offset,duration=1.35){follow=false;
 ctrl.clearPending();ctrl.maxPolarAngle=offset.y<0?2.46:mode==='all'?1.55:1.91;if(prefersCalm.matches)duration=0;ctrl.enabled=true;ctrl.autoRotate=false
 const b=a.clone().add(offset);if(!duration){aim(a,b);flight=null;return}
 flight={st:performance.now(),from:ctrl.target.clone(),to:a,eye:camera.position.clone(),dest:b,duration}}
function fullView(start=false){
  const portrait=camera.aspect<.91,squat=innerHeight<=455&&camera.aspect>1,thin=innerHeight<351
  const d=Math.min(74500,Math.max(squat?(thin?18700:18000):16500,(portrait?20880:21600)/camera.aspect))
  const a=(portrait?61:squat?46:48)*Math.PI/180
  fly(V(1620,portrait?920:795,portrait?160:squat?805:680),V(0,Math.sin(a)*d,Math.cos(a)*d),start?0:1.45)
}
function overview(start=false){setMode('all');selected='';close();mapBase=true;fullView(start)}
addEventListener('resize',()=>{if(mapBase&&mode==='all')fullView(true)})
function zoom(f){if(follow)return route.zoom(f);if(ride)return;mapBase=false;flight=null;ctrl.autoRotate=false;camera.position.sub(ctrl.target).multiplyScalar(f).add(ctrl.target);ctrl.update()}
$('#plus').onclick=()=>zoom(.66);$('#minus').onclick=()=>zoom(1.5);$('#home').onclick=()=>overview()
$('#north').onclick=()=>{if(follow)return route.faceForward();if(ride)return;let d=ctrl.getDistance();fly(ctrl.target.clone(),V(0,d*.72,d*.694),.6)}
let pressed=false
ctrl.addEventListener('start',()=>{pressed=true;flight=null;ctrl.autoRotate=false})
ctrl.addEventListener('change',()=>{if(pressed)mapBase=false})
ctrl.addEventListener('end',()=>{pressed=false})
const portraitBias=()=>Math.max(mobile()&&innerWidth<innerHeight?1.6:1,Math.min(2.5,.92/camera.aspect))
function pinSelected(){setMode('all');mapBase=true;labelsOn=true;fullView();close()}
function vignette(n,angle=0){
 const obj=detailAt(n)
 if(!obj){overview();toast('未找到这处小景，已返回全山');return}
 setMode('orbit');selected=n
 detailCard({obj,by,geo,go:place,visit:vignette,look:fly,bias:portraitBias,height,desktop:!(mobile()&&innerWidth<innerHeight),panel,$,V,angle})
 $('#locate').onclick=pinSelected
 poi.reference(n)
}
function place(n){
 const p=by.get(n);if(!p)return;setMode('orbit');selected=n;const a=position(p),hotel=p.kind==='hotel',pai=n==='排云型旅'
 const custom=landmarkViews[n],porch=hotel&&Object.values(hotelBounds).find(b=>b.name===n)
 const stationLine=cable.lines.find(l=>l.a===n||l.b===n||n==='九天峰站'&&l.name==='东海索道')
 const placesIn={黄山东大门:['东海索道'],黄山北大门:['太平索道'],黄山南大门:['云谷索道','玉屏索道'],黄山西大门:['西海地轨'],东门游客中心:['东海索道']}
 const gateLines=placesIn[n]?.map(a=>cable.lines.find(l=>l.name===a))
 const entry=(n==='丹霞峰'||n==='排云型旅')?'hotel':n==='黄山南大门'||n==='迎客松'?'south':p.region==='东海'?'east':''
 const biasMath=portraitBias
 const offset=(x,y,z)=>V(x,y,z).multiplyScalar(biasMath())
 function nearby(){fly(a,offset(130,555,465))}
 let angleIndex=0
 function detail(pointMark=false,angle=0){
    let at=pai?V(-201,height(-201,-283)+6,-283):a
    let vector=pai?offset(95,58,44):hotel?offset(82,79,94):offset(37,40,55)
    if(porch){
       const [x,z]=porch.center,[u,w]=porch.normal
       const radius=n==='北海宾馆'?126:n==='西海饭店'?118:78
       at=V(x-u*9,porch.y+porch.level+6,z-w*9)
       vector=offset((u-.52*w)*radius,radius*.71,(w+.52*u)*radius)
    }
    if(custom?.target){
       const [x,y,z]=(angle===1&&custom.approachTarget)||(angle===2&&custom.leaveTarget)||custom.target;at=V(x,height(x,z)+y,z)
       if(custom.detail){
         angleIndex=angle
         const xz=[(mobile()&&innerWidth<innerHeight&&custom.portrait)||custom.detail,custom.approach,custom.leave][angle]
         vector=offset(...(xz||custom.detail))
         if($('#angle'))$('#angle').textContent='换角度 '+(angle+1)+'/3'
       }
    }
    if(stationLine){
       angleIndex=angle
       const framing=stationFrame(height,stationLine,n,angle,biasMath())
       at=framing.at;vector=framing.offset
       if($('#stationAngle'))$('#stationAngle').textContent='换角度 '+(angle+1)+'/3'
    }else if(gateLines&&!pointMark){
      const lower=gateLines[0].at(0)
      const span=Math.max(210,.96*a.distanceTo(lower))
      at=a.clone().lerp(lower,.51)
      vector=offset(0,span*1.31,span*.95)
    }
    fly(at,vector)
 }
 detail()
 // Long descents are split into a regional look, then an uninterrupted close-up.
 if(flight && flight.eye.distanceTo(flight.dest)>2800){
   const nearFlight=flight
   const regional=pai?V(-201,height(-201,-283)+6,-283):a.clone()
   fly(regional,V(130,560,470),1.05)
   if(flight){const due=flight.st+1050;flight.next=now=>{
       fly(nearFlight.to,nearFlight.dest.clone().sub(nearFlight.to),1.04)
       if(flight){flight.st=due;if(now-due>=1040){aim(nearFlight.to,nearFlight.dest);flight=null}}
     }}
 }
 const policy=route.policy,transitStop=policy.stop(n),reason=policy.why(n)
 const neighbors=nearList({p,places,by,position,policy})
 const relation=p.gap>2?'图上地点与已绘步道间隔约 '+Math.round(p.gap)+' m。':''
 let orientation=''
 if(hotel&&p.access){
    const {x,z}=geo(...p.access),q=bearingText(x-a.x,z-a.z)
    orientation='已绘步道在标记'+(p.gap>=3?'的'+q.word+'侧':'附近')+'；实际正门待核。'
 }
 const where={
    黄山西大门:'西门及相关步道维修关闭。只可查看位置，不要在这里安排进出山。',
    黄山东大门:'东门方向。地图点是“黄山东门”同名交通停靠点，不是检票口。入园请按游客中心和白亭站指引。',
    东门游客中心:'标在游客中心轮廓内，不是入口或步行接驳点。',
    黄山南大门:'汤口方向。南门乘景交往慈光阁或云谷寺，不要沿景区公路步行。'
 }[n]
 const restriction=(transitStop||isMouth(n))&&!p.closed?'<p class="note">'+reason+'</p>':''
 panel(p.region+'　/　'+Math.round(a.y-2)+' m · 地形高程','<h2>'+n+'</h2><p>'+(hotel?p.desc.split('。')[0]+'。'+(pai?'步道从东侧接近，具体正门待核。':orientation):where||p.desc)+'</p>'+restriction+(n==='十八罗汉峰站'?'<p class="note">轩辕云道至石笋矼全段约 1.4 km，报道约 1 小时；雪天需另留余量。<a href="./winter-check.html#east">核对 ↗</a></p>':'')+(p.closed?'<p class="note">'+p.closed+'</p>':'')+'<div class="row"><button id="near">看周边</button><button id="detail">近看</button>'+(pai?'<button id="door">门前步道</button>':porch?'<button id="door">门廊示意</button>':'')+'</div><div class="row"><button class="solid" id="from">从这里出发</button><button id="to">去这里</button></div>'+neighbors+'<p>'+relation+'外观和入口示意。直线只用于辨方向，不是可走路径。</p>')
 $('#near').onclick=nearby;$('#detail').onclick=()=>detail();if(pai)$('#door').onclick=()=>fly(V(-195,height(-195,-298)+2,-298),offset(20,6,2))
 if(porch)$('#door').onclick=()=>{
   const [x,z]=porch.center,[u,w]=porch.normal
   const reach=n==='光明顶山庄'?16:n==='玉屏楼宾馆'||n==='白云宾馆'?11.5:18.2
   fly(V(x,porch.level+porch.y+2,z),offset((u-.23*w)*reach,reach*.314,(w+.23*u)*reach))
 }
 const pair={排云型旅:'丹霞峰',十八罗汉峰站:'石笋矼',玉屏站:'迎客松',迎客松:'玉屏站',玉屏楼宾馆:'迎客松',慈光阁:'玉屏站',前山登山步道:'玉屏站',半山寺:'迎客松',白云宾馆:'光明顶'}
 const prev={排云型旅:'十八罗汉峰站',迎客松:'玉屏站',玉屏楼:'玉屏站',玉屏楼宾馆:'玉屏站',飞来石:'排云亭',始信峰:'石笋矼',北海:'始信峰',黑虎松:'始信峰',光明顶:'飞来石',白云宾馆:'白鹅岭站',石笋矼:'十八罗汉峰站',玉屏站:'迎客松',天海:'光明顶'}
 const arrival=prev[n]||'排云型旅',departure=pair[n]||'排云型旅'
 $('#from').onclick=()=>route.planner(n,departure);$('#to').onclick=()=>route.planner(arrival,n)
 if(reason){
   const row=$('#from').parentElement
   row.innerHTML='<small class="unconnected">'+(p.closed||transitStop?'只查看位置，不作乘降或步行起终点。':reason)+'</small>'
 }
 const locator=document.createElement('button')
 locator.id='locate';locator.textContent='全山定位'
 locator.onclick=pinSelected
 $('#near').parentElement.prepend(locator)

 if(!reason&&p.access){
    const panelControls=$('#from').parentElement
    const row=document.createElement('div');row.className='row sceneLinks'
    function button(label,f){let b=document.createElement('button');b.textContent=label;b.onclick=f;row.append(b)}
    let inbound=policy.plan([arrival,n]),outbound=policy.plan([n,departure])
    if(inbound)button('走近',()=>route.anchor([arrival,n],Math.max(0,inbound.length-23),true))
    if(inbound)button('抵达',()=>route.anchor([arrival,n],inbound.length,false,true))
    if(outbound)button('离开',()=>route.anchor([n,departure],0,false,true))
    if(row.children.length)panelControls.after(row)
 }
 const transit=stationLine?[stationLine]:gateLines
 if(gateLines){
    $('#detail').textContent='接驳全景'
    if(custom?.target){
       const button=document.createElement('button');button.id='gatePin';button.textContent='看入口标记'
       button.onclick=()=>{detail(true);toast('只标位置，不代表实物外观或通道朝向')}
       $('#detail').parentElement.append(button)
    }
 }
 if(custom?.approach&&custom?.leave){
    // These are camera cuts, not GPS approach / departure instructions.
    let b=document.createElement('button');b.id='angle'
    b.textContent='换角度 1/3'
    b.setAttribute('aria-label','切换观察角度，共三个示意机位')
    b.onclick=()=>{
       detail(true,(angleIndex+1)%3)
       toast(['近景','侧看','回望'][angleIndex]+' · 示意机位，不是步行路线',2200)
    }
    if(gateLines){
       // Leave the wide transfer camera available through '接驳全景'.
       $('#gatePin').textContent='看标记';$('#gatePin').setAttribute('aria-label','看入口标记')
       $('#gatePin').after(b)
    }else $('#detail').after(b)
 }
 if(stationLine){
    const b=document.createElement('button')
    b.id='stationAngle';b.textContent='换角度 1/3'
    b.setAttribute('aria-label','站房视角，共三个示意机位')
    b.onclick=()=>detail(false,(angleIndex+1)%3)
    $('#detail').after(b)
 }
 if(transit){
    let row=document.createElement('div');row.className='row'
    for(let l of transit){
      let b=document.createElement('button');b.textContent=l.name+(l.closed||route.blocked.has(l.name)?' · 停运':'　›');b.onclick=()=>lift(l);row.append(b)
    }
    $('#locate').parentElement.after(row)
    if(stationLine)injectPlan({place:p,geo,line:stationLine,height,network,edges,route},row,true)
 }
 if(pai||n==='丹霞峰'){
   $('#locate').parentElement.insertAdjacentHTML('afterend',sunButton)
   $('.sunCall').onclick=()=>sunriseOpen()
 }
 if(pai||n==='光明顶'){
   const buddy=document.createElement('a')
   buddy.className='descentLink'
   buddy.href='./trip.html'+tripQuery()+'#descent'
   buddy.innerHTML='<span>比下山走法</span><small>云谷 · 东海　›</small>'
   const rail=$('.sceneLinks')||$('.sunCall')||$('#locate').parentElement
   rail.after(buddy)
 }
 neighbours(n,vignette)
 poi.reference(n)
 if(hotel)injectPlan({place:p,geo,height,network,edges,route},$('.sceneLinks')||$('#locate').parentElement,false)
 if(entry){const detail=document.createElement('a');detail.className='winterLink';detail.href='./winter-check.html#'+entry;detail.textContent='冬季核对与注意事项 ↗';$('section').append(detail)}
 $$('[data-walk-to]').forEach(e=>e.onclick=()=>route.planner(n,e.dataset.walkTo))
 $$('[data-point]').forEach(e=>e.onclick=()=>place(e.dataset.point))
}
const wireFrame=lineLens({$,V,fly,active:l=>mode==='orbit'&&!ride&&!follow&&l.name===selected})
function lift(line,along=null,down=false){$('#toast').hidden=true;cable.group.visible=true;
 const stopped=line.closed||route.blocked.has(line.name)
 down=selectedDown=!stopped&&!!down
 setMode('orbit');selected=line.name
 function view(side=false){
 if($('#side')){$('#side').setAttribute('aria-pressed',String(side));$('#entire').setAttribute('aria-pressed',String(!side))}
 if(ride){ride.dispose();ride=null;document.body.classList.remove('riding')};ctrl.enabled=true
 wireFrame.open(line,side)
 }
 const closed=stopped
 panel('山地交通　/　'+(closed?'停运':'线路示意'),railCard(line,height,closed,down))
 view()
 if($('#reverseLine'))$('#reverseLine').onclick=()=>lift(line,null,!down)
 if($('#middle'))$('#middle').onclick=()=>place('九天峰站')
 $('#lower').onclick=()=>place(line.a)
 if(closed)$('#join').disabled=true
 $('#side').onclick=()=>view(true);$('#entire').onclick=()=>view();$('#upper').onclick=()=>place(line.b);$('#join').onclick=()=>{
   const end=line.name.includes('东海')?'石笋矼':line.name.includes('玉屏')?'迎客松':'排云型旅'
   down?route.planner(end,line.b):route.planner(line.b,end)
 }
 function board(start=null){
   if(line.closed||route.blocked.has(line.name)||ride)return
   close();flight=null;ctrl.enabled=false;cable.group.visible=true
   document.body.classList.add('riding')
   ride=cableTour({T,V,$,line,height,aim,start,down,onLeave:()=>lift(line,null,down),onFinish:name=>{
     place(name)
     toast(down?'抵达下站 · 出站按现场接驳指引':line.name==='东海索道'?'抵达上站 · 到已绘步道仍有约 24 米待核':'抵达上站 · 步道接驳以现场为准')
   }})
 }
 $('#ride').onclick=()=>board()
 $('#railChart').onclick=e=>{
    const g=e.currentTarget.getBoundingClientRect()
    const s=e.detail?clamp((e.clientX-g.left)/g.width,0,1):.5
    board(s)
 }
 poi.reference(line.name)
 if(!closed&&along!==null&&Number.isFinite(along))board(clamp(along,0,1))
}
const menu={全部:null,景点:['peak','sight','vignette'],酒店:['hotel'],索道:['lift','station'],入口:['gate'],服务:['service']}
function browse(k='全部'){
 const query=$('#q'),q=query.value.trim()
 const items=catalogue(poi.matched([...cable.lines.map(l=>({...l,kind:'lift'})),...places,...details]),q,menu[k])
 const filter=Object.keys(menu).map(i=>'<button data-cat="'+i+'" aria-pressed="'+(i===k)+'" class="'+(i===k?'on':'')+'">'+i+'</button>').join('')
 const rows=items.map((o,i)=>'<button class="result" role="option" id="found-'+i+'" data-dest="'+o.name+'" aria-selected="false">'+o.name+'<small>'+poi.caption(o)+'　›</small></button>').join('')
 const empty=items.length?'':'<p class="noMatch" role="status">'+(k==='全部'?'未找到相关地点。可试「东海上站」「排云旅」「云谷上站」。':'这类里没找到，请试「全部」或修改搜索词。')+'</p>'
 panel('目的地　/　'+items.length+' 处','<div class="row">'+filter+'</div><div role="listbox" aria-label="目的地" id="destinations">'+rows+'</div>'+empty)
 query.setAttribute('aria-expanded','true');query.setAttribute('aria-controls','destinations')
 $$('[data-cat]').forEach(e=>e.onclick=()=>browse(e.dataset.cat))
 $$('[data-dest]').forEach(e=>e.onclick=()=>{
    const n=e.dataset.dest,l=cable.lines.find(l=>l.name===n)
    query.value='';query.blur()
    locate(n)
 })
}
function searchKey(e){
 if(e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey)return
 const field=e.currentTarget
 if(field.getAttribute('aria-expanded')!=='true')return
 const list=$$('#destinations [data-dest]')
 if(!list.length)return
 const current=list.findIndex(b=>b.id===field.getAttribute('aria-activedescendant'))
 if(e.key==='Enter'){
    if(current<0&&!field.value.trim())return
    e.preventDefault();list[Math.max(current,0)].click();return
 }
 if(!['ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault()
 const sign=e.key==='ArrowDown'?1:-1
 const next=list[current<0?(sign===1?0:list.length-1):(current+sign+list.length)%list.length]
 for(const row of list)row.setAttribute('aria-selected',String(row===next))
 field.setAttribute('aria-activedescendant',next.id)
 const frame=$('aside'),box=frame.getBoundingClientRect(),head=$('#head').getBoundingClientRect(),item=next.getBoundingClientRect()
 const low=box.bottom-10,high=Math.max(box.top+8,head.bottom+5)
 if(item.bottom>low)frame.scrollTop+=item.bottom-low
 else if(item.top<high)frame.scrollTop-=high-item.top
}
$('#eastTour').onclick=()=>lift(cable.lines[0])
$('#stay').onclick=()=>place('排云型旅')
$('#bTour').onclick=()=>route.preset(2)
$('#dawnTour').onclick=()=>{sunriseOpen(467,true);sunriseReturn='@home'}
$('#keyInfo').onclick=()=>{
  const groups=new Map()
  for(let p of places)if(p.closed&&p.name!=='九天峰站'){
    const arr=groups.get(p.closed)||[];arr.push(p.name);groups.set(p.closed,arr)
  }
  panel('12 月 19–20 日 · 管制与待核','<h2>冬季不能走哪些路？</h2><p>图中枣红色为关闭或保守排除，不表示相邻整片山域都关闭。点地点看范围。</p>'+
   [...groups].map(([name,items])=>'<h3>'+name+'</h3><div class="row">'+items.map(n=>'<button data-alert="'+n+'">'+n+'</button>').join('')+'</div>').join('')+
   '<h3>年检或停运</h3><div class="row">'+cable.lines.filter(l=>l.closed||route.blocked.has(l.name)).map(l=>'<button data-alert="'+l.name+'">'+l.name+'</button>').join('')+'</div><p>另有大风和冰雪临时封路风险。仅按已知通知标注，非实时开放状态。</p><a class="descentLink" href="./trip.html'+tripQuery()+'#closures"><span>定位封闭与待核路段</span><small>地图　›</small></a><a class="descentLink" href="./trip.html'+tripQuery()+'#descent"><span>比下山走法</span><small>云谷 · 东海　›</small></a><a href="./winter-check.html">查看核查依据与日期 ↗</a>')
  $$('[data-alert]').forEach(b=>b.onclick=()=>locate(b.dataset.alert))
}
function locate(n){
  n=poi.resolve(n);if(poi.visit(n))return
  const l=cable.lines.find(l=>l.name===n)
  if(l)lift(l);else if(detailAt(n))vignette(n);else if(by.has(n)&&(by.get(n).kind!=='junction'||ordinary(by.get(n))))place(n);else{overview();toast('未找到这个地点，已显示全山')}
}
$('#q').oninput=$('#q').onfocus=()=>browse();$('#q').onkeydown=searchKey;$('#list').onclick=()=>browse()
$('#layers').onclick=()=>{if(ride){ride.dispose();ride=null;document.body.classList.remove('riding');ctrl.enabled=true}
 let opts={'地点标注':null,'酒店建筑':sites.hotels||sites.group,'索道与地轨':cable.group,'步道与栈道':network.group,'山间云雾':land.clouds}
 panel('地图图层','<div class="skinChoice baseLayer"><button data-skin="art" aria-pressed="'+(!land.satellite&&!frost.enabled)+'">山色地貌</button><button data-skin="sat" aria-pressed="'+land.satellite+'">卫星真彩</button><button data-skin="snow" aria-pressed="'+frost.enabled+'">雪后示意</button></div><p>真彩取自 12 月 1 日 Sentinel-2，近看过渡至模型。雪色是模拟，不表示积雪、路况或放行。</p>'+sunButton+'<h3>地图内容</h3>'+Object.keys(opts).map((n,i)=>'<label><input type="checkbox" data-layer="'+n+'" '+((i?opts[n]?.visible:labelsOn)?'checked':'')+'>'+n+'</label>').join('')+'<label><input type="checkbox" id="trailInk" '+(routeInk?'checked':'')+'>路面预演引导（不影响地图与管制）</label>'+quality.panel()+'<h3>临时停运模拟</h3>'+cable.lines.map(l=>'<label><input type="checkbox" data-shut="'+l.name+'" '+(l.closed?'disabled checked':route.blocked.has(l.name)?'checked':'')+'>'+l.name+'</label>').join('')+'<p>季节管制按 2026 年 12 月资料；模拟可随「我的行程」与 2D 图切换，非实际停运。步道模拟在路线详情中。</p><a href="./trip.html'+tripQuery()+'#official">景区官方导览图 ↗</a>　<a href="./sources.html">数据依据与限制 ↗</a>')
 $('.sunCall').onclick=()=>sunriseOpen()
 quality.bind()
 $('#trailInk').onchange=e=>{routeInk=e.target.checked;network.guidance(routeInk);document.body.dataset.trailInk=routeInk?'1':'0'}
 $$('[data-skin]').forEach(e=>e.onclick=()=>{
   frost.apply(e.dataset.skin==='snow')
   land.satellite=e.dataset.skin==='sat'
   if(frost.enabled)toast('雪后色彩模拟 · 积雪、结冰和封路请以现场为准')
   for(const b of $$('[data-skin]'))b.setAttribute('aria-pressed',String(b===e))
   if(land.satellite&&!follow&&!ride&&ctrl.getDistance()<340) {
     const t=ctrl.target.clone();fly(t,V(11,1460,935))
   }
 })
 $$('[data-layer]').forEach(e=>e.onchange=()=>{let o=opts[e.dataset.layer];o?o.visible=e.checked:labelsOn=e.checked})
 $$('[data-shut]').forEach(e=>e.onchange=()=>{e.checked?route.blocked.add(e.dataset.shut):route.blocked.delete(e.dataset.shut);let line=cable.lines.find(l=>l.name===e.dataset.shut);line.sim=e.checked;refreshStopLabels();if(ride?.line.name===e.dataset.shut)overview();route.interrupt();measureLabels()})
}
$$('nav button').forEach(b=>b.onclick=()=>{switch(b.dataset.mode){case'all':overview();break;case'orbit':{
  const already=mode==='orbit'&&$('aside').hidden&&!sunriseView.active&&!ride
  const moving=ctrl.autoRotate
  setMode('orbit');close()
  if(ctrl.getDistance()>7600)fly(V(0,1550,0),V(2800,1400,2400))
  else if(already&&!prefersCalm.matches){ctrl.autoRotate=!moving;ctrl.autoRotateSpeed=.68}
  toast(ctrl.autoRotate?'自动慢转 · 拖动或再点可停止':mobile()?'拖动旋转 · 捏合缩放 · 再点可慢转':'拖动旋转 · 右键平移 · 再点可慢转');break
 }case'walk':route.start(false);break;case'plan':route.planner();break}})
const wires=document.createElement('canvas');wires.style='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';$('#labels').prepend(wires)
function overlay(dist){
 wires.hidden=!!ride||follow||dist<345&&!(mode==="plan"&&route.framePlan.box)
 if(wires.hidden)return
 const w=innerWidth,h=innerHeight
 if(wires.width!==w*2||wires.height!==h*2){wires.width=2*w;wires.height=2*h}
 const c=wires.getContext('2d');c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,w,h)
 if(!cable.group.visible)return
 c.beginPath()
 let run=null
 for(const l of cable.lines){
   if(dist<1900 && !l.samples.some(v=>v.distanceTo(ctrl.target)<dist*.82))continue
   let pts=[];for(let i=0;i<=50;i++){let v=l.at(i/50).clone().project(camera);if(v.z>=1||v.z<=-1)continue;pts.push([(1+v.x)*w/2,(1-v.y)*h/2])}
   if(pts.length<2)continue
   const stop=l.closed||route.blocked.has(l.name)
   if(selected===l.name&&selectedDown)pts.reverse()
   routeAccent(c,pts,stop,selected===l.name)
   if(l.name===selected&&wireFrame.box&&!flight)run=keepWire(pts)
 }
 return run
}
const closedSuffix=(kind,name)=>kind==='lift'?'停':name==='九天峰站'?'转角':name==='一线天'||name==='百步云梯'?'待核':name==='莲花峰'?'轮休':/黄山西大门|西海大峡谷|天都峰/.test(name)?'已闭':'限'
// V14 display-only POIs are not part of the walking graph.
const labels=[]
function add(name,point,kind,priority,action,closed=false){
 if(/^西海大峡谷[南北]口$/.test(name))closed='峡谷冬封，入口仅示位置'
 let e=document.createElement('button');e.className=kind+(closed?' closed':'');e.dataset.name=name
 const stay=name==='排云型旅'
 if(stay)e.classList.add('lodging')
 if(kind==='region'){e.tabIndex=-1;e.setAttribute('aria-hidden','true')}
 const bed='<i><svg viewBox="0 0 24 24"><path d="M2 5v15M22 12v8M2 16h20M2 12h20M11 12V7h7q4 0 4 5M8.5 9A2 2 0 1 1 4.5 9 2 2 0 1 1 8.5 9"/></svg></i>'
 e.innerHTML=(stay?bed:paths[kind]?icon(kind):'')+name+(closed?' · '+closedSuffix(kind,name):'');if(closed)e.title=typeof closed==='string'?closed:'请先核实通行';e.onclick=action;$('#labels').append(e)
 labels.push({name,point,kind,priority,e,w:0,h:0})}
let labelVersion=0,lastLabelPose=''
function measureLabels(){
 if(document.body.classList.contains('stargazing'))return
 const hide=labels.map(l=>l.e.hidden)
 for(const l of labels)l.e.hidden=false
 for(const l of labels){l.w=l.e.offsetWidth;l.h=l.e.offsetHeight}
 labels.forEach((l,i)=>l.e.hidden=hide[i]);labelVersion++
}
addEventListener('resize',measureLabels)
document.fonts?.ready.then(measureLabels)
for(const l of cable.lines)add(l.name,l.at(.45),'lift',2,()=>lift(l),l.closed)
for(const p of places.filter(p=>p.kind!=='junction'))add(p.name,position(p),p.kind,p.name==='排云型旅'?0:p.name==='光明顶'?1:p.kind==='gate'?3:['迎客松','飞来石','始信峰','丹霞峰','莲花峰','天都峰'].includes(p.name)?5:p.kind==='station'?6:p.kind==='hotel'?7:8,()=>place(p.name),p.closed)
for(const p of details)add(p.name,V(p.x,height(p.x,p.z)+1.73,p.z),'vignette',9,()=>vignette(p.name))
for(const [n,x,z] of [['前山',-500,2450],['后山',2700,1570],['东海',4000,-1650],['西海',-2400,-890],['北海',1000,-1830]])add(n,V(x,height(x,z),z),'region',4,()=>{})
for(const o of extraPOIs)add(o.name,V(o.x,height(o.x,o.z)+2,o.z),'poiExtra',10,()=>locate(o.name),o.closed)
const poi=poiAtlas({$,V,geo,height,camera,labels,edges,lines:cable.lines,panel,close,locate,fly,ctrl,home:overview,pin:pinSelected,
  query:()=>tripQuery(),bias:portraitBias,blocked:n=>route.blocked.has(n),
  set:(m,n,keep=false)=>{if(!keep)setMode(m);selected=n;labelsOn=true}
})
measureLabels()
const atlasLabels=lens()
const self=document.createElement('button');self.className='current';self.innerText='你在这里';$('#labels').append(self);self.onclick=()=>route.start(false)
let suppressedLabels=false,lastNorth=''
function compass(){
 const angle=Math.round(Math.atan2(camera.position.x-ctrl.target.x,camera.position.z-ctrl.target.z)*1800/Math.PI)/10
 const text=angle+'deg',look=follow?(document.body.dataset.walkView==='iso'?'回到 2.5D 默认角度':'回正行走朝向'):'正北'
 const mark=$('#north');if(lastNorth!==text){lastNorth=text;mark.querySelector('span').style.transform='rotate('+text+')'}
 if(mark.title!==look)mark.title=look
}
function layout(){
 const dist=ctrl.getDistance(),isHome=mode==='all'&&dist>7900&&$('aside').hidden&&!ride
 $('#shortcuts').hidden=!isHome||innerHeight<455
 $('#dawnTour').hidden=$('#keyInfo').hidden=!isHome
 const poiButton=poi.prepare({mode,labelsOn,follow,ride,isHome})
 if(follow||ride){
   if(!suppressedLabels){
      $('#labels').hidden=true;self.hidden=true;suppressedLabels=true;lastLabelPose=''
   }
   compass()
   return
 }
 if(suppressedLabels){$('#labels').hidden=false;suppressedLabels=false;measureLabels()}
 const boxes=[poiButton,$('#shortcuts'),$('#keyInfo'),$('#dawnTour'),$('header'),$('#top'),$('nav'),$('aside'),$('#play'),$('#tools'),$('#map'),$('#toast'),$('#railHud'),$('#sectionHint'),$('footer')].filter(n=>!n.hidden).map(e=>e.getBoundingClientRect())
 // Reserve the subject, not just the surrounding text. A neighbouring
 // road label must not cover a smaller rock, gate or crown at centre.
 if(dist<1200&&!follow&&!ride&&!$('aside').hidden&&(landmarkViews[selected]?.target||detailAt(selected))){
   const t=ctrl.target.clone().project(camera)
   if(t.z>=-1&&t.z<=1){
      const x=(1+t.x)*innerWidth*.5-38,y=(1-t.y)*innerHeight*.5-34
      boxes.push({x,y,width:76,height:68,left:x,top:y,right:x+76,bottom:y+68})
   }
 }
 const hitPoint=trailLocator.draw()
 if(hitPoint)boxes.push(hitPoint)
 const p=route.current()
 const pose=[innerHeight,innerWidth,mode,route.framePlan.revision,!!flight,follow,!!ride,mapBase,selected,selectedDown,labelsOn,cable.group.visible,sites.hotels.visible,network.group.visible,poi.tracing(),pressed,labelVersion, ...route.blocked,p?.x,p?.y,p?.z,...camera.projectionMatrix.elements,...camera.matrixWorldInverse.elements,...boxes.flatMap(r=>[r.x,r.y,r.width,r.height])].join('|')
 if(lastLabelPose===pose)return
 lastLabelPose=pose
 function drop(e,v,w,h,priority=0){let q=v.clone().project(camera),x=(1+q.x)*innerWidth/2-w/2,y=(1-q.y)*innerHeight/2-h-7
 if(q.z>1||q.z< -1||x+w<-8||x>innerWidth+8||y>innerHeight+8)return
 let origX=x,origY=y
 let plain=()=>x<3||y<3||x+w>innerWidth-3||y+h>innerHeight-7||boxes.some(r=>x<r.right+6&&x+w+6>r.left&&y<r.bottom+6&&y+h+8>r.top)
 let hit=()=>plain()||corridor&&corridor(x,y,w,h)
 let alt=[[0,-38],[0,44],[-w*.78,-11],[w*.78,-11],[-w*.78,36],[w*.78,36],[0,-76],[-w-8,0],[w+8,0]]
 if(hit()){
  if(priority>4||(dist<2500&&priority>=0))return
  if(isHome||priority<0&&$('#entire')){
   for(let a=0;a<8;a++)for(let b of [0,-1,1,-1.7,1.7])for(let dy of [1,-1])alt.push([b*w*.7,dy*(41+25*a)])
   alt.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))
  }
  for(let [dx,dy] of alt){x=origX+dx;y=origY+dy;if(!hit())break}
  // On extreme zooms retain a station instead of losing its name if
  // every candidate intersects the guide. Fallback never overlaps UI.
  if(hit()&&priority<0&&corridor){
    x=origX;y=origY
    if(plain())for(let [dx,dy] of alt){x=origX+dx;y=origY+dy;if(!plain())break}
    if(plain())return
  }else if(hit())return
  if(priority!==4&&(x!==origX||y!==origY)){let c=wires.getContext('2d');c.beginPath();c.moveTo(x+w/2,y+h/2);c.lineTo(origX+w/2,origY+h+7);c.strokeStyle='#fffbea';c.lineWidth=1.2;c.stroke();c.fillStyle='#fffbea';c.beginPath();c.arc(origX+w/2,origY+h+7,2,0,2*Math.PI);c.fill()}
 }
 e.classList.toggle('linked',priority!==4&&(x!==origX||y!==origY))
 boxes.push({left:x,right:x+w,top:y,bottom:y+h});e.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';return true}
 const routeLabels=mode==='plan'&&route.framePlan.box&&!$('aside').hidden&&!!$('#summary,#editPlan')
 const corridor=overlay(dist)
 if(routeLabels&&labelsOn&&!flight)route.framePlan.draw(wires,boxes)
 self.hidden=!(route.current()&&mode!=='walk'&&!ride&&dist>55&&drop(self,route.current(),80,28))
 const poiControls=boxes.slice()
 const arranged=isHome&&mapBase&&!flight&&labelsOn
 const labelRoot=$('#labels')
 labelRoot.classList.toggle('arranged',arranged)
 let positions=null
 if(arranged){
    const result=atlasLabels({focus:selected,W:innerWidth,H:innerHeight,labels,boxes,camera,lines:cable.group.visible?cable.lines:[],c:wires.getContext('2d'),hotels:!!sites.hotels?.visible})
    boxes.push(...result)
    positions=new Map(result.map(p=>[p.name,p]))
 }
 let match=cable.lines.find(l=>l.name===selected)
 const lineOn=!!wireFrame.box
 const rank=o=>o.name===selected?(lineOn?-1:-2):match&&[match.a,match.b,...(match.name==='东海索道'?['九天峰站']:[])].includes(o.name)?(lineOn?-2:-1):o.priority
 for(let l of labels.sort((a,b)=>rank(a)-rank(b))){
 let {e,name,kind,point,w,h}=l,priority=rank(l);if(route.blocked.has(name))w=Math.max(122,w)
 e.classList.toggle('focus',name===selected)
 if(routeLabels&&route.framePlan.nodes.some(e=>e.name===name)){e.hidden=true;continue}
 if((kind==='vignette'||l.priority===10)&&name!==selected){e.hidden=true;continue}
 if(positions&&(l.priority<=4||mobile()||innerHeight<455||name===selected)){
   let s=l.priority<=4||name===selected?positions.get(name):null;e.hidden=!s
   if(s)e.style.transform='translate('+s.left+'px,'+s.top+'px)'
   continue
 }
 e.hidden=!labelsOn||!!ride||follow||dist<95||(name===selected&&(landmarkViews[name]?.target||kind==='station'||kind==='hotel')&&!$('aside').hidden&&dist<445)||dist<170&&(kind==='service'||name===selected)||kind==='lift'&&!cable.group.visible||kind==='hotel'&&sites.hotels?.visible===false||kind==='region'&&dist<3200||priority>5&&dist>7200||priority>7&&dist>4000||dist<1800&&point.distanceTo(ctrl.target)>dist*.9||!drop(e,point,w,h,priority)}
 if(!follow)poi.draw({boxes,controls:poiControls,mode,dist,selected,labelsOn,ride,follow,flight,pressed,hotels:!!sites.hotels?.visible,lifts:cable.group.visible,trails:network.group.visible,home:isHome,intersects:corridor})
 compass()
}
// Keep the feet above the actual console, not an assumed 16:9 margin.
const sole=V()
let raise=0,raiseMode='',consoleY=0,consoleDirty=true
const consoleBox=$('#play')
new ResizeObserver(()=>{consoleDirty=true}).observe(consoleBox)
addEventListener('resize',()=>{consoleDirty=true})
function keepTravellerInView(projection,top,near,side,dt){
   if(consoleDirty||consoleY<=0){consoleY=consoleBox.getBoundingClientRect().top;consoleDirty=false}
   const w=innerWidth,h=innerHeight,view=document.body.dataset.walkView
   const key=view||''
   const fit=key!=='eye'&&!route.vista.active&&!consoleBox.hidden&&consoleY>0
   let excess=0
   if(fit){
      camera.updateMatrixWorld()
      walkProjection({T,camera,p:projection,dx:side,dy:top,w,h,near,far:94000})
      sole.copy(route.lookAnchor||network.person.position)
      // Body root is world pelvis-independent. Avoid carrying an avatar's
      // swing or step geometry into the viewport compensation.
      sole.y-=.07;sole.project(camera)
      const footY=(1-sole.y)*h*.5,pad=Math.max(12,Math.min(22,h*.022))
      excess=Number.isFinite(footY)?clamp(footY-consoleY+pad,0,h*.206):0
   }
   if((raiseMode!==key&&!raiseMode)||prefersCalm.matches)raise=excess
   else raise+=(excess-raise)*(1-Math.exp(-dt*.85/.108))
   if(Math.abs(excess-raise)<.08)raise=excess
   raiseMode=key
   return top+raise
}
function frame(now){
 if(boot.classList.contains('fallback'))return
 let t=(now-t0)/1000,dt=Math.min(.15,(now-prev)/1000);prev=now
 if(sunriseView.active)sunriseView.tick(now)
 else if(flight){let f=flight,x=clamp((now-f.st)/1000/f.duration,0,1),s=x*x*(3-2*x),p=f.eye.clone().lerp(f.dest,s);p.y+=Math.sin(s*Math.PI)*Math.min(f.eye.distanceTo(f.dest)*.14,1600);aim(f.from.clone().lerp(f.to,s),p);if(x>=1){flight=null;f.next?.(now)}}
 else if(ride)ride.update(now)
 else if(follow)route.tick(dt)
 else ctrl.update(dt)
 let h=height(camera.position.x,camera.position.z);if(Number.isFinite(h)&&camera.position.y<h+1.2){camera.position.y=h+1.2;camera.lookAt(ctrl.target)}
 const opened=!$('aside').hidden,eye=follow&&!network.person.visible,walkFrame=follow?route.projection:null
 camera.fov=sunriseView.active?sunriseView.fov:walkFrame?walkFrame.fov:eye?(mobile()?78:67):ride?ride.fov:40
 if(follow&&route.vista.active)camera.fov=Math.atan(Math.tan(camera.fov*Math.PI/360)/route.vista.factor)*360/Math.PI
 const portrait=mobile()&&innerWidth<innerHeight
 let side=(opened||route.inspecting)&&!portrait?-Math.min(165,.14*innerWidth):0
 let top=sunriseView.active?Math.min(38,.047*innerHeight):follow?Math.min(innerHeight*(route.vista.active?.033:walkFrame?.iso>.5?.145:eye?.061:.142),126):opened&&portrait?Math.min(.241*innerHeight,Math.max(80,($('aside').offsetHeight+66)/2-5)):ride?Math.min(innerHeight*(innerHeight<430?.195:.102),93):0
 if(opened&&!follow&&!ride){
   const b=wireFrame.box
   if(b){side=b.dx;top=b.dy}
   const inset=1-quiet.progress(now)
   side*=inset;top*=inset
 }
 if(mode==='plan'&&opened&&route.framePlan.box&&$('#summary,#editPlan')){
    const rect=route.framePlan.box
    side=rect.dx;top=rect.dy
 }
 const near=Math.max(.073,ctrl.getDistance()/1800)
 if(walkFrame){
   const view={...walkFrame,fov:camera.fov}
   top=keepTravellerInView(view,top,near,side,dt)
   walkProjection({T,camera,p:view,dx:side,dy:top,w:innerWidth,h:innerHeight,near,far:94000})
 }else{camera.near=near;camera.setViewOffset(innerWidth,innerHeight,side,top,innerWidth,innerHeight);raise=0;raiseMode=''}
 camera.updateMatrixWorld()
 quality.frame(camera,now)
 land.court?.(sites.hotels.visible);land.grade?.(network.group.visible);land.update?.(camera,t,follow||ride||selected?ctrl.target:null);sites.update?.(camera,t);network.update(camera,t,follow);cable.update(t,camera.position,camera)
 // Visibility (local vs remote at 610 m), cut index, and view frustum
 // must describe the SAME frame, especially after a camera jump.
 cullTerrain(camera)
 const showSection=cutting(camera,network.person,follow)
 $('#sectionHint').hidden=!showSection||opened
 illuminate(camera,ctrl,t,follow||!!ride)
 if(!sunriseView.active)layout();else sunriseView.paint(camera)
 if(follow)route.deck()
 if(needsRender(camera,sunriseView.active?sunriseView.minutes:-1,ride?.progress??-1,follow?route.cursor.d:-1))renderer.render(scene,camera)
 if(!boot.hidden&&!boot.classList.contains('fallback')){boot.hidden=true;$('#steps').value=1}
 requestAnimationFrame(frame)
}
const trailLocator=roadPointer({$,camera})
const tapModel=pickScene({
 onMapDot:poi.onMapDot,
 T,canvas,camera,ctl:ctrl,sites,cable,network,route,by,height,inspect:detailAt,
 canPick:()=>!quiet.active&&!follow&&!ride&&!sunriseView.active&&mode!=='plan'&&boot.hidden,
 choose:n=>{
   if(n===selected&&!$('aside').hidden){
      const angle=$('#angle')||$('#stationAngle')||$('#door')||$('#detail')
      if(angle){angle.click();return}
   }
   locate(n)
 },
 showRoad:(hit,context)=>{
   setMode('orbit');selected=''
   panel('步道点选　/　非定位导航',roadInfo(hit,context))
   trailLocator.show(hit,context)
   if(context.r){
      const {names,d,opposite}=context
      $('#showPass').onclick=()=>route.planner(...names)
      $$('[data-way]').forEach(b=>b.onclick=()=>{
         const back=b.dataset.way==='0'
         if(back&&!opposite)return
         route.anchor(back?names.slice().reverse():names,back?opposite.length-d:d,false,false)
      })
   }
   const d=ctrl.getDistance()
   if(d>340)fly(hit.point,V(-19,139,107).multiplyScalar(Math.min(1.9,Math.max(1,.75/camera.aspect))),1.28)
 }
})
const tripQuery=handover({edges,route,network,cable,labels})
function refreshStopLabels(){
 // A line badge may be out of frame in the close map. Mark every affected
 // terminal, without treating a nearby open footway as part of the outage.
 for(const line of cable.lines){
   const stopped=line.closed||route.blocked.has(line.name)
   const reason=line.closed||(stopped?'模拟停运，不能乘车接驳。':'')
   for(const n of [line.name,line.a,line.b]){
      const l=labels.find(i=>i.name===n)
      if(!l)continue
      const {e,kind}=l,p=by.get(n),fixed=p?.closed
      const text=n+(stopped?' · 停':fixed?' · '+closedSuffix(kind,n):'')
      e.classList.toggle('closed',!!(stopped||fixed))
      e.innerHTML=(paths[kind]?icon(kind):'')+text
      if(reason||fixed)e.title=[reason,fixed].filter(Boolean).join('；')
      else e.removeAttribute('title')
   }
 }
}
refreshStopLabels()
measureLabels()
// Resolve app-only destinations when the person actually clicks, including
// right click, keyboard activation, internal forms and a just-simulated stop.
// Published sources and all external destinations never receive this query.
const restoreChoices=e=>{
 const a=e.target?.closest?.('a[href]')
 if(!a)return
 const source=a.getAttribute('href').match(/^\.\/(sources|winter-check)\.html(?:\?[^#]*)?(#.*)?$/)
 if(source)a.setAttribute('href','./'+source[1]+'.html'+tripQuery()+(source[2]||''))
}
for(const k of ['click','auxclick','contextmenu','focusin','pointerdown'])document.addEventListener(k,restoreChoices,true)
for(const k of ['change','click'])document.addEventListener(k,()=>{
 for(const a of document.querySelectorAll('footer a,#load a,aside a'))restoreChoices({target:a})
})

function applyTarget(){
  const p=new URLSearchParams(location.hash.slice(1))
  if(p.has('sat')){frost.apply(false);land.satellite=p.get('sat')!=='0'}
  else if(p.has('snow'))frost.apply(p.get('snow')==='1')
  if(p.has('sun')){sunriseOpen(Number(p.get('sun'))||419,p.get('high')==='1');return}
  if(p.has('detail')){vignette(p.get('detail'),Number(p.get('angle')||1)-1);return}
  if(p.has('ride')){
     const line=cable.lines.find(l=>l.name===p.get('ride'))
     if(line){lift(line,+p.get('at')||0,p.get('down')==='1');return}
  }
  if(p.has('place')){locate(p.get('place'));return}
  if(p.has('route')){
     const action={A:1,B:2,hotel:0,east:5,compare:3}[p.get('route')]
     if(Number.isInteger(action)){route.preset(action);if(p.get('route')==='compare')$('#C').click();return}
  }
  if(p.has('walk')){
     const names=p.get('walk').split(',')
     if(names.length>=2&&names.length<=4&&names.every(n=>by.has(n)&&!by.get(n).closed)&&route.anchor(names,Number(p.get('d'))||0,false,p.get('eye')==='1',(p.get('lens')||p.get('view'))))return
     const note=names.map(n=>route.policy.why(n)).find(Boolean)
     overview(true);toast(note||'该步道当前未确认连通，已返回全山。');return
  }
  overview(true)
}
addEventListener('hashchange',applyTarget)
addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Escape'){
   if(route.vista.active)route.vista.close()
   else if(quiet.active)quiet.leave()
   else if(sunriseView.active)exitRise()
   else if(!$('#branch').hidden)$('#choiceX').click()
   else if(!$('aside').hidden)close()
   else if(ride)$('#railLeave').click()
   else overview()
}})
lostLink=toPlan
await letPaint()
overview(true);if(location.hash)applyTarget();if(route.blocked.size)toast('已带入 '+route.blocked.size+' 项模拟管制 · 非实时通告');requestAnimationFrame(frame)

} catch(error){window.fail(error)}

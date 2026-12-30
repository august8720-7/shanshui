import {solarInk} from './solar-ink.js'
// Interactive, reproducible sunrise study; never a forecast or route recommendation.
import {solarAt,referenceDawn,skyline,localTime} from './solar-math.js'
export function sunrise({T,V,$,by,geo,land,canvas,aim,network,onPlan,onExit,onHome}){
 const place=by.get('丹霞峰'),{lat,lon}=place,{x,z}=geo(lon,lat),h=land.height(x,z)
 const highEye=338
 const dawn=referenceDawn(lat,lon),at=localTime(dawn.minute),clip=T.MathUtils.clamp
 const panel=document.createElement('div');panel.id='sunStudy';panel.hidden=true
 panel.innerHTML='<div id="sunHead"><div><strong>丹霞峰</strong><small>12 月 20 日 · 晨光模拟</small></div><button id="sunInk">轨迹</button><button id="sunTop">全山</button><button id="sunBack">退出 ×</button></div>'+
   '<div id="sunControls"><div class="sunReading"><b id="sunTime"></b><div><strong id="sunState"></strong><small id="sunMeasure"></small></div><button id="sunPlay">播放</button></div>'+
   '<input id="sunDial" type="range" min="390" max="480" value="419" step=".1" aria-label="模拟晨光时间"><div class="sunTicks"><span>06:30</span><button id="sunZero">平地约 '+at+'</button><button id="sunRidge" title="山顶理论日心越过地形"></button><span>08:00</span></div>'+
   '<div class="sunBtns"><button id="sunEye">视点 · 山顶</button><button id="sunMist">云雾</button><button id="sunFocus">回正</button><button id="sun2D">2D 图</button><a href="./winter-check.html#dawn">安全核对 ↗</a></div>'+
   '<p id="sunLegal">以地形推算方向，不预测能见度。风雪、结冰时取消夜行。</p></div>'
 document.body.append(panel)
 const project=solarInk({V,$,panel,lat,lon})
 $('#sun2D').onclick=()=>onPlan(minutes)
 function ridgeTime(){
   const diff=t=>{
     const sun=solarAt(t,lat,lon)
     return sun.elevation-skyline(land.height,x,z,sun.azimuth,2.43).horizon
   }
   for(let t=390;t<=480;t+=.5)if(diff(t)>=0){
      let a=t-.5,b=t
      for(let i=0;i<12;i++){const m=.5*(a+b);if(diff(m)>=0)b=m;else a=m}
      return Math.ceil(10*b)/10
   }
 }
 let cross=0
 const ridge=$('#sunRidge')
 ridge.onclick=()=>{play(false);set(cross);reset()}
 const dial=$('#sunDial'),button=$('#sunPlay'),mist=$('#sunMist'),view=$('#sunEye')
 let active=false,playing=false,minutes=419,elevated=false,yaw=0,pitch=0,zoom=1,ptr=null,old,stamp=-1,record
 const dirty=()=>record=null
 function play(v){playing=v;button.textContent=v?'暂停':minutes>=480?'重播':'播放'}
 function set(m){minutes=clip(m,390,480);dial.value=minutes;if(!playing)play(false);dirty()}
 function reset(){pitch=0;yaw=0;zoom=1}
 function setMist(){mist.textContent=land.clouds.visible?'关云雾':'开云雾';mist.setAttribute('aria-pressed',String(land.clouds.visible))}
 function setView(){
   ridge.hidden=elevated||!cross;view.textContent=elevated?'看山顶':'看空中'
   $('#sunLegal').textContent=elevated?'山顶上空 338 米示意，不可抵达。云雾为美术效果。':'只算山脊，未计树木和云雾。风雪、结冰时取消夜行。'
   reset();dirty()
 }
 function open(m=419,flight=false){
   if(!active)old={mist:land.clouds.visible,paths:network.group.visible,sat:land.satellite,person:network.person.visible}
   if(!cross){cross=ridgeTime();if(cross){ridge.textContent='越脊约 '+localTime(cross);ridge.style.left=Math.min(72,(cross-390)/.9)+'%'}}
   active=true;panel.hidden=false;document.body.classList.add('stargazing')
   land.satellite=false;network.group.visible=false;network.person.visible=false
   stamp=-1;elevated=!!flight;set(m);play(false);setMist();setView();tick(performance.now())
 }
 function close(){
   if(!active)return
   play(false);active=false;panel.hidden=true;document.body.classList.remove('stargazing')
   land.sunDisplay(null);land.clouds.visible=old.mist;land.satellite=old.sat
   network.group.visible=old.paths;network.person.visible=old.person;ptr=null;stamp=-1
 }
 function tick(now){
   const dt=stamp<0?0:clip((now-stamp)*.001,0,1.25);stamp=now
   if(playing){
     set(minutes+dt*2.42)
     if(minutes>=480)play(false)
   }
   if(!record){
     const ray=solarAt(minutes,lat,lon)
     const H=elevated?highEye:2.43
     const local=skyline(land.height,x,z,ray.azimuth,H),far=land.remoteRay(x,h+H,z,ray.azimuth)
     const mask=far.horizon>local.horizon?far:local
     land.sunDisplay(ray);record={ray,mask}
     const covered=ray.elevation<mask.horizon
     $('#sunTime').textContent=localTime(minutes)
     $('#sunState').textContent=ray.geometric<-.833&&!elevated?'尚未到理论日出':covered?'估算日心仍在山脊下':'估算日心已越过山脊'
     $('#sunMeasure').textContent='东南 '+ray.azimuth.toFixed(1)+'° · 山脊仰角 '+mask.horizon.toFixed(1)+'°'
     dial.setAttribute('aria-valuetext',localTime(minutes)+'，'+$('#sunState').textContent)
   }
   // The modelled summit rock is 0.81m above the DSM; it is not a surveyed deck.
   const y=h+(elevated?highEye:2.43)
   const angle=(elevated?126.1:120.1)*Math.PI/180+yaw,tilt=(elevated?-.095:.065)+pitch
   const eye=V(x,y,z),focus=V(Math.sin(angle),Math.tan(tilt),-Math.cos(angle))
   aim(eye.clone().addScaledVector(focus,elevated?186:52),eye)
 }
 function zoomBy(k){zoom=clip(zoom*k,.55,1.72)}
 canvas.addEventListener('pointerdown',e=>{
   if(!active)return
   if(ptr&&ptr.id!==e.pointerId){
      ptr.two={id:e.pointerId,x:e.clientX,y:e.clientY}
      ptr.gap=Math.hypot(ptr.x-ptr.two.x,ptr.y-ptr.two.y)
      canvas.setPointerCapture(e.pointerId);return
   }
   ptr={id:e.pointerId,x:e.clientX,y:e.clientY}
   canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
   if(!active||!ptr)return
   if(ptr.two){
      const finger=e.pointerId===ptr.id?ptr:e.pointerId===ptr.two.id?ptr.two:null
      if(!finger)return
      finger.x=e.clientX;finger.y=e.clientY
      const now=Math.hypot(ptr.x-ptr.two.x,ptr.y-ptr.two.y)
      if(now>5&&ptr.gap>5)zoomBy(ptr.gap/now)
      ptr.gap=now;return
   }
   if(e.pointerId!==ptr.id)return
   const scale=clip((innerWidth<innerHeight?51:elevated?44:32)*zoom,17,76)*Math.PI/180/Math.max(innerHeight,260)
   yaw=clip(yaw+(ptr.x-e.clientX)*scale,-1.06,1.06)
   pitch=clip(pitch+(e.clientY-ptr.y)*scale,-.35,.39)
   ptr.x=e.clientX;ptr.y=e.clientY
 })
 for(let k of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(k,e=>{if(ptr?.id===e.pointerId)ptr=ptr.two||null;else if(ptr?.two?.id===e.pointerId)ptr.two=null})
 canvas.addEventListener('wheel',e=>{if(active){e.preventDefault();zoomBy(Math.exp(e.deltaY*.00118))}},{passive:false})
 button.onclick=()=>{if(minutes>=480)set(390);play(!playing)}
 dial.oninput=()=>{play(false);set(Number(dial.value))}
 mist.onclick=()=>{land.clouds.visible=!land.clouds.visible;setMist()}
 view.onclick=()=>{elevated=!elevated;setView()}
 $('#sunZero').onclick=()=>{play(false);set(Math.round(dawn.minute));reset()}
 $('#sunFocus').onclick=reset
 $('#sunBack').onclick=onExit;$('#sunTop').onclick=onHome
 return {open,close,tick,paint:cam=>project(cam,record),get active(){return active},get minutes(){return minutes},
  get fov(){return clip((innerWidth<innerHeight?51:elevated?44:32)*zoom,17,76)},get record(){return record}}
}


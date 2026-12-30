import {cabinFrame,stops,lineProfile,profileSVG} from './ropeway-route.js'
// Equal-segment timing only for the demonstration: slow down near the
// individual stations. Do not imply a dispatch time or a true cabin speed.
export function stationClock(marks){
   const head=marks.slice(1).map((m,i)=>[marks[i].s,m.s])
   const ease=t=>t*.26+.74*t*t*(3-2*t)
   function travel(u){
      if(u<=0)return 0
      if(u>=1)return 1
      const [a,b]=head.find(([a,b])=>u>=a&&u<=b)
      return a+(b-a)*ease((u-a)/(b-a))
   }
   function seek(t){
      if(t<=0)return 0
      if(t>=1)return 1
      let a=0,b=1
      for(let i=0;i<32;i++){let mid=(a+b)*.5;if(travel(mid)<t)a=mid;else b=mid}
      return (a+b)/2
   }
   return {travel,seek}
}
export function cableTour({T,V,$,line,height,aim,onFinish,onLeave,start=null,down=false}){
 const panel=$('#railHud'),marks=stops(line,down),field=lineProfile(line,height,240,down)
 const {travel,seek}=stationClock(marks),clamp=T.MathUtils.clamp
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let duration=24000,st=performance.now(),paused=start!==null||reduced,k=start||0,mode=false
 let pivot=0,old=0,next=0,stamp=0,fov=40
 let disposed=false
 panel.hidden=false
 panel.innerHTML='<div class="rideToolbar"><b>'+line.name+'</b><button id="railSpeed" title="切换演示速度，不是实际乘坐时间">24 秒快览</button><button id="railEye" aria-pressed="false">向前看</button><button id="railLeave" aria-label="退出随车演示">退出</button></div>'+
    '<div class="track"><button id="railPlay">暂停</button><div class="railPlot">'+profileSVG(field)+'<i id="railTick"></i><input aria-label="缆车演示进度" type="range" min="0" max="1" step=".00001" value="0"></div></div>'+
    '<div class="stops">'+marks.map((m,i)=>'<button data-at="'+i+'" aria-label="暂停查看'+m.name+'">'+m.name+'</button>').join('')+'</div>'+
    '<div class="rideCaption"><span id="railPhase"></span><output id="railStatus"></output></div>'
 const play=$('#railPlay'),input=$('#railHud input'),speed=$('#railSpeed'),eye=$('#railEye')
 const indicator=$('#railTick'),note=$('#railPhase'),status=$('#railStatus')
 const stopButtons=[...panel.querySelectorAll('[data-at]')]
 const setText=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 function set(t,pause=true){
   k=clamp(t,0,1);st=performance.now()-seek(k)*duration;paused=pause
   setText(play,paused?(k>=1?'到站':'继续'):'暂停')
   play.setAttribute('aria-label',paused?(k>=1?(down?'进入下站':'进入上站'):'继续随车演示'):'暂停随车演示')
 }
 function finish(){
    if(disposed)return
    onFinish(down?line.a:line.b)
 }
 play.onclick=()=>{if(paused&&k>=1){finish();return}set(k,!paused)}
 input.oninput=()=>set(+input.value)
 input.onpointerdown=()=>set(k)
 speed.onclick=()=>{
   duration=duration===24000?96000:24000
   setText(speed,duration===24000?'24 秒快览':'96 秒慢看')
   set(k,paused)
 }
 eye.onclick=()=>{
    mode=!mode
    if(mode&&duration===24000&&!paused){duration=96000;set(k,false);setText(speed,'96 秒慢看')}
    eye.setAttribute('aria-pressed',String(mode))
    setText(eye,mode?'看吊厢':'向前看')
    stamp=performance.now();next=+mode;old=pivot
    if(reduced)pivot=next
 }
 $('#railLeave').onclick=onLeave
 stopButtons.forEach((e,i)=>e.onclick=()=>set(marks[i].s))
 function keys(e){
   if(disposed||e.altKey||e.metaKey||e.ctrlKey)return
   if(e.target?.matches('input,select,textarea')||e.code==='Space'&&e.target?.matches('button,a'))return
   if(e.code==='Space'){e.preventDefault();play.click()}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();set(k+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?.05:.005))
   }
 }
 function inactive(){if(document.hidden)set(k)}
 addEventListener('keydown',keys);document.addEventListener('visibilitychange',inactive)
 set(k,paused)
 function update(now){
   if(disposed)return
   if(!paused)k=travel(clamp((now-st)/duration,0,1))
   input.value=String(k)
   line.ride(k,down)
   if(pivot!==next)pivot=old+(next-old)*T.MathUtils.smoothstep(now-stamp,0,613)
   const framed=cabinFrame(line,height,k,pivot,innerWidth/innerHeight,down)
   fov=framed.fov
   const pct=Math.round(k*100),near=framed.weight>.193?framed.current:null
   const text=near?.role==='转角'?'转角站 · 上下客待核':near?near.name+' · 站外':mode?'厢前视角':'厢外跟随'
   setText(note,text)
   setText(status,(down?'下行 ':'上行 ')+pct+'% · 演示')
   input.setAttribute('aria-valuetext',text+'，进度 '+pct+'%')
   indicator.style.left=(100*k).toFixed(2)+'%'
   indicator.style.setProperty('--stationY',field.path[Math.min(field.path.length-1,Math.round(k*(field.path.length-1)))][1]+'%')
   stopButtons.forEach((e,i)=>e.classList.toggle('active',near===marks[i]))
   aim(framed.at,framed.eye)
   if(k===1&&!paused)finish()
 }
 return {line,down,update,get progress(){return k},get fov(){return fov},pause:()=>set(k),dispose(){
    if(disposed)return
    disposed=true;line.ride(null);panel.hidden=true;panel.replaceChildren()
    removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',inactive)
 }}
}


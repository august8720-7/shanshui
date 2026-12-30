// Render-scale controller. Projected labels, profile, maps and route timing
// do not read the WebGL pixel ratio. Only the drawing buffer gets smaller.
export function qualityBudget(T,renderer){
 const lite=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4,
    levels=lite?[1,.835,.708,.595,.492]:[1,.86,.735,.608,.510]
 let choice='auto',last=-1,lastMove=-1,lastResize=-1,ratio=1,stage=0
 let slow=0,verySlow=0,fast=0,stageTime=-1,bufferWidth=0,bufferHeight=0,dirty=false
 let seeded=false,projectionKind=''
 const pos=new T.Vector3(),rot=new T.Quaternion()
 let sampledFov=0,sampledSpan=0
 function target(width,height,moving){
   const px=width*height,full=Math.min(choice==='fine'?2:1.65,devicePixelRatio||1)
   const budget=(choice==='fine'?(lite?4.6:8.4):choice==='light'?(lite?1.15:1.92):lite?2.36:4.58)*1e6
   let scale=Math.min(full,Math.sqrt(budget/Math.max(1,px)))
   if(choice==='light')scale=Math.min(1.07,scale*.77)
   if(choice==='auto'&&moving)scale=Math.min(scale,Math.max(.40,scale*levels[stage]))
   return Math.min(2,Math.max(.37,scale))
 }
 function change(v){
   if(Math.abs(v-ratio)<.027*Math.min(1,ratio))return false
   ratio=v;renderer.setPixelRatio(v)
   return true
 }
 function resize(){dirty=true;if(!bufferWidth)flush()}
 function flush(){
   dirty=false
   const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),v=target(w,h,false)
   if(bufferWidth===w&&bufferHeight===h&&Math.abs(ratio-v)<.00001)return
   bufferWidth=w;bufferHeight=h
   if(renderer.setDrawingBufferSize&&renderer.domElement?.style){
      ratio=v
      renderer.setDrawingBufferSize(w,h,v)
      renderer.domElement.style.width=w+'px';renderer.domElement.style.height=h+'px'
   }else{
      ratio=v;renderer.setPixelRatio(v);renderer.setSize(w,h)
   }
   last=-1;slow=verySlow=fast=0
 }
 function activeFrame(camera,time){
   const q=camera.quaternion,ele=camera.projectionMatrix.elements
   const f=camera.fov,span=ele[5],projection=Math.abs(ele[11])<.001?'flat':'lens'
   const moving=!seeded||pos.distanceToSquared(camera.position)>.000049||
     1-Math.abs(rot.dot(q))>4.0e-8||Math.abs(sampledFov-f)>.13||
     Math.abs(sampledSpan-span)>.006||projection!==projectionKind
   if(moving){lastMove=time;pos.copy(camera.position);rot.copy(q);seeded=true
      sampledFov=f;sampledSpan=span;projectionKind=projection}
   return time-lastMove<550
 }
 function frame(camera,time){
   if(dirty||innerWidth!==bufferWidth||innerHeight!==bufferHeight)flush()
   const active=activeFrame(camera,time),step=last<0?0:time-last
   if(choice==='auto'&&active&&step>3&&step<1000){
      // One late shader compile / tab resume never downgrades sharpness.
      // A run of genuinely slow frames lowers by quantified tiers and
      // holds that choice until a much longer healthy run.
      slow=step>41?Math.min(36,slow+1):Math.max(0,slow-.8)
      verySlow=step>94?Math.min(12,verySlow+1):Math.max(0,verySlow-1)
      fast=step<28?Math.min(39,fast+1):Math.max(0,fast-3)
      const ages=stageTime<0?Infinity:time-stageTime
      if(verySlow>=4&&stage<3&&ages>380){
         stage=3;stageTime=time;fast=slow=verySlow=0
      }else if(slow>=12&&ages>620&&stage<4){
         stage++;stageTime=time;fast=slow=verySlow=0
      }else if(fast>=32&&ages>990&&stage>0){
         stage--;stageTime=time;fast=slow=verySlow=0
      }
   }else if(!active||step>=1000){slow=verySlow=fast=0}
   // While idle, restore only once. Keep the learned tier for the next drag
   // instead of forcing a costly staircase on each new pointer gesture.
   if(lastResize<0||time-lastResize>475){
     if(change(target(innerWidth,innerHeight,active)))lastResize=time
   }
   last=time
 }
 function panel(){
   const opts=[['auto','自动'],['fine','清晰'],['light','流畅']]
   return '<h3>三维画质</h3><div class="skinChoice qualityMode">'+opts.map(([id,n])=>'<button data-quality="'+id+'" aria-pressed="'+(id===choice)+'">'+n+'</button>').join('')+'</div><p>自动模式在连续卡顿时降低三维分辨率，停下后恢复。地图、文字和行程不变。如果拖动仍卡，选「流畅」。</p>'
 }
 function bind(){
   const opts=document.querySelectorAll('button[data-quality]')
   for(let b of opts)b.onclick=()=>{
      choice=b.dataset.quality;stage=0;stageTime=lastResize=-1;slow=verySlow=fast=0
      for(let c of opts)c.setAttribute('aria-pressed',String(c===b))
      resize()
   }
 }
 return {resize,frame,panel,bind,get value(){return choice},get ratio(){return ratio}}
}

// A stationary scenic pause; do not start a different route or move its cursor.
// The app restores the original focal range and orientation on return.
export function trailVista({$,onStart,onRestore,onAim,onEye,onPhone}) {
 const bar=document.createElement('div')
 bar.id='vistaBar';bar.hidden=true
 bar.setAttribute('role','group');bar.setAttribute('aria-label','步道原地看景')
 bar.innerHTML='<button id="vistaQuit" title="返回步道 · H 或 Esc">‹ 返回步道</button><button id="vistaEye">人眼</button><button id="vistaZoom" title="调节焦距或双指缩放">1×</button><button id="vistaTurn">回正</button><div id="vistaPlace"></div><div id="vistaWarning"></div>'
 document.body.append(bar)
 let prior=null,scale=1,toggle=null
 function lens(n=1){
   scale=Math.max(1,Math.min(2.4,n))
   $('#vistaZoom').textContent=(Math.round(10*scale)/10)+'×'
   $('#vistaZoom').setAttribute('aria-label','放大 '+$('#vistaZoom').textContent+'，点按切换')
 }
 function visible(){
   if(!prior)return
   $('#vistaEye').textContent=onPhone()?'跟随':'人眼'
 }
 function open(){
   if(prior||!toggle)return
   prior=onStart()
   if(!prior)return
   document.body.classList.add('trailScenic')
   bar.hidden=false;toggle.setAttribute('aria-pressed','true')
   $('#vistaPlace').textContent=prior.title+' · 原地环顾'
   $('#vistaWarning').textContent=prior.warning||''
   $('#vistaWarning').hidden=!prior.warning
   lens();visible()
   $('#vistaQuit').focus({preventScroll:true})
 }
 function close(restore=true){
   if(!prior)return false
   const data=prior
   prior=null;scale=1;bar.hidden=true
   document.body.classList.remove('trailScenic')
   toggle?.setAttribute('aria-pressed','false')
   if(restore){onRestore(data);toggle?.focus({preventScroll:true})}
   return true
 }
 function attach(parent){
   toggle=document.createElement('button')
   toggle.id='vista';toggle.type='button';toggle.textContent='看景'
   toggle.setAttribute('aria-pressed','false')
   toggle.setAttribute('aria-label','暂停在这里，收起导览环顾')
   toggle.title='停下看看周围 · H'
   toggle.onclick=open;parent.append(toggle)
 }
 $('#vistaQuit').onclick=()=>close()
 $('#vistaEye').onclick=()=>{onEye();visible()}
 $('#vistaTurn').onclick=()=>{lens();onAim()}
 $('#vistaZoom').onclick=()=>lens(scale<1.26?1.5:scale<1.965?2.2:1)
 return {attach,open,close,visible,zoom:factor=>lens(scale/factor),get active(){return !!prior},get factor(){return scale}}
}

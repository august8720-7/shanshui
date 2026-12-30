// A single set of mouse, wheel, keyboard and focus rules for both
// scenic cameras. Movement, landmark selection and weather stay local.
export function vistaControls(panel,{select,back,switchTo,reset,locate,rotate,zoom,open}){
  let drag=null
  const choose=step=>{
    drag=null
    const count=select.options.length
    select.selectedIndex=(select.selectedIndex+step+count)%count
    switchTo()
  }
  for(const step of [-1,1]){
    const arrow=document.createElement('button')
    arrow.type='button'
    arrow.className='vista-shift'
    arrow.title=step<0?'上一景　←':'下一景　→'
    arrow.setAttribute('aria-label',step<0?'上一景':'下一景')
    const d=step<0?'M14.5 5.5 8 12l6.5 6.5':'M9.5 5.5 16 12l-6.5 6.5'
    arrow.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    arrow.onclick=()=>choose(step)
    if(step<0)select.before(arrow)
    else select.after(arrow)
  }
  select.onchange=()=>{
    drag=null
    switchTo()
    back.focus({preventScroll:true})
  }
  back.onclick=()=>panel.close()
  const stop=()=>{drag=null}
  panel.addEventListener('close',()=>{
    stop()
    panel.classList.remove('quiet')
  })
  panel.onpointerdown=e=>{
    if(e.target.closest('button,select,option,header,footer')||!e.isPrimary||e.button!==0)return
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,...locate()}
    panel.setPointerCapture(e.pointerId)
  }
  panel.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<=4)return
    drag.moved=true
    const gain=drag.fov*Math.PI/180/innerHeight
    rotate(drag.yaw-dx*gain,drag.pitch+dy*gain)
  }
  panel.onpointerup=e=>{
    if(drag&&drag.id===e.pointerId&&!drag.moved)panel.classList.remove('quiet')
    stop()
  }
  panel.onlostpointercapture=panel.onpointercancel=stop
  window.addEventListener('blur',stop)
  panel.onwheel=e=>{
    if(e.target.closest('select'))return
    e.preventDefault()
    const step=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1
    zoom(e.deltaY*step*.035)
    // Finish a drag with a new reference angle after a zoom.
    if(drag)drag={x:e.clientX,y:e.clientY,id:drag.id,moved:true,...locate()}
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
    if(!panel.open){
      if(open&&e.code==='KeyV'&&!e.repeat&&!e.target.closest?.('input,select,textarea,[contenteditable]')){
        open()
        if(panel.open){e.preventDefault();e.stopImmediatePropagation()}
      }
      return
    }
    e.stopImmediatePropagation()
    if(e.key==='Tab')panel.classList.remove('quiet')
    if(e.key==='Tab'||e.key==='Enter'||e.code==='Space'||e.target===select&&e.key.startsWith('Arrow'))return
    e.preventDefault()
    if(e.repeat)return
    if(e.code==='KeyU')panel.classList.toggle('quiet')
    if(e.code==='KeyV'||e.key==='Escape')panel.close()
    if(e.key==='0'){stop();reset()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')choose(e.key==='ArrowRight'?1:-1)
  },true)
}

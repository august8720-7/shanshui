// One lens, not a second scene. Keep the exact orbit, view controls, location
// and sheet scroll position while moving the principal point to screen centre.
export function scenicMode({$,reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches}){
 const sheet=$('aside'),toggle=$('#scenic'),strip=$('#quietBar'),back=$('#restore'),angle=$('#quietAngle'),home=$('#quietHome')
 let active=false,seed=0,at=0,index=0
 function progress(now){
    const d=active?1:0,t=reduced()?1:Math.max(0,Math.min(1,(now-at)/245))
    return seed+(d-seed)*t*t*(3-2*t)
 }
 function choices(){
    const single=$('#stationAngle')||$('#angle')
    if(single)return [single]
    if($('#entire'))return [$('#side'),$('#entire')]
    return [$('#door'),$('#near'),$('#detail')].filter(Boolean)
 }
 function rotate(){
    if(!active)return
    const items=choices()
    if(items.length)items[index++%items.length].click()
 }
 function set(on,snap=false,focus=false){
    if(on&&(sheet.hidden||toggle.hidden))return false
    const t=performance.now()
    seed=snap?Number(!!on):progress(t);at=t
    active=!!on;index=0
    document.body.classList.toggle('scenicMode',active)
    sheet.inert=active
    strip.hidden=!active
    toggle.setAttribute('aria-pressed',String(active))
    if(active){
       angle.hidden=!choices().length
       $('#quietWarn').hidden=!sheet.querySelector('.unconnected,.railStop,[data-no-board="true"]')&&!sheet.querySelector('#ride:disabled')
       if(focus)back.focus({preventScroll:true})
    }else if(focus&&!toggle.hidden&&!sheet.hidden)toggle.focus({preventScroll:true})
    return true
 }
 function panel(){
    if(active)set(false,true)
    toggle.hidden=!sheet.querySelector('#near,#angle,#stationAngle,#entire,#scenicOk')
 }
 function reset(){if(active||seed!==0)set(false,true)}
 toggle.onclick=()=>set(true,false,true)
 back.onclick=()=>set(false,false,true)
 home.onclick=()=>{set(false,true);$('#home').click()}
 angle.onclick=rotate
 addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target.matches?.('input,select,textarea,[contenteditable]'))return
    const k=e.key.toLowerCase()
    if(k==='h'&&!sheet.hidden&&!toggle.hidden){e.preventDefault();set(!active,false,true)}
    else if(active&&(k==='arrowright'||k==='arrowleft')){e.preventDefault();rotate()}
 })
 return {panel,reset,progress,leave:()=>set(false,false,true),get active(){return active}}
}


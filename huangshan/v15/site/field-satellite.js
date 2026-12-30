/* 同一投影，同一相机。地形与卫星分界线只裁底图，不移动路线、酒店、路口或标注。
 * 影像和高程已在本地，无网络仍可拖动。外部核对按 Esri 公布的 Map Viewer 参数；
 * 页面不直接请求第三方地图服务，不插入 API key，不向其转交行程或模拟限制。
 * https://doc.arcgis.com/en/arcgis-online/reference/use-url-parameters.htm */
(function(root){
'use strict'
const $=id=>document.getElementById(id)
const half=(x)=>Math.min(.92,Math.max(.08,x))
root.HS_SAT=function({map,toast,pause,request}){
 const tools=$('scanTools'),toggle=$('swipeToggle'),guide=$('scanGuide'),handle=$('scanDrag'),stage=$('stage'),cloud=$('scanCloud')
 let split=false,active=false,visible=true,loaded=false,f=.49,lastX='',tid=0
 function adjust(x){
  f=half(x)
  guide.style.setProperty('--edge',(f*100).toFixed(3)+'%')
  handle.setAttribute('aria-valuenow',Math.round(f*100))
  handle.setAttribute('aria-valuetext','左侧地形 '+Math.round(f*100)+'%，右侧卫星 '+Math.round(100-f*100)+'%')
  map.swipe(split&&active?f:0)
 }
 function refresh(){
   tools.hidden=!(active&&visible)
   guide.hidden=!(active&&visible&&loaded&&split)
   toggle.setAttribute('aria-pressed',String(split))
   toggle.textContent=!loaded?'读取中…':split?'只看卫星':'左右对照'
   toggle.disabled=!loaded
   adjust(f)
 }
 function ready(r){
   loaded=!!r
   refresh()
 }
 function set(on,s){
   active=!!on;split=!!(on&&s)
   refresh()
   if(split){pause();toast('左侧地形，右侧 12 月 1 日卫星。拖动圆钮对照。',2800)}
 }
 function show(b){visible=b;refresh()}
 function setCenter(x,z,k){
   if(!active||!Number.isFinite(k)||!Number.isFinite(x)||!Number.isFinite(z))return
   const lon=(118.16+x/96300).toFixed(5),lat=(30.14-z/110900).toFixed(5)
   const level=Math.min(18,Math.max(12,Math.round(Math.log2(156543.0339*Math.cos(Number(lat)*Math.PI/180)*k))))
   const center=lon+','+lat,key=center+'-'+level
   if(lastX===key)return
   lastX=key
   const base='https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'
   cloud.href='https://www.arcgis.com/apps/mapviewer/index.html?basemapUrl='+encodeURIComponent(base)+'&center='+center+'&level='+level
   cloud.title='在 ArcGIS 查看地图中心 '+center+' 附近影像（需联网，非实时）'
 }
 function px(e){
  const r=stage.getBoundingClientRect()
  adjust((e.clientX-r.left)/Math.max(1,r.width))
 }
 handle.addEventListener('pointerdown',e=>{
   if(e.button!==0||tid)return
   pause();tid=e.pointerId;handle.setPointerCapture(tid);px(e)
 })
 handle.addEventListener('pointermove',e=>{if(e.pointerId===tid)px(e)})
 for(const k of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(k,e=>{if(e.pointerId===tid)tid=0})
 handle.addEventListener('keydown',e=>{
    const n=({ArrowRight:.03,ArrowLeft:-.03,ArrowUp:.03,ArrowDown:-.03,PageUp:.12,PageDown:-.12,Home:-1,End:1})[e.key]
    if(!n)return
    e.preventDefault();e.stopPropagation();pause();adjust(f+n)
 })
 handle.ondblclick=()=>adjust(.5)
 toggle.onclick=()=>request(true,!split)
 $('scanClose').onclick=()=>request(false,false)
 return {set,show,ready,setCenter,get split(){return split}}
}
})(window)


import {vistaControls} from '/shared/vista-controls.mjs'
// 【推断】取景参数为相对原有地标的观景镜头，不是可通行的位置。
// The same scene stays live, including the original tracks, terrain and scale.
import {catalog} from './h-catalog.mjs'

const views=[
  ['光明顶 · 云海','光明顶',[-21,48,0],1.916,.21,54,true],
  ['迎客松 · 岩台','迎客松',[-14.8,6.6,-6.2],2.086,.076,43,false],
  ['西海 · 峰林','西海大峡谷',[-31,35,73],.58,.083,50,false],
  ['西海 · 步仙桥','西海大峡谷',[-42,24,-20],2.18,.153,49,false],
  ['光明顶 · 山巅','光明顶',[-74,14,35],1.331,.077,50,true]
]

export function horizon({camera,ctrl,land,frost,scene,root,buttons,clearMotion}){
  const toggle=document.createElement('button')
  toggle.textContent='云海远眺';toggle.id='hsVista';toggle.type='button'
  toggle.title='远眺山景 · V'
  toggle.setAttribute('aria-haspopup','dialog')
  buttons.hsVista=toggle
  root.querySelector('.hMenu').prepend(toggle)
  const dialog=document.createElement('dialog')
  dialog.id='hsPanorama'
  dialog.setAttribute('aria-label','远眺山景')
  dialog.innerHTML='<header><select aria-label="选取景点"></select><span>空中视角示意　非实时天气</span></header><footer><button type="button" id="hsGolden">切换晴昼</button><span>拖动环顾　滚轮缩放</span><button type="button" id="hsReturn">回到原处　Esc</button></footer><small>© OpenStreetMap · Copernicus DEM</small>'
  root.append(dialog)
  buttons.hsPanorama=dialog
  const light=dialog.querySelector('#hsGolden'),sky=root.querySelector('#hsSky')
  const select=dialog.querySelector('select'),eye=camera.position.clone(),aim=eye.clone()
  for(const [name] of views)select.add(new Option(name,name))
  let prior,dawn,heading,tilt,fov
  function weather(){
    frost.apply(false)
    land.sunDisplay(dawn?{azimuth:110,elevation:6}:null)
    land.clouds.visible=select.selectedIndex===0||dawn&&select.selectedIndex===4
    light.textContent=dawn?'切换晴昼':'切换日出'
  }
  function position(resetLight=true){
    const [,name,[dx,dy,dz],yaw,angle,span,golden]=views[select.selectedIndex]
    const [x,z]=catalog.find(q=>q.name===name).xz
    const h=land.height(x,z)
    eye.set(x+dx,Math.max(h+dy,land.height(x+dx,z+dz)+1.5),z+dz)
    aim.set(x,h+5,z)
    heading=yaw;tilt=angle;fov=span
    if(resetLight)dawn=golden
    weather()
  }
  toggle.onclick=()=>{
    if(dialog.open||prior)return
    clearMotion()
    prior={cloud:land.clouds.visible,mode:sky.selectedIndex,aim:ctrl.target.clone(),
      near:camera.near,fov:camera.fov,view:camera.view&&{...camera.view},
      position:camera.position.clone(),rotation:camera.quaternion.clone(),
      projection:camera.projectionMatrix.clone()}
    select.selectedIndex=0;position()
    root.dataset.horizon='yes';dialog.showModal()
    dialog.querySelector('#hsReturn').focus({preventScroll:true})
  }
  light.onclick=()=>{dawn=!dawn;weather()}
  dialog.onclose=()=>{
    if(!prior)return
    delete root.dataset.horizon
    frost.apply(prior.mode===2)
    land.sunDisplay(prior.mode===1?{azimuth:110,elevation:14}:null)
    land.clouds.visible=prior.cloud
    ctrl.target.copy(prior.aim)
    camera.near=prior.near;camera.fov=prior.fov;camera.view=prior.view
    camera.position.copy(prior.position);camera.quaternion.copy(prior.rotation)
    camera.projectionMatrix.copy(prior.projection)
    camera.projectionMatrixInverse.copy(prior.projection).invert()
    camera.updateMatrixWorld()
    prior=null
    toggle.focus({preventScroll:true})
  }
  vistaControls(dialog,{
    select,back:dialog.querySelector('#hsReturn'),switchTo:position,reset:()=>position(false),
    locate:()=>({yaw:heading,pitch:-tilt,fov}),
    rotate:(y,p)=>{heading=y;tilt=Math.max(-.54,Math.min(.92,-p))},
    zoom:change=>{fov=Math.min(75,Math.max(25,fov+change))}
  })
  return function frame(){
    if(!dialog.open)return false
    camera.position.copy(eye);ctrl.target.copy(aim)
    camera.lookAt(eye.x+Math.sin(heading),eye.y-Math.tan(tilt),eye.z-Math.cos(heading))
    camera.near=.14;camera.fov=fov;camera.clearViewOffset();camera.updateProjectionMatrix()
    return true
  }
}

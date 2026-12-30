import {vistaControls} from '/shared/vista-controls.mjs'
// 【推断】沿用原景点的坐标、朝向与地面，站立眼高仅为取景示意。
// This is a stationary scenic camera. A tour, avatar or moored boat
// stays at its original coordinates until the visitor closes the view.
import {PerspectiveCamera} from 'three'
import {byId} from '../src/places.js'
import {scenicStops} from './sight.js'

const rad=Math.PI/180
const stations=Object.keys(scenicStops)
export function createVista(R,w){
  const camera=new PerspectiveCamera(52,1,.13,14500)
  const panel=document.createElement('dialog')
  panel.id='lake-vista'
  panel.setAttribute('aria-label','湖畔远眺')
  panel.innerHTML=`
    <header><select aria-label="选取景点"></select><span>湖畔远眺</span></header>
    <footer><button data-time>看夕照</button><span>拖动环顾　滚轮缩放</span>
      <button data-return>回到原处　Esc</button></footer>
    <small>© OpenStreetMap contributors</small>`
  const select=panel.querySelector('select'),light=panel.querySelector('[data-time]')
  for(const id of stations)if(byId[id])select.add(new Option(byId[id].title,id))
  const button=document.createElement('button')
  button.id='lake-view';button.className='pearl'
  button.innerHTML='湖畔远眺 <kbd>V</kbd>'
  button.setAttribute('aria-haspopup','dialog')
  let game,prior,yaw,pitch,zoom,dirty=false
  function redraw(){dirty=true;if(game)game.triggerFrame=true}
  function frame(){
    const place=byId[select.value]
    // 【推断】从原地标旁可立足的草坪回望门额。站牌原位保留。
    const {eye:lens,frame}=scenicStops[place.id]
    const side=frame&&w.walkable(place.x+frame[0],place.z+frame[1],.21)
    const x=place.x+(side?frame[0]:0),z=place.z+(side?frame[1]:0)
    camera.position.set(x,w.floor(x,z)+1.59,z)
    yaw=(place.yaw+(lens?.[0]||0))*rad
    pitch=(place.pitch+(lens?.[1]||0))*rad
    zoom=lens?.[2]||place.fov||52
    if(side){
      yaw=Math.atan2(place.marker[0]-x,z-place.marker[2]);pitch=frame[2]*rad;zoom=frame[3]
    }
    R.invalidate=true;redraw()
  }
  function open(){
    if(!game||panel.open||prior)return
    const {ex,ui,night}=game
    if(ui.modal||ui.taking||night.air.active||night.shore.state!=='idle'||document.querySelector('#app.wl-talking'))return
    if(ui.hide)ui.clean()
    game.cancelInputs()
    prior={time:R.time,pilot:ex.pilot.root.visible,avatar:ex.avatar.root.visible}
    const area=ex.currentArea().id
    select.value=stations.includes(area)?area:stations[0]
    ex.pilot.root.visible=false;ex.avatar.root.visible=false
    light.textContent=R.time==='sunset'?'看午后':'看夕照'
    document.body.classList.add('lake-viewing')
    R.vista=camera
    panel.showModal();frame()
    panel.querySelector('[data-return]').focus({preventScroll:true})
  }
  panel.addEventListener('close',()=>{
    game.ex.pilot.root.visible=prior.pilot;game.ex.avatar.root.visible=prior.avatar
    if(prior.time!==R.time)R.setTime(prior.time)
    game.cancelInputs();R.invalidate=true;R.vista=null
    document.body.classList.remove('lake-viewing')
    prior=null
    dirty=true
  })
  function mount(value){
    game=value
    document.querySelector('#hud').append(button)
    document.body.append(panel)
    button.onclick=open
  }
  light.onclick=()=>{
    R.setTime(R.time==='sunset'?'afternoon':'sunset')
    light.textContent=R.time==='sunset'?'看午后':'看夕照'
    R.invalidate=true
  }
  vistaControls(panel,{
    select,back:panel.querySelector('[data-return]'),open,switchTo:frame,reset:frame,
    locate:()=>({yaw,pitch,fov:zoom}),
    rotate:(y,p)=>{yaw=y;pitch=Math.max(-1,Math.min(1,p));game.triggerFrame=true},
    zoom:change=>{zoom=Math.max(23,Math.min(76,zoom+change));game.triggerFrame=true}
  })
  return {mount,get active(){return panel.open},get camera(){
    if(!panel.open)return null
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    camera.fov=zoom;camera.aspect=R.camera.aspect;camera.updateProjectionMatrix()
    return camera
  },refresh(){const full=dirty;dirty=false;return full}}
}

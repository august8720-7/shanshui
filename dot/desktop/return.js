// The itinerary's fixed start can be in another part of the lake. Keep
// a single return address, never a stack of routes, frames or models.
import {moonPositions} from '../src/architecture.js'
import {preserveTour} from '../src/wl-night/overview.js'

// Identify what actually blocked this step. Use the identical metre
// margin and order as World.move. No new collision or landing rules.
export function boatNotice(ex,dx,dz){
  const {w,p}=ex
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.76))
  const x=p.x+dx/n,z=p.z+dz/n,margin=4.05
  const away=ex.keys.has('KeyS')?'按 W 前进，A / D 转向':'按 S 倒船，A / D 转向'
  if(!w.lake(x,z)||w.bankDist(x,z)<margin){
    return ex.night?.shore?.selected?'靠岸时让船头对准踏步，按住 W':'这里没有踏步，请沿岸寻找停靠点'
  }
  if(w.path(x,z,true,-margin))return '前面是桥或栈道，'+away
  const hit=w.collision(x,z,true,margin)
  if(hit&&moonPositions.some(([u,v])=>Math.hypot(u-hit.x,v-hit.z)<.01))return '前面是石塔，'+away
  return '前面有障碍，'+away
}

const origin={
  lake:'长桥',loop:'长桥',su:'苏堤南端',bridges:'苏堤东侧',
  yuhu:'浴鹄湾南岸',cove:'浴鹄湾',bai:'断桥'
}
const views=['orbitYaw','orbitGoal','pitch','pitchGoal','span','liveSpan','shift','shiftGoal',
  'bias','lead','lift','zoomWasSet','mode','entry','userOrbit','freeVista']

export function tourReturn(game){
  const {ui,ex,w}=game
  const back=document.createElement('button')
  back.id='lake-retrace'
  back.type='button'
  back.className='pearl secondary'
  back.hidden=true
  ui.extra.route.before(back)
  const start=ex.startStroll,begin=ex.begin
  let saved=null
  function clear(){saved=null;back.hidden=true}
  // A deliberate new map destination supersedes an old return point.
  ex.begin=function(...args){
    clear()
    return begin.apply(this,args)
  }
  ex.startStroll=function(id,fraction=0){
    const model=this.trips[id]
    if(!model||this.mode==='air'||this.night?.shore?.state!=='idle')return start.call(this,id,fraction)
    const at=model.at(fraction*model.length)
    const far=Math.hypot(this.p.x-at.x,this.p.z-at.z)>8
    const previous=far&&!this.route?{
      ...preserveTour(this),place:this.currentArea().title,focus:this.focus,
      lens:Object.fromEntries(views.map(k=>[k,this.follow[k]])),
      visit:this.follow.visit?structuredClone(this.follow.visit):null
    }:null
    const value=start.call(this,id,fraction)
    if(previous&&this.route?.model===model){
      saved=previous
      back.textContent='‹ 回到'+saved.place
      back.hidden=false
    }
    return value
  }
  back.onclick=()=>{
    if(!saved||ui.modal||ex.mode==='air'||ex.night.shore.state!=='idle')return
    const {state,location:{x,z},focus,lens,visit}=saved
    // Re-test the source after newly streamed buildings and berths.
    // A stale point must never take the walker onto an unwalkable surface.
    if(!(state.mode==='boat'?w.navigable(x,z,4.05):w.walkable(x,z,.17))){
      ex.notice('出发处已被遮挡，请从地图另选落脚点')
      clear();return
    }
    game.cancelInputs?.()
    ex.stopRoute()
    ex.begin(state.mode,x,z,state.yaw,state.pitch,state.fov,focus)
    Object.assign(ex,state)
    Object.assign(ex.follow,lens,{visit})
    ex.resetMove()
    ex.updateCamera(0);ex.R.invalidate=true
    ui.updateStatic();ui.update(true)
    game.triggerFrame=true
    document.querySelector('#lake').focus({preventScroll:true})
  }
  // Only the context action is a departure without an itinerary card.
  // Supply its origin visibly *before* the player chooses it.
  ui.tourLabel=(id,label)=>origin[id]?'从'+origin[id]+'出发 · '+label:label
  return ()=>{
    if(saved&&ex.night?.shore?.state!=='idle')clear()
    if(saved){
      const hide=ex.mode==='air'||ui.hide||!!ex.route
      if(back.hidden!==hide)back.hidden=hide
    }
  }
}

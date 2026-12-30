import {mountAerial} from './overview.js'
import {nightStyles,shoreStyles,storyStyles} from './style.js'
import {mountShore} from './shore.js'
import {buildBoarding} from './boarding.js'
import {mountNeighbors} from './neighbors.js'
import {mountStory} from './story.js'
const originalByExplorer = new WeakMap()
// Public showcase only. Keep the editor's original lenses and saves available
// in the private build. Install once, before constructing Explorer and UI.
export function installNight(Explorer,UI,clearContact,params){
 if(document.documentElement.hasAttribute('data-xh-single25d'))return
 params.delete('mode')
 params.set('camera','25d')
 document.documentElement.setAttribute('data-xh-single25d','')
 const sheet=document.createElement('style')
 sheet.textContent=`
[data-xh-single25d] :is(#modes,#turn-home,#projection-setting,[data-act="follow25"],[data-act="projection25"],[data-act="forward"],[data-act="view"],[data-act="tower"]){display:none!important}
[data-xh-single25d] #tip[data-tour] .control-shift{display:none}
[data-xh-single25d] #tip .control-hint{display:inline-flex;align-items:center;gap:4px}
[data-xh-single25d] #tip .control-divider{opacity:.52;padding-inline:4px}
[data-xh-single25d] #tip .control-mouse{width:12px;height:16px;border:1px solid currentColor;border-radius:6px;position:relative;box-sizing:border-box;margin-inline-end:1px}
[data-xh-single25d] #tip .control-mouse::before{content:'';position:absolute;inset:2px 4px auto;height:4px;border-radius:2px;background:currentColor}
[data-xh-single25d] #tip :is(.control-kbd,.control-word){color:#fff9e9}
@media (pointer:fine) and (min-width:900px){
 [data-xh-single25d] #app:not(.immersion):not(.clean) #tip{padding:4px 10px;border-radius:26px;background:#102720a6;gap:3px;box-shadow:0 1px 7px #142b2740;text-shadow:none}
 [data-xh-single25d] #tip kbd{border-color:#faf4dc83}
}
`
 sheet.textContent+=nightStyles+shoreStyles+storyStyles
 document.head.append(sheet)
 const opt=Explorer.prototype,update=opt.updateCamera,begin=opt.begin,follow=opt.setFollow,click=opt.click,tick=opt.tick
 const ride=Object.getOwnPropertyDescriptor(opt,'ride').get
 Object.defineProperty(opt,'ride',{configurable:true,get(){return this.night?.shore?.moored||ride.call(this)}})
 originalByExplorer.set(Explorer,opt.viewAir)
 const alpha=45*Math.PI/180,boatInitialized=new WeakSet()
 Object.defineProperty(opt,'inFollow',{configurable:true,get(){return this.mode==='walk'||this.mode==='boat'}})
 const force=ex=>{
  ex.deckView=false;ex.third=false;ex.following=true
  ex.walkHigh=true;ex.walkLens='high';ex.follow.projection='tele'
 }
 opt.begin=function(mode,...args){
  // Invalid or previously airborne external states cannot enter the public lens.
  if(mode!=='walk'&&mode!=='boat')return
  this.night?.air?.externalBegin(mode)
  this.night?.shore?.externalBegin?.(mode)
  this.night?.social?.clear?.()
  boatInitialized.delete(this)
  return begin.call(this,mode,...args)
 }
 opt.setFollow=function(){
  force(this)
  if(this.mode==='walk')return follow.call(this,true)
  if(this.mode==='boat'){this.updateCamera(0);this.R.invalidate=true}
 }
 // Retired mode controls do not move the visitor either. Water and land are
 // entered through the original chart, route, and near-shore click handlers.
 for(const key of ['switch','viewAir','toggleView','toggleProjection','towerView'])opt[key]=()=>false
 opt.tick=function(dt,t){
  if(this.night?.shore?.tick?.(dt,t))return
  return tick.call(this,dt,t)
 }
 opt.click=function(x,y){
  if(this.night?.air?.active)return this.night.air.choose(x,y)
  if(this.night?.social?.click?.(x,y))return
  if(this.night?.shore?.click?.(x,y))return
  return click.call(this,x,y)
 }
 opt.updateCamera=function(dt){
  if(this.mode==='air'&&this.night?.air?.active)return update.call(this,dt)
  force(this)
  if(this.night?.shore?.pose?.(dt))return
  if(this.mode!=='boat')return update.call(this,dt)
  const f=this.follow
  if(!boatInitialized.has(this)){
   boatInitialized.add(this)
   if(!this.night?.shore?.retainLens?.()){
   f.orbitYaw=f.orbitGoal=this.boatDir
   f.pitch=f.pitchGoal=-alpha
    f.bias=f.lead=f.shift=0;f.span=35;f.lift=0;f.userOrbit=false
   }
  }else this.night?.shore?.retainLens?.()
  // The craft is the subject now. Reuse the same 2.5D lens and wheel/pinch
  // bounds, not the old perspective from its bow or the walking figure.
  this.pilot.root.visible=false;this.avatar.root.visible=false
  this.pilotVisibility(false);clearContact(this.R,null)
  const camera=this.followCamera=f.update(this.R.camera,this.w,this.p,0,dt,!dt,this.route,this.boatDir,this.R.h)
  camera.userData.character=null
 }
 const blocked=new Set(['view','projection25','follow25','tower','forward','north'])
 const legacyKeys=new Set(['KeyV','KeyB','KeyP','Digit1','Digit2','Digit3'])
 window.addEventListener('keydown',e=>{
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.isComposing&&legacyKeys.has(e.code)&&!e.target?.closest?.('input,textarea,select,[contenteditable]'))
   e.preventDefault()
 },true)
 const ui=UI.prototype,action=ui.action,repaint=ui.updateStatic
 ui.action=function(key){if(!blocked.has(key))return action.call(this,key)}
 const helpWritten=new WeakSet()
 const key=(a,b)=>'<span class="control-hint"><kbd>'+a+'</kbd><span class="control-word">'+b+'</span></span>'
 const dots='<span class="control-divider" aria-hidden="true">·</span>'
 const basic='<span class="control-hint"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>移动</span></span>'+dots+
  '<span class="control-hint"><i class="control-mouse" aria-hidden="true"></i><span>拖动环顾</span></span>'+dots+
  '<span class="control-hint control-shift"><kbd>Shift</kbd><span>加速</span></span>'+dots+key('滚轮','缩放')
 ui.updateStatic=function(){
  repaint.call(this)
  const ex=this.ex,t=this.tip
  t.toggleAttribute('data-tour',!!ex.route)
  t.innerHTML=ex.route?key('WASD','接管')+dots+key('滚轮','缩放'):basic
  const root=document.querySelector('#help-layer')
  if(root&&!helpWritten.has(root)){
   helpWritten.add(root)
   root.querySelector('.intro').textContent='以高位斜俯视漫步西湖。点路面走近，拖动画面环顾，滚轮拉近或拉远。想换起点？全湖地图可以选择景点；也可以打开「上帝视角」，直接点可走地面。点「自动游览」开始步行或泛舟。'
   root.querySelector('.keytips').innerHTML=[
    ['W A S D','移动'],['Shift','加速'],['拖动','环顾四周'],['滚轮','拉近或拉远'],
    ['E','靠近后打招呼'],['M','全湖地图'],['O','上帝视角'],['R','游览路线'],['F','全屏漫步'],['U','隐藏界面'],
    ['C','拍照'],['Space','继续或暂停游览'],['H','游玩指南'],['Esc','返回']
   ].map(([a,b])=>'<div><kbd>'+a+'</kbd><span>'+b+'</span></div>').join('')
   root.querySelector('.touch-tips').textContent='左侧摇杆移动，拖动画面环顾，双指捏合缩放。左下可打开全湖地图；地图也能独立缩放和移动。点「上帝视角」可选可走地面直接到达。看到「打招呼」就能点按与路人说话。'
   root.querySelector('.hintline').textContent='全湖地图可独立缩放、复位。手动移动可接管游线。船头朝低岸踏步继续前进即上岸，松开或转向可取消；岸上的踏步前朝停船走，可再登船。游戏靠停口不代表运营码头。'
   const canvas=document.getElementById('lake')
   if(canvas)canvas.setAttribute('aria-label','高位斜俯视西湖。WASD 移动，拖动环顾，滚轮缩放，M 打开全湖地图。')
  }
 }
}

export function attachNight(game,api={}){
 const original=originalByExplorer.get(game.ex.constructor)
 if(!original)throw new Error('WestLake-H expects the guarded public entry')
 const night=game.night=game.ex.night={}
 night.air=mountAerial(game,original)
 night.shore=mountShore(game,api)
 night.people=mountNeighbors(game,api)
 if(night.people)night.social=mountStory(game)
 const updateUI=game.ui.update
 game.ui.update=function(...args){
  updateUI.apply(this,args);night.shore.paintMarker();night.social?.sync()
 }
 if(api.Model){
  buildBoarding(game,night.shore.activeBerths,api.Model)
 }
 const updateFleet=game.fleet.update
 game.fleet.update=function(camera,t,ride){
  updateFleet.call(this,camera,t,ride)
  if(ride&&night.shore.moored&&ride.speed===0)this.user.animate(t,0)
 }
 return night
}

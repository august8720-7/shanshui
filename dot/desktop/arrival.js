// Prepare the same programs that the offscreen lake passes will use. No draw,
// scene reparenting, texture substitution or change of render quality.
import {Group,Mesh,InstancedMesh,BufferGeometry,MeshStandardMaterial,DoubleSide} from 'three'
import {banks,plantFinish} from './banks.js'
import {waterFinish,showWalker} from './passage.js'
import {frameArrival} from '../src/dot03-arrivals.js'
import {createVista} from './vista.js'
import {wakeField} from './wake.js'
import {crossing} from './crossing.js'
import {bridgeFootings} from './piers.js'
import {sharedFrame} from './frame.js'
import {AssetLighting} from '../src/refined-materials.js'
import {row,giveWay,separate} from './traffic.js'
import {outings} from './outings.js'
import {tourReturn} from './return.js'

// All desktop additions are attached here. H09W remains independently
// reproducible, including the standalone author camera and model editor.
export function desktop(R,w,params){
  if(params.get('residents')!=='0')w.outings=outings(R)
  if(params.get('traffic')!=='0'){
    R.placeBoats=separate
    R.rowBoat=(p,t,ride)=>row(w,p,giveWay(p,t,ride))
  }
  const vista=createVista(R,w)
  if(params.get('passes')!=='original')sharedFrame(R)
  if(params.get('ripples')!=='0')waterFinish(R)
  const trace=params.get('ripples')!=='0'?wakeField(R):null
  if(params.get('piers')!=='0')bridgeFootings(R,w)
  const scatter=params.get('banks')!=='0'?banks({R,w}):null
  if(scatter)plantFinish(R)
  // The first detailed building used to add two lights and fog mid-frame.
  // Three includes their counts in every material's program key. Use the
  // same setup throughout. Only depth is sampled from the shadow camera.
  if(params.get('models')!=='0'&&params.get('warm')!=='0'){
    const rig=R.desktopLights=new AssetLighting(R)
    rig.hemi.layers.enable(1)
    rig.sun.layers.enable(1)
  }
  const warm=params.get('warm')==='0'?null:prepareLake(R)
  let lastVisit=null,boarding
  function update(game,eye){
    returnLink?.()
    scatter?.(eye)
    const {ex}=game
    if(!boarding){
      boarding=crossing(game,vista)
    }
    boarding()
    trace?.(game)
    if(ex.follow.visit!==lastVisit){
      lastVisit=ex.follow.visit
      if(lastVisit&&document.body.dataset.ready==='true')showWalker(game)
    }
  }
  let returnLink
  function ready(game){
    returnLink=tourReturn(game)
    vista.mount(game)
    showWalker(game)
    const {ex,ui}=game
    window.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.isComposing||event.repeat)return
      if(event.key!=='0'||ui.modal||ui.taking||ex.mode==='air'||game.night?.shore?.isStepping()||
        event.target.closest?.('input,textarea,select,[contenteditable]'))return
      event.preventDefault()
      const f=ex.follow
      f.resetFraming()
      if(f.entry)f.gate()
      else if(!frameArrival(ex))f.faceForward(ex.mode==='boat'?ex.boatDir:ex.bodyDir,ex.route)
      game.triggerFrame=true
      R.invalidate=true
    })
    document.querySelector('#lake').setAttribute('aria-keyshortcuts','0 H O M U')
    const tips=document.querySelector('#help-layer .keytips')
    if(tips)tips.insertAdjacentHTML('afterbegin','<div><kbd>V</kbd><span>湖畔远眺</span></div><div><kbd>0</kbd><span>镜头回正</span></div>')
  }
  return {update,ready,warm,vista}
}

function prepareLake(R) {
  const {gl,camera,scene,mats,optics}=R
  if(R.soft||!gl.extensions.has('KHR_parallel_shader_compile'))return null
  const seen=new Set(),pending=[]
  function schedule(group,target=optics.target,lens=camera,world=scene){
    const prior=gl.getRenderTarget()
    try{
      gl.setRenderTarget(target)
      pending.push(gl.compileAsync(group,lens,world).catch(report))
      gl.getContext().flush()
    }catch(error){report(error)}
    finally{gl.setRenderTarget(prior)}
  }
  // Start each layout as soon as its source is available. The shadow and
  // mirror use the world's lights; the optical passes use the quad scene.
  function layers(...roots){
    const batch=new Group()
    function visit(o){
      const m=o.material
      if(!(o.isMesh||o.isPoints)||!m?.isMaterial||!m.visible)return
      const key=[m.id,m.version,!!o.isInstancedMesh,!!o.instanceColor,!!o.isPoints].join('/')
      if(seen.has(key))return
      seen.add(key)
      batch.children.push(o)
    }
    for(const root of roots)root.traverse(visit)
    if(batch.children.length)schedule(batch)
  }
  const geometry=new BufferGeometry()
  const prototypes=new Group(),post=new Group()
  for(const key of ['plain','gold','glass','window','lantern','tile','stone','marble','wood','beam','plaque',
    'bark','road','cobble','wall','land','foliage','spray','blades','sprites','leaves','petals','traveller','lotus'])
    prototypes.add(new Mesh(geometry,mats[key]))
  for(const key of ['plain','bark','foliage','spray','leaves','needles','lantern','wall','marble','lotus','koi','plume'])
    prototypes.add(new InstancedMesh(geometry,mats[key],1))
  for(const material of [R.water.material,R.dome.material])prototypes.add(new Mesh(geometry,material))
  // The glTF overlay is streamed. Pre-link the two real double-sided
  // material layouts now so a first sight of the covered bridge is smooth.
  if(R.desktopLights){
    for(const map of [null,R.tex.bark]){
      if(map===undefined)continue
      const material=new MeshStandardMaterial({side:DoubleSide,map})
      R.desktopLights.adapt(material)
      prototypes.add(new Mesh(geometry,material))
    }
  }
  layers(prototypes)
  for(const m of [optics.prefilter,optics.diffuse])post.add(new Mesh(geometry,m))
  schedule(post,optics.small,optics.camera,optics.scene)
  schedule(new Mesh(geometry,optics.grade),null,optics.camera,optics.scene)
  return {layers,async finish(){
    layers(scene)
    await Promise.all(pending)
    pending.length=0
    geometry.dispose()
    prototypes.clear();post.clear();seen.clear()
  }}
}
function report(error) {
  console.warn('西湖材质将留到绘制时准备',error)
}

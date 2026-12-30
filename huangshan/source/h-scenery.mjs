// 画质层总控。只读取引擎已有的地形、步道和灯光，在近景补上地被、松冠、光影和气氛。
// 关掉它（地址加 ?scenery=0）关闭新增地被及材质，路线、里程和地形数据不受影响。
import {alpine,palette} from './h-alpine.mjs'
import {traceWalker} from '../../shared/trace.mjs'
import {foreground} from './h-foreground.mjs'
import {surveyInk} from './h-passing.mjs'

// At this point the actual lights, shadow mode, frost material and terrain
// exist. Start linking while the CPU still has all the landmarks to build.
export function beginTerrain(kit){
  const {T,renderer,scene,camera}=kit
  const options=new URLSearchParams(location.search)
  if(options.get('scenery')==='0'||options.get('pipeline')==='0')return
  palette(kit)
  if(options.get('warm')==='0'||!renderer.extensions.has('KHR_parallel_shader_compile'))return
  const group=new T.Group(),seen=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(!m?.isMaterial||o.children.length||!m.visible)return
    if(!m.isShaderMaterial&&!m.isMeshStandardMaterial)return
    const key=[m.id,!!o.isInstancedMesh,!!o.instanceColor].join('/')
    if(seen.has(key))return
    seen.add(key);group.children.push(o)
  })
  renderer.compileAsync(group,camera,scene).catch(e=>console.warn('地形材质推迟到首帧准备',e))
  renderer.getContext().flush()
}

export function finishTerrain({sites,frost}){
  for(const group of [sites.hotels,sites.sights])group.traverse(o=>{
    if(o.isMesh&&!o.isInstancedMesh&&o.material?.isMeshStandardMaterial)o.castShadow=o.receiveShadow=true
  })
  frost.scan()
}

// Only warm the first camera's visible objects. Use a temporary traversal
// list, without reparenting any object or changing the authored materials.
function prepareView({T,renderer,scene,camera}) {
  scene.updateMatrixWorld()
  const frustum=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const group=new T.Group(),textures=new Set(),seen=new Set()
  scene.traverseVisible(o=>{
    if(!(o.isMesh||o.isPoints||o.isLine)||!o.layers.test(camera.layers)||o.material?.visible===false)return
    if(o.frustumCulled&&!frustum.intersectsObject(o))return
    const m=o.material
    if(m?.isMaterial){
      const g=o.geometry.attributes
      const key=[m.id,!!o.isInstancedMesh,!!o.instanceColor,g.color?.itemSize,!!g.tangent,!!o.isSkinnedMesh].join('/')
      if(seen.has(key))return
      seen.add(key)
      if(m.uniforms)for(const {value:t} of Object.values(m.uniforms)){
        if(t?.isTexture&&!t.isRenderTargetTexture&&t.image?.naturalWidth)textures.add(t)
      }
    }
    group.children.push(o)
  })
  const jobs=renderer.compileAsync(group,camera,scene)
  renderer.getContext().flush()
  if(new URLSearchParams(location.search).get('stream')!=='late'){
    for(const t of textures)renderer.initTexture(t)
  }
  return jobs
}

// Compile the remaining scene layouts after the first view. Distant rocks,
// hotel window trim and the walking surface use different programs even
// when their materials share a colour. Queue one leaf per layout, without
// changing visibility, triggering texture uploads or starting a render.
function primePaths({T,renderer,camera,scene}) {
  if(!renderer.extensions.has('KHR_parallel_shader_compile'))return
  const seen=new Set(),group=new T.Group()
  scene.traverse(o=>{
    const m=o.material
    if(!o.isMesh||!m?.isMaterial||!m.visible||o.children.length)return
    if(!(m.isMeshBasicMaterial||m.isMeshLambertMaterial||m.isMeshStandardMaterial))return
    const g=o.geometry.attributes
    const key=[m.id,!!o.isInstancedMesh,!!o.instanceColor,g.color?.itemSize,!!g.tangent,!!o.isSkinnedMesh].join('/')
    if(seen.has(key))return
    seen.add(key)
    group.children.push(o)
  })
  renderer.compileAsync(group,camera,scene).catch(error=>console.warn('沿途材质将留到绘制时准备',error))
  renderer.getContext().flush()
}

export function scenery(kit) {
  const options = new URLSearchParams(location.search)
  const enabled = options.get('scenery') !== '0'
  const layers = enabled ? [alpine(kit)] : []
  const cover=foreground(kit)
  const trace=enabled?traceWalker(kit.T,kit.network.person):null
  let first=options.get('warm')!=='0'
  function preparing(resume){
    if(!first)return false
    first=false
    if(!kit.renderer.extensions.has('KHR_parallel_shader_compile'))return false
    const warn=err=>console.warn('黄山材质将留到绘制时准备',err)
    try{
      const jobs=prepareView(kit)
      const note=document.querySelector('#arrival [role="status"]')
      if(note)note.textContent='正在铺开山林与光影…'
      jobs.catch(warn).then(()=>requestAnimationFrame(resume))
      return true
    }catch(error){warn(error);return false}
  }
  let primed=!first
  let horizon=false
  if (options.has('dev')) window.__hs = kit
  function frame(dt, now, state) {
    if (!enabled) return
    if(horizon!==(state.kind==='horizon')){
      horizon=!horizon
      surveyInk(kit.network,horizon)
    }
    trace(state.actor.visible&&['gate','station','walk','place'].includes(state.kind))
    if(!primed&&document.documentElement.dataset.details==='ready'){
      primed=true
      requestAnimationFrame(()=>primePaths(kit))
    }
    for (const layer of layers) layer.frame?.(dt, now, state)
  }
  return { enabled, frame, layers, preparing, ...cover }
}

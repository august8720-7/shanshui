import {CityLight} from './dot03-firmament.js'
import {breezeTexture} from './dot05-breeze.js'
import {Procession} from './dot03-figures.js'
import {LeafMould} from './dot03-humus.js'
import {WashMap} from './dot03-wash.js'
import {canopyRadius} from './dot03-canopy.js'
import {LakeCurrents} from './dot03-current.js'
import {NightLamps} from './dot02-lamps.js'
import {LakeOptics} from './dot02-optics.js'
import * as T from 'three'
import {seasons} from './seasons.js'
import {rgb,rad,sin,cos,clamp,hypot,abs,min,max} from './math.js'
import {contactUniforms} from './dot03-contact.js'
import {domeVS,domeFS,baseVS,baseFS,lakeVS,lakeFS} from './shaders.js'
export const skies={
 day:{label:'晴昼',icon:'sun',alt:38,angle:121,skyAlt:0,sun:0xffedcb,haze:0xc6d8dc,zenith:0x3268a1,water:0x2a635d,amb:[.35,.46,.59],density:.00053,exp:1.02},
 afternoon:{label:'午后',icon:'cloud',alt:19,angle:-117,skyAlt:0,sun:0xffd292,haze:0xecd6b8,zenith:0x3d78a5,water:0x32625a,amb:[.34,.415,.53],density:.00061,exp:1.055},
 sunset:{label:'夕照',icon:'sunset',alt:6.8,angle:-97,skyAlt:4.52,sun:0xffa05f,haze:0xe9b893,zenith:0x415e88,water:0x285253,amb:[.396,.397,.51],density:.00069,exp:1.018},
 night:{label:'月夜',icon:'moon',alt:14,angle:-109,skyAlt:0,sun:0x1e3250,haze:0x40546a,zenith:0x162341,water:0x172e42,amb:[.14,.196,.305],density:.00053,exp:.7}
}
const uniform=value=>({value})
export const materialTypes={
 // key: albedo, brightness, alpha test, optional shader flags
 plain:[],gold:[null,1,0,'GOLDEN'],glass:[null,1,0,'HOUSE'],window:[null,1,0,'LATTICE'],
 lantern:[null,1,0,'LIT'],stone:['stone',1.98,0,'STONE'],marble:['slab',2.13,0,'STONE'],
 slab:['slab',1.78,0,'STONE'],wood:['wood',1.08],beam:['beam',1.98],bark:['bark',1.71],
 road:['road',1.56],cobble:['cobble',1.85],tile:['tile',1.14],rock:['rock',1.28],wall:['wall',1.75],
 land:['grass',1,0,'LAND'],grass:['grass',1.16],
 needles:['needles',1.195,.28,'LEAF FOLIAGE NEEDLES'],
 foliage:['foliage',1.11,.32,'LEAF FOLIAGE TEA'],spray:['spray',1.198,.275,'LEAF WILLOW'],
 blades:['blades',1.16,.28,'LEAF FOLIAGE'],sprites:['sprites',1.02,.33,'TREE_SPRITE'],
 koi:[null,1,0,'KOI'],plume:[null,1,0,'BIRD'],
 leaves:[null,1,0,'LEAF'],petals:[null,1.0,0,'LEAF PETAL'],lotus:[null,1,0,'LEAF LOTUS_LAMINA']
}
function shader(vertexShader,fragmentShader,uniforms,options={}){
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide,...options})
}
function vector(c){return new T.Vector3(...rgb(c))}
function dir(alt,az){return new T.Vector3(sin(az*rad)*cos(alt*rad),sin(alt*rad),-cos(az*rad)*cos(alt*rad))}
export class Renderer{
 constructor(canvas,tex,context){
  this.canvas=canvas;this.tex=tex
  this.gl=new T.WebGLRenderer({canvas,context,antialias:context.getContextAttributes().antialias,powerPreference:'high-performance',alpha:false,stencil:false,preserveDrawingBuffer:false})
  this.gl.outputColorSpace=T.SRGBColorSpace
  this.gl.info.autoReset=false
  const ctx=this.gl.getContext()
  const vendor=ctx.getExtension('WEBGL_debug_renderer_info')
  this.soft=vendor&&/SwiftShader|llvmpipe|software/i.test(ctx.getParameter(vendor.UNMASKED_RENDERER_WEBGL))
  this.mobile=matchMedia('(max-width: 840px) and (pointer:coarse)').matches
  this.scene=new T.Scene()
  this.camera=new T.PerspectiveCamera(52,1,.14,12000)
  this.camera.rotation.order='YXZ'
  this.mirror=new T.PerspectiveCamera()
  this.shadowCam=new T.OrthographicCamera(-41,41,41,-41,2,225)
  this.shadowCam.layers.set(1)
  this.mirrorRT=new T.WebGLRenderTarget(720,420,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  this.shadeRT=new T.WebGLRenderTarget(1536,1536)
  this.shadeRT.depthTexture=new T.DepthTexture(1536,1536,T.UnsignedIntType)
  this.shadeRT.depthTexture.format=T.DepthFormat
  this.lastShadow=new T.Vector3(1e5,1e5,1e5);this.lastShadowTime=-100
  this.snapped=new T.Vector3()
  this.scratch=new T.Vector3();this.look=new T.Vector3();this.flip=new T.Vector3()
  this.nightLamps=new NightLamps()
  this.uniforms={
   ...contactUniforms(),
   lightCount:uniform(0),lightPoints:uniform(this.nightLamps.pools),
   sun:uniform(null),sunColor:uniform(null),haze:uniform(null),zenith:uniform(null),lakeColor:uniform(null),
   lightDir:uniform(null),ambient:uniform(null),night:uniform(0),gold:uniform(0),exposure:uniform(1),hazeDensity:uniform(.0005),
   season:uniform(0),clockTime:uniform(0),heading:uniform(0),skyAlt:uniform(0),clouds:uniform(null),
   shallows:uniform(tex.shallows),waveMap:uniform(tex.wave),reflection:uniform(null),waterMatrix:uniform(new T.Matrix4()),reflEnabled:uniform(1),
   depthMap:uniform(null),penumbra:uniform(1),shadowStep:uniform(1/1536),shadowMatrix:uniform(new T.Matrix4()),shadowStrength:uniform(1),shadowPass:uniform(0),xhCoverage:uniform(0),
   xhFloor:uniform(tex.floorPaint||tex.grass),cover:uniform(tex.cover),square:uniform(tex.slab),catchment:uniform(tex.catchment),contactMap:uniform(tex.contact),grainTex:uniform(tex.noise),overhead:uniform(0),detailRadius:uniform(78),treeRange:uniform(191),lodEye:uniform(new T.Vector3()),longLens:uniform(0),displayTarget:uniform(0),xhCut:uniform(new T.Vector4(0,0,0,0))
  }
  const look05=new URLSearchParams(typeof location==='undefined'?'':location.search)
  const art05=look05.get('look')!=='dot04'
  const visible=key=>art05&&look05.get(key)!=='0'?1:0
  this.uniforms.xhView05=uniform(new T.Vector4(visible('water05'),visible('air05'),visible('trees05'),visible('light05')))
  this.uniforms.xhBreeze05=uniform(null)
  this.uniforms.xhBreezeReady05=uniform(0)
  this.uniforms.xhGrain=uniform(typeof location==='undefined'||new URLSearchParams(location.search).get('turf')!=='park'?1:0)
  this.nightCity=new CityLight(this.uniforms)
  this.nightCity.enabled=typeof location==='undefined'||new URLSearchParams(location.search).get('citylights')!=='0'
  this.crowd=new Procession(this.uniforms)
  this.mulch=new LeafMould(this.uniforms)
  this.currents=new LakeCurrents(this.uniforms)
  this.tide=new WashMap(this.uniforms)
  this.season='summer';this.setTime('sunset')
  this.mats={}
  for(const [k,[src,gain,cut,flags]] of Object.entries(materialTypes)){
   const defs={}
   for(const d of (flags||'').split(' '))if(d)defs[d]=1
   if(src)defs.HAS_TEX=1
   if(tex[src+'_n']){defs.RELIEF=1;if(tex.highMaps)defs.PACKED_ROUGHNESS=1}
   if(['land','slab','stone','cobble','road','marble'].includes(k))defs.SURFACE=1
   if(['land','slab','stone','marble','cobble','road','tile','rock','wall','bark','beam','grass'].includes(k))defs.SNOWFIELD=1
   if(['cobble','road','slab','marble','stone'].includes(k))defs.FOOTPATH=1
   if(['wood','beam'].includes(k))defs.GRAIN=1
   if(k==='tile')defs.CERAMIC=1
   if(k==='road')defs.TARMAC=1
   if(['wall','rock','stone','marble','slab','cobble'].includes(k))defs.MASONRY=1
   if(k==='blades')defs.GRASS=1
   if(k==='bark')defs.BARK=1
   const m=shader(baseVS,baseFS,{...this.uniforms,tex:uniform(tex[src]||null),relief:uniform(tex[src+'_n']||null),
    roughness:uniform(({slab:.57,marble:.42,stone:.68,wood:.51,land:.21,wall:.55,bark:.8,beam:.44,road:.26})[k]??.71),gain:uniform(gain||1),alphaClip:uniform(cut||0)},{defines:defs})
   m.name=k
   m.userData.noShadow=['sprites','land','blades'].includes(k)
   if(['slab','road','stone','cobble','marble'].includes(k)){
    m.polygonOffset=true;m.polygonOffsetUnits=-2;m.polygonOffsetFactor=-.3
   }
   if(cut>0)m.alphaToCoverage=!this.soft&&!this.mobile&&this.gl.capabilities.maxSamples>=4
   this.mats[k]=m
  }
  this.mats.traveller=shader(baseVS,baseFS,{...this.uniforms,tex:uniform(null),relief:uniform(null),roughness:uniform(.68),gain:uniform(1),alphaClip:uniform(0)},{defines:{TRAVELLER:1}})
  this.mats.traveller.name='旅人 · 织物与皮革'
  const dome=new T.Mesh(new T.SphereGeometry(1,42,28),shader(domeVS,domeFS,this.uniforms,{side:T.BackSide,depthTest:true,depthWrite:false}))
  dome.name='天空';dome.frustumCulled=false;dome.renderOrder=18
  this.dome=dome;this.scene.add(dome)
  // Cells near the surface keep perspective depth interpolation stable around
  // the koi, lily pads and the waterline of skiffs at shallow viewing angles.
  this.water=new T.Mesh(new T.PlaneGeometry(8350,7800,128,128),shader(lakeVS,lakeFS,this.uniforms))
  this.water.name='西湖 · 湖面';this.water.rotation.x=-Math.PI/2;this.water.renderOrder=12
  this.waterFine=this.water.geometry
  this.waterWide=new T.PlaneGeometry(8350,7800,28,28)
  this.scene.add(this.water)
  this.optics=new LakeOptics(this);this.lightFX=true
  this.frame=0;this.ranged=[];this.quality='auto'
  this.setQuality(tex.highMaps?'high':'auto')
 }
 setSeason(key){
  this.season=key;this.uniforms.season.value=seasons[key].key
  this.setTime(this.time)
 }
 setTime(key){
  const v=skies[key]||skies.sunset
  this.time=key
  const u=this.uniforms
  u.clouds.value=this.tex[key];u.sun.value=dir(v.alt,v.angle)
  u.sunColor.value=vector(v.sun);u.zenith.value=vector(v.zenith)
  u.haze.value=vector(v.haze);u.lakeColor.value=vector(v.water)
  u.ambient.value=new T.Vector3(...v.amb)
  u.lightDir.value=dir(max(17,v.alt),v.angle)
  u.heading.value=rad*v.angle;u.skyAlt.value=v.skyAlt*rad
  u.exposure.value=v.exp;u.gold.value=key==='sunset'?1:key==='afternoon'?.25:0
  u.night.value=key==='night'?1:0;u.hazeDensity.value=v.density
  if(this.season==='winter'){
   const night=key==='night',warm=key==='sunset'||key==='afternoon'
   u.haze.value.lerp(vector(night?0x556885:0xd6e1ec),warm?.36:.72)
   u.lakeColor.value.lerp(vector(night?0x1b394d:0x466780),.52)
   u.sunColor.value.multiplyScalar(warm?.78:.6)
   if(!night)u.ambient.value.lerp(new T.Vector3(.68,.749,.85),.55)
   u.hazeDensity.value*=warm?1.34:1.7
  }
  if(this.season==='spring'&&key==='day')u.hazeDensity.value*=1.17
  this.lastShadow.setScalar(1e5)
  this.scene.background=new T.Color(v.haze)
  this.invalidate=true
 }
 setQuality(q){
  this.quality=q
  this.moving=false;this.throttle=false
  const low=q==='eco'||q==='auto'&&(this.mobile||this.soft)
  this.low=low
  this.dpr=q==='high'?min(2,max(1,devicePixelRatio)):q==='eco'?(this.soft?.57:min(1,devicePixelRatio*.8)):low?(this.soft?.87:min(1.32,devicePixelRatio)):min(1.5,devicePixelRatio)
  this.shadowSize=q==='eco'?768:low?1024:q==='high'?(this.soft||this.mobile?2048:4096):1536
  this.shadeRT.setSize(this.shadowSize,this.shadowSize)
  this.uniforms.shadowStep.value=1/this.shadowSize
  this.detail=q==='eco'?36:low?56:q==='high'?95:74
  this.defaultDetail=this.detail;this.uniforms.detailRadius.value=this.detail;this.uniforms.treeRange.value=canopyRadius(this.detail)
  this.lastShadow.setScalar(1e5);this.invalidate=true
  this.resize()
 }
 setMotion(active){
  if(this.moving===active)return
  this.moving=active
  this.detail=active?Math.min(40,this.defaultDetail):this.defaultDetail
  this.uniforms.detailRadius.value=this.detail;this.uniforms.treeRange.value=canopyRadius(this.detail)
  this.resize()
 }
 resize(){
  let w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight
  this.w=w;this.h=h
  const movingCap=this.soft?172000:this.mobile?520000:870000
  const budget=this.moving?movingCap:this.quality==='high'?9550000:this.soft?1260000:4400000
  const dpr=min(this.moving&&this.soft?.62:this.dpr,Math.sqrt(budget/w/h))
  this.gl.setPixelRatio(dpr);this.gl.setSize(w,h,false)
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
  let factor=this.quality==='eco'?.28:this.low?.39:this.quality==='high'?.78:.55
  this.mirrorRT.setSize(Math.round(w*dpr*factor),Math.round(h*dpr*factor))
  this.invalidate=true
 }
 setGround(ground,w,build,city){
  this.buildDistrict=city
  this.ground=ground;this.world=w;this.buildTerrain=build
  this.breeze?.texture.dispose()
  this.breeze=null
  this.uniforms.xhBreezeReady05.value=0
  this.uniforms.xhBreeze05.value=null
  if(this.uniforms.xhView05.value.x>.5){
   // One small visual atlas, never emitted to a geographic download.
   // Compute once against the loaded world instead of adding a render pass.
   const start05=performance.now()
   this.breeze=breezeTexture(w,this.mobile?256:384)
   this.breeze.summary.cpuMs=performance.now()-start05
   this.uniforms.xhBreeze05.value=this.breeze.texture
   this.uniforms.xhBreezeReady05.value=1
  }
  this.elevations=ground.children.filter(obj=>obj.isMesh&&obj.userData.key==='land')
  if(this.soft||this.mobile){
   this.quick=build(w.info,this.mats);ground.add(this.quick);this.quick.visible=false
  }
 }
 updateGround(active){
  if(!this.ground||this.usingGround===active)return
  this.usingGround=active
  if(active&&!this.quick){
   this.quick=this.buildTerrain(this.world.info,this.mats);this.ground.add(this.quick)
  }
  if(this.quick)this.quick.visible=active
  for(const o of this.elevations)o.visible=!active
 }
 setDistrictOverview(air){
  if(!this.world||this.airActive===air)return
  this.airActive=air
  if(air&&!this.distant){
   this.distant=this.buildDistrict(this.world,this.mats)
   this.scene.add(this.distant)
  }
  if(this.distant)this.distant.visible=air
  for(const p of this.smallFeatures)p.visible=!air
 }
 index(root=this.scene){
  const landmarks=root.getObjectByName('地标建筑')
  this.smallFeatures=(landmarks?.children||[]).filter(p=>!['雷峰塔','保俶塔','城隍阁'].includes(p.name))
  this.ranged=[]
  root.traverse(o=>{
   if(o.geometry&&o.userData.range){
    const sp=o.geometry.boundingSphere
    o.updateWorldMatrix(true,false)
    this.ranged.push([o,sp.center.clone().applyMatrix4(o.matrixWorld),sp.radius,o.userData.range])
   }
  })
 }
 render(time,mode,full=false,activeCamera=this.camera){
  this.frame++
  const {gl,uniforms:u,water,scene,shadowCam:sc}=this
  const c=activeCamera
  const eye=c.userData.followAnchor||c.position
  u.lodEye.value.copy(eye);u.longLens.value=c.userData.followAnchor?1:0
  const mirror=c.isOrthographicCamera?(this.orthoMirror||=new T.OrthographicCamera()):this.mirror
  gl.info.reset()
  const aerial=mode==='air',high=aerial&&c.position.y>270
  u.clockTime.value=time;u.overhead.value=high?1:0
  c.updateMatrixWorld();c.getWorldDirection(this.look)
  // Dynamic range culling is applied to detail only. Distant silhouettes stay in view.
  const altitude=c.position.y,farAbove=high&&altitude>1650,light=this.quality==='eco'||this.moving
  const reach=this.moving?.264:light?.43:this.low?.74:1
  const coast=altitude<7&&this.world?.ground(c.position.x,c.position.z)<1.135
  this.updateGround(!!((this.low&&high||this.moving&&coast)&&this.quality!=='high'))
  water.geometry=high?this.waterWide:this.waterFine
  this.nightCity.update(this.world,aerial?altitude:0,u.night.value,this.soft||this.mobile)
  const atlas=high&&altitude>1550&&(light||this.low)
  this.setDistrictOverview(atlas)
  if(this.streets?.update(eye,reach,high,full))this.invalidate=true
  this.refined?.update()
  
  for(const [o,p,r,d] of this.ranged){
   const key=o.userData.key
   if(high){
    if(atlas){o.visible=false;continue}
    if(farAbove&&d<1560||altitude>2400&&(key==='sprites'||d===2350)){o.visible=false;continue}
    o.visible=d>1280||d>904&&altitude<1300
   }else o.visible=eye.distanceToSquared(p)<(r+d*(key==='sprites'?max(.51,reach):d===5450?max(.55,reach):d===680?max(.58,reach):reach))**2
  }
  this.nightLamps.update(this,eye,time,high,full)
  if(!high){
   const center=this.scratch.copy(c.position).addScaledVector(this.look,c.userData.followDistance||12)
   if(full||this.invalidate||center.distanceToSquared(this.lastShadow)>(this.moving?108:25)||time-this.lastShadowTime>(this.low?2.8:.44)){
    this.lastShadowTime=time;this.lastShadow.copy(center)
    sc.position.copy(center).addScaledVector(u.lightDir.value,113);sc.lookAt(center);sc.updateMatrixWorld()
    // Quantize the directional light's projection to texels to avoid moving
    // high-frequency highlights on rails when walking or panning the camera.
    const v=this.snapped.set(0,0,0).applyMatrix4(sc.matrixWorldInverse).applyMatrix4(sc.projectionMatrix)
    const f=2/this.shadowSize
    sc.projectionMatrix.elements[12]+=Math.round(v.x/f)*f-v.x
    sc.projectionMatrix.elements[13]+=Math.round(v.y/f)*f-v.y
    sc.projectionMatrixInverse.copy(sc.projectionMatrix).invert()
    u.shadowMatrix.value.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse)
    u.depthMap.value=null;u.shadowPass.value=1
    gl.setRenderTarget(this.shadeRT);gl.render(scene,sc)
    u.shadowPass.value=0;u.depthMap.value=this.shadeRT.depthTexture
   }
   u.shadowStrength.value=1
  }else u.shadowStrength.value=0
  const reflect=!high&&this.look.y<(c.isOrthographicCamera?0:sin(c.fov*rad*.51))
  u.reflEnabled.value=reflect?1:0
  if(reflect){
   // Reproject each water vertex into the last planar view, so the
   // reflection stays attached to its bank between low-power passes.
   const cheap=light&&!full
   const change=!this.lastMirror||this.lastMirror.dot(this.look)<(cheap?.988:.999995)||this.mirrorAt.distanceToSquared(c.position)>(cheap?10.89:.017)
   if(full||this.invalidate||change||(!this.low&&!cheap)||this.frame-this.mirrorFrame>=(cheap?5:3)){
    this.mirrorFrame=this.frame
    mirror.copy(c)
    mirror.position.y=-c.position.y
    this.flip.copy(this.look);this.flip.y*=-1
    mirror.lookAt(this.flip.add(mirror.position))
    mirror.updateMatrixWorld()
    u.waterMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    if(!this.lastMirror){this.lastMirror=new T.Vector3();this.mirrorAt=new T.Vector3()}
    this.lastMirror.copy(this.look);this.mirrorAt.copy(c.position)
    water.visible=false
    u.reflection.value=null;u.mirrorPass.value=1
    gl.setRenderTarget(this.mirrorRT);gl.render(scene,mirror)
    u.reflection.value=this.mirrorRT.texture;u.mirrorPass.value=0
    water.visible=true
   }
  }
  if(!reflect){this.lastMirror=null;u.waterMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)}
  const subject=this.reveal&&mode==='walk'&&c.userData.character
  if(subject){
   if(this.classicFrame){
    if(c.userData.followAnchor)u.xhCut.value.set(subject.x,subject.y,subject.z,1)
   }else u.xhCut.value.set(subject.x,subject.y,subject.z,c.isOrthographicCamera?-2:-1)
  }
  if(this.lightFX&&this.quality!=='eco'&&!this.moving){
   u.displayTarget.value=1
   this.optics.render(this,c)
   u.displayTarget.value=0
  }
  else {gl.setRenderTarget(null);gl.render(scene,c)}
  u.xhCut.value.w=0
  this.invalidate=false
 }
}

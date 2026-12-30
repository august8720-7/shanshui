// West Lake · architectural surface workshop. Reversible, exact-host only.
// No edits to original buffers, collision, GLBs or shared materials.
import {ceramicHead,ceramicMain,roofByName,roofSites} from './ceramic.js'
import {weatherHead,weatherMain,weathered,weatherUniforms} from './weathering.js'
import {terminators,settlePath} from './settling.js'
import {tiledEnds} from './ends.js'
import {ridgeByName,gateRidge} from './ridges.js'
import {ashlarHead,ashlarMain,reliefHead,stoneSites,stoneByName,stoneUniforms} from './ashlar.js'

export const finish05Version='A01r'
const installed=new WeakMap()
const ixBlock='void main(){\n if(shadowPass>.5&&alphaClip<.001)'
const ixTone=' float emission=0.;'
function inject(source,head,body){
 const count=(token)=>source.split(token).length-1
 if(!source||!source.startsWith||count(ixBlock)!==1||count(ixTone)!==1)return null
 return source.replace(ixBlock,head+'\n'+ixBlock).replace(ixTone,body+'\n'+ixTone)
}

function bound(mesh){
 const g=mesh.geometry
 if(!g?.attributes?.position)return null
 if(g.boundingBox)return g.boundingBox
 const a=g.getAttribute('position')
 let x=Infinity,y=x,z=x,X=-x,Y=X,Z=X
 for(let i=0;i<a.count;i++){
  const u=a.getX(i),v=a.getY(i),s=a.getZ(i)
  x=Math.min(x,u);y=Math.min(y,v);z=Math.min(z,s)
  X=Math.max(X,u);Y=Math.max(Y,v);Z=Math.max(Z,s)
 }
 return {min:{x,y,z},max:{x:X,y:Y,z:Z}}
}
function expected(mesh,s){
 // Verify both the pivot and actual indexed host positions. An artist's
 // moved, scaled or cropped replacement keeps its own chosen material.
 if(mesh.position.lengthSq()>1e-12||mesh.rotation.x||mesh.rotation.y||mesh.rotation.z)return false
 if(mesh.scale.x!==1||mesh.scale.y!==1||mesh.scale.z!==1)return false
 const b=bound(mesh)
 if(!b)return false
 const [,,x,z,r]=s
 return Math.abs((b.min.x+b.max.x)*.5-x)<.025&&Math.abs((b.min.z+b.max.z)*.5-z)<.025
  &&(b.max.x-b.min.x)/2>r*.74&&(b.max.z-b.min.z)/2>r*.74
  &&(b.max.x-b.min.x)/2<r*1.013&&(b.max.z-b.min.z)/2<r*1.013
}

function derive(old,tag,head,body,flags,uniforms){
 if(!old?.isShaderMaterial||old.userData?.finish05||!old.uniforms?.grainTex)return null
 const source=inject(old.fragmentShader,reliefHead+head,body)
 if(!source)return null
 const m=old.clone()
 // Share the references for all engine-owned uniforms/textures. A clone
 // here would freeze lighting, weather, reflection and quality switches.
 m.uniforms={...old.uniforms,...uniforms}
 m.defines={...old.defines,...flags}
 m.fragmentShader=source
 m.name='浙石木瓦 · '+tag+' · '+old.name
 m.userData={...old.userData,finish05:true}
 return m
}

export function finish05(w,landmarks,options={}){
 if(!landmarks?.isGroup||landmarks.name!=='地标建筑')return null
 if(installed.has(landmarks))return installed.get(landmarks)
 const rows=[],matrix=[],skip=[],overlays=[]
 let active=false,closed=false
 const accept=(group,mesh,tag,head,body,flags,uniforms)=>{
  const original=mesh.material,replacement=derive(original,tag,head,body,flags,uniforms)
  if(!replacement){skip.push({tag,object:group.name,key:mesh.userData.key,reason:'unknown material contract'});return}
  matrix.push({mesh,original,replacement})
  rows.push({tag,object:group.name,key:mesh.userData.key,vertices:mesh.geometry?.getAttribute('position')?.count||0})
 }
 const overlay=(parent,marker,recipe,d)=>{
  const {object,...fit}=d
  parent.add(object);overlays.push(object)
  rows.push({tag:marker,object:parent.name,key:recipe,geometry:true,...fit})
 }
 try{
 for(const group of landmarks.children){
  const s=stoneByName.get(group.name)
  if(!s||options[s[0]]===false||options.paving===false)continue
  if(group.position.lengthSq()>1e-12||group.rotation.x||group.rotation.y||group.rotation.z||group.scale.x!==1||group.scale.y!==1||group.scale.z!==1){
   skip.push({tag:s[0],object:group.name,reason:'changed host pivot'});continue
  }
  for(const mesh of group.children){
   if(!mesh.isMesh||!['slab','marble'].includes(mesh.userData.key))continue
   if(!expected(mesh,s)){skip.push({tag:s[0],object:group.name,key:mesh.userData.key,reason:'changed host footprint'});continue}
   const uniforms=stoneUniforms(w,s)
   accept(group,mesh,s[0],ashlarHead,ashlarMain,mesh.userData.key==='marble'?{XH05_TRIM:1}:{},uniforms)
  }
 }
 const craftRoots=[landmarks]
 if(options.focus?.name==='重点游览区')craftRoots.push(options.focus)
 for(const root of craftRoots)root.traverse(group=>{
  // Only named and branded runtime Model hosts, never any imported GLB leaf.
  if(!group.isGroup||!group.children.some(m=>m.isMesh))return
  const roof=roofByName.get(group.name)
  if(roof&&options.roof!==false&&options[roof[1]]!==false){
   for(const mesh of group.children)if(mesh.isMesh&&mesh.userData.key==='tile'&&mesh.material.name==='tile'){
    // A sculpted Dot03 crown already has its own ribs over the reference
    // tile. Do not stack a second rib profile on those original roofs.
    const flags=group.name==='浴鹄湾 · 武状元坊'?{}:{XH05_QUIET_ROOF:1}
    accept(group,mesh,roof[1],ceramicHead,ceramicMain,flags,{xh05TileDesign:{value:roof.slice(2,6)}})
    if(options.mats&&options.ends===true){
     const e=tiledEnds(w,group,mesh,roof,options.mats)
     if(e)overlay(group,roof[1],'tileEnd',e)
    }
   }
  }
  const ridge=ridgeByName.get(group.name)
  if(ridge&&options.mats&&options.ridges!==false&&options[ridge[0]]!==false){
   for(const mesh of group.children)if(mesh.isMesh&&mesh.userData.key==='tile'){
    const r=gateRidge(w,group,mesh,ridge,options.mats)
    if(r)overlay(group,ridge[0],'ridge',r)
   }
  }
  const wall=weathered.get(group.name)
  if(wall&&options.weathering!==false&&options[wall[0]]!==false){
   for(const mesh of group.children)if(mesh.isMesh&&mesh.userData.key===wall[1]&&mesh.material.name===wall[1]){
    accept(group,mesh,wall[0],weatherHead,weatherMain,wall[3],weatherUniforms(w,wall[2]))
   }
  }
 })
 if(options.mats&&options.edges!==false){
  for(const spec of terminators){
   if(options[spec[0]]===false)continue
   const edge=settlePath(w,...spec,options.mats)
   if(edge)overlay(landmarks,spec[0],'threshold',edge)
  }
 }
 }catch(error){dispose();throw error}
 function setEnabled(next=true){
  if(closed||active===!!next)return false
  for(const {mesh,original,replacement} of matrix){
   if(next&&mesh.material===original)mesh.material=replacement
   else if(!next&&mesh.material===replacement)mesh.material=original
  }
  for(const o of overlays)o.visible=!!next
  active=!!next
  return true
 }
 function dispose(){
  if(closed)return
  setEnabled(false)
  closed=true
  installed.delete(landmarks)
  for(const {replacement} of matrix)replacement.dispose()
  matrix.length=0
  for(const o of overlays){
   o.removeFromParent()
   o.traverse(child=>{if(child.isMesh)child.geometry.dispose()})
  }
  overlays.length=0
 }
 const api=Object.freeze({version:finish05Version,rows:Object.freeze(rows.map(Object.freeze)),skipped:Object.freeze(skip.map(Object.freeze)),setEnabled,dispose,get enabled(){return active},get closed(){return closed}})
 installed.set(landmarks,api)
 setEnabled(options.enabled!==false)
 return api
}
export const currentFinish05=landmarks=>installed.get(landmarks)
export {stoneSites,roofSites,terminators}


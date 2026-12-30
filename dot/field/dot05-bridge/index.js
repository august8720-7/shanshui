// A reversible surface kit. No geometry, physical contact, or shared
// material edits, and named fallback layers automatically hide for GLBs.
import {wearHead,wearMain,pinnedBands,wearPlans} from './wear.js'
import {decksByName,deckProfiles,decksHead,decksMain} from './decks.js'
const cache=new WeakMap()
export const bridge05Version='B02r'
const illum=' float emission=0.;'
const begin='void main(){\n if(shadowPass>.5&&alphaClip<.001)'
const derivatives=`
vec3 xh05Relief(vec3 n,vec3 p,float h,float cap){
 vec3 a=dFdx(p),b=dFdy(p);
 vec3 dx=cross(b,n),dy=cross(n,a);
 float d=dot(a,dx);
 vec3 dz=(dFdx(h)*dx+dFdy(h)*dy)*((d<0.?-1.:1.)/max(1.e-8,abs(d)));
 dz*=min(1.,cap/max(.001,length(dz)));
 return normalize(n-dz);
}
`
function derived(old,spec,living=null){
 if(!old?.isShaderMaterial||!living&&old.name!==spec[6]||!old.uniforms?.grainTex||!old.uniforms?.lodEye)return null
 const oldCode=old.fragmentShader
 if(oldCode.split(begin).length!==2||oldCode.split(illum).length!==2)return null
 const m=old.clone()
 m.name='西湖 · 具名桥木 '+spec[1]
 m.defines={...old.defines,...(spec[6]==='wood'&&!living?{XH05_BOARD_DRIFT:1}:{})}
 m.uniforms={...old.uniforms,...(living?living.uniforms:{xh05DeckProfile:{value:spec.slice(2,6)}})}
 const head=living?wearHead:decksHead,paint=living?wearMain:decksMain
 m.fragmentShader=oldCode.replace(begin,derivatives+head+'\n'+begin).replace(illum,paint+'\n'+illum)
 m.userData={...old.userData,bridge05:true}
 return m
}
function valid(mesh){
 // Land-facing top surfaces only. If renamed artist content uses another
 // model/pivot, normal/UV convention or material, it keeps that geometry.
 if(!mesh.isMesh||mesh.rotation.x||mesh.rotation.y||mesh.rotation.z||mesh.position.lengthSq()>1e-10||
   mesh.scale.x!==1||mesh.scale.y!==1||mesh.scale.z!==1||mesh.userData.xhRefined)return false
 const p=mesh.geometry.getAttribute('position'),uv=mesh.geometry.getAttribute('uv'),n=mesh.geometry.getAttribute('normal')
 if(!p||!uv||!n||p.count!==uv.count||!mesh.geometry.index)return false
 let good=0
 for(let i=0;i<n.count;i++)if(Math.abs(n.getY(i))>.73)good++
 return good>Math.floor(n.count*.79)
}
export function bridgeFinish05(root,options={}){
 if(!root?.isGroup||root.name!=='堤桥与道路')return null
 if(cache.has(root))return cache.get(root)
 const rows=[],changes=[],skipped=[]
 let active=false,dead=false
 for(const g of root.children){
  const spec=decksByName.get(g.name)
  if(!g.isGroup||!spec||options[spec[0]]===false)continue
  if(g.rotation.x||g.rotation.y||g.rotation.z||g.position.lengthSq()>1e-10||g.scale.x!==1||g.scale.y!==1||g.scale.z!==1){
   skipped.push({part:g.name,why:'moved procedural deck'});continue
  }
  const mesh=g.children.find(o=>o.userData.key===spec[6])
  if(!mesh||!valid(mesh)){skipped.push({part:g.name,key:spec[6],why:'different deck topology'});continue}
  const original=mesh.material,out=derived(original,spec)
  if(!out){skipped.push({part:g.name,key:spec[6],why:'different deck shader'});continue}
  changes.push({mesh,original,out})
  rows.push(Object.freeze({tag:spec[0],part:g.name,key:spec[6],source:'base',meshVertices:mesh.geometry.getAttribute('position').count}))
 }
 const accents=options.heritage
 if(options.w&&accents?.name==='湖上造物 · Dot03'){
  for(const layer of accents.children){
   const key=layer.userData.detailId
   if(!wearPlans.has(key)||options[key]===false)continue
   layer.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.key!=='heritageSlab')return
    const study=pinnedBands(options.w,key,mesh)
    if(!study)return
    const original=mesh.material,out=derived(original,[key,layer.name],study)
    if(!out){skipped.push({part:layer.name,why:'existing paver shader not recognized'});return}
    changes.push({mesh,original,out})
    rows.push(Object.freeze({tag:key,part:layer.name,key:'heritageSlab',source:'exposed',anchors:[...new Set(study.rows)],meshVertices:mesh.geometry.getAttribute('position').count}))
   })
  }
 }
 function setEnabled(next=true){
  if(dead||active===!!next)return false
  for(const {mesh,original,out} of changes){
   if(next&&mesh.material===original)mesh.material=out
   else if(!next&&mesh.material===out)mesh.material=original
  }
  active=!!next
  return true
 }
 function dispose(){
  if(dead)return
  setEnabled(false)
  dead=true;cache.delete(root)
  for(const {out} of changes)out.dispose()
  changes.length=0
 }
 const api=Object.freeze({version:bridge05Version,rows:Object.freeze(rows),skipped:Object.freeze(skipped.map(Object.freeze)),
  setEnabled,dispose,get enabled(){return active},get disposed(){return dead}})
 cache.set(root,api)
 setEnabled(options.enabled!==false)
 return api
}
export const currentBridge05=root=>cache.get(root)
export {deckProfiles}


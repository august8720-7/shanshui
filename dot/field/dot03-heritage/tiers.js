// Index-prefix detail for two large existing landmarks. A whole workshop
// unit (handle, baluster, lotus carving, tile...) is either present or not.
// Never drop arbitrary triangles or build a second copy of the tower.
// The ordinary body material, instance matrices and draw count are retained.
import {Sphere} from 'three'
import {Model} from '../../src/mesh.js'

const groups=new WeakMap()
export function tiers(model,enabled){
 if(!enabled)return model
 model.within=range=>{
  if(!(range>0&&Number.isFinite(range)))throw Error('Expected a positive distance in metres')
  let map=groups.get(model)
  if(!map){map=new Map();groups.set(model,map)}
  if(!map.has(range))map.set(range,new Model())
  return map.get(range)
 }
 return model
}
function extend(a,b){
 for(let i=0;i<b.length;i++)a.push(b[i])
}
export function build(model,mats,name){
 const map=groups.get(model)
 if(!map)return model.build(mats,name)
 const cuts={}
 for(const [distance,stage] of [...map.entries()].sort(([a],[b])=>b-a)){
  for(const [key,b] of Object.entries(stage.sheets)){
   if(!b.ind.length)continue
   const out=model.mat(key),start=out.pos.length/3
   const detail=cuts[key]??(cuts[key]=[])
   detail.push({distance,offset:out.ind.length})
   for(const k of ['pos','nor','tex','col'])extend(out[k],b[k])
   for(const j of b.ind)out.ind.push(j+start)
  }
 }
 const root=model.build(mats,name)
 for(const obj of root.children){
  const levels=cuts[obj.userData.key]
  if(levels?.length)obj.geometry.userData.heritageCuts=levels
 }
 groups.delete(model)
 return root
}
export function bindTier(obj){
 const g=obj.geometry,detail=g?.userData.heritageCuts
 if(!detail||!g.index?.count)return
 const sphere=new Sphere()
 const full=g.index.count
 obj.onBeforeRender=(_renderer,_scene,camera)=>{
  const eye=obj.material.uniforms?.lodEye?.value??camera?.userData?.followAnchor??camera?.position
  if(!eye){g.setDrawRange(0,full);return}
  // boundingSphere is already expanded for the instance positions. Matrix
  // application matters if a future artist re-anchors the entire component.
  sphere.copy(g.boundingSphere).applyMatrix4(obj.matrixWorld)
  const d=Math.max(0,sphere.distanceToPoint(eye))
  const level=detail.find(t=>d>t.distance)
  g.setDrawRange(0,level?level.offset:full)
 }
 // Export, picking and the next reflection pass see the complete model.
 // No camera state or camera-dependent files survive this draw.
 obj.onAfterRender=()=>g.setDrawRange(0,full)
}

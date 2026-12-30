// Dot02, Yuhu Bay: interpretive dressing only. Never edits the authoring
// layers, collision data, routes, or the Park01/Stone02 GLBs.
import {Group} from 'three'
import {Model} from '../../src/mesh.js'
import {touchMaterial} from './surface.js'
import {gate,gallery} from './works.js'
import {planting} from './garden.js'
import {littoral} from './bank.js'

export {gate,gallery,planting,littoral}
// Different from a ranged Mesh: the parent Group's visibility is not reset
// each render by Renderer.index. Tie it read-only to the same season uniform
// as all other foliage; no frame callback, timer or Seasons patch required.
function summerBed(name,uniform){
 const g=new Group()
 g.name=name;g.userData.dot02Summer=true
 let enabled=true
 Object.defineProperty(g,'visible',{
  enumerable:true,configurable:true,
  get(){return enabled&&(uniform?.value??0)<.5},
  set(value){enabled=!!value}
 })
 return g
}

const sections=[
 ['gate',gate,135,'武状元坊 · 石阶与脊饰'],
 ['garden',planting,128,'南岸 · 台地花境'],
 ['bank',littoral,132,'水际 · 涧石与荷丛'],
 ['gallery',gallery,145,'霁虹桥 · 廊灯与柱脚']
]
export function dot02Yuhu(w,mats,options={}){
 const root=new Group()
 root.name='浴鹄湾 · Dot02'
 root.userData.estimatedScenery=true
 const touch=touchMaterial(mats.plain)
 const palette={...mats,dot02Contact:touch}
 for(const [id,draw,range,label] of sections){
  if(options[id]===false)continue
  const m=new Model(),builder=typeof options[id]==='function'?options[id]:draw
  const regions=new Map()
  const zone=(x,z,season='')=>{
   const name=(z<1784?'islet':z<1820?'west':x< -1094?'turn':'south')+season
   if(!regions.has(name))regions.set(name,new Model())
   return regions.get(name)
  }
  builder(w,m,zone)
  const part=m.build(palette,'Dot02 · '+label)
  for(const [cell,region] of regions){
   const tile=region.build(palette,label+' / '+cell)
   for(const child of tile.children)child.name+=' / '+cell
   if(!tile.children.length)continue
   if(cell.endsWith('summer')){
    const summer=summerBed(label+' / '+cell,mats.plain.uniforms?.season)
    summer.add(...tile.children.slice())
    part.add(summer)
   }else part.add(...tile.children.slice())
  }
  part.userData.detailId=id
  part.traverse(obj=>{
   if(!obj.isMesh)return
   obj.userData.range=range
   // Contact, emissive bloom and submerged shadows share a transparent batch.
   if(obj.material===touch)obj.renderOrder=4
  })
  root.add(part)
 }
 // Call after removing the layer on hot replacement, before re-indexing R.
 // None of the renderer-owned materials are ours to free.
 root.userData.disposeDot02=()=>{
  root.traverse(obj=>obj.geometry?.dispose())
  touch.dispose()
 }
 return root
}


// Dot03 · municipal craft layers. No changes to the Park01 slot contract.
import {Group} from 'three'
import {checkPins} from './anchors.js'
import {vaults} from './vaults.js'
import {platform} from './platform.js'
import {edgework} from './edging.js'
import {furniture} from './furniture.js'
import {secondary} from './secondary.js'
import {forecourt} from './inlays.js'
import {cypressMaterial} from './cedar.js'
import {finish} from './finish.js'
import {masonryMaterial} from './stone.js'
import {west,fish,causeway,duan,bai,xiling,baybridge,chang} from './bridges.js'
import {kit,insertProxies} from './kit.js'
import {contactMaterial} from './contact.js'
import {protect} from './hosts.js'
import {eave,steles,moon,bellDetails} from './pavilions.js'
import {leifeng,baochu,pavilionHill,yue,jingci} from './towers.js'
import {island,jixian,gallery,inlet} from './marina.js'
import {bamboo,birds} from './cane.js'
import {moonbank,lotus,fountain} from './shore.js'
import {station,chart,boards} from './stops.js'
import {wuzhuang,court} from './gateway.js'
export const layers=[
 ['yuhu','浴鹄湾 · 码头与双亭',166,inlet],
 ['lang','霁虹廊 · 月梁与美人靠',153,gallery],
 ['baybridge','霁虹桥 · 石拱段',193,baybridge],
 ['su','苏堤六桥 · 石栏与砧石',196,causeway],
 ['lotus','曲院风荷 · 矶石小坐',177,lotus],
 ['west','杨公堤 · 外侧栏板',151,west],
 ['fish','花港 · 游鱼纹扶手',134,fish],
 ['duan','断桥 · 望柱与桥面',196,duan],
 ['bai','白堤 · 锦带桥',187,bai],
 ['ping','平湖秋月 · 两亭与石岸',166,moonbank],
 ['xiling','西泠桥 · 慕才亭',172,xiling],
 ['willow','柳浪 · 临湖木椅',117,birds],
 ['fountain','三公园 · 铸铁观水栏',196,fountain],
 ['ruan','阮公墩 · 开口竹篱',129,bamboo],
 ['chang','长桥 · 双投桥',178,chang],
 ['wuzhuang','武状元坊 · 柱础与檐底',116,wuzhuang],
 ['field-gate','武状元坊站 · 候车构件',61,station],
 ['court','子久草堂 · 花窗檐口',151,court],
 ['field-map','苏堤六桥 · 瓦当与包角',77,chart],
 ['lei','雷峰夕照 · 铜栏与攒尖',367,leifeng],
 ['bao','保俶塔 · 砖仿木',293,baochu],
 ['wushan','城隍阁 · 月梁与台基',348,pavilionHill],
 ['yue','岳王庙 · 额枋与隔扇',256,yue],
 ['stele','御碑亭 · 透雕月梁',130,(w,m)=>steles(w,m,'stele')],
 ['renfeng','仁风亭 · 挂落与美人靠',118,(w,m)=>eave(m,w,[-994.8,-758.8,4.3,6,1.31+Math.PI/2-Math.PI/6,false,1],{y:w.ground(-994.8,-758.8),plaque:true})],
 ['hu','湖心亭 · 双檐藻井',175,(w,m)=>eave(m,w,'湖心亭',{tint:3})],
 ['ji','集贤亭 · 水阁',158,jixian],
 ['peaks','双峰插云 · 碑亭',133,(w,m)=>steles(w,m,'peaks')],
 ['moon','三潭印月 · 石塔卷莲',143,moon],
 ['bell','南屏晚钟 · 钟乳与悬梁',154,(w,m)=>{bellDetails(w,m);jingci(w,m)}],
 ['island','小瀛洲 · 开网亭',158,island]
]
const owners=new WeakMap()
export function heritage(w,mats,options={}){
 const root=new Group(),proxies=[]
 const contact=contactMaterial(mats.plain)
 const palette=Object.create(mats)
 const patina=finish(mats.plain,options)
 const objects=[]
 let stone,cedar
 Object.defineProperty(palette,'heritageCedar',{get(){cedar??=cypressMaterial(mats.plain,options);return cedar.material}})
 Object.defineProperty(palette,'heritageSlab',{get(){stone??=masonryMaterial(mats.marble,options);return stone.material}})
 Object.defineProperty(palette,'heritageContact',{value:contact})
 Object.defineProperty(palette,'heritageTrim',{get(){return palette.heritageSlab}})
 const hosts={stele:'su-stele',lang:'yuhu-jihong',baybridge:'yuhu-jihong','field-map':'field-map'}
 root.name='湖上造物 · Dot03'
 root.userData.estimatedScenery=true
 root.userData.unmatched=checkPins(w)
 let dropped=false,remove
 root.userData.disposeHeritage=()=>{
  if(dropped)return
  dropped=true
  owners.delete(root)
  remove?.()
  root.removeFromParent()
  for(const o of objects){
   if(o.isInstancedMesh)o.dispose()
   o.geometry?.dispose()
  }
  objects.length=0
  root.clear()
  patina?.dispose()
  contact.dispose()
  stone?.dispose()
  cedar?.dispose()
 }
 try{
  for(const [id,label,range,draw] of layers){
   if(options[id]===false)continue
   const {model:m,bake}=kit(options,options.compact!==false&&typeof options[id]!=='function')
   const queue=(x,z,r)=>{
    if(![x,z,r].every(Number.isFinite)||r<=0||r>128)throw new RangeError('Invalid contact at '+id)
    proxies.push({x,z,r,id})
   }
   const build=typeof options[id]==='function'?options[id]:draw
   build(w,m,queue)
   if(build===draw){
    forecourt(w,m,id)
    secondary(w,m,id)
    boards(w,m,id)
    if(options.furniture!==false)furniture(w,m,id,options)
    if(options.edging!==false)edgework(w,m,id)
    if(id==='fountain'&&options.platform!==false)platform(w,m)
    if(options.vaults!==false)vaults(w,m,id)
   }
   const part=bake(palette,'湖上造物 · '+label)
   part.userData.detailId=id
   part.userData.isStudy=build===draw
   if(build===draw)protect(part,hosts[id],options.refined)
   part.traverse(obj=>{
    if(!obj.isMesh)return
    objects.push(obj)
    if(patina&&build===draw&&obj.userData.key==='plain'&&!obj.userData.manualHeritage)obj.material=patina
    obj.name='Dot03 · '+label+' / '+obj.name
    if(obj.userData.key==='heritageSlab')obj.userData.range=560
    obj.userData.range??=range
    if(obj.material===contact)obj.renderOrder=4
   })
   root.add(part)
  }
  root.userData.heritageProxies=options.collisions===false?[]:proxies
  remove=insertProxies(w,root.userData.heritageProxies)
  owners.set(root,w)
  return root
 }catch(error){
  root.userData.disposeHeritage()
  throw error
 }
}

// Atomic replacement for an editor: build before detaching the previous
// group. A failed geometry factory cannot erase a working artist version.
// Re-run R.index() after swapping so the host refreshes its distance list.
export function replaceHeritage(previous,w,mats,options={}){
 if(!previous||owners.get(previous)!==w)throw new TypeError('Expected an active heritage layer from this world')
 const parent=previous.parent
 const next=heritage(w,mats,options)
 next.visible=previous.visible
 try{if(parent)parent.add(next)}
 catch(error){next.userData.disposeHeritage();throw error}
 previous.userData.disposeHeritage()
 return next
}

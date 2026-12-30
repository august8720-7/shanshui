import * as T from 'three'
import {ContactLayer,contactData} from './contacts.js'
import {slotOrigin,contract} from './slots.js'
import {checkCatalog,checkEntry,inspectGLB} from './model-format.js'
import {restoreShader,AssetLighting} from './refined-materials.js'

async function verify(bytes,item,id){
 if(bytes.length!==item.bytes)throw Error('字节数不符')
 const doc=inspectGLB(bytes,id)
 if(globalThis.crypto?.subtle){
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  if([...digest].map(b=>b.toString(16).padStart(2,'0')).join('')!==item.sha256)throw Error('SHA-256 校验失败')
 }
 return contactData(doc,id)
}
// Under memory pressure, evict the oldest invisible derivatives, never the shared base.
function resources(root,R){
 const geometry=new Set(),materials=new Set(),textures=new Set()
 let size=0
 root.traverse(o=>{
  if(!o.isMesh)return
  if(o.geometry)geometry.add(o.geometry)
  if(o.material&&!Object.values(R.mats).includes(o.material))materials.add(o.material)
 })
 for(const g of geometry)for(const a of Object.values(g.attributes).concat(g.index))size+=a?.array?.byteLength||0
 for(const m of materials)for(const tex of Object.values(m))if(tex?.isTexture)textures.add(tex)
 for(const t of textures)size+=Math.ceil((t.image?.width||0)*(t.image?.height||0)*5.34)
 return {size,free(){
  root.removeFromParent()
  for(const g of geometry)g.dispose()
  for(const m of materials)m.dispose()
  for(const t of textures){t.dispose();t.image?.close?.()}
 }}
}
export class RefinedModels{
 constructor(game,readFile,disabled=false,refresh=()=>{}){
  this.game=game
  this.readFile=readFile
  this.refresh=refresh
  this.entries=new Map()
  this.pending=new Set()
  this.errors=[]
  this.bytes=0
  this.ready=disabled?Promise.resolve():this.readCatalog()
 }
 error(name,e){
  this.errors.push(name+' '+e.message)
  console.warn('[精修模型] 保留底模',name,e.message)
 }
 async readCatalog(){
  try{
   const raw=await this.readFile('models/active.json')
   const list=checkCatalog(JSON.parse(new TextDecoder().decode(raw)))
   for(const [id,row] of Object.entries(list)){
    try{
     checkEntry(id,row)
     const base=this.game.modules.get(id)
     if(!base?.length)throw Error('底模缺少部件')
     const items=['near','far'].filter(key=>row[key]).map(key=>({...row[key],level:key,id}))
     this.entries.set(id,{id,base,items,origin:new T.Vector3(...slotOrigin(id)),active:null})
    }catch(error){this.error(id,error)}
   }
   this.update()
  }catch(error){this.error('清单',error)}
 }
 async obtain(entry,item){
  const {R}=this.game,id=entry.id
  const [{GLTFLoader},bytes]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),this.readFile(item.path)])
  const data=await verify(bytes,item,id)
  const loader=new GLTFLoader()
  // parseAsync receives only internal buffer views. External references were rejected above.
  const asset=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  const group=asset.scene
  if(!group)throw Error('模型不含可见场景')
  const bounds=new T.Box3().setFromObject(group)
  const r=Math.max(bounds.min.length(),bounds.max.length())
  if(!Number.isFinite(r)||r<.01||r>contract.slots[id].radius*1.8)throw Error('尺寸或原点错误')
  const converted=new Set(),used=new Set()
  let faces=0
  group.traverse(o=>{
   if(!o.isMesh)return
   faces+=o.geometry.index?.count||o.geometry.getAttribute('position')?.count||0
   o.layers.enable(1)
   const mat=o.material,key=mat.userData?.xhShader
   if(key&&Object.hasOwn(R.mats,key)&&mat.userData['xh.web']==='auto'){
    if(!converted.has(o.geometry)){
     restoreShader(o.geometry)
     converted.add(o.geometry)
    }
    o.material=R.mats[key];o.userData.key=key;mat.dispose()
   }else if(!used.has(mat)){
    this.lighting??=new AssetLighting(R)
    this.lighting.adapt(mat)
    used.add(mat)
   }
  })
  if(faces<3)throw Error('模型为空')
  group.name=contract.slots[id].label+' · '+(item.level==='near'?'近景':'远景')
  group.position.copy(entry.origin)
  group.userData.xhRefined=id
  group.visible=false
  item.contacts=data?new ContactLayer(id,data):null
  item.storage=resources(group,R)
  this.bytes+=item.storage.size
  R.scene.add(group)
  item.group=group
 }
 request(entry,item){
  item.loading=true
  const task=this.obtain(entry,item).catch(e=>{
   item.failed=true;this.error(item.id+'/'+item.level,e)
  }).finally(()=>{
   this.pending.delete(task);item.loading=false
   this.update()
   this.refresh()
  })
  this.pending.add(task)
 }
 async settle(){
  await this.ready
  this.update()
  while(this.pending.size)await Promise.all([...this.pending])
 }
 update(){
  if(!this.entries.size)return
  const {R}=this.game,c=R.camera
  this.lighting?.update()
  const queue=[]
  for(const entry of this.entries.values()){
   const d=(c.userData.followAnchor||c.position).distanceTo(entry.origin)
   let best=null
   for(const item of entry.items){
    if(item.failed||d>item.range*(entry.active===item?1.08:1))continue
    if(item.group){best=item;break}
    if(!item.loading)queue.push([entry,item,d/item.range])
    // Only request the closest applicable level. The base remains until it succeeds.
    if(entry.active&&d<entry.active.range*1.25)best=entry.active
    break
   }
   if(best)best.touched=R.frame
   if(entry.active===best)continue
   if(entry.active)entry.active.group.visible=false
   if(best)best.group.visible=true
   for(const base of entry.base)base.visible=!best&&!(R.airActive&&R.smallFeatures.includes(base))
   if(best?.contacts)this.game.w.contacts.set(entry.id,best.contacts)
   else this.game.w.contacts.delete(entry.id)
   entry.active=best
   R.invalidate=true
  }
  queue.sort((a,b)=>a[2]-b[2])
  for(const [entry,item] of queue)if(this.pending.size<2)this.request(entry,item)
  const limit=(R.quality==='high'?900:R.mobile||R.low?80:320)*1048576
  if(this.bytes>limit){
   const unused=[]
   for(const entry of this.entries.values())for(const item of entry.items)if(item.group&&entry.active!==item)unused.push(item)
   for(const item of unused.sort((a,b)=>(a.touched||0)-(b.touched||0))){
    if(this.bytes<=limit)break
    item.storage.free();this.bytes-=item.storage.size
    item.group=item.storage=item.contacts=null
   }
  }
 }
}

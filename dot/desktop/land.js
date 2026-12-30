// Restore static draw buffers only. Geographic data, controls, light,
// contacts, visibility and weather are still computed by live source.
import {BufferAttribute,BufferGeometry,Group,Mesh,InstancedMesh,Sphere,Vector3} from 'three'
import {paintedStripe} from '../field/dot03-heritage/stripe.js'
import {bindTier} from '../field/dot03-heritage/tiers.js'
import {protect} from '../field/dot03-heritage/hosts.js'

const arrays={Float32Array,Uint8Array,Int16Array,Uint16Array,Uint32Array}
const sphere=d=>d?new Sphere(new Vector3().fromArray(d),d[3]):null

function open(bytes,id,entry){
  if(bytes.byteLength!==entry.bytes)throw Error('固定场景缓冲不完整')
  const size=new DataView(bytes).getUint32(0,true)
  const start=Math.ceil((4+size)/4)*4
  const root=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)))
  if(root.id!==id||root.count.nodes!==entry.nodes)throw Error('固定场景类型有变化')
  function attribute([offset,n,type,width,normalized]){
    const A=arrays[type]
    if(!Object.hasOwn(arrays,type)||!Number.isSafeInteger(n)||offset<0||n%width)throw Error('无效的模型属性')
    return new BufferAttribute(new A(bytes,start+offset,n),width,normalized)
  }
  function object(d,palette,refined,holder){
    let node
    if(d.geometry){
      const g=new BufferGeometry(),v=d.geometry
      for(const [k,a] of Object.entries(v.attributes))g.setAttribute(k,attribute(a))
      if(v.index)g.setIndex(attribute(v.index))
      g.boundingSphere=sphere(v.bounds);g.userData=v.meta
      if(d.meta.key==='heritageStripe'){
        const stripe=paintedStripe(null,palette,()=>{},true,g)
        if(!stripe)throw Error('道路标线材质不兼容')
        node=stripe.install(holder)
        node.userData.paint=d.meta.paint
        return node
      }
      const m=palette[d.meta.key]
      if(!m?.isMaterial||m.name!==d.material)throw Error('未找到同版材质 '+d.name+' / '+d.material)
      if(d.instances){
        node=new InstancedMesh(g,m,d.n)
        const buffer=attribute(d.instances)
        node.instanceMatrix.array.set(buffer.array)
        node.boundingSphere=sphere(d.ball)
      }else node=new Mesh(g,m)
      if(id==='craft')bindTier(node)
    }else node=new Group()
    node.name=d.name;node.userData=d.meta;node.layers.mask=d.mask
    if(d.pose){
      node.position.fromArray(d.pose)
      node.quaternion.fromArray(d.pose,3)
      node.scale.fromArray(d.pose,7)
    }
    if(d.order)node.renderOrder=d.order
    if(d.hidden)node.visible=false
    if(d.always)node.frustumCulled=false
    if(node.userData.fitTo)protect(node,node.userData.fitTo,refined)
    if(d.children)for(const child of d.children)object(child,palette,refined,node)
    holder?.add(node)
    return node
  }
  const restore=(mats,refined)=>{
    try{return object(root.tree,mats,refined)}
    catch(error){
      // The candidate is private until the whole layer is constructed.
      // Return it only when ready, otherwise use the original generator.
      document.body.dataset.land='mixed'
      console.warn('重新生成场景层 '+id,error)
      return null
    }
  }
  if(id==='craft'&&root.swatches){
    const {cedar,stone,normal}=root.swatches
    const decode=q=>{
      const data=attribute(q.bytes).array
      if(!(data instanceof Uint8Array)||data.length!==q.width*q.height*4)throw Error('预制纹理不完整')
      return data
    }
    restore.grain={width:cedar.width,height:cedar.height,data:decode(cedar)}
    restore.plates={kiln:decode(stone),relief:decode(normal)}
  }
  return restore
}

// A custom authoring option may change a builder. Never substitute a
// prepared landscape in those previews. The comparison remains switchable.
export async function prepareLand(params){
  if(window.localLand)return window.localLand
  if(params.has('studio')||params.get('geometry')==='build'||params.has('look')||
    [...params.keys()].some(k=>!['view','camera','time','season','suite','tour','mode','quality','geometry'].includes(k)))return null
  try{
    const info=await (await fetch('/land/manifest.json')).json()
    if(!info)return null
    const set={}
    await Promise.all(Object.entries(info.parts).map(async([id,entry])=>{
      if(!Number.isSafeInteger(entry.bytes)||entry.bytes<=0||entry.bytes>120*1024*1024)throw Error('预制长度不合法')
      let size=0
      for(const b of entry.blocks){
        if(b.offset!==size||!Number.isSafeInteger(b.bytes)||b.bytes<=0)throw Error('预制分段不连续')
        size+=b.bytes
      }
      if(size!==entry.bytes)throw Error('预制分段总长不符')
      const buf=entry.blocks.length===1?null:new Uint8Array(entry.bytes)
      const pieces=await Promise.all(entry.blocks.map(async(block,index)=>{
        const res=await fetch('/land/'+id+'.bin?k='+info.key+'&n='+index)
        if(!res.ok||res.status===204)throw Error('本地预制已变更')
        const bytes=await res.arrayBuffer()
        if(bytes.byteLength!==block.bytes)throw Error('缓冲分段不完整')
        if(!buf)return bytes
        buf.set(new Uint8Array(bytes),block.offset)
      }))
      set[id]=open(buf?buf.buffer:pieces[0],id,entry)
    }))
    if(['terrain','roads','forest','craft'].some(id=>typeof set[id]!=='function'))throw Error('预制记录不完整')
    document.body.dataset.land='packed'
    return set
  }catch(e){
    console.warn('按原生成方式绘制本地场景',e)
    return null
  }
}

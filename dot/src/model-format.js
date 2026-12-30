// Both the publishing CLI and the browser validate the same completely local GLB contract.
import {contract} from './slots.js'
function requireThat(ok,message){
 if(!ok)throw new Error(message)
}
export function sameAnchor(a,b){
 return Array.isArray(a)&&a.length===3&&a.every((n,i)=>Number.isFinite(n)&&Math.abs(n-b[i])<1e-5)
}
export function checkEntry(id,row){
 const spec=contract.slots[id]
 requireThat(Object.hasOwn(contract.slots,id)&&row&&sameAnchor(row.anchor,spec.anchor),'未知部件或锚点不一致 '+id)
 requireThat(row.near&&(!row.far||row.near.range<row.far.range),'需要有效的近远景范围 '+id)
 if(row.far)requireThat(row.near.navigation?.sha256===row.far.navigation?.sha256,'近远景须使用同一套行走面和阻挡 '+id)
 for(const entry of [row.near,row.far].filter(Boolean)){
  requireThat(/^[0-9a-f]{64}$/.test(entry.sha256)&&entry.path==='models/'+id+'/'+entry.sha256+'.glb','文件与校验码不匹配 '+id)
  requireThat(Number.isSafeInteger(entry.bytes)&&entry.bytes>=28,'无效文件大小 '+id)
  requireThat(Number.isFinite(entry.range)&&entry.range>=spec.radius&&entry.range<=15000,'无效加载距离 '+id)
 }
 return row
}
export function checkCatalog(doc){
 requireThat(doc.schema===contract.schema&&doc.world===contract.world&&!!doc.assets&&typeof doc.assets==='object'&&!Array.isArray(doc.assets),'精修模型清单版本不兼容')
 return doc.assets
}
export function inspectGLB(data,id){
 const dv=new DataView(data.buffer,data.byteOffset,data.byteLength)
 requireThat(data.length>=28&&dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2&&dv.getUint32(8,true)===data.length,'无效或不完整的 GLB')
 const n=dv.getUint32(12,true)
 requireThat(dv.getUint32(16,true)===0x4e4f534a&&n%4===0&&n+28<data.length,'GLB 头部错误')
 const json=JSON.parse(new TextDecoder().decode(data.subarray(20,20+n)))
 requireThat(json.asset?.version==='2.0'&&json.meshes?.length>0&&json.scenes?.length,'没有可用的网格')
 requireThat(json.buffers?.length===1&&json.buffers[0].uri===undefined&&(json.images||[]).every(x=>x.uri===undefined&&Number.isSafeInteger(x.bufferView)),'只支持内嵌资源的 GLB')
 requireThat(dv.getUint32(24+n,true)===0x004e4942&&dv.getUint32(20+n,true)+28+n===data.length,'二进制数据截断')
 const meta=json.scenes[json.scene||0].extras||{}
 requireThat(!meta['xh.slot']||meta['xh.slot']===id,'部件编号不一致')
 requireThat(!meta['xh.world']||meta['xh.world']===contract.world,'空间坐标版本不一致')
 requireThat(!meta['xh.anchor']||sameAnchor(meta['xh.anchor'],contract.slots[id].anchor),'部件原点不一致')
 for(const feature of json.extensionsRequired||[]){
  requireThat(!['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(feature),'该 GLB 需要额外的解码器 '+feature)
 }
 return json
}

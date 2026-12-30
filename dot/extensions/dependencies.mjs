/** Inventory relative Blender references and sign their original bytes.
 * Include the current edition, manual .blend files, linked textures and fonts
 * without packing, moving or resampling a single source image.
 */
import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {root,author,ensureTemp,ensure,read,put,label,slot,partFile,checkWorld,job,newTarget,stamp} from '../pipeline/common.mjs'
import {hash} from './hash.mjs'
const rel=p=>path.relative(root,p).split(path.sep).join('/')
const lock=n=>path.join(author,'locks',label(n)+'.json')
function inRoot(file){
 const p=path.resolve(root,file),normalized=rel(p)
 if(normalized!==file||path.isAbsolute(normalized)||/^\.\.(\/|$)/.test(normalized))throw Error('引用超出工程或路径不规范 '+file)
 return p
}
export function review(id,variant){
 const file=ensure(partFile(slot(id),label(variant)))
 const tmp=fs.mkdtempSync(path.join(ensureTemp(),'audit-'))
 const report=path.join(tmp,'asset.json')
 job('../extensions/asset_report.py',{id,report},file)
 const info=read(ensure(report))
 if(info.id!==id)throw Error('部件标识不一致 '+id)
 const result={file:rel(file),...info}
 const messages=[]
 if(info.geometry?.modelChanged)messages.push('母版的基础几何有改动，请确认近远景是否也需要更新')
 if(info.geometry&&!info.geometry.independent)messages.push('母版或网页副本共享网格或材质，请核对')
 if(!info.geometry)messages.push('尚无网页副本基准，请手动比对')
 if(info.references.some(entry=>entry.outside||!entry.relative))messages.push('存在绝对路径或工程外文件，迁移前请收回')
 if(info.sequences.length)messages.push('发现序列或多格贴图，请另存整组源文件')
 if(messages.length)console.warn('提示',id,variant,messages.join('。'))
 return {...result,messages}
}
export function record(info,items,mode){
 checkWorld(info)
 const files={}
 const caution=[]
 const add=key=>{
  if(Object.hasOwn(files,key))return
  const f=ensure(inRoot(key))
  const st=fs.statSync(f)
  const digest=hash(f)
  const after=fs.statSync(f)
  if(st.size!==after.size||st.mtimeMs!==after.mtimeMs)throw Error('取样时文件有变化 '+key)
  files[key]={sha256:digest,bytes:st.size}
 }
 for(const [id,artifact] of Object.entries(items)){
  const spec=info.assets[id]
  if(!spec||artifact.id!==id||artifact.file!==rel(partFile(id,spec.variant)))throw Error('记录与资产不一致 '+id)
  add(artifact.file)
  if(spec.sourceSha256&&spec.sourceSha256!==files[artifact.file].sha256)throw Error('输入文件已变更 '+id)
  for(const entry of artifact.references)if(!entry.outside)add(entry.file)
  for(const note of artifact.messages)caution.push(id+' · '+note)
 }
 return {schema:info.schema,world:info.world,created:new Date().toISOString(),mode,files,assets:items,caution}
}
export function check(doc){
 checkWorld(doc)
 const errors=[]
 if(!doc.files||!Object.keys(doc.files).length)throw Error('缺少依赖清单')
 for(const [file,entry] of Object.entries(doc.files)){
  const p=inRoot(file)
  if(!fs.existsSync(p)||fs.statSync(p).size!==entry.bytes||hash(p)!==entry.sha256)errors.push(file)
 }
 if(errors.length)throw Error('清单中有缺失或已编辑的源文件。没有改写任何源文件。\n'+errors.join('\n'))
 for(const note of doc.caution||[])console.warn(note)
 console.log('PASS',Object.keys(doc.files).length,'本地文件 ·',Object.keys(doc.assets).length,'处资产')
}
function main(){
 const {positionals:[mode,tag,opt]}=parseArgs({allowPositionals:true})
 if(mode==='review'&&tag&&opt){console.log(JSON.stringify(review(tag,opt),null,2));return}
 if(mode==='check'&&tag){check(read(ensure(lock(tag))));return}
 if(mode!=='write'||!tag||!opt){
  console.log('node extensions/dependencies.mjs review ID VERSION\n  write NEW selection.json|edition.json\n  check NAME')
  process.exitCode=1;return
 }
 const out=lock(tag==='@time'?'Check-'+stamp():tag)
 newTarget(out)
 const config=read(ensure(path.resolve(opt)))
 checkWorld(config)
 const items={}
 for(const [id,row] of Object.entries(config.assets))items[id]=review(id,row.variant)
 const doc=record(config,items,'edition sources')
 check(doc)
 put(out,doc)
 console.log('保存依赖校验',rel(out))
}
if(path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{main()}catch(e){console.error(e.message);process.exitCode=1}
}

// Immutable bundles plus one small, atomically exchanged selection file.
// Rollback never opens or writes the artist's .blend or any previous GLB.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {contactData} from '../src/contacts.js'
import path from 'node:path'
import {Box3,Vector3,Matrix4,Quaternion} from 'three'
import {checkCatalog,checkEntry,inspectGLB} from '../src/model-format.js'
import {root,author,catalog,slot,label,partFile,active,publicModels,put,read,hash,job,stamp,ensureTemp,ensure} from './common.mjs'
const history=path.join(author,'history')
const publicFile=p=>path.join(root,'public',p.path)
export function statistics(id,bytes){
 const g=inspectGLB(bytes,id)
 const box=new Box3(),stack=new Set()
 let tri=0
 function visit(key,parent){
  if(stack.has(key))throw Error('GLB 节点循环')
  stack.add(key)
  const n=g.nodes[key]
  const own=n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(new Vector3(...(n.translation||[0,0,0])),new Quaternion(...(n.rotation||[0,0,0,1])),new Vector3(...(n.scale||[1,1,1])))
  const x=parent.clone().multiply(own)
  if(n.mesh!==undefined)for(const p of g.meshes[n.mesh].primitives){
   const a=g.accessors[p.attributes.POSITION]
   if(!a?.count||!a.min||!a.max||p.mode!==undefined&&p.mode!==4)throw Error('需要可见的三角形网格和局部坐标边界')
   box.union(new Box3(new Vector3(...a.min),new Vector3(...a.max)).applyMatrix4(x))
   tri+=(g.accessors[p.indices]||a).count/3
  }
  for(const child of n.children||[])visit(child,x)
  stack.delete(key)
 }
 for(const n of g.scenes[g.scene||0].nodes||[])visit(n,new Matrix4())
 const extent=Math.max(box.min.length(),box.max.length())
 if(!Number.isFinite(extent)||!(extent>.01)||extent>catalog.slots[id].radius*1.8||!Number.isSafeInteger(tri)||tri<=0)throw Error('部件尺度、原点或三角面数有误 '+id+' '+extent+' m')
 const info={triangles:tri,extent:+extent.toFixed(3)}
 const nav=contactData(g,id)
 if(nav)info.navigation={floors:nav.floors.length,posts:nav.posts.length,sha256:createHash('sha256').update(JSON.stringify(nav)).digest('hex')}
 return info
}
export function verifyPublished(doc=read(active)){
 const list=checkCatalog(doc)
 for(const [id,row] of Object.entries(list)){
  checkEntry(id,row)
  for(const item of [row.near,row.far].filter(Boolean)){
   const file=ensure(publicFile(item))
   if(fs.statSync(file).size!==item.bytes||hash(file)!==item.sha256)throw Error('校验失败 '+file)
   const result=statistics(id,fs.readFileSync(file))
   if(result.navigation?.sha256!==item.navigation?.sha256)throw Error('接触面记录不一致 '+id)
  }
 }
 return doc
}
function update(transform){
 const sentinel=path.join(ensureTemp(),'publish.lock')
 let fd
 try{
  fd=fs.openSync(sentinel,'wx')
  fs.writeFileSync(fd,String(process.pid))
  const start=hash(active)
  const original=read(active)
  checkCatalog(original)
  const next=verifyPublished(transform(structuredClone(original)))
  if(JSON.stringify(next)===JSON.stringify(original)){console.log('网页清单未变化');return}
  const id=stamp()
  put(path.join(history,id+'.json'),original)
  const nextFile=path.join(publicModels,'active-'+id+'.tmp')
  put(nextFile,next)
  if(hash(active)!==start)throw Error('清单已被其他进程修改，请复核后重试')
  fs.renameSync(nextFile,active)
  console.log('已切换网页模型。要还原上一次清单可执行 npm run studio -- restore '+id)
 }finally{
  if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(sentinel)}
 }
}
export function rollback(revision){
 const p=path.join(history,label(revision,'清单备份号')+'.json')
 update(()=>read(ensure(p)))
}
export function unpublish(id){
 slot(id)
 update(v=>{delete v.assets[id];return v})
}
function asset(id,level,src,range){
 const bytes=fs.statSync(src).size,sha256=hash(src)
 const stats=statistics(id,fs.readFileSync(src))
 const item={path:'models/'+id+'/'+sha256+'.glb',sha256,bytes,range,...stats}
 const out=publicFile(item)
 fs.mkdirSync(path.dirname(out),{recursive:true})
 if(!fs.existsSync(out))fs.copyFileSync(src,out,fs.constants.COPYFILE_EXCL)
 if(hash(out)!==sha256)throw Error('已有同名 GLB 内容与编号不符 '+out)
 console.log(id,level,stats.triangles,'triangles,',bytes,'bytes,',range,'m')
 return item
}
export function publish(id,variant='main',opts={}){
 slot(id)
 const spec=catalog.slots[id]
 const row={anchor:spec.anchor}
 const near=Number(opts.near??Math.max(135,spec.radius*3.5))
 const far=Number(opts.distance??Math.max(520,spec.radius*10))
 const from=opts.imported
 const file=ensure(from||partFile(id,variant))
 const before=hash(file)
 const stage=fs.mkdtempSync(path.join(ensureTemp(),'export-'))
 function convert(level,range){
  let p=level==='near'?from:opts.far
  if(!from){
   p=path.join(stage,level+'.glb')
   job('export.py',{id,level,out:p},file)
  }
  if(typeof p!=='string'||path.extname(p).toLowerCase()!=='.glb')throw Error('请选择独立二进制 GLB 文件')
  return asset(id,level,ensure(p),range)
 }
 row.near=convert('near',near)
 if(opts.far)row.far=convert('far',far)
 if(hash(file)!==before)throw Error('源文件在导出过程中发生变化，请重新导出')
 checkEntry(id,row)
 put(path.join(stage,'report.json'),{id,variant:from?null:variant,sourceSha256:before,row})
 update(v=>{v.assets[id]=row;return v})
 return row
}

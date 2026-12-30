/** Create isolated, versioned static web meshes from an asset. No active.json writes.
 * Reuses the exact R2 loader, GLB exporter, contract and statistics checks.
 */
import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {createHash} from 'node:crypto'
import {finished} from 'node:stream/promises'
import {author,slot,partFile,newTarget,ensure,job,put,read,root,ensureTemp,active,label} from '../../pipeline/common.mjs'
import {statistics} from '../../pipeline/publish.mjs'

const relative=p=>path.relative(root,p).split(path.sep).join('/')
const worker='../extensions/variants/separate.py'
async function sha256(p){
 const hash=createHash('sha256')
 const stream=fs.createReadStream(p)
 stream.on('data',chunk=>hash.update(chunk))
 await finished(stream)
 return hash.digest('hex')
}
function fraction(text){
 const r=Number(text)
 if(!Number.isFinite(r)||r<.02||r>1)throw Error('保留比例需在 0.02 与 1 之间')
 return r
}
async function main(){
 const {values:v,positionals:a}=parseArgs({allowPositionals:true,options:{
  sync:{type:'boolean'},near:{type:'string'},far:{type:'string'},threshold:{type:'string'},
  review:{type:'boolean'},'skip-glb':{type:'boolean'},help:{type:'boolean'}
 }})
 if(v.help||a.length!==(v.review?2:3)){
  console.log('node extensions/variants/make.mjs yuhu-jihong craft NewVersion [--sync] [--near 1 --far 0.35] [--threshold 256] [--skip-glb]')
  console.log('node extensions/variants/make.mjs yuhu-jihong NewVersion --review')
  if(!v.help)process.exitCode=1
  return
 }
 const key=slot(a[0]),from=label(a[1]),source=ensure(partFile(key,from))
 const tmp=fs.mkdtempSync(path.join(ensureTemp(),'levels-'))
 const temp=name=>path.join(tmp,name)
 const common={id:key,source:relative(source),sourceSha256:await sha256(source)}
 const fingerprint=await sha256(active)
 if(v.review){
  job(worker,{...common,mode:'review',report:temp('review.json')},source)
  const info=read(temp('review.json'))
  console.log('网页副本检查',JSON.stringify(info,null,2))
  if(!info.independent||info.modelChanged===true)process.exitCode=2
  return
 }
 const variant=label(a[2])
 const out=partFile(key,variant),report=path.join(author,'versions',key+'-'+variant+'.web.json')
 const threshold=Number(v.threshold??256)
 if(!Number.isSafeInteger(threshold)||threshold<4)throw Error('最小减面阈值需为不小于 4 的整数')
 const options={sync:!!v.sync,threshold,near:fraction(v.near??1),far:v.far===undefined?null:fraction(v.far)}
 newTarget(out);newTarget(report)
 job('audit.py',common,source)
 job(worker,{...common,mode:'build',options,out,report:temp('made.json')},source)
 job('audit.py',common,out)
 job(worker,{...common,mode:'assert',report:temp('review.json')},out)
 const made=read(temp('made.json')),check=read(temp('review.json'))
 if(!check.independent||check.modelChanged||check.modelDigest!==made.modelDigest)throw Error('模型检查未通过')
 const preview={}
 if(!v['skip-glb']){
  for(const level of ['near','far']){
   const file=temp(level+'.glb')
   job('export.py',{id:key,level,out:file},out)
   preview[level]={...statistics(key,fs.readFileSync(file)),bytes:fs.statSync(file).size,sha256:await sha256(file)}
  }
  if(preview.near.navigation?.sha256!==preview.far.navigation?.sha256)throw Error('近远景的行走面有差异')
 }
 if(await sha256(source)!==common.sourceSha256||await sha256(active)!==fingerprint)
  throw Error('制作期间输入文件或网页清单发生了变化。请核对后再使用输出。')
 const doc={schema:1,createdAt:new Date().toISOString(),...common,version:variant,
  file:relative(out),initialSha256:await sha256(out),options,made,check,preview}
 put(report,doc)
 console.log('PASS independent WEB & WEB_FAR. XH_MODEL and the source file are unchanged.')
 console.log('新精修件',relative(out),'\n检查记录',relative(report))
 if(preview.near)console.log('试导出近景',preview.near.triangles,'三角面，远景',preview.far.triangles,'三角面。临时 GLB 在',relative(tmp))
 console.log('未切换当前总装或网页。检查后可执行 npm.cmd run studio -- export '+key+' '+variant+' --far')
}
main().catch(error=>{console.error(error.message);process.exitCode=1})

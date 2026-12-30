/**
 * Immutable, portable editions of several local-origin assets. A preview or an
 * offline build NEVER changes the active working manifest. Only the explicit
 * activate operation installs files and swaps the selected set, with history.
 */
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {randomBytes} from 'node:crypto'
import {root,author,ensureTemp,active,read,put,slot,label,ensure,partFile,catalog,job,stamp} from '../pipeline/common.mjs'
import {hash} from './hash.mjs'
import {review,record,check as checkSources} from './dependencies.mjs'
import {compose} from './assembly.mjs'
import {rollback,statistics,verifyPublished} from '../pipeline/publish.mjs'
import {checkCatalog,checkEntry} from '../src/model-format.js'
const dir=tag=>path.join(author,'websets',label(tag))
const local=p=>path.relative(root,p).split(path.sep).join('/')
const rel=(id,digest)=>'models/'+slot(id)+'/'+digest+'.glb'
const file=(tag,item)=>path.join(dir(tag),item.path)
const choices=info=>Object.entries(checkCatalog(info))
const unique=()=>stamp()+'-'+randomBytes(3).toString('hex')

function validate(tag,requireSource=false){
 const doc=read(ensure(path.join(dir(tag),'edition.json')))
 const entries=choices(doc)
 if(!entries.length||doc.tag!==tag)throw Error('没有可用的版本记录 '+tag)
 for(const [id,row] of entries){
  checkEntry(id,row)
  const orig=partFile(id,label(row.variant))
  if(row.file!==local(orig))throw Error('版本与文件不匹配 '+id)
  if(!fs.existsSync(orig)||hash(orig)!==row.sourceSha256){
   const warning='源文件与打包时不同，已保留此前的网页版本 '+local(orig)
   if(requireSource)throw Error(warning)
   console.warn(warning)
  }
  for(const item of [row.near,row.far].filter(Boolean)){
   const p=ensure(file(tag,item))
   if(fs.statSync(p).size!==item.bytes||hash(p)!==item.sha256)throw Error('网页部件需要重新校验 '+p)
   const stat=statistics(id,fs.readFileSync(p))
   if(stat.extent!==item.extent||stat.triangles!==item.triangles||JSON.stringify(stat.navigation)!==JSON.stringify(item.navigation))
    throw Error('网页几何与清单不符 '+p)
  }
 }
 if(requireSource){
  const included=path.join(dir(tag),'dependencies.json')
  const lock=path.join(author,'locks',tag+'.json')
  const file=fs.existsSync(included)?included:lock
  if(fs.existsSync(file)){
   const doc=read(file)
   for(const [id,r] of entries)if(doc.assets[id]?.file!==r.file||doc.files[r.file]?.sha256!==r.sourceSha256)throw Error('依赖清单与版本不同 '+id)
   checkSources(doc)
  }
 }
 console.log('PASS',tag,'·',entries.length,'assets')
 return doc
}

function make(tag,config){
 const input=path.resolve(config||path.join(root,'extensions/selection.json'))
 const spec=read(input),entries=choices(spec)
 if(!entries.length)throw Error('至少需要一个部件')
 const info={schema:catalog.schema,world:catalog.world,tag,assets:{}}
 for(const [id,r] of entries){
  const src=ensure(partFile(id,label(r.variant)))
  const anchor=catalog.slots[id].anchor,radius=catalog.slots[id].radius
  if(!(Number.isFinite(r.near)&&r.near>=radius&&r.near<=15000)||
     r.far!==undefined&&!(Number.isFinite(r.far)&&r.far>r.near&&r.far<=15000))throw Error('请调整近景、远景距离 '+id)
  info.assets[id]={anchor,variant:r.variant,file:local(src),sourceSha256:hash(src)}
 }
 if(fs.existsSync(dir(tag)))throw Error('已有网页版本，请另选名称 '+tag)
 const reports={}
 for(const [id,r] of entries)reports[id]=review(id,r.variant)
 const lock=record(info,reports,'edition sources')
 fs.mkdirSync(path.dirname(dir(tag)),{recursive:true})
 fs.mkdirSync(dir(tag))
 put(path.join(dir(tag),'selection.json'),spec)
 for(const [id,r] of entries){
  const item=info.assets[id],src=partFile(id,r.variant)
  const tmp=fs.mkdtempSync(path.join(ensureTemp(),'edition-'))
  if(hash(src)!==item.sourceSha256)throw Error('资产有改动，请重新导出 '+id)
  for(const level of ['near','far']){
   if(r[level]===undefined)continue
   const out=path.join(tmp,level+'.glb')
   job('export.py',{id,level,out},src)
   const sha256=hash(out)
   const details={path:rel(id,sha256),sha256,bytes:fs.statSync(out).size,range:r[level],...statistics(id,fs.readFileSync(out))}
   item[level]=details
   const dest=file(tag,details)
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   if(!fs.existsSync(dest))fs.copyFileSync(out,dest,fs.constants.COPYFILE_EXCL)
   if(hash(dest)!==sha256)throw Error('GLB 校验失败 '+id)
  }
  checkEntry(id,item)
  if(hash(src)!==item.sourceSha256)throw Error('输入文件在导出期间有修改 '+id)
 }
 for(const [id,{variant,sourceSha256}] of Object.entries(info.assets)){
  if(hash(ensure(partFile(id,variant)))!==sourceSha256)throw Error('打包期间输入有修改 '+id)
 }
 put(path.join(dir(tag),'dependencies.json'),lock)
 put(path.join(dir(tag),'edition.json'),info)
 validate(tag,true)
 console.log('新版本已保存，网页清单保持原样',local(dir(tag)))
}

function install(info,destination){
 const current=read(path.join(destination,'models/active.json'))
 checkCatalog(current)
 for(const [id,r] of choices(info)){
  for(const detail of [r.near,r.far].filter(Boolean)){
   const out=path.join(destination,detail.path)
   fs.mkdirSync(path.dirname(out),{recursive:true})
   if(!fs.existsSync(out))fs.copyFileSync(file(info.tag,detail),out,fs.constants.COPYFILE_EXCL)
   if(hash(out)!==detail.sha256)throw Error('同名 GLB 内容有变更 '+out)
  }
  current.assets[id]={anchor:r.anchor,near:r.near,...r.far?{far:r.far}:{}}
 }
 return current
}

function activate(info){
 const sha=hash(active)
 // Only the selected slots change. R2's own transaction replaces active.json,
 // including backup and verification. Existing geometry never gets overwritten.
 const next=install(info,path.join(root,'public'))
 verifyPublished(next)
 if(hash(active)!==sha)throw Error('网页清单在核对过程中发生变化，未切换')
 const key='Edition-'+unique()
 put(path.join(author,'history',key+'.json'),next)
 if(hash(active)!==sha)throw Error('有其他本地更新，未切换')
 rollback(key)
}

function stage(info,mode,target,pack){
 const out=path.resolve(target||path.join(root,'exports',info.tag+(pack?'-'+pack:'')+(mode==='offline'?'.html':'')))
 if(fs.existsSync(out))throw Error('已存在，请换用新文件名 '+out)
 if(mode==='offline'&&path.extname(out).toLowerCase()!=='.html')throw Error('请选择 .html 文件')
 const baseline=hash(active)
 const tmp=fs.mkdtempSync(path.join(ensureTemp(),'webpreview-'))
 for(const n of ['src','assets','scripts','pipeline','index.html','public','package.json','package-lock.json','vite.config.js']){
  fs.cpSync(path.join(root,n),path.join(tmp,n),{recursive:true})
 }
 for(const n of ['node_modules',...pack?['webpacks/'+label(pack)]:[]]){
  fs.mkdirSync(path.dirname(path.join(tmp,n)),{recursive:true})
  fs.symlinkSync(path.join(root,n),path.join(tmp,n),process.platform==='win32'?'junction':'dir')
 }
 const runtime=path.join(tmp,'public')
 const next=install(info,runtime)
 fs.writeFileSync(path.join(runtime,'models/active.json'),JSON.stringify(next,null,2)+'\n')
 const choice=pack?['--pack',pack]:[]
 // Both build tools resolve public files and their Vite root from process.cwd().
 const args=mode==='offline'?['scripts/portable.mjs',out,'--fresh',...choice]:['scripts/webbuild.mjs',...choice]
 const result=spawnSync(process.execPath,args,{stdio:'inherit',cwd:tmp})
 if(result.error||result.status!==0)throw result.error||Error('制作未完成')
 if(mode!=='offline'){
  fs.mkdirSync(path.dirname(out),{recursive:true})
  fs.mkdirSync(out)
  const from=path.join(tmp,pack?'dist-'+pack:'dist')
  for(const part of fs.readdirSync(from)){
   fs.cpSync(path.join(from,part),path.join(out,part),{recursive:true,force:false,errorOnExist:true})
  }
 }
 if(hash(active)!==baseline)throw Error('主工程网页清单被其他进程更改')
 console.log('预览已导出，当前工程网页清单未切换',out)
}

function main(){
 const {positionals:args,values:opt}=parseArgs({allowPositionals:true,options:{
  pack:{type:'string'},from:{type:'string'},out:{type:'string'},'check-source':{type:'boolean'}
 }})
 if(!args.length||args[0]==='help'){
  console.log('node extensions/edition.mjs make TAG [selection.json]\n  verify TAG [--check-source]\n  compose TAG BASE SCENE [--from CURRENT]\n  offline TAG [--pack hi2k] [--out exports/File.html]\n  build TAG [--pack hi2k] [--out exports/Folder]\n  activate TAG')
  return
 }
 const [mode,tag,cfg,name]=args
 label(tag)
 if(mode==='make')return make(tag,cfg)
 const info=validate(tag,opt['check-source']||mode==='compose')
 if(mode==='verify')return
 if(mode==='activate')return activate(info)
 if(mode==='compose'){
  const explicit=Object.fromEntries(choices(info).map(([key,r])=>[key,r.variant]))
  return compose(label(cfg),label(name),opt.from,explicit)
 }
 if(mode==='build'||mode==='offline')return stage(info,mode,opt.out,opt.pack)
 throw Error('未知操作 '+mode)
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}

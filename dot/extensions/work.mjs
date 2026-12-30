/**
 * Make a complete editable working set from an actual assembly. Resolve its
 * actual references, clone selected assets, change the generated world if
 * requested and retain the composition in a new file. No active web changes.
 */
import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import {root,author,active,read,put,slot,label,ensure,partFile,sceneFile,checkWorld,
        catalog,job,blender,newTarget,run} from '../pipeline/common.mjs'
import {hash} from './hash.mjs'
import {readBindings,checkedBase,preserved} from './assembly.mjs'

const rel=p=>path.relative(root,p).split(path.sep).join('/')
const fail=m=>{throw Error(m)}
function main(){
 const {positionals:args,values:v}=parseArgs({allowPositionals:true,options:{
  sync:{type:'string'},from:{type:'string'},base:{type:'string'},only:{type:'string'},'no-copy':{type:'boolean'},
  open:{type:'boolean'},help:{type:'boolean'}
 }})
 if(v.help||args.length!==1){
  console.log('node extensions/work.mjs NEW [--from Studio-Stone02] [--base R2HD] [--only su-yadi,yuhu-jihong | --no-copy] [--sync su-yadi] [--open]')
  if(!v.help)process.exitCode=1
  return
 }
 if(v.only&&v['no-copy'])fail('仅选一项 --only 或 --no-copy')
 const suggested='Art-'+new Date().toISOString().replace(/[^0-9]/g,'')
 const name=label(args[0]==='@time'?suggested:args[0])
 const original=ensure(sceneFile(v.from||'Studio-Stone02'))
 const out=sceneFile(name)
 const folder=path.join(author,'worksets',name)
 newTarget(out);newTarget(folder)
 const before=hash(original),manifest=hash(active)
 const state=readBindings(original)
 const baseName=label(v.base||state.base),base=checkedBase(baseName)
 const selected=v['no-copy']?[]:v.only?v.only.split(',').map(x=>slot(x.trim())):Object.keys(state.links)
 if(selected.some(k=>!Object.hasOwn(state.links,k)))fail('指定的部件尚未链接到总装。请先在总装中接入该资产。')
 const sync=v.sync?v.sync.split(',').map(a=>slot(a.trim())):[]
 if(new Set(selected).size!==selected.length||new Set(sync).size!==sync.length)fail('编号重复')
 if(sync.some(x=>!selected.includes(x)))fail('--sync 仅适用于要建立副本的部件')
 if(sync.length&&!fs.existsSync(path.join(root,'node_modules/three/package.json')))fail('同步网页网格前，请先安装项目依赖。')
 const config=path.join(author,'worksets',path.parse(original).name,'selection.json')
 const parent=fs.existsSync(config)?read(config):null
 if(parent)checkWorld(parent)
 const origins={},links={},sources={},variants={},targets={}
 for(const [id,info] of Object.entries(state.links)){
  const current=ensure(partFile(id,info.variant))
  origins[id]=current
  sources[id]=hash(current)
  const clone=selected.includes(id)
  variants[id]=clone?name:info.variant
  links[id]=partFile(id,variants[id])
  if(clone)newTarget(links[id])
  if(sync.includes(id))newTarget(path.join(author,'versions',id+'-'+name+'.web.json'))
 }
 fs.mkdirSync(folder)
 put(path.join(folder,'before.json'),state)
 for(const id of selected){
  if(sync.includes(id)){
   run(process.execPath,'extensions/variants/make.mjs',id,state.links[id].variant,name,'--sync')
   const audit=read(path.join(author,'versions',id+'-'+name+'.web.json'))
   if(!audit.check.independent||audit.sourceSha256!==sources[id]||audit.check.modelChanged!==false)fail('同步检查失败 '+id)
   targets[id]=audit.initialSha256
  }else{
   fs.copyFileSync(origins[id],links[id],fs.constants.COPYFILE_EXCL)
  }
  if(hash(links[id])!==(targets[id]||sources[id]))fail('副本验证失败。请保留源文件并查看输出。')
  console.log(sync.includes(id)?'已在新文件中刷新网页副本':'已独立复制',rel(links[id]))
 }
 // Deliberately bypass the default slot list. The exact saved assembly
 // controls the selection, and compose.py retains all placement transforms.
 const options={base,links,out,allow_transforms:true,explicit:Object.keys(links)}
 job('compose.py',options,original)
 job('audit.py',options,out)
 const next=readBindings(out)
 put(path.join(folder,'after.json'),next)
 preserved(state,next,baseName,variants)
 const defaults=read(path.join(root,'extensions/stone.json')).assets
 const currentWeb=read(active).assets
 const selection={schema:catalog.schema,world:catalog.world,assets:{}}
 const files={}
 for(const key of Object.keys(state.links)){
  if(hash(origins[key])!==sources[key]||hash(links[key])!==(targets[key]||sources[key]))fail('制作期间精修件发生变化，请核对 '+key)
  const prior=parent?.assets?.[key],target=prior||defaults[key],published=currentWeb[key]
  const near=target?.near||published?.near.range||Math.max(catalog.slots[key].radius*3.5,135)
  const far=target?target.far:published?.far?.range
  selection.assets[key]={variant:variants[key],near,...far?{far}:{}}
  files[key]={source:rel(origins[key]),target:rel(links[key]),sha256:targets[key]||sources[key],sourceSha256:sources[key],copy:selected.includes(key),sync:sync.includes(key)}
 }
 if(hash(original)!==before||hash(active)!==manifest)fail('制作期间源总装或网页选择发生了变化，请核对')
 put(path.join(folder,'work.json'),{schema:1,utc:new Date().toISOString(),files,from:rel(original),to:rel(out),
        sourceSha256:before,initialSha256:hash(out),base:baseName,webManifestSha256:manifest})
 put(path.join(folder,'selection.json'),selection)
 console.log('PASS 已建立新总装',rel(out),'独立副本',selected.length,'保留镜头标记',state.cutMarkers)
 console.log('下一步可在副本中精修。网页导出选项',rel(path.join(folder,'selection.json')))
 if(v.open){
  const child=spawn(blender,['--disable-autoexec',out],{stdio:'ignore',detached:true})
  child.unref()
 }
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}

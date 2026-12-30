/** Local collection layers and saved assembly transforms.
 * Leave the R2 runtime, anchor table, artist files and current web choice alone.
 * Every web build takes place in a temporary checkout with a derived contract.
 */
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {parseArgs,isDeepStrictEqual} from 'node:util'
import {spawnSync} from 'node:child_process'
import {author,root,ensureTemp,ensure,active,read,put,catalog,checkWorld,label,sceneFile,
        partFile,slot,job,newTarget,run,env} from '../pipeline/common.mjs'
import {hash} from '../extensions/hash.mjs'
import {readBindings,checkedBase} from '../extensions/assembly.mjs'
import {placed} from './placements.mjs'

const folder=tag=>path.join(author,'field',label(tag))
const rel=p=>path.relative(root,p).split(path.sep).join('/')
// Own only private staging folders created in this process. Never follow
// the node_modules or webpacks links when releasing temporary resources.
const scratch=new Map()
function temp(k){
 const p=fs.mkdtempSync(path.join(ensureTemp(),'field-'+k+'-'))
 scratch.set(p,[])
 return p
}
function dispose(){
 if(process.env.XH_KEEP_STAGE==='1')return
 for(const [p,links] of scratch){
  try{
   if(!fs.lstatSync(p).isDirectory()||fs.realpathSync(p)!==path.join(fs.realpathSync(ensureTemp()),path.basename(p)))throw Error('暂存目录不一致')
   for(const item of links){
    if(!fs.lstatSync(item).isSymbolicLink())throw Error('目录链接有变')
    fs.unlinkSync(item)
   }
   fs.rmSync(p,{recursive:true})
  }catch(e){console.warn('已保留临时目录',p,e.message)}
 }
}
const node=(...args)=>run(process.execPath,...args)
const die=message=>{throw Error(message)}
const sphere=k=>{
 label(k)
 if(!/^field-[a-z0-9][a-z0-9-]{0,42}$/.test(k)||Object.hasOwn(catalog.slots,k))die('布景编号不对 '+k)
 return k
}
const fileName=(id,digest)=>{
 if(!/^[a-f0-9]{64}$/.test(digest))die('校验码不对')
 return 'models/'+label(id)+'/'+digest+'.glb'
}
function source(key){
 const real=path.resolve(root,key)
 if(rel(real)!==key||key.startsWith('../')||path.isAbsolute(key))die('请使用工程内的相对路径')
 return ensure(real)
}
function sourceLock(names){
 return Object.fromEntries([...new Set(names)].sort().map(k=>[k,hash(source(k))]))
}
function verifyLock(lock){
 const changed=[]
 for(const [k,v] of Object.entries(lock))if(hash(source(k))!==v)changed.push(k)
 if(changed.length)die('已修改的源文件保留原状。重新导出请更换新名称。\n'+changed.join('\n'))
}
function config(cols){
 const contract=structuredClone(catalog)
 for(const [key,info] of Object.entries(cols)){
  sphere(key)
  if(key!==info.id||!(info.radius>=.1&&info.radius<=500&&info.far>info.near&&info.far<=15000&&info.near>=info.radius)||
    !Array.isArray(info.anchor)||info.anchor.length!==3||!info.anchor.every(Number.isFinite))die('检查布景信息 '+key)
  if(info.place){
   if(info.place.id!==key||[info.place.title,info.place.detail].some(q=>!q||/[<>&"\\\x00-\x1f]/.test(q)))die('检查景点显示内容 '+key)
  }
  contract.slots[key]={additive:true,layer:'field',anchor:info.anchor,label:info.label,
   radius:info.radius,parts:['Field · '+key],...info.place?{place:info.place}:{}}
 }
 return contract
}
async function sandbox(cols,build=false,pack=null){
 const dir=temp(build?'preview':'contract')
 for(const part of ['src','assets','scripts','pipeline','package.json','package-lock.json',
       ...build?['public','index.html']:[]])
  fs.cpSync(path.join(root,part),path.join(dir,part),{recursive:true})
 if(build)fs.cpSync(path.join(root,'field/dot-yuhu'),path.join(dir,'field/dot-yuhu'),{recursive:true})
 if(build)fs.cpSync(path.join(root,'field/dot02-yuhu'),path.join(dir,'field/dot02-yuhu'),{recursive:true})
 if(build)fs.cpSync(path.join(root,'field/dot03-heritage'),path.join(dir,'field/dot03-heritage'),{recursive:true})
 if(build)fs.cpSync(path.join(root,'field/dot05-buildings'),path.join(dir,'field/dot05-buildings'),{recursive:true})
 if(build)fs.cpSync(path.join(root,'field/dot05-bridge'),path.join(dir,'field/dot05-bridge'),{recursive:true})
 for(const folder of ['node_modules',...pack?['webpacks/'+label(pack)]:[]]){
  fs.mkdirSync(path.dirname(path.join(dir,folder)),{recursive:true})
  const source=path.join(root,folder)
  if(!fs.existsSync(source))die('找不到依赖或网页材质包 '+folder)
  fs.symlinkSync(source,path.join(dir,folder),process.platform==='win32'?'junction':'dir')
  scratch.get(dir).push(path.join(dir,folder))
 }
 fs.writeFileSync(path.join(dir,'assets/slots.json'),JSON.stringify(config(cols),null,2)+'\n')
 for(const n of ['places','slots','gardens','ui']){
  const js=path.join(dir,'src',n+'.js')
  fs.renameSync(js,path.join(dir,'src',n+'-r2.js'))
  fs.copyFileSync(path.join(root,'field',n+'.js'),js,fs.constants.COPYFILE_EXCL)
 }
 fs.copyFileSync(path.join(root,'field/reader.js'),path.join(dir,'src/reader.js'),fs.constants.COPYFILE_EXCL)
 fs.appendFileSync(path.join(dir,'src/style.css'),'\n'+fs.readFileSync(path.join(root,'field/reader.css'),'utf8'))
 if(build){
  fs.copyFileSync(path.join(root,'vite.config.js'),path.join(dir,'vite.r2.js'),fs.constants.COPYFILE_EXCL)
  fs.writeFileSync(path.join(dir,'vite.config.js'),"import core from './vite.r2.js'\nexport default {...core,base:'./'}\n",{flag:'wx'})
 }
 const load=name=>import(pathToFileURL(path.join(dir,name)).href)
 const published=await load('pipeline/publish.mjs')
 const common=await load('pipeline/common.mjs')
 const check=await load('src/model-format.js')
 return {dir,...published,common,check}
}

function originalWeb(state,sceneName,option,work){
 const ids=Object.keys(state.links)
 if(!ids.length)return null
 const use=option
 if(!use){
  const known=path.join(author,'worksets',sceneName,'selection.json')
  const priors=fs.existsSync(known)?read(known).assets:{}
  const defaults=read(path.join(root,'extensions/stone.json')).assets
  const selection={schema:catalog.schema,world:catalog.world,assets:{}}
  for(const id of ids){
   const record=priors[id]||defaults[id]
   const near=record?.near||Math.max(135,catalog.slots[id].radius*3.5)
   selection.assets[id]={variant:state.links[id].variant,near,...record?.far?{far:record.far}:{}}
  }
  const p=path.join(work,'selection.json')
  put(p,selection)
  return {fresh:true,selection}
 }
 label(use)
 node('extensions/edition.mjs','verify',use,'--check-source')
 const src=path.join(author,'websets',use)
 const doc=read(path.join(src,'edition.json'))
 if(!isDeepStrictEqual(ids.sort(),Object.keys(doc.assets).sort()))die('选用的网页快照部件不同，请省略 --edition，按实际链接重建。')
 for(const id of ids){
  const variant=state.links[id].variant
  if(doc.assets[id].variant!==variant||hash(partFile(id,variant))!==doc.assets[id].sourceSha256)
   die('选用的网页快照与总装版本不同，请省略 --edition，按实际链接重建。'+id)
 }
 return {src,doc}
}
function makeRow(kit,input,id,policy,load){
 const info={anchor:kit.common.catalog.slots[id].anchor}
 for(const kind of ['near','far']){
  if(policy[kind]==null)continue
  const bytes=load(kind)
  const sha256=createHash('sha256').update(bytes).digest('hex')
  const result={path:fileName(id,sha256),range:policy[kind],bytes:bytes.length,sha256,...kit.statistics(id,bytes)}
  const dest=path.join(input,result.path)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  if(!fs.existsSync(dest))fs.writeFileSync(dest,bytes,{flag:'wx'})
  if(hash(dest)!==sha256)die('写入时校验失败 '+dest)
  info[kind]=result
 }
 kit.check.checkEntry(id,info)
 return info
}
function verifyItems(kit,dir,data){
 checkWorld(data)
 if(!isDeepStrictEqual(Object.keys(data.assets).sort(),Object.keys({...data.parts,...data.links}).sort()))die('布景文件不完整')
 for(const [id,row] of Object.entries(data.assets)){
  kit.check.checkEntry(id,row)
  for(const item of [row.near,row.far].filter(Boolean)){
   const source=ensure(path.join(dir,fileName(id,item.sha256)))
   if(hash(source)!==item.sha256||fs.statSync(source).size!==item.bytes)die('校验未通过 '+source)
   const stat=kit.statistics(id,fs.readFileSync(source))
   if(stat.triangles!==item.triangles||stat.extent!==item.extent||!isDeepStrictEqual(stat.navigation,item.navigation))
    die('形体、范围或通行数据不一致 '+source)
  }
 }
 console.log('PASS 布景',data.tag,'· 原部件',Object.keys(data.links).length,'· 新布景',Object.keys(data.parts).length)
}
async function snapshot(name,sceneName,existing){
 const dir=folder(name)
 newTarget(dir)
 const input=temp('input')
 const scene=ensure(sceneFile(sceneName))
 const original=hash(scene)
 const state=readBindings(scene)
 checkedBase(state.base)
 const web=originalWeb(state,sceneName,existing,input)
 job('../field/extract.py',{dir:input},scene)
 const q=read(path.join(input,'input.json'))
 checkWorld(q)
 if(q.base!==state.base||hash(scene)!==original)die('总装有更改，请重试。')
 if(!web&&!Object.keys(q.parts).length)die('没有可导出的部件或布景')
 const kit=await sandbox(q.parts)
 const sources=sourceLock([rel(scene),...q.dependencies])
 const data={schema:q.schema,world:q.world,tag:name,scene:sceneName,sourceFrame:q.sourceFrame,
  sourceBlender:q.blender,sourceSet:web?.doc?.tag||null,base:q.base,parts:q.parts,
  links:state.links,files:sources,untracked:q.manual,assets:{}}
 if(q.manual.length)console.warn('以下外部依赖请另行归档',q.manual)
 fs.mkdirSync(dir,{recursive:false})
 if(web)for(const [id,pose] of Object.entries(state.links)){
  slot(id)
  if(web.fresh){
   const entry=web.selection.assets[id],name=ensure(partFile(id,entry.variant))
   data.assets[id]=makeRow(kit,dir,id,entry,level=>{
    const out=path.join(input,id+'-'+level+'.glb')
    job('../field/export_local.py',{id,level,out},name)
    return placed(fs.readFileSync(ensure(out)),id,pose.matrix)
   })
   continue
  }
  const row=web.doc.assets[id]
  const policy={near:row.near.range,far:row.far?.range}
  data.assets[id]=makeRow(kit,dir,id,policy,kind=>{
   const file=path.join(web.src,fileName(id,row[kind].sha256))
   if(hash(file)!==row[kind].sha256)die('部件在预览过程中有改动，保留原状。')
   return placed(fs.readFileSync(file),id,pose.matrix)
  })
 }
 for(const [key,info] of Object.entries(q.parts)){
  data.assets[key]=makeRow(kit,dir,key,info,level=>{
   const out=path.join(input,key+'-'+level+'.glb')
   return fs.readFileSync(ensure(out))
  })
 }
 if(original!==hash(scene))die('总装在导出期间有编辑。请换名重试。')
 verifyLock(sources)
 verifyItems(kit,dir,data)
 put(path.join(dir,'field.json'),data)
 console.log('快照已保存',rel(dir))
}
async function build(mode,tag,opt){
 const dir=folder(tag),doc=read(ensure(path.join(dir,'field.json')))
 if(doc.tag!==tag)die('快照编号不同')
 const activeBuild=mode!=='verify'
 if(opt['check-source']){
  verifyLock(doc.files)
  console.log('PASS 相对路径源文件',Object.keys(doc.files).length)
  if(doc.untracked.length)console.warn('需手动检查的外部文件',doc.untracked)
 }
 const kit=await sandbox(doc.parts,activeBuild,opt.pack)
 verifyItems(kit,dir,doc)
 if(!activeBuild)return
 const offline=mode==='offline'
 const target=path.resolve(opt.out||path.join(root,'exports',tag+(offline?'.html':'')))
 newTarget(target)
 if(offline&&!target.toLowerCase().endsWith('.html'))die('请选择独立的 .html 输出')
 for(const [id,row] of Object.entries(doc.assets)){
  for(const item of [row.near,row.far].filter(Boolean)){
   const p=fileName(id,item.sha256)
   const out=path.join(kit.dir,'public',p)
   fs.mkdirSync(path.dirname(out),{recursive:true})
   if(!fs.existsSync(out))fs.copyFileSync(path.join(dir,p),out,fs.constants.COPYFILE_EXCL)
   if(hash(out)!==item.sha256)die('文件选择冲突 '+id)
  }
 }
 // An assembly snapshot is the full selection. Do not mix in the R2 choices.
 const current={schema:doc.schema,world:doc.world,assets:doc.assets}
 kit.verifyPublished(current)
 fs.writeFileSync(kit.common.active,JSON.stringify(current,null,2)+'\n')
 const args=offline?['scripts/portable.mjs',target,'--fresh']:['scripts/webbuild.mjs']
 if(opt.pack)args.push('--pack',opt.pack)
 const result=spawnSync(process.execPath,args,{cwd:kit.dir,env,stdio:'inherit'})
 if(result.error||result.status)throw result.error||Error('网页构建未完成')
 if(!offline){
  const from=path.join(kit.dir,opt.pack?'dist-'+opt.pack:'dist')
  fs.mkdirSync(path.dirname(target),{recursive:true})
  fs.mkdirSync(target)
  for(const f of fs.readdirSync(from)){
   fs.cpSync(path.join(from,f),path.join(target,f),{recursive:true,force:false,errorOnExist:true})
  }
 }
 console.log('预览已导出，工程默认选择未更改',target)
}

function help(){
 console.log('node field/cli.mjs demo NEW --from Studio-Stone02\n  make TAG --scene SCENE [--edition Stone02]\n  verify TAG [--check-source]\n  build TAG [--out exports/Folder] [--pack hi2k]\n  offline TAG [--out exports/File.html] [--pack hi2k]')
}
async function main(){
 const {positionals:[mode,name],values:v}=parseArgs({allowPositionals:true,options:{
  scene:{type:'string'},edition:{type:'string'},pack:{type:'string'},out:{type:'string'},
  from:{type:'string'},'check-source':{type:'boolean'},help:{type:'boolean'}}})
 if(v.help||!mode){help();return}
 const tag=label(name)
 const previous=hash(active)
 if(mode==='make'){
  fs.mkdirSync(path.join(author,'field'),{recursive:true})
  await snapshot(tag,label(v.scene),v.edition)
 }else if(mode==='demo'){
  const parent=ensure(sceneFile(v.from||'Studio-Stone02'))
  const before=hash(parent),dest=sceneFile(tag)
  newTarget(dest)
  job('../field/kit/demo.py',{out:dest},parent)
  const state=readBindings(dest)
  if(hash(parent)!==before)die('源总装被更改。')
  console.log('PASS 新示例总装',dest,state.base)
 }else if(['verify','build','offline'].includes(mode))await build(mode,tag,v)
 else die('未知命令 '+mode)
 if(previous!==hash(active))die('其他进程在编辑网页选择，请核对。')
}
main().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(dispose)

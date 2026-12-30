import path from 'node:path'
import fs from 'node:fs'
import {parseArgs} from 'node:util'
import {spawnSync} from 'node:child_process'
import {root,assetLinks,version,blender,generated,read,catalog,checkWorld,job,partFile,sceneFile,ensure,hash,slot,newTarget} from './common.mjs'
import {base,extract,compose} from './compose.mjs'
import {galleryStudy} from './gallery.mjs'
import {bake} from './cache.mjs'
import {generate} from './generate.mjs'
import {render} from './render.mjs'
import {publish,verifyPublished,rollback,unpublish} from './publish.mjs'

const help=`杭州西湖　制作工具　·　npm run studio -- 命令
  doctor                                        查看工具和素材状态
  list                                          查看底模、部件编号与锚点
  bake <缓存名>                                 独立保存几何、贴图及来源清单
  build <新底模版本> [portable|studio] [--cache 缓存名] [--mesh editable|triangles]
  extract <版本> <部件编号> [资产名]               从底模拆出独立精修件，默认 main
  compose <版本> <新总装名> [--from 旧总装名] [--use 编号=资产名]
  verify [版本] [--scene 总装名]                  校验底模、总装或网页清单
  inspect <编号> [资产名]                        检查精修文件
  export <编号> [资产名] [--far] [--near 米] [--distance 米]
  register <编号> <近景.glb> [--far 远景.glb] [--near 米] [--distance 米]
  unpublish <编号>                               网页恢复程序生成的部件
  restore <备份号>                               恢复一份网页清单
  render <总装名> [--base] [--camera 2] [--name 新镜头名] [--size 3840x2160]
      [--samples 128] [--device AUTO|OPTIX|CPU] [--format png|exr|both]
      [--threads 0] [--no-denoise] [--exposure 0.48] [--sync]
      [--textures slab,wood] [--sky day|afternoon|sunset|night] [--high-sky] [--forest full]
  gallery <起始资产名> <新资产名>                  创建霁虹桥瓦作与木作示例
  example <起始资产名> <新资产名>                  创建御碑亭精修示例，不修改起始文件
工作目录与许可详见 README.md 和 docs。文件名不含 .blend。`
const string={type:'string'},bool={type:'boolean'}
function args(opts,min,max=min){
 const {values,positionals}=parseArgs({args:process.argv.slice(3),strict:true,allowPositionals:true,options:opts})
 if(positionals.length<min||positionals.length>max)throw Error('请检查参数。npm run studio -- help')
 return [...Array.from({length:max},(_,i)=>positionals[i]),values]
}
function status(){
 console.log('West Lake',process.platform,process.arch,'Node',process.version)
 try{console.log('Blender',version(),blender)}catch{console.log('未检测到 Blender。打开网页版无需安装，精修请使用 4.5 LTS。')}
 for(const [cmd,opts] of [['nvidia-smi',['--query-gpu=name,memory.total,driver_version','--format=csv,noheader']],['python',['--version']],['ffmpeg',['-version']]]){
  const r=spawnSync(cmd,opts,{encoding:'utf8',timeout:12000,windowsHide:true})
  console.log(cmd,r.status===0?r.stdout.split(/\r?\n/)[0]:'当前不可用或未加入 PATH')
 }
 for(const x of ['geo','sentinel','art','studio','ultra']){
  const p=path.join(root,'masters',x)
  console.log(x,fs.existsSync(p)?fs.readdirSync(p).length+' files':'尚未解压')
 }
 const web=verifyPublished().assets
 console.log('网页模型',Object.keys(web).length,'个已通过文件完整性检查')
}
function run(){
 const cmd=process.argv[2]||'help'
 if(cmd==='help'||cmd==='--help')return console.log(help)
 if(cmd==='doctor')return status()
 if(cmd==='list'){
  console.log('底模',fs.existsSync(generated)?fs.readdirSync(generated).join(' / '):'空')
  for(const [id,x] of Object.entries(catalog.slots))console.log(id.padEnd(16),x.label,x.anchor.join(', '))
  return
 }
 if(cmd==='bake')return bake(args({},1)[0])
 if(cmd==='build'){
  const [tag,profile,opts]=args({cache:string,mesh:string},0,2)
  return generate(tag,profile,opts)
 }
 if(cmd==='extract'){
  const [tag,id,variant]=args({},2,3)
  return extract(tag,id,variant)
 }
 if(cmd==='compose'){
  const [tag,name,options]=args({from:string,use:{...string,multiple:true}},2)
  const extra={}
  for(const value of options.use||[]){
   const fields=value.split('=')
   if(fields.length!==2||!fields[1])throw Error('例如 --use su-stele=main')
   extra[slot(fields[0])]=fields[1]
  }
  return compose(tag,name,options.from,extra)
 }
 if(cmd==='inspect'){
  const [id,variant]=args({},1,2)
  return job('audit.py',{id},partFile(id,variant))
 }
 if(cmd==='verify'){
  const [tag,options]=args({scene:string},0,1)
  const target=tag?base(tag):undefined
  const live=verifyPublished()
  console.log('Verified web',Object.keys(live.assets))
  if(options.scene){
   if(!tag)throw Error('校验总装时需指定底模版本')
   const conf=read(assetLinks)
   checkWorld(conf)
   const links={}
   if(!conf.assets)throw Error('links.json 缺少 assets')
   for(const [id,variant] of Object.entries(conf.assets))links[slot(id)]=ensure(partFile(id,variant))
   job('audit.py',{base:target,links,allow_transforms:true,allow_variants:true},sceneFile(options.scene))
  }
  if(target)console.log('Verified',target)
  return
 }
 if(cmd==='export'||cmd==='register'){
  const external=cmd==='register'
  const [id,v,o]=args({far:external?string:bool,near:string,distance:string},external?2:1,2)
  if(external)o.imported=path.resolve(v)
  return publish(id,external?undefined:v,o)
 }
 if(cmd==='unpublish')return unpublish(args({},1)[0])
 if(cmd==='restore')return rollback(args({},1)[0])
 if(cmd==='render'){
  const [name,options]=args({device:string,forest:string,'high-sky':bool,base:bool,camera:string,name:string,format:string,threads:string,sky:string,textures:string,'no-denoise':bool,exposure:string,samples:string,size:string,sync:bool},1)
  return render(name,options)
 }
 if(cmd==='gallery'){const [starter,name]=args({},2);return galleryStudy(starter,name)}
 if(cmd==='example'){
  const [starter,variant]=args({},2)
  const id='su-stele',src=ensure(partFile(id,starter)),out=partFile(id,variant)
  newTarget(out)
  const before=hash(src)
  job('example.py',{out,id,variant},src)
  if(hash(src)!==before)throw Error('输入文件在制作示例时发生变化')
  return job('audit.py',{id},out)
 }
 throw Error('未知命令 '+cmd+'。npm run studio -- help')
}
try{run()}catch(e){console.error(e.message);process.exitCode=1}

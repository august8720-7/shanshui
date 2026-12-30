/** Local authoring CLI. Only the generated outputs named by a command are written.
 * No background daemon. Source meshes, previous releases and master images are read-only inputs.
 */
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
export const root=fileURLToPath(new URL('../',import.meta.url))
export const author=path.join(root,'authoring')
export const generated=path.join(author,'base')
export const work=path.join(author,'scenes')
export const parts=path.join(author,'assets')
export const publicModels=path.join(root,'public','models')
export const tempRoot=path.join(root,'.build')
export const assetLinks=path.join(author,'links.json')
export const active=path.join(publicModels,'active.json')
export const catalog=read(path.join(root,'assets','slots.json'))
export const stamp=()=>new Date().toISOString().replace(/[^0-9]/g,'')
export function read(file){return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))}
export function put(file,data){
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n',{encoding:'utf8',flag:'wx'})
}
export function label(value,what='名称'){
 if(typeof value!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(value)||/^(con|prn|nul|aux|com[0-9]|lpt[0-9])$/i.test(value))throw Error(what+' 仅使用英文字母、数字、短横线和下划线')
 return value
}
export function slot(value){
 label(value,'部件编号')
 if(!Object.hasOwn(catalog.slots,value))throw Error('未知部件 '+value)
 return value
}
export const baseFile=tag=>path.join(generated,label(tag,'底模版本'),'World.blend')
export const sceneFile=name=>path.join(work,label(name,'总装文件名')+'.blend')
export const partFile=(id,variant='main')=>path.join(parts,slot(id),label(variant,'资产版本')+'.blend')
export function newTarget(p){
 if(fs.existsSync(p))throw Error('保留已有文件，请使用新的版本名 '+p)
 fs.mkdirSync(path.dirname(p),{recursive:true})
}
export function ensure(p){
 if(!fs.statSync(p,{throwIfNoEntry:false})?.isFile())throw Error('找不到 '+p)
 return p
}
export function hash(file){return createHash('sha256').update(fs.readFileSync(file)).digest('hex')}
export function folderDigest(paths){
 const dig=createHash('sha256')
 for(const p of paths){
  const folder=path.join(root,p),dir=fs.statSync(folder).isDirectory()
  const files=dir?fs.readdirSync(folder,{recursive:true}).filter(f=>!f.includes('__pycache__')&&fs.statSync(path.join(folder,f)).isFile()).sort():['']
  for(const file of files){
   const f=dir?path.join(folder,file):folder
   dig.update(path.relative(root,f).split(path.sep).join('/')).update(hash(f))
  }
 }
 return dig.digest('hex')
}
function findBlender(){
 if(process.env.BLENDER)return process.env.BLENDER
 if(process.platform==='win32'){
  const base=path.join(process.env.ProgramFiles||'C:/Program Files','Blender Foundation')
  if(fs.existsSync(base))for(const d of fs.readdirSync(base).sort((a,b)=>Number(b.includes('4.5'))-Number(a.includes('4.5'))||b.localeCompare(a,'en',{numeric:true}))){
   const p=path.join(base,d,'blender.exe')
   if(fs.existsSync(p))return p
  }
 }
 if(process.platform==='darwin'&&fs.existsSync('/Applications/Blender.app/Contents/MacOS/Blender'))return '/Applications/Blender.app/Contents/MacOS/Blender'
 return 'blender'
}
export const blender=findBlender()
export const env={...process.env,OPENBLAS_NUM_THREADS:'1',OMP_NUM_THREADS:process.env.OMP_NUM_THREADS||'4',PYTHONUTF8:'1'}
export function run(cmd,...args){
 const result=spawnSync(cmd,args,{cwd:root,stdio:'inherit',env})
 if(result.error)throw result.error
 if(result.status!==0)throw Error(cmd+' 退出码 '+result.status)
}
export function version(){
 const r=spawnSync(blender,['--version'],{encoding:'utf8',env})
 if(r.status!==0)throw Error('请安装 Blender，或设置 BLENDER 环境变量为可执行文件完整路径。')
 return r.stdout.split(/\r?\n/)[0]
}
export function job(script,args,scene){
 const tmp=fs.mkdtempSync(path.join(ensureTemp(),'job-'))
 const file=path.join(tmp,'job.json')
 put(file,{root,...args})
 run(blender,'-b','--factory-startup','--disable-autoexec',...(scene?[ensure(scene)]:[]),'--python-exit-code','1','-P',path.join(root,'pipeline',script),'--',file)
 return tmp
}
export function ensureTemp(){
 fs.mkdirSync(tempRoot,{recursive:true})
 return tempRoot
}
export function checkWorld(info){
 if(info.schema!==catalog.schema||info.world!==catalog.world)throw Error('坐标版本不兼容，请先执行迁移')
}

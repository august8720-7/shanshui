/** Byte-for-byte intake of future photo, scan or survey packages.
 * Supports single files and folders. Never edits, downsamples, renames or
 * removes an original. The project contains no absolute source machine paths.
 */
import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import {root,label,catalog,read,put} from '../pipeline/common.mjs'
import {hash} from '../extensions/hash.mjs'

const fail=m=>{throw Error(m)}
const originalPath=base=>path.join(base,'user-art','originals')
const directory=(base,tag)=>path.join(originalPath(base),label(tag))
const slashes=s=>s.split(path.sep).join('/')
const unsafe=(s)=>!s||s==='.'||s==='..'||/[<>:"\\|?*\x00-\x1f/]|[. ]$/.test(s)||
    /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i.test(s)
const code=s=>s.toLowerCase().normalize('NFC')
const customId=s=>/^field-[a-z0-9][a-z0-9-]{0,42}$/.test(s)
const nested=(p,q)=>{
 const rel=path.relative(p,q)
 return rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel))
}
function walk(source){
 const entries=[]
 const used=new Set()
 function step(file,rel){
  const st=fs.lstatSync(file)
  const pos=slashes(rel)
  if(st.isSymbolicLink())fail('请使用真实文件，保留此链接原样 '+pos)
  if(pos){
   if(used.has(code(pos))||pos.split('/').some(unsafe))fail('路径不便迁移到 Windows '+pos)
   used.add(code(pos))
  }
  if(st.isFile()){
   entries.push({file,key:pos,bytes:st.size,stamp:st.mtimeMs})
   return
  }
  if(!st.isDirectory())fail('请输入普通文件或文件夹 '+pos)
  for(const child of fs.readdirSync(file).sort())step(path.join(file,child),path.join(rel,child))
 }
 step(source,fs.lstatSync(source).isDirectory()?'':path.basename(source))
 if(!entries.length)fail('没有找到原始文件')
 return entries
}
function realFolder(p){
 const st=fs.lstatSync(p,{throwIfNoEntry:false})
 if(st&&(!st.isDirectory()||st.isSymbolicLink()))fail('素材目录须为工程内的实际文件夹 '+p)
}
function home(base){
 for(const p of [path.join(base,'user-art'),originalPath(base)])realFolder(p)
}
export function verify(base,name,quiet=false){
 home(base)
 const dir=directory(base,name)
 realFolder(dir)
 const data=read(path.join(dir,'inventory.json'))
 if(data.format!==1||data.batch!==name||data.world!==catalog.world||!Array.isArray(data.items)||!data.items.length)fail('清单不兼容')
 const actual=walk(path.join(dir,'source'))
 if(actual.length!==data.items.length)fail('源文件数有变动。文件保持原样，请检查 '+name)
 const table=new Map(data.items.map(q=>[q.key,q]))
 let total=0
 for(const row of actual){
  const match=table.get(row.key)
  if(!match||match.bytes!==row.bytes||match.sha256!==hash(row.file))fail('资料校验有差异 '+row.key)
  total+=row.bytes
 }
 if(data.bytes!==total)fail('清单容量不符')
 if(!quiet)console.log('PASS 原始资料',name,actual.length,'项',total,'字节')
 return data
}
export function capture(base,name,input,options={}){
 home(base)
 const dir=directory(base,name)
 const source=path.resolve(input)
 const asset=label(options.asset||'lake')
 if(!(asset==='lake'||Object.hasOwn(catalog.slots,asset)||customId(asset)))fail('请指定 lake、已有部件或 field- 布景标识')
 if(fs.existsSync(dir))fail('保留已有批次。请换用新编号 '+name)
 if(fs.lstatSync(source).isSymbolicLink())fail('请指向原始资料文件夹')
 const absolute=fs.realpathSync(source)
 const originals=originalPath(fs.realpathSync(base))
 if(nested(absolute,originals)||nested(originals,absolute))fail('源资料和归档目录不能互相包含')
 const rows=walk(source)
 const total=rows.reduce((s,r)=>s+r.bytes,0)
 console.log('输入',rows.length,'个文件',total,'字节')
 if(options.plan){
  for(const q of rows)console.log(q.key,q.bytes)
  return
 }
 fs.mkdirSync(path.dirname(dir),{recursive:true})
 if(fs.readdirSync(path.dirname(dir)).some(n=>code(n)===code(name)))fail('与已有批次同名 '+name)
 fs.mkdirSync(dir)
 const entries=[]
 const files=path.join(dir,'source')
 for(const item of rows){
  const out=path.join(files,item.key)
  fs.mkdirSync(path.dirname(out),{recursive:true})
  fs.copyFileSync(item.file,out,fs.constants.COPYFILE_EXCL)
  const sha256=hash(item.file)
  const st=fs.statSync(item.file)
  if(st.size!==item.bytes||st.mtimeMs!==item.stamp||fs.statSync(out).size!==item.bytes||
     hash(out)!==sha256)fail('复制时发生变化，请检查该批次 '+item.key)
  entries.push({key:item.key,sha256,bytes:item.bytes,originalModifiedUTC:new Date(st.mtimeMs).toISOString()})
 }
 for(const q of rows){
  const st=fs.statSync(q.file)
  if(st.size!==q.bytes||st.mtimeMs!==q.stamp)fail('原始文件在归档期间被编辑 '+q.key)
 }
 if(walk(source).length!==rows.length)fail('源文件夹有变动。保留此批次供检查。')
 const data={format:1,batch:name,recordedUTC:new Date().toISOString(),asset,world:catalog.world,
  note:options.note||'',rights:options.rights||'',reference:options.reference||'',bytes:total,items:entries}
 put(path.join(dir,'inventory.json'),data)
 console.log('已原样复制并逐文件核对，授权和来源记录在',path.join(dir,'inventory.json'))
 return data
}
function main(){
 const {positionals:[cmd,name,input],values:v}=parseArgs({allowPositionals:true,options:{
  asset:{type:'string'},note:{type:'string'},rights:{type:'string'},reference:{type:'string'},
  plan:{type:'boolean'},help:{type:'boolean'}
 }})
 if(v.help||!cmd){
  console.log('node field/library.mjs add BATCH PATH [--asset ID] [--reference NOTE] [--rights NOTE] [--note NOTE] [--plan]\n  check [BATCH]\n  list')
  return
 }
 if(cmd==='add'&&name&&input)return capture(root,name,input,v)
 if(cmd==='check'&&name)return verify(root,label(name))
 if(!['check','list'].includes(cmd))fail('请核对参数。运行 node field/library.mjs --help 查看命令。')
 home(root)
 const folder=originalPath(root)
 const batches=fs.existsSync(folder)?fs.readdirSync(folder).sort():[]
 if(!batches.length)console.log('尚无后续导入的原始资料')
 for(const n of batches){
  if(cmd==='check'){verify(root,n);continue}
  const file=path.join(directory(root,n),'inventory.json')
  if(!fs.existsSync(file)){console.log(n,'未完成，请保留并检查');continue}
  const q=read(file)
  console.log(n,q.asset,q.items.length,'项',q.bytes,'字节',q.note)
 }
}
if(fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
 try{main()}catch(e){console.error(e.message);process.exitCode=1}
}

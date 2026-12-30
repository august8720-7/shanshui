// Use the upstream, unmodified tarballs in the optional win-cache. No postinstall
// scripts or global writes. No registry connection, no modification of either lock.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import path from 'node:path'
import fs from 'node:fs'
const root=fileURLToPath(new URL('../',import.meta.url))
const check=process.argv.includes('--check')
if(!check&&(process.platform!=='win32'||process.arch!=='x64'))throw Error('此缓存适用于 Windows x64。可用 --check 检查归档内容。')
if(!process.env.npm_execpath)throw Error('请通过 npm.cmd run deps:local 调用')
const modules=path.join(root,'node_modules')
if(!check&&fs.existsSync(modules))throw Error('本工程已有 node_modules，保留现有目录。请在干净副本中安装。')
const source=path.join(root,'package-lock.json')
const lock=JSON.parse(fs.readFileSync(source,'utf8'))
const expected=new Map()
const tmp=path.join(root,'.build')
fs.mkdirSync(tmp,{recursive:true})
const scratch=fs.mkdtempSync(path.join(tmp,'win-deps-'))
console.log('Windows x64',scratch)
for(const [key,item] of Object.entries(lock.packages)){
 if(!key||item.os&&!item.os.includes('win32')||item.cpu&&!item.cpu.includes('x64'))continue
 const hex=Buffer.from(item.integrity.split('-')[1],'base64').toString('hex')
 const file=path.join(root,'win-cache','npm',hex.slice(0,20)+'-'+path.basename(item.resolved))
 if(!fs.existsSync(file))throw Error('请将构建依赖包解压到同一 WestLake 目录。缺少 '+file)
 if(createHash('sha512').update(fs.readFileSync(file)).digest('hex')!==hex)throw Error('归档校验失败 '+key)
 item.resolved='file:'+path.relative(scratch,file).split(path.sep).join('/')
 expected.set(key,item.version)
}
fs.copyFileSync(path.join(root,'package.json'),path.join(scratch,'package.json'))
fs.writeFileSync(path.join(scratch,'package-lock.json'),JSON.stringify(lock))
const run=spawnSync(process.execPath,[process.env.npm_execpath,'ci','--no-audit','--no-fund',
 '--ignore-scripts','--offline','--os=win32','--cpu=x64','--include=dev','--include=optional',
 '--cache',path.join(scratch,'empty-cache')],{cwd:scratch,stdio:'inherit'})
if(run.error||run.status!==0)throw run.error||Error('npm ci 失败，原项目未变动。')
let installed=0
// These three optional WASM-only dependencies are also locked for the Windows
// fallback, but npm omits them on a native x64 install. All six native entries
// are required, including the two distinct esbuild versions.
const wasmFallback=new Set(['node_modules/@emnapi/runtime','node_modules/@img/sharp-wasm32','node_modules/tslib'])
for(const [key,version] of expected){
 const file=path.join(scratch,key,'package.json')
 if(!fs.existsSync(file)&&wasmFallback.has(key)&&lock.packages[key].optional)continue
 installed++
 if(!fs.existsSync(file)||JSON.parse(fs.readFileSync(file,'utf8')).version!==version)throw Error('版本检查失败 '+key)
}
console.log('PASS',expected.size,'archive hashes,',installed,'installed registry packages including native Windows x64 binaries')
if(!check){
 if(fs.existsSync(modules))throw Error('保留安装期间出现的 node_modules')
 fs.renameSync(path.join(scratch,'node_modules'),modules)
 console.log('本地依赖已安装。可以运行 npm.cmd test')
}

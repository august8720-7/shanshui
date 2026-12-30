// Neutral geometry cache before any Blender vertex welding or quad recovery.
// Cache files are relocatable. A cache is never refreshed in place.
import path from 'node:path'
import fs from 'node:fs'
import {author,newTarget,ensure,root,run,hash,read,put,folderDigest,label,checkWorld} from './common.mjs'
const directory=tag=>path.join(author,'inputs',label(tag,'缓存名称'))
export function bakeInto(dir){
 run(process.execPath,'--max-old-space-size=5120','scripts/bake.mjs',dir)
 const geo=read(path.join(dir,'scene.json'))
 checkWorld(geo.contract)
 const files=Object.fromEntries(fs.readdirSync(dir).sort().map(name=>[name,hash(ensure(path.join(dir,name)))]))
 put(path.join(dir,'inputs.json'),{
  format:2,world:geo.contract.world,schema:geo.contract.schema,generatedUTC:new Date().toISOString(),
  node:process.version,source:folderDigest(['src','scripts/bake.mjs','scripts/studio.mjs','assets/slots.json','package-lock.json']),
  lake:hash(path.join(root,'public/lake.bin')),contract:hash(path.join(root,'assets/slots.json')),
  materials:folderDigest(['public/materials']),files
 })
 return dir
}
export function bake(tag){
 const dir=directory(tag)
 newTarget(dir);fs.mkdirSync(dir)
 bakeInto(dir)
 console.log('Frozen geometry',dir)
 return verifyCache(tag)
}
export function verifyCache(tag){
 const dir=directory(tag)
 const doc=read(ensure(path.join(dir,'inputs.json')))
 checkWorld(doc)
 if(doc.format!==2||!doc.files?.['geo.raw']||!doc.files?.['scene.json'])throw Error('不支持的缓存格式')
 for(const [name,digest] of Object.entries(doc.files)){
  if(path.basename(name)!==name||hash(ensure(path.join(dir,name)))!==digest)throw Error('缓存文件被修改 '+name)
 }
 if(doc.lake!==hash(path.join(root,'public/lake.bin'))||doc.contract!==hash(path.join(root,'assets/slots.json'))||
  doc.materials!==folderDigest(['public/materials']))throw Error('地理数据、编号或贴图已改变。请保留旧缓存，选择一个新的缓存名')
 return dir
}

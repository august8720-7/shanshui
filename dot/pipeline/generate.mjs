import fs from 'node:fs'
import path from 'node:path'
import {baseFile,hash,put,stamp,run,version,blender,newTarget,folderDigest,root,ensureTemp,read,ensure} from './common.mjs'
import {bakeInto,verifyCache} from './cache.mjs'
export function generate(tag=stamp(),profile='portable',opts={}){
 const mesh=opts.mesh||'editable'
 if(!['portable','studio'].includes(profile))throw Error('底模材质版本应为 portable 或 studio')
 if(!['editable','triangles'].includes(mesh))throw Error('网格应为 editable 或 triangles')
 const dest=baseFile(tag),dir=path.dirname(dest)
 newTarget(dir)
 const name=version()
 if(profile==='studio'){
  const reg=read(path.join(root,'assets/materials.json')),folder=path.join(root,'masters','studio')
  for(const n of Object.values(reg.textures))for(const map of ['diff','nor_gl','rough','disp','ao'])ensure(path.join(folder,n+'_'+map+'_4k.exr'))
  ensure(path.join(folder,reg.skies[0]+'_8k.hdr'))
 }
 const frozen=opts.cache?verifyCache(opts.cache):null
 // Reserve a fresh release folder atomically. This also prevents two concurrent generators.
 fs.mkdirSync(dir)
 console.log('New base',tag,profile,name,mesh)
 run(process.execPath,'scripts/notice.mjs')
 const staging=frozen||bakeInto(fs.mkdtempSync(path.join(ensureTemp(),'base-')))
 run(blender,'-b','--factory-startup','--disable-autoexec','--python-exit-code','1','-P','scripts/blend.py','--',staging,dest,profile,mesh)
 run(blender,'-b','--factory-startup','--disable-autoexec',dest,'--python-exit-code','1','-P','tests/render.py')
 const keys=[dest,path.join(dir,'Cameras.blend'),path.join(dir,'base.json')]
 const report={
  schema:1,tag,profile,mesh,generatedUTC:new Date().toISOString(),
  tools:{blender:name,node:process.version,platform:process.platform},
  inputs:{cache:opts.cache||null,...read(path.join(staging,'inputs.json')),
    converter:folderDigest(['scripts/blend.py','scripts/blender_materials.py','scripts/highres.py','pipeline'])},
  files:Object.fromEntries(keys.map(k=>[path.basename(k),hash(k)]))
 }
 put(path.join(dir,'release.json'),report)
 console.log('Base verified',dest)
}

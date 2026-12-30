import fs from 'node:fs'
import path from 'node:path'
import {root,read,hash,label,ensure} from '../pipeline/common.mjs'
import {verifyPublished} from '../pipeline/publish.mjs'
export function resources(pack){
 const files=new Map()
 for(const f of fs.readdirSync(path.join(root,'public'),{recursive:true})){
  const full=path.join(root,'public',f),key=f.split(path.sep).join('/')
  if((key.startsWith('models/')&&key!=='models/active.json')||!fs.statSync(full).isFile())continue
  files.set(key,full)
 }
 for(const row of Object.values(verifyPublished().assets)){
  for(const item of [row.near,row.far].filter(Boolean)){
   files.set(item.path,ensure(path.join(root,'public',item.path)))
  }
 }
 if(pack){
  const dir=path.join(root,'webpacks',label(pack)),manifest=read(ensure(path.join(dir,'pack.json')))
  if(manifest.schema!==1||manifest.format!=='xh-normalXY-roughB')throw Error('不兼容的材质包')
  const required=new Set(['day.jpg','afternoon.jpg','sunset.jpg','night.jpg'])
  for(const k of Object.keys(read(path.join(root,'assets/materials.json')).textures)){
   required.add(k+'.jpg');required.add(k+'_n.jpg')
  }
  for(const k of required){
   const full=ensure(path.join(dir,k))
   if(hash(full)!==manifest.images[k])throw Error('材质校验失败 '+k)
   files.set('materials/'+k,full)
  }
 }
 return files
}

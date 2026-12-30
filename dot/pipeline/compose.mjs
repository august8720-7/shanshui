import path from 'node:path'
import {job,read,ensure,newTarget,hash,checkWorld,baseFile,partFile,sceneFile,assetLinks,slot} from './common.mjs'
export function base(tag){
 const file=ensure(baseFile(tag)),dir=path.dirname(file)
 const release=read(ensure(path.join(dir,'release.json')))
 for(const [n,q] of Object.entries(release.files)){
  const f=ensure(path.join(dir,n))
  if(hash(f)!==q)throw Error('底模文件已被修改，请保留该文件并生成新版本 '+f)
 }
 checkWorld(read(path.join(dir,'base.json')))
 return file
}
export function extract(tag,id,variant='main'){
 const out=partFile(id,variant)
 newTarget(out)
 const args={out,id,variant,base:base(tag)}
 job('extract.py',args)
 job('audit.py',args,out)
 return out
}
export function compose(tag,name,prior,extra={}){
 const out=sceneFile(name)
 newTarget(out)
 const target=base(tag)
 const links={}
 const conf=read(assetLinks)
 checkWorld(conf)
 for(const [id,variant] of Object.entries({...conf.assets,...extra}))links[slot(id)]=ensure(partFile(id,variant))
 const src=prior?sceneFile(prior):path.join(path.dirname(target),'Cameras.blend')
 const records=[...new Set([src,...Object.values(links)])].map(f=>[f,hash(f)])
 const args={base:target,links,out,allow_transforms:!!prior,explicit:Object.keys(extra)}
 job('compose.py',args,src)
 for(const [f,sum] of records)if(hash(f)!==sum)throw Error('输入文件发生变化 '+f)
 job('audit.py',args,out)
 console.log('Verified',out)
 return out
}

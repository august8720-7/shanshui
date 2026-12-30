/** Read current libraries before changing any binding. A partial selection must
 * also retain previous versions not mentioned by the new web edition. */
import fs from 'node:fs'
import path from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {assetLinks,ensureTemp,read,ensure,partFile,sceneFile,baseFile,checkWorld,job,newTarget,active} from '../pipeline/common.mjs'
import {hash} from './hash.mjs'

const fail=m=>{throw Error(m)}
export function readBindings(file){
 const report=path.join(fs.mkdtempSync(path.join(ensureTemp(),'binding-')),'scene.json')
 job('../extensions/bindings.py',{report},file)
 return read(report)
}
export function checkedBase(name){
 const p=ensure(baseFile(name))
 const folder=path.dirname(p)
 const data=read(ensure(path.join(folder,'release.json')))
 if(data.tag!==name||!data.files?.['World.blend'])fail('请检查底模版本 '+name)
 for(const [basename,value] of Object.entries(data.files)){
  if(path.basename(basename)!==basename||hash(ensure(path.join(folder,basename)))!==value)fail('自动底模有改动。请保留该版本，生成新底模。')
 }
 checkWorld(read(ensure(path.join(folder,'base.json'))))
 return p
}

export function preserved(state,next,baseName,variants){
 if(next.base!==baseName||!isDeepStrictEqual(Object.keys(next.links).sort(),Object.keys(variants).sort()))
  fail('总装链接与选择不一致')
 for(const [k,v] of Object.entries(variants))if(next.links[k].variant!==v)fail('版本与选择不符 '+k)
 if(!state)return
 if(next.primaryCamera!==state.primaryCamera||next.cutMarkers!==state.cutMarkers||
    next.localObjects!==state.localObjects||!isDeepStrictEqual(next.frameRange,state.frameRange))
  fail('总装层级、机位或镜头有差异，请核对')
 for(const [k,item] of Object.entries(state.links)){
  const matrix=next.links[k].matrix.flat()
  if(item.matrix.flat().some((a,i)=>Math.abs(a-matrix[i])>2e-5))fail('精修件摆放位置有差异 '+k)
 }
}
export function compose(tag,name,prior,overrides){
 const out=sceneFile(name)
 newTarget(out)
 const base=checkedBase(tag)
 const src=ensure(prior?sceneFile(prior):path.join(path.dirname(base),'Cameras.blend'))
 const before=hash(src),oldWeb=hash(active)
 const state=prior?readBindings(src):null
 const defaults=read(assetLinks)
 checkWorld(defaults)
 const current=state?Object.fromEntries(Object.entries(state.links).map(([k,r])=>[k,r.variant])):defaults.assets
 const variants={...current,...overrides}
 const links=Object.fromEntries(Object.entries(variants).map(([id,v])=>[id,ensure(partFile(id,v))]))
 const records=Object.values(links).map(f=>[f,hash(f)])
 const args={base,links,out,allow_transforms:!!prior,explicit:Object.keys(overrides)}
 job('compose.py',args,src)
 job('audit.py',args,out)
 preserved(state,readBindings(out),tag,variants)
 for(const [f,sum] of records)if(hash(f)!==sum)fail('部件有更动 '+f)
 if(hash(src)!==before||hash(active)!==oldWeb)fail('输入文件已更动，请核对。')
 console.log('Verified',out)
 return out
}

// Key the local, optional draw buffers by the exact source set. Never serve
// arbitrary .build paths, the survey master, work files or executable code.
import {createHash} from 'node:crypto'
import {statSync,readFileSync,readdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const base=fileURLToPath(new URL('../',import.meta.url))
export const layers=['terrain','roads','forest','craft']
const workingDir=join(base,'.build','land')
const remembered=new Map()
export function revision(){
  const sources=['dot.mjs','tools/land-store.mjs','tools/prepare-land.mjs','public/lake.bin','authoring/field/Park01/field.json']
  for(const folder of ['desktop','src','field','dot/vendor']){
    for(const item of readdirSync(join(base,folder),{recursive:true,withFileTypes:true})){
      if(item.isFile()&&item.name.endsWith('.js'))sources.push(join(item.parentPath,item.name).slice(base.length))
    }
  }
  const h=createHash('sha256')
  for(const file of sources.sort()){
    const path=join(base,file),st=statSync(path,{bigint:true}),v=remembered.get(file)
    const key=[st.size,st.mtimeNs,st.ctimeNs,st.ino].join('/')
    if(!v||v.key!==key)remembered.set(file,{key,data:createHash('sha256').update(readFileSync(path)).digest()})
    h.update(file.replaceAll('\\','/')).update(remembered.get(file).data)
  }
  return h.digest('hex')
}

export function directory(key){
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('无效的场景版本')
  return join(workingDir,key)
}
export function partPath(pack){
  if(!/^[a-f0-9]{64}$/.test(pack))throw Error('无效的场景缓冲')
  return join(workingDir,pack+'.gz')
}
export function available(){
  const key=revision(),path=directory(key)
  if(!existsSync(join(path,'manifest.json')))return null
  const data=JSON.parse(readFileSync(join(path,'manifest.json'),'utf8'))
  if(data.key!==key||!layers.every(id=>{
    const part=data.parts[id]
    if(!Array.isArray(part?.blocks)||part.blocks.length===0||part.blocks.length>32)return false
    let total=0
    for(const {offset,bytes,pack,packed} of part.blocks){
      if(offset!==total||!Number.isSafeInteger(bytes)||bytes<=0||bytes>12*1048576)return false
      if(!existsSync(partPath(pack))||statSync(partPath(pack)).size!==packed)return false
      total+=bytes
    }
    return total===part.bytes&&part.blocks.reduce((n,b)=>n+b.packed,0)===part.packed
  }))return null
  return data
}
export function loadPart(meta,id,n){
  if(!meta||!layers.includes(id))return null
  if(n===null||!/^\d{1,2}$/.test(n))return null
  const part=meta.parts[id].blocks[Number(n)]
  if(!part)return null
  let bytes
  try{bytes=readFileSync(partPath(part.pack))}catch{return null}
  if(createHash('sha256').update(bytes).digest('hex')!==part.pack)return null
  return bytes
}

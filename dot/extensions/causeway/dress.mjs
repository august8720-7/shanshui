import path from 'node:path'
import {slot,label,partFile,newTarget,ensure,hash,job,catalog,put,root,author} from '../../pipeline/common.mjs'
const [id,from,to]=process.argv.slice(2)
const spec=catalog.slots[slot(id)]
const starter=ensure(partFile(id,label(from))),out=partFile(id,label(to))
const record=path.join(author,'versions',id+'-'+to+'.stone.json')
newTarget(out);newTarget(record)
const parentHash=hash(starter),local=p=>path.relative(root,p).split(path.sep).join('/')
job('audit.py',{id},starter)
job('../extensions/causeway/dress.py',{id,variant:to,out,parent:local(starter),parentHash},starter)
if(hash(starter)!==parentHash)throw Error('原文件在处理期间发生了变化')
job('audit.py',{id,out},out)
job('../extensions/variants/separate.py',{id,mode:'assert',report:record+'.check.json'},out)
put(record,{schema:1,id,source:local(starter),sourceSha256:parentHash,file:local(out),initialSha256:hash(out),variant:to})
console.log('PASS',spec.label,'dressed stone on new version',out)

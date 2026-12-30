/** Create editable letter studies on a clean starter. Usage in 使用说明.md */
import {slot,label,partFile,newTarget,ensure,hash,job,catalog} from '../../pipeline/common.mjs'
const [id,from,to]=process.argv.slice(2)
const spec=catalog.slots[slot(id)]
if(!id.startsWith('su-')||!spec.bridge)throw Error('请选择苏堤六桥中的一座')
const starter=ensure(partFile(id,label(from))),out=partFile(id,label(to))
newTarget(out)
const before=hash(starter)
job('../extensions/causeway/lettering.py',{id,variant:to,out},starter)
if(hash(starter)!==before)throw Error('原文件在处理期间发生了变化')
job('audit.py',{id,out},out)
console.log('PASS',spec.label,'new independent asset',out)

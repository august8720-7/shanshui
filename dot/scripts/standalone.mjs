// Create a dependency-free convenience copy. The versioned assembly stays intact.
import fs from 'node:fs'
import path from 'node:path'
import {sceneFile,ensure,root,job,newTarget,hash,label,put} from '../pipeline/common.mjs'
const src=process.argv[2]||'WalkTour-02'
const file=ensure(sceneFile(src))
const out=path.resolve(root,'exports',label(process.argv[3]||src+'-Local')+'.blend')
newTarget(out)
if(fs.existsSync(out+'.json'))throw Error('请选择新的独立文件名')
const before=hash(file)
job('../scripts/standalone.py',{out},file)
if(hash(file)!==before)throw Error('输入文件在打包过程中变更')
job('../scripts/standalone.py',{verify:true},out)
put(out+'.json',{schema:1,source:src,sourceSha256:before,file:path.basename(out),sha256:hash(out)})
console.log('Verified independent Blender copy',out)

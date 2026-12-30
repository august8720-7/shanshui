/** Make a byte-for-byte working copy alongside its parent so // paths stay valid.
 * The source and its external files are never opened for writing. No Blender required.
 * Usage: node scripts/revision.mjs asset yuhu-jihong craft detail-02
 *        node scripts/revision.mjs scene Studio-02 Lighting-03
 */
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {root,author,partFile,sceneFile,newTarget,hash,ensure,put,stamp} from '../pipeline/common.mjs'

export function revision(kind,...fields){
 const asset=kind==='asset'
 if(asset?fields.length!==3:kind!=='scene'||fields.length!==2)
  throw Error('npm run revision -- asset yuhu-jihong craft detail-02  或  npm run revision -- scene Studio-02 Lighting-03')
 const [older,newer]=fields.slice(-2)
 const resolve=name=>asset?partFile(fields[0],name):sceneFile(name)
 const orig=ensure(resolve(older))
 const copy=resolve(newer)
 const relative=p=>path.relative(root,p).split(path.sep).join('/')
 newTarget(copy)
 const sha=hash(orig)
 fs.copyFileSync(orig,copy,fs.constants.COPYFILE_EXCL)
 if(hash(copy)!==sha||hash(orig)!==sha)throw Error('复制期间文件发生变化，请核对后选择新版本名')
 const info={schema:1,kind,utc:new Date().toISOString(),from:relative(orig),to:relative(copy),initialSha256:sha}
 put(path.join(author,'versions',stamp()+'-'+kind+'-'+newer+'.json'),info)
 console.log('已建立独立副本',relative(copy),'SHA-256',sha)
 console.log('外部纹理和链接库仍是共享引用。修改外部素材前请另存并改为引用新文件。')
 return copy
}
if(path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{revision(...process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
}

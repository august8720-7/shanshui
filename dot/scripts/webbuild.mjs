import {build} from 'vite'
import {parseArgs} from 'node:util'
import fs from 'node:fs'
import path from 'node:path'
import {resources} from './runtime-files.mjs'
const {values:{pack}}=parseArgs({options:{pack:{type:'string'}}})
const files=resources(pack)
const outDir=pack?'dist-'+pack:'dist'
await build({
 define:{'import.meta.env.VITE_XH_HD':JSON.stringify(!!pack)},
 build:{outDir,copyPublicDir:false}
})
for(const [key,file] of files){
 const out=path.join(outDir,key)
 fs.mkdirSync(path.dirname(out),{recursive:true})
 fs.copyFileSync(file,out)
}
console.log('Runtime ready',outDir,files.size,'files')

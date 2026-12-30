// Regenerate the optional browser-only dependency cache from the locked npm install.
import fs from 'node:fs'
import {build} from 'esbuild'
fs.mkdirSync('dot/vendor',{recursive:true})
const icons=fs.readFileSync('src/icons.js','utf8').match(/import\s*\{([^}]+)\}\s*from 'lucide'/)[1].split(',').map(s=>s.trim().split(/\s+as\s+/)[0])
const sources={
 three:"export * from 'three'",
 lucide:"export {"+icons.join(',')+"} from 'lucide'",
 earcut:"export {default} from 'earcut'",
 fflate:"export {gunzipSync,strFromU8} from 'fflate'",
 geometry:"export {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'",
 gltf:"export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'"
}
for(const [key,contents] of Object.entries(sources)){
 await build({stdin:{contents,resolveDir:process.cwd()},outfile:'dot/vendor/'+key+'.js',
  bundle:true,format:'esm',platform:'browser',target:'es2021',legalComments:'inline',
  minify:true,plugins:key==='geometry'||key==='gltf'?[{
   name:'use-single-three',setup(b){b.onResolve({filter:/^three$/},()=>({path:'three',external:true}))}
  }]:[]})
}

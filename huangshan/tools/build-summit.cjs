// Standalone Huangshan client. Bundle only the selected visual factories,
// the shared West Lake character rig and the new application. In particular
// do not start, patch or depend on the RC03 experience or its controllers.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const esbuild=require('../../dot/node_modules/esbuild')
const base=path.resolve(__dirname,'..'),root=path.dirname(base)
const output=path.join(base,'.build','summit-client')
function build(options={}){
 const result=esbuild.buildSync({absWorkingDir:root,entryPoints:['huangshan/summit/main.mjs'],
   nodePaths:[path.join(root,'dot/node_modules')],platform:'browser',bundle:true,format:'esm',target:'es2022',
   minify:options.debug!==true,metafile:true,write:false,legalComments:'inline',sourcemap:false,charset:'utf8'})
 const inputs=Object.keys(result.metafile.inputs)
 assert(inputs.every(k=>!k.includes('experience-h-')&&!/\/source\/h-(experience|graph|overlook|compass|locomotion|scenery)\./.test(k)))
 const source=result.outputFiles[0].contents
 if(options.pipe){
   process.stdout.write(JSON.stringify(inputs)+'\n')
   process.stdout.write(source)
 }else if(!options.memory){
   fs.mkdirSync(output,{recursive:true})
   fs.writeFileSync(path.join(output,'summit.mjs'),source)
   fs.writeFileSync(path.join(output,'inputs.json'),JSON.stringify(inputs,null,2))
   console.log('Huangshan',source.length,inputs.length)
 }
 return source
}
module.exports={build}
if(require.main===module)build({debug:process.argv.includes('--debug'),pipe:process.argv.includes('--pipe')})

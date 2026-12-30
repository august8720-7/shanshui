// Compare scope-resolved program structure, ignoring whitespace and local variable names.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const {createRequire}=require('node:module')
process.chdir(path.resolve(__dirname,'..'))
const deps=createRequire(path.resolve('../dot/package.json'))
const acorn=deps('acorn'),scope=deps('eslint-scope'),es=deps('esbuild')
const ref=fs.readFileSync('play/experience-h-controls-a9cc42e7b846.js','utf8')
const rebuilt=es.buildSync({entryPoints:['source/h-experience.mjs'],absWorkingDir:process.cwd(),bundle:true,minify:true,charset:'utf8',format:'esm',target:'es2022',legalComments:'none',write:false}).outputFiles[0].text
function normalized(s) {
 const tree=acorn.parse(s,{ecmaVersion:'latest',sourceType:'module',ranges:true})
 const all=scope.analyze(tree,{sourceType:'module',ecmaVersion:2022})
 let index=0
 for(const sc of all.scopes)for(const v of sc.variables){
  const key='@'+index++
  for(const id of [...v.identifiers,...v.references.map(x=>x.identifier)])id.name=key
 }
 // A minifier can join adjacent var declarations. Preserve their order.
 tree.body=tree.body.flatMap(n=>n.type==='VariableDeclaration'?n.declarations.map(v=>({...n,declarations:[v]})):[n])
 return JSON.stringify(tree,(k,v)=>['start','end','range','raw','shorthand'].includes(k)?undefined:v)
}
const orig=normalized(ref),built=normalized(rebuilt)
if(orig!==built){
 let i=0;while(orig[i]===built[i])i++
 console.error('Mismatch',i,orig.length,built.length,orig.slice(i-125,i+160),built.slice(i-125,i+160))
}
assert(orig===built,'L2 controller AST mismatch')
console.log('PASS: RC03 controls match after normalizing scope names and formatting.')

// Check recovered source files and compare the rebuilt feature bundle with the user's RC03.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {unzipSync} from 'fflate'
import {buildSync} from 'esbuild'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const sha=data=>createHash('sha256').update(data).digest('hex')
const manifest={...JSON.parse(read('dot/Dot05.sha256.json')),...JSON.parse(read('tests/h09w-files.json'))}
delete manifest['dot.mjs'] // Adapted for the local launcher.
for(const [path,hash] of Object.entries(manifest))assert.equal(sha(read(path)),hash,path)
const filename='westlake/assets/lake-h-b1d66f623fde.js'
const archive=read('../ShanShui-Overnight-RC03-PC.zip')
const engine=Buffer.from(unzipSync(archive,{filter:f=>f.name===filename})[filename])
assert.equal(sha(engine),'356e8ca407137da36b5d466b31180079eb58d235ad7394f54556f63372096d1e')
const result=buildSync({
 absWorkingDir:process.cwd(),
 entryPoints:['src/wl-night/public.js'],bundle:true,write:false,format:'iife',
 globalName:'__WestLakeNightLocal',target:'es2020',platform:'browser',charset:'utf8',
 legalComments:'none',minifySyntax:true
})
// Dot built in source/src. Restore only that prefix in esbuild's file comments.
const bundle=result.outputFiles[0].text.replace(/^  \/\/ src\//gm,'  // source/src/')
const start=engine.indexOf('var __WestLakeNightLocal =')
const end=engine.indexOf('\n__WestLakeNightLocal.installNight(',start)
assert(start>=0&&end>start)
assert.equal(sha(Buffer.from(bundle)),sha(engine.subarray(start,end)))
console.log('PASS',Object.keys(manifest).length,'files, H09W matches RC03:',Buffer.byteLength(bundle),'bytes')

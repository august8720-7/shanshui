// Run after the HD web build, e.g. node scripts/online.mjs dist/lake.
// Keep the HD viewer, all models and source images intact. The smaller first load
// reuses the offline viewer's embedded assets and the same normal-map encoding.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {zipSync} from 'fflate'
import sharp from 'sharp'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

const dir=path.resolve(process.argv[2]||'dist/lake')
const file=name=>path.join(dir,name)
const index=fs.readFileSync(file('index.html'),'utf8')
const original=index.includes('id="lake-start"')?fs.readFileSync(file('original.html'),'utf8'):index
const script=original.match(/<script type="module"[^>]* src="([^"]+)"><\/script>/)
assert(script&&fs.existsSync(file(script[1])), 'Expected a built viewer with its module')
const contents={'lake.bin':new Uint8Array(fs.readFileSync(file('lake.bin')))}
let before=contents['lake.bin'].length
for(const name of fs.readdirSync(file('materials'))){
 const key='materials/'+name
 const source=file(key)
 if(!/\.(jpg|png|webp)$/.test(name))continue
 before+=fs.statSync(source).size
 let data
 if(name==='shallows.png')data=fs.readFileSync(source)
 else{
  const size=name==='cover.png'?1536:name==='canopies.webp'||name==='catchment.jpg'?1024:512
  const img=sharp(source).resize(size,size,{fit:'inside',withoutEnlargement:true})
  data=await (name.endsWith('.jpg')?img.jpeg({quality:80,chromaSubsampling:'4:4:4'}):img).toBuffer()
 }
 contents[key]=[new Uint8Array(data),{level:0}]
}
const bytes=zipSync(contents,{level:6})
const url='./assets/start-'+createHash('sha256').update(bytes).digest('hex').slice(0,12)+'.bin'
const code=await build({entryPoints:['scripts/online-entry.mjs'],bundle:true,write:false,
 format:'iife',target:'es2021',minify:true,charset:'utf8',
 define:{'import.meta.env.BOOT':JSON.stringify({url,size:bytes.length,main:script[1]})}})
const page=original.replace(script[0],'<link rel="modulepreload" href="'+script[1]+'">')
 .replace('</body>',()=>'<script id="lake-start">'+code.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')+'</script>\n</body>')
fs.writeFileSync(file(url),bytes)
if(!index.includes('id="lake-start"'))fs.writeFileSync(file('original.html'),original)
fs.writeFileSync(file('index.html'),page)
console.log({before,after:bytes.length,url})

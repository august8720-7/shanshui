/** A file:// build. All runtime, textures, attribution and geodata live in one HTML file. */
import fs from 'node:fs'
import path from 'node:path'
import {resources} from './runtime-files.mjs'
import {parseArgs} from 'node:util'
import {build} from 'esbuild'
const {values:{pack,fresh},positionals}=parseArgs({options:{pack:{type:'string'},fresh:{type:'boolean'}},allowPositionals:true})
const files=resources(pack)
const suffix=pack==='hi2k'?'-高清':pack?'-'+pack:''
const out=path.resolve(positionals[0]||'../delivery/西湖漫游'+suffix+'.html')
if(path.extname(out).toLowerCase()!=='.html')throw Error('离线输出必须是 HTML 文件')
if(path.resolve('index.html')===out)throw Error('请选择独立的输出文件名')
const mime={'.glb':'model/gltf-binary','.json':'application/json','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.bin':'application/octet-stream','.ttf':'font/ttf','.svg':'image/svg+xml'}
const dataUrl=file=>'data:'+mime[path.extname(file)]+';base64,'+fs.readFileSync(files.get(file)).toString('base64')
const code=file=>fs.readFileSync(file,'utf8')
const embedded={'lake.bin':dataUrl('lake.bin'),'models/active.json':dataUrl('models/active.json')}
for(const file of files.keys()){
 if((file.startsWith('materials/')||file.endsWith('.glb'))&&mime[path.extname(file)])embedded[file]=dataUrl(file)
}
const {outputFiles}=await build({
 entryPoints:['src/main.js'],bundle:true,format:'iife',minify:true,
 write:false,charset:'utf8',legalComments:'inline',target:'es2021',
 define:{'import.meta.env.DEV':'false','import.meta.env.VITE_XH_HD':JSON.stringify(!!pack)}
})
const packed=outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
const sheet=code('src/style.css').replaceAll('/fonts/brush.ttf',dataUrl('fonts/brush.ttf'))
const html=code('index.html')
 .replace('./mark.svg',dataUrl('mark.svg'))
 .replace('<link rel="stylesheet" href="./src/style.css">',()=>'<style>'+sheet+'</style>')
 .replace('<script type="module" src="./src/main.js"></script>',()=>'<script>window.__embedded='+JSON.stringify(embedded)+'</script>\n<script>'+packed+'</script>\n<script id="licenses" type="text/plain">'+code('public/NOTICE.txt').replaceAll('</script','<\\/script')+'</script>')
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.writeFileSync(out,html,{flag:fresh?'wx':'w'})
console.log('Offline',out,(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB')

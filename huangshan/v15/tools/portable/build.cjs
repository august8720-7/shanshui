/* Offline, double-clickable Huangshan release. No browser, network, or shell execution. */
'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const esbuild=require('esbuild')
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const src=path.resolve(process.argv[2]||'../../site')
const dst=path.resolve(process.argv[3]||'Huangshan-Offline.html')
if(!dst.endsWith('.html')||dst.startsWith(src+path.sep)||fs.existsSync(dst))throw Error('Please choose a new .html file outside the source directory.')
const files={},log=[]
function read(name,format='utf8'){
 if(path.basename(name)!==name)throw Error('Expected flat, local site input: '+name)
 const file=path.resolve(src,name)
 if(fs.lstatSync(file).isSymbolicLink())throw Error('No symlinks: '+name)
 const raw=fs.readFileSync(file)
 files[name]={bytes:raw.length,sha256:sha(raw)}
 return format?raw.toString(format):raw
}
const html=/^[\w.-]+\.html$/i
const ext={'webp':'image/webp','jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','json':'application/json','md':'text/markdown;charset=utf-8',txt:'text/plain;charset=utf-8',csv:'text/csv;charset=utf-8','js':'text/javascript;charset=utf-8','html':'text/html;charset=utf-8','bin':'application/octet-stream'}
const assets={}
function resource(name){
 const type=ext[name.split('.').pop()]
 if(!type)throw Error('Unsupported resource: '+name)
 if(!Object.hasOwn(assets,name))assets[name]=[type,read(name,'base64')]
 return '[%HS:'+name+'%]'
}
// The browser has one real file URL. Inside each screen, only our own navigation
// uses a virtual URL. No XMLHttpRequest/fetch interception or service worker.
function paths(code){
 return code.replace(/(?<![\w.$])location\.(?=search|hash|href|assign|protocol|pathname|replace)/g,'window.__HH.location.').replace(/(?<![\w.$])history\.replaceState\b/g,'window.__HH.history.replaceState')
}
function once(s,a,b){
 const n=s.split(a).length-1
 assert.equal(n,1,'Offline adapter mismatch: '+a)
 return s.replace(a,()=>b)
}
function field(name){
 let code=paths(read(name))
 if(name==='field-map.js'){
   code=once(code,'p.src=sheets[k][0]','p.src=window.__HH.blob(sheets[k][0])')
   code=once(code,"a.src='./'+src","a.src=window.__HH.blob(src)")
 }
 if(name==='field-detail.js'){
   code=once(code,"f.src='./field-isolines.js'","f.src=window.__HH.blob('field-isolines.js')")
   code=once(code,"image.src='./terrain-sentinel-map.webp'","image.src=window.__HH.blob('terrain-sentinel-map.webp')")
 }
 if(name==='field-view.js')code=once(code,"frame.src=src","frame.src=window.__HH.blob(src)")
 return code
}
async function world(){
 const build=await esbuild.build({
   absWorkingDir:src,entryPoints:['./main.js'],bundle:true,write:false,format:'esm',target:'es2022',
   charset:'utf8',minify:true,legalComments:'inline',metafile:true,logLevel:'silent',
   plugins:[{name:'Huangshan-local-assets',setup(b){
     b.onLoad({filter:/\.js$/},args=>{
       if(path.dirname(args.path)!==src)throw Error('Nonlocal import: '+path.basename(args.path))
       const name=path.basename(args.path)
       let code=read(name)
       if(!/^(three\.|OrbitControls)/.test(name))code=paths(code)
       if(name==='terrain.js')code=once(code,"new URL('./terrain-'+name,import.meta.url)","new URL(window.__HH.blob('terrain-'+name))")
       return {contents:code,loader:'js',resolveDir:src}
     })
   }}]
 })
 if(build.warnings.length)throw Error(build.warnings.map(x=>x.text).join('\n'))
 const s=build.outputFiles[0].text
 assert(!s.includes('import.meta.url'),'new import.meta usage needs a packaged asset')
 log.push({worldModules:Object.keys(build.metafile.inputs).sort(),bundleBytes:Buffer.byteLength(s)})
 return s
}
function tag(src,attr=''){
 return '<script'+attr+'>'+src.replace(/<\/script/ig,'<\\/script')+'</script>'
}
async function pack(){
 const bundle=await world()
 const inside=fs.readFileSync(path.join(__dirname,'screen.js'),'utf8')
 const pages={}
 for(const page of ['index.html','trip.html','sources.html','winter-check.html']){
   let html=read(page)
   html=html.replace(/<script>([\s\S]*?)<\/script>/ig,(_,s)=>tag(paths(s)))
   html=html.replace(/<script( type="module")? src="\.\/([a-z0-9-]+\.js)"><\/script>/ig,(_,mod,name)=>{
     if(mod){assert.equal(name,'main.js');return tag(bundle,' type="module"')}
     assert(name.startsWith('field-')||['poi-v14-registry.js','poi-v14-paper.js'].includes(name));return tag(field(name))
   })
   html=html.replace(/<link rel="stylesheet" href="\.\/([\w-]+\.css)">/ig,(_,name)=>{
     const css=read(name).replace(/url\(['"]?\.\/([a-z0-9-]+\.[a-z]+)['"]?\)/ig,(_,n)=>'url("'+resource(n)+'")')
     return '<style>'+css+'</style>'
   })
   html=html.replace(/<link rel="preload" as="image" href="\.\/([\w-]+\.webp)">/ig,(_,name)=>'<link rel="preload" as="image" href="'+resource(name)+'">')
   html=html.replace(/(<meta charset="utf-8">)/i,(_,m)=>m+tag(inside))
   assert(html.includes('parent.__HUANGSHAN'),page+' needs navigation loader')
   assert(!/<script[^>]* src="\.\//i.test(html),page+' has unbundled dependencies')
   pages[page]=html
 }
 const terrain=read('terrain.js')
 const terrainAssets=[...terrain.matchAll(/\b(asset|tex)\((["'])([\w.-]+)\2\)/g)].map(([,fn,_,name])=>'terrain-'+name+(fn==='tex'?'.webp':''))
 assert(terrainAssets.includes('terrain-grid.bin')&&terrainAssets.length>=9,'Check the terrain dependency manifest')
 for(const name of terrainAssets)resource(name)
 log.push({terrainAssets})
 for(const name of ['field-isolines.js','field-relief.webp','field-spine.webp','dawn.html','official-full-preview.jpg','official-original.jpg','official-route.png','ref-2026.png','ref-lines.png','field-points.csv','data-sources.md','models-sources.md','lifts-sources.md','terrain-source.md','THREE-LICENSE.txt'])resource(name)
 // The user's schematic is a private reference in this application only.
 if(fs.existsSync(path.join(src,'v14-reference-map.png')))resource('v14-reference-map.png')
 for(const key in pages){
   const href=/\bhref="\.\/([A-Za-z0-9_.-]+)(?:\?[^"]*)?(?:#[^"]*)?"/gi
   for(const match of pages[key].matchAll(href))if(!Object.hasOwn(pages,match[1])&&!Object.hasOwn(assets,match[1])){
     if(/^[A-Za-z0-9-]+\.(?:md|txt|csv|jpg|png)$/.test(match[1]))resource(match[1])
     else throw Error('Unbundled relative link on '+key+': '+match[1])
   }
 }
 const wrapper=fs.readFileSync(path.join(__dirname,'shell.html'),'utf8')
 const outer=fs.readFileSync(path.join(__dirname,'reader.js'),'utf8')
 const json=JSON.stringify({pages,assets}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
 const license=read('THREE-LICENSE.txt').trim()
 assert(!license.includes('--'),'Unexpected legal comment text')
 const notice=once(wrapper,'<body>','<!--\nThree.js\n'+license+'\n-->\n<body>')
 const out=once(once(notice,'<!--HS-PAGES-->','<script id="package" type="application/json">'+json+'</script>'),'<!--HS-READER-->',tag(outer))
 assert(!out.includes(['','workspace',''].join('/'))&&!out.includes('CHROME_LIB=')&&!out.includes(['','home','agent',''].join('/')),'Local paths must not ship')
 fs.mkdirSync(path.dirname(dst),{recursive:true})
 assert(!fs.existsSync(dst.replace(/\.html$/,'.manifest.json')),'choose a new manifest name')
 fs.writeFileSync(dst,out,{flag:'wx'})
 const builder=Object.fromEntries(['build.cjs','reader.js','screen.js','shell.html'].map(name=>{
   const raw=fs.readFileSync(path.join(__dirname,name));return [name,{sha256:sha(raw),bytes:raw.length}]
 }))
 const report={file:path.basename(dst),builder,sha256:sha(out),bytes:Buffer.byteLength(out),pages:Object.keys(pages),assets:Object.keys(assets).length,esbuild:esbuild.version,files:Object.fromEntries(Object.entries(files).sort()),build:log}
 fs.writeFileSync(dst.replace(/\.html$/,'.manifest.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
 console.log({file:report.file,entries:Object.keys(files).length,bytes:report.bytes,sha256:report.sha256})
}
pack().catch(e=>{console.error(e);process.exitCode=1})


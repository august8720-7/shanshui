// Serve only the build's own files. No npm packages required for playback.
import {openShelf,download} from './library.mjs'
import {createServer} from 'node:http'
import {readdirSync,statSync,readFileSync,createReadStream} from 'node:fs'
import {resolve,extname} from 'node:path'
import {gzipSync} from 'node:zlib'
const port=Number(process.env.PORT||3000)
const dir=resolve(process.argv[2]||'dist')
const files=new Map()
let shelf
const mime={'.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.bin':'application/octet-stream','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'}
function load(){
 shelf=openShelf(process.env.DELIVERY)
 files.clear()
 for(const f of readdirSync(dir,{recursive:true})){
  const p=resolve(dir,f)
  const ext=extname(p)
  if(!statSync(p).isFile()||!mime[ext])continue
  if(ext==='.glb'){
   files.set('/'+f.replaceAll('\\','/'),{p,bytes:statSync(p).size,type:mime[ext]})
   continue
  }
  const data=readFileSync(p)
  const zip=mime[ext].startsWith('text/')?gzipSync(data):null
  files.set('/'+f.replaceAll('\\','/'),{data,zip,type:mime[ext]})
 }
 files.set('/',files.get('/index.html'))
}
load()
process.on('SIGHUP',load)
const server=createServer((req,res)=>{
 const key=req.url.split('?')[0]
 if(download(shelf,key,req,res))return
 const a=files.get(key)
 if(!a||!['HEAD','GET'].includes(req.method)){res.writeHead(404);res.end();return}
 const zip=a.zip&&/\bgzip\b/.test(req.headers['accept-encoding']||'')
 const data=zip?a.zip:a.data
 res.setHeader('Content-Type',a.type)
 if(zip)res.setHeader('Content-Encoding','gzip')
 res.setHeader('Vary','Accept-Encoding')
 res.setHeader('Cache-Control',key.startsWith('/assets/')||a.p?'public,max-age=31536000,immutable':'no-cache')
 res.setHeader('Content-Length',a.bytes||data.length)
 if(a.p&&req.method!=='HEAD'){
  const stream=createReadStream(a.p)
  stream.on('error',()=>{if(!res.headersSent)res.writeHead(404);res.end()})
  res.once('close',()=>stream.destroy())
  stream.pipe(res)
  return
 }
 res.writeHead(200);res.end(req.method==='HEAD'?null:data)
})
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('West Lake · '+dir+' · http://localhost:'+port+' · pid '+process.pid))

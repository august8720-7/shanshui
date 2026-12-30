// Static delivery audit only. It opens an ephemeral loopback fixture,
// checks every content type and byte hash at a non-root path, then exits.
// No hosting provider, sign-in, remote requests or production write.
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {createServer} from 'node:http'
import {resolve,join,relative,extname,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {once} from 'node:events'

const root=resolve(process.argv[2]||'qa04/static-i9'),report=process.argv[3]
const base='/showcase/xihu/'
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8',
 '.gz':'application/gzip','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.bin':'application/octet-stream',
 '.woff2':'font/woff2','.ttf':'font/ttf','.ogg':'audio/ogg','.mp3':'audio/mpeg'}
const top=new Set(['index.html','LICENSES.html','NOTICE.txt','mark.svg','lake.bin','osm-local.json.gz','fallback-lake.jpg','assets','models','materials','fonts'])
const hash=x=>createHash('sha256').update(x).digest('hex')
const files=new Map()
for(const k of await fs.readdir(root,{recursive:true,withFileTypes:true})){
 assert(!k.isSymbolicLink())
 if(k.isDirectory())continue
 const p=join(k.parentPath||k.path,k.name),r=relative(root,p).split(sep).join('/')
 assert(r&&!r.startsWith('..')&&top.has(r.split('/')[0]),'not a public runtime file: '+r)
 const type=types[extname(r)]
 assert(type,'unknown content type '+r)
 const b=await fs.readFile(p)
 files.set(r,{type,bytes:b.length,sha256:hash(b)})
}
const html=await fs.readFile(join(root,'index.html'),'utf8')
assert(/<title>西湖漫游/.test(html)&&!html.includes('localhost')&&!html.includes('<base '))
const entry=[...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([.][\/][^"?]+)"/g)].map(m=>m[1].slice(2))
assert(entry.length===3&&entry.every(e=>files.has(e)))
const assembly=JSON.parse(await fs.readFile(join(root,'models/active.json'),'utf8'))
let models=0
for(const m of Object.values(assembly.assets)){
 for(const x of [m.near,m.far].filter(Boolean)){
  const f=files.get(x.path)
  assert(f?.sha256===x.sha256&&f?.bytes===x.bytes)
  models++
 }
}
const land=await fs.readFile(join(root,'lake.bin'))
assert(land.at(0)===31&&land.at(1)===139)
assert.ok(JSON.parse(gunzipSync(land).toString()))
const notice=await fs.readFile(join(root,'NOTICE.txt'),'utf8')
assert(notice.includes('OpenStreetMap')&&notice.includes('ODbL'))
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost')
  if(!u.pathname.startsWith(base))throw Error('outside fixture')
  const k=decodeURIComponent(u.pathname.slice(base.length))||'index.html',m=files.get(k)
  if(!m)throw Error('not in fixture')
  res.writeHead(200,{'Content-Type':m.type,'Content-Length':m.bytes,'X-Content-Type-Options':'nosniff'})
  res.end(await fs.readFile(join(root,k)))
 }catch{res.writeHead(404);res.end('Not in published fixture')}
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
try{
 const uri='http://127.0.0.1:'+server.address().port+base
 const slash=await fetch(uri)
 assert.equal(slash.status,200)
 assert.equal(await slash.text(),html)
 const candidates=[...files.keys()].sort()
 for(let i=0;i<candidates.length;i+=6)await Promise.all(candidates.slice(i,i+6).map(async name=>{
  const m=files.get(name)
  const r=await fetch(uri+name.split('/').map(encodeURIComponent).join('/'))
  assert.equal(r.status,200)
  assert.equal(r.headers.get('content-type'),m.type)
  assert.equal(hash(Buffer.from(await r.arrayBuffer())),m.sha256)
 }))
 assert.equal((await fetch(uri+'authoring/')).status,404)
 const all=[...files].sort((a,b)=>b[1].bytes-a[1].bytes)
 const info={
  invariants:'Local HTTP and static packaging only. Not a remote or logged-out test.',
  assetCount:all.length,totalBytes:all.reduce((s,[,m])=>s+m.bytes,0),largest:{path:all[0][0],...all[0][1]},
  pathsRootedAtDirectory:true,testedNestedPath:base,modelSlots:Object.keys(assembly.assets).length,modelFiles:models,
  index:files.get('index.html'),entry,noticePreserved:true,internalSourceOrCredentialsIncluded:false
 }
 if(report)await fs.writeFile(report,JSON.stringify(info,null,2)+'\n',{flag:'wx'})
 console.log(JSON.stringify(info,null,2))
}finally{await new Promise(resolve=>server.close(resolve))}

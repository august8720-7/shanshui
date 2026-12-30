// Optional local benchmark. Ships separately from the game; reads a single
// byte-verified copy. No extension, browser debug port, telemetry or uploads.
import {readFileSync,statSync} from 'node:fs'
import {createServer} from 'node:http'
import {resolve,extname} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const expected='a95f0a383b15a0713eeb98b8a5cd60fbf742698a09b3614c3f001b2ba909f827'
const p=resolve(process.argv[2]||'exports/WestLake-Dot03.html')
const ok='请指定完整的 WestLake-Dot03.html 文件。此工具只读取交付版原文件。'
const port=Number(process.argv[3]||3073)
assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535,'端口应在 1024 至 65535 之间')
const host='127.0.0.1:'+port
let scene
try {
  const f=statSync(p)
  assert.ok(f.isFile()&&extname(p).toLowerCase()==='.html'&&f.size===58287196)
  scene=readFileSync(p)
  assert.equal(createHash('sha256').update(scene).digest('hex'),expected)
}catch{
  console.error(ok+'\n示例：node dot/dot03-device.mjs "D:\\WestLake-Dot03.html"')
  process.exit(1)
}
const files=new Map([
  ['/',[readFileSync(new URL('./dot03-device.html',import.meta.url)),'text/html']],
  ['/metrics.mjs',[readFileSync(new URL('./dot03-metrics.mjs',import.meta.url)),'text/javascript']],
  ['/lake',[scene,'text/html']]
])
const serve=createServer((req,res)=>{
  const item=files.get(req.url.split('?')[0])
  if(req.headers.host!==host||!['HEAD','GET'].includes(req.method)||!item){
    res.writeHead(404);res.end();return
  }
  const [body,kind]=item
  res.writeHead(200,{'Content-Type':kind+'; charset=utf-8','Content-Length':body.length,
    'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
    'Content-Security-Policy':"frame-ancestors 'self'; form-action 'none'; connect-src 'self' data: blob:",
    'X-Frame-Options':'SAMEORIGIN'})
  res.end(req.method==='GET'?body:undefined)
})
serve.on('error',e=>{console.error(e.code==='EADDRINUSE'?'端口被占用。请在文件路径后加上其他端口号。':e.message);process.exitCode=1})
serve.listen(port,'127.0.0.1',()=>{
  console.log('西湖漫游 · 本机绘制间隔\nhttp://'+host+'/\n仅本机访问；Ctrl+C 结束。')
})

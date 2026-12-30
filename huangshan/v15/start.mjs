// No install, no network requests outside this computer. Only regular files
// directly inside site/ are served. Node.js 20+; automatic port by default.
import {createServer} from 'node:http'
import {createReadStream,readdirSync,statSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {extname,join,resolve} from 'node:path'
import {spawn} from 'node:child_process'
const site=resolve(process.env.SITE||fileURLToPath(new URL('./site/',import.meta.url)))
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.bin':'application/octet-stream','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.avif':'image/avif','.svg':'image/svg+xml','.ico':'image/x-icon','.json':'application/json; charset=utf-8','.md':'text/plain; charset=utf-8','.txt':'text/plain; charset=utf-8','.csv':'text/csv; charset=utf-8','.pdf':'application/pdf','.woff2':'font/woff2'}
export async function serve(port=0){
 const names=new Set(readdirSync(site,{withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('.')&&types[extname(f.name)]).map(f=>f.name))
 const server=createServer((req,res)=>{
    const fail=(n,msg)=>{res.writeHead(n,{'Content-Type':'text/plain; charset=utf-8'});res.end(msg)}
    if(req.method!=='GET'&&req.method!=='HEAD')return fail(405,'只提供本地预览。')
    if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host||''))return fail(403,'请从本机打开。')
    let p
    try{p=decodeURIComponent(String(req.url).split('?')[0]).slice(1)||'index.html'}catch{return fail(400,'地址不正确。')}
    if(!names.has(p))return fail(404,'没有这份导览资料。')
    const path=join(site,p)
    let size
    try{size=statSync(path).size}catch{return fail(404,'文件未找到。')}
    res.writeHead(200,{'Content-Type':types[extname(p)],'Content-Length':size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
    if(req.method==='HEAD')res.end()
    else createReadStream(path).on('error',()=>res.destroy()).pipe(res)
 })
 await new Promise((ok,bad)=>{server.once('error',bad);server.listen({host:'127.0.0.1',port},ok)})
 const url='http://127.0.0.1:'+server.address().port+'/'
 return {url,close:()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))}}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const port=Number(process.argv.find((a,i)=>i>=2&&/^\d+$/.test(a))||0)
 const {url}=await serve(port)
 console.log('\n黄山漫游 · 本机预览\n三维场景   '+url+'\n平面与行程 '+url+'trip.html\n按 Ctrl + C 结束预览。\n')
 if(process.argv.includes('--open')){
    const [app,args]=process.platform==='win32'?['rundll32.exe',['url.dll,FileProtocolHandler',url]]:process.platform==='darwin'?['open',[url]]:['xdg-open',[url]]
    spawn(app,args,{windowsHide:true,detached:true,stdio:'ignore'}).on('error',()=>console.log('请复制上面的本机链接，在浏览器里打开。')).unref()
 }
}


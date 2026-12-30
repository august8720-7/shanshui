// Optional, read-only download route for a private review. When DELIVERY is unset
// even a release sitting next to the project is never served. Only explicitly
// listed top-level files and the release index are included.
import fs from 'node:fs'
import path from 'node:path'
const types={'.zip':'application/zip','.blend':'application/octet-stream','.html':'text/html; charset=utf-8','.mp4':'video/mp4','.md':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.py':'text/plain; charset=utf-8'}
const page='下载与使用.html'
export function openShelf(folder){
 const valid=new Map()
 if(!folder)return valid
 const dir=path.resolve(folder)
 const listing=path.join(dir,'files.json')
 if(!fs.existsSync(listing))return valid
 const catalog=JSON.parse(fs.readFileSync(listing,'utf8'))
 if(catalog.schema!==1)throw Error('Unsupported release layout')
 for(const name of [page,'files.json','SHA256SUMS.txt',...catalog.files.map(item=>item.name)]){
  const ext=path.extname(name)
  if(!types[ext]||path.basename(name)!==name||/[\\/\r\n]/.test(name))throw Error('Unexpected release filename')
  const file=path.join(dir,name),stat=fs.lstatSync(file,{throwIfNoEntry:false})
  if(!stat?.isFile())continue
  const info={file,name,ext,type:types[ext],size:stat.size}
  valid.set('/downloads/'+encodeURIComponent(name),info)
  if(name===page)valid.set('/downloads/',info)
 }
 return valid
}
export function download(shelf,key,req,res){
 if(!key.startsWith('/downloads')||!shelf.size)return false
 if(key==='/downloads'){
  res.writeHead(302,{Location:'/downloads/'});res.end();return true
 }
 let item
 try{item=shelf.get('/downloads/'+encodeURIComponent(decodeURIComponent(key.slice(11))))}catch{return false}
 if(!item||!['HEAD','GET'].includes(req.method))return false
 const {file,name,size,ext,type}=item
 res.setHeader('Content-Type',type)
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Accept-Ranges','bytes')
 res.setHeader('Cache-Control','private,no-cache')
 if(name!==page&&!['.jpg','.png','.mp4','.txt','.md','.json'].includes(ext))
  res.setHeader('Content-Disposition',"attachment; filename*=UTF-8''"+encodeURIComponent(name))
 let start=0,end=size-1,status=200
 const range=req.headers.range
 if(range){
  const numbers=/^bytes=(\d*)-(\d*)$/.exec(range.trim())
  if(!numbers||!(numbers[1]||numbers[2]))start=size
  else if(!numbers[1])start=Math.max(0,size-Number(numbers[2]))
  else{start=Number(numbers[1]);if(numbers[2])end=Math.min(end,Number(numbers[2]))}
  if(start>=size||end<start){
   res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return true
  }
  status=206
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 }
 res.setHeader('Content-Length',end-start+1)
 res.writeHead(status)
 if(req.method==='HEAD'||size===0){res.end();return true}
 const stream=fs.createReadStream(file,{start,end})
 stream.on('error',e=>res.destroy(e))
 res.once('close',()=>stream.destroy())
 stream.pipe(res)
 return true
}

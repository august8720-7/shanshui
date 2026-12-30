import {unzipSync} from 'fflate'
const boot=import.meta.env.BOOT
const params=new URLSearchParams(location.search)
const hd=params.get('quality')==='high'||params.has('studio')
const status=document.getElementById('status')
const fill=document.getElementById('fill')
const button=document.createElement('button')
button.style.cssText='padding:9px 19px;border-radius:22px;background:#174c40;color:#fff;font-size:14px;cursor:pointer'
button.textContent=hd?'切换快速加载':'重新加载 · 节能画质'
button.onclick=()=>{
 const next=new URL(location.href)
 next.searchParams.delete('studio')
 next.searchParams.set('quality','eco')
 if(next.href===location.href)location.reload()
 else location.replace(next)
}
function offerRetry(){
 if(!document.body.dataset.ready&&!status.querySelector('button'))status.after(button)
}
let timer
function watch(){
 clearTimeout(timer)
 button.remove()
 if(!document.body.dataset.ready&&!status.querySelector('button'))timer=setTimeout(offerRetry,16000)
}
const observer=new MutationObserver(watch)
observer.observe(status,{subtree:true,childList:true,characterData:true})
observer.observe(document.body,{attributes:true,attributeFilter:['data-ready']})
watch()

// One bounded request with byte progress instead of a barrier on 30 full textures.
async function load(){
 const controller=new AbortController()
 const timeout=()=>setTimeout(()=>controller.abort(),22000)
 let idle=timeout()
 try{
  const response=await fetch(boot.url,{signal:controller.signal})
  if(!response.ok)throw Error('HTTP '+response.status)
  const reader=response.body.getReader(),buffer=new Uint8Array(boot.size)
  let n=0
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   clearTimeout(idle);idle=timeout()
   buffer.set(value,n);n+=value.length
   status.textContent='载入湖区与贴图 · '+Math.round(n/boot.size*100)+'%'
   fill.style.width=(5+7*n/boot.size)+'%'
  }
  if(n!==buffer.length)throw Error('Incomplete response')
  const data=unzipSync(buffer),assets={}
  for(const [key,bytes] of Object.entries(data)){
   if(key==='lake.bin'){
    let s=''
    for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
    assets[key]='data:application/octet-stream;base64,'+btoa(s)
   }else{
    const mime='image/'+key.split('.').pop().replace('jpg','jpeg')
    assets[key]=URL.createObjectURL(new Blob([bytes],{type:mime}))
   }
  }
  window.__embedded=assets
 }finally{clearTimeout(idle)}
}
async function start(){
 if(!hd){
  status.textContent='正在载入湖区与贴图'
  try{await load()}catch(error){
   console.warn('重试湖区数据',error)
   status.textContent='网络较慢，正在重试'
   await load()
  }
  if(!params.has('quality')){
   const url=new URL(location.href)
   url.searchParams.set('quality','auto')
   history.replaceState(history.state,'',url)
  }
 }
 status.textContent='启动三维场景'
 await import(boot.main)
}
start().catch(error=>{
 console.error(error)
 status.textContent='湖区资源加载失败，请检查网络后重试'
 observer.disconnect()
 offerRetry()
})

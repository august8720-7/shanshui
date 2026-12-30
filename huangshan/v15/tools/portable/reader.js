/* Single-file offline reader. Does not register a worker or use persistent storage.
   Private https://local.invalid is only a URL parsing base, never a fetch destination. */
(()=>{
 'use strict'
 const splash=document.getElementById('splash'),message=document.getElementById('message'),retry=document.getElementById('retry')
 const node=document.getElementById('package')
 const pack=JSON.parse(node.textContent);node.remove()
 const {pages,assets}=pack
 const origin='https://local.invalid'
 const $url=x=>new URL(x,origin+'/index.html')
 const normal=x=>{if(x.origin!==origin)return null;x.pathname=x.pathname==='/'?'/index.html':x.pathname;return x}
 const screen=u=>u?.origin===origin&&Object.hasOwn(pages,u.pathname.slice(1))
 const supports=u=>u?.origin===origin&&Object.hasOwn(assets,u.pathname.slice(1))
 const link=u=>'#'+u.pathname.slice(1)+u.search+u.hash
 const uri=u=>u.pathname+u.search+u.hash
 let serial=0,live=null,frame=null,timer,external=location.hash
 const resolve=x=>normal(new URL(x,live||origin+'/index.html'))
 const pool=new Map()
 function blob(raw){
   const u=resolve(raw)
   if(!supports(u))throw Error('找不到离线资源：'+String(raw).slice(0,100))
   const n=u.pathname.slice(1)
   if(pool.has(n))return pool.get(n)
   const [type,data]=assets[n]
   const s=atob(data),a=new Uint8Array(s.length)
   for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i)
   const url=URL.createObjectURL(new Blob([a],{type}))
   pool.set(n,url)
   return url
 }
 function download(u){
   if(!supports(u))return
   const n=u.pathname.slice(1)
   if(!/\.(md|txt|jpg|png|csv)$/i.test(n))return
   const a=document.createElement('a')
   a.download=n;a.href=blob(n);a.style.display='none'
   document.body.appendChild(a);a.click();a.remove()
 }
 function parse(){
   try{
     const raw=location.hash.slice(1)
     if(!raw)return $url('index.html'+location.search)
     const u=normal($url(raw))
     if(screen(u))return u
     if(/^(place=|walk=|route=|sun=|ride=|detail=|snow=|sat=)/.test(raw))return $url('index.html'+location.search+'#'+raw)
     if(/^(at=|explore|east|hotel|dawn|south|descent|official|transfer|closures|compare\b)/.test(raw))return $url('trip.html'+location.search+'#'+raw)
   }catch{}
   return $url('index.html')
 }
 function setURL(u,replace){
   const suffix=link(u)
   if(location.hash!==suffix){
     try{history[replace?'replaceState':'pushState']({},'',suffix)}catch{}
   }
   external=location.hash
 }
 function warn(detail){
   console.warn('黄山离线版：',String(detail).slice(0,220))
   if(!splash.hidden){
     message.textContent='此浏览器未能载入当前画面。请使用较新的 Edge 或 Chrome 打开下载好的文件。'
     retry.hidden=false
   }
 }
 function loaded(title){
   clearTimeout(timer)
   document.title=(title||'黄山漫游')+(title?.includes('V14')?'':' · V14')+' · 离线版'
   splash.hidden=true
   if(frame&&!frame.hasAttribute('aria-busy'))frame.focus({preventScroll:true})
 }
 function track(u){if(screen(u)&&u.pathname===live?.pathname){live=u;setURL(u,true)}}
 function render(u){
   if(!screen(u))return
   live=u
   const k=++serial
   clearTimeout(timer)
   splash.hidden=false;retry.hidden=true
   message.textContent=u.pathname==='/index.html'?'正在打开离线沙盘…':'正在展开离线导览…'
   timer=setTimeout(()=>{if(k===serial)warn('加载超时')},12000)
   if(frame){frame.remove();frame=null}
   try{
     const source=pages[u.pathname.slice(1)].replace(/\[%HS:([a-z0-9_.-]+)%\]/gi,(_,name)=>blob(name))
     frame=document.createElement('iframe')
     frame.title='黄山离线导览';frame.id='walk';frame.setAttribute('referrerpolicy','no-referrer')
     frame.srcdoc=source
     document.body.appendChild(frame)
   }catch(e){warn(e.message)}
 }
 function go(u,replace=false){
   if(!screen(u))return
   setURL(u,replace)
   render(u)
 }
 function back(){
    if(location.hash===external)return
    external=location.hash
    const u=parse()
    if(!live||uri(live)!==uri(u))render(u)
 }
 Object.defineProperty(window,'__HUANGSHAN',{value:Object.freeze({
   session:()=>serial,get:()=>new URL(live),go,track,blob,screen,supports,download,loaded,warn,resolve
 })})
 addEventListener('hashchange',back)
 addEventListener('popstate',back)
 retry.onclick=()=>go($url('trip.html'+(live?.search||'')+'#explore'))
 render(parse())
})()

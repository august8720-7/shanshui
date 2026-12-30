// Runs before each screen's own code; virtual navigation never fetches a URL.
(()=>{
 'use strict'
 const host=parent.__HUANGSHAN
 const id=host.session()
 const live=()=>host.session()===id
 const get=()=>host.get()
 const resolve=x=>host.resolve(x)
 const go=target=>{if(live())host.go(resolve(target))}
 const loc={
   get href(){return get().href},set href(v){go(v)},get pathname(){return get().pathname},
   get protocol(){return get().protocol},get search(){return get().search},get hash(){return get().hash},
   assign:go,replace:target=>{if(live())host.go(resolve(target),true)}
 }
 const save=target=>{if(live())host.track(resolve(target))}
 const api={location:loc,history:{replaceState:(_,__,url)=>save(url)},blob:n=>host.blob(n)}
 Object.defineProperty(window,'__HH',{value:Object.freeze(api)})
 function up(){
   // Same-document targets in the source index and field card. Resolve
   // only literal IDs, never HTML, CSS selectors, objects or redirect URLs.
   const id=get().hash.slice(1)
   if(!/^[a-zA-Z][a-zA-Z0-9_-]{0,89}$/.test(id))return
   const node=document.getElementById(id)
   if(node)node.scrollIntoView({block:'start'})
 }
 document.addEventListener('DOMContentLoaded',()=>{
   if(!live())return
   host.loaded(document.title)
   if(get().pathname==='/winter-check.html'||get().pathname==='/sources.html')requestAnimationFrame(up)
 })
 addEventListener('click',e=>{
   if(!live()||e.defaultPrevented)return
   const a=e.target.closest?.('a[href]')
   if(!a)return
   const s=a.getAttribute('href')
   if(!s||s==='#')return
   if(/^(tel|mailto):/i.test(s))return
   if(/^https?:/i.test(s)&&!s.startsWith(get().origin+'/')){
     a.setAttribute('target','_blank');a.setAttribute('rel','noopener noreferrer')
     return
   }
   if(s.startsWith('blob:')||s.startsWith('data:'))return
   e.preventDefault()
   if(s.charAt(0)==='#'&&/^(\/winter-check|\/sources)\.html$/.test(get().pathname)){
     save(s);up();dispatchEvent(new Event('hashchange'))
     return
   }
   const v=resolve(s)
   if(host.screen(v))go(v.href)
   else if(host.supports(v))host.download(v)
 })
 addEventListener('error',e=>{if(live()&&e.message)host.warn(e.message)})
})()

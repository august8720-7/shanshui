// Transfer only simulated closures. Ignore unrecognised names, malformed indices
// and any attempt to relax a published closure. No durable user storage is used.
const codes=['east','yungu','yuping','taiping','xihai']
export function handover({edges,route,network,cable,labels,from=location.search}){
 const query=new URLSearchParams(from),blocked=route.blocked
 const parse=name=>(query.get(name)||'').split(',').slice(0,edges.length)
 const isBlocked=e=>blocked.has(e.a+'|'+e.b)||blocked.has(e.b+'|'+e.a)
 for(let k of parse('ban')){
    if(!/^\d{1,3}$/.test(k))continue
    const e=edges[+k]
    if(e&&!e.closed)blocked.add(e.a+'|'+e.b)
 }
 for(let s of parse('stop')){
    const line=cable.lines[codes.indexOf(s)]
    if(!line||line.closed)continue
    line.sim=true;blocked.add(line.name)
    const item=labels.find(l=>l.name===line.name)
    if(item){item.e.classList.add('closed');item.e.append(' · 停');item.w=item.e.offsetWidth}
 }
 network.restrict(blocked)
 function suffix(){
   const stop=codes.filter((_,i)=>blocked.has(cable.lines[i].name))
   const ban=edges.flatMap((e,i)=>!e.closed&&isBlocked(e)?[i]:[])
   const s=[ban.length?'ban='+ban.join(','):'',stop.length?'stop='+stop.join(','):''].filter(Boolean)
   // Only the 2D itinerary consumes these tokens, never the trail solver.
   for(const k of ['pace','plan','late','sun','via','origin','anchor','paper','bus']){
      const v=query.get(k)
      if(v&&(k==='bus'?/^\d{3,4}$/:/^[a-zA-Z0-9.,]{1,48}$/).test(v))s.push(k+'='+v)
   }
   return s.length?'?'+s.join('&'):''
 }
 return suffix
}



// "My trip" recovers a timed walk only when we are still on exactly the
// itinerary leg that opened the view, not on another route chosen later.
export function itineraryToken(from=location.search,fragment=location.hash){
 const q=new URLSearchParams(from),g=new URLSearchParams(fragment.slice(1))
 const origin=q.get('origin'),anchor=q.get('anchor'),walk=g.get('walk')
 if(!walk||!/^\d{1,4}(?:\.\d{1,8})?$/.test(origin||'')||Number(origin)>2880||!/^[a-zA-Z0-9.,]{1,48}$/.test(anchor||''))return ()=>false
 const leg=walk.split(',')
 return ({chosen,walked,route},selected)=>{
    if(selected||!walked||!route||chosen?.length!==leg.length)return false
    return chosen.every((name,i)=>name===leg[i])
 }
}


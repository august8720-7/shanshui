import {locations,denied,named,title,bearing,turn} from './routes.mjs'

// A destination is a node or a point on an open segment. Human-readable
// directions follow the topology; a nearby peak across a ravine cannot
// accidentally become the exit name of a switchback.
export function orientation(graph){
 const memorable=[...locations.values()].filter(q=>
   !denied.has(q.name)&&!['service','gate','junction'].includes(q.kind))
 function nearby(p){
   let best,limit=Infinity
   for(const q of memorable){
     const dist=(q.xz[0]-p.x)**2+(q.xz[1]-p.z)**2
     if(dist<limit){limit=dist;best=q}
   }
   return best?{name:best.name,d:Math.sqrt(limit),region:best.region}:{name:'黄山',d:Infinity}
 }
 const onward=new Map()
 function next(edge,sign){
   const dir=edge.id+':'+sign
   if(onward.has(dir))return onward.get(dir)
   const start=sign===1?edge.b:edge.a
   const work=[{to:start,distance:0}],seen=new Set([sign===1?edge.a:edge.b])
   while(work.length){
     work.sort((a,b)=>b.distance-a.distance)
     const v=work.pop()
     if(seen.has(v.to))continue
     seen.add(v.to)
     if(named(v.to)&&!denied.has(v.to)){
       const out={name:title(v.to),extra:v.distance,key:v.to}
       onward.set(dir,out);return out
     }
     for(const way of graph.at(v.to).links)if(!seen.has(way.to)){
       work.push({to:way.to,distance:v.distance+way.edge.length})
     }
   }
   const out={name:nearby(graph.at(start)).name+'附近',extra:0,key:start}
   onward.set(dir,out);return out
 }
 const signpost=(e,sign,goal)=>{
   const q=next(e,sign)
   if(named(sign===1?e.b:e.a))return q.name
   const tidy=q.name.replace(/(方向|东侧|门前)?岔路$/,'')
   return q.extra<36?tidy+'路口':tidy+'方向'
 }
 function locate(e,d,sign){
   const v=d<.0149?e.a:d>e.length-.0149?e.b:null
   if(e.stop)return title(e.stop.key)
   if(v&&named(v))return title(v)
   if(e.mode==='lift'&&e.corner&&Math.abs(d-e.corner)<55)return '东海索道 · 九天峰'
   if(e.label)return e.label
   const from=next(e,-sign),to=next(e,sign)
   const here=nearby(e.at(d))
   if(here.d<73)return here.name+'附近'
   const a=from.name.replace(/(?:登阶口|方向岔路|东侧岔路|门前岔路)$/,'')
   const b=to.name.replace(/(?:登阶口|方向岔路|东侧岔路|门前岔路)$/,'')
   if(a===b)return a+'步道'
   if(a.length+b.length<11)return a+'至'+b
   return here.name+'附近'
 }
 function exits(edge,d,sign,rows){
   const at=edge.at(d)
   const before=edge.at(d-sign*4)
   const heading=bearing(before,at)
   const lookup=rows.map(row=>{
     const e=row.edge,u=row.sign>0?0:e.length
     const dir=turn(heading,bearing(e.at(u),e.at(u+row.sign*7)))
     const landmark=next(e,row.sign),distance=e.length+landmark.extra
     const name=e.mode==='bus'?e.label:landmark.name
     return {...row,tip:name,turn:dir,distance}
   }).sort((a,b)=>a.turn-b.turn)
   for(const [i,q] of lookup.entries()){
     if(lookup.some(v=>v!==q&&v.tip===q.tip)){
       const j=graph.at(q.to),other=j.links.find(v=>v.edge!==q.edge&&v.to!==q.from)
       q.tip+=(other?' · 经'+next(other.edge,other.sign).name:' · 支路'+(i+1))
     }
   }
   return lookup
 }
 return {next,nearby,signpost,locate,exits}
}

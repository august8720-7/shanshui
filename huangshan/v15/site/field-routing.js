/* Same measured geometry and cost as the full 3D walk. No connections by proximity.
 * There is deliberately no aerial or service-road edge in this graph. Unconfirmed
 * platform-to-door links are reported as gaps, never charged as a walk. */
(function(root){
'use strict'
const F=root.HS_FIELD,T=root.HS_PLAN,B=root.HS_SAMPLES
const {dist,cap}=T
const area=n=>F.p[n]
const roadNames={cliff:'栈道',steps:'台阶',walk:'步道',bridge:'桥面'}
const aliases={'路口075':'鳌鱼侧断点','路口061':'玉屏侧断点','十八罗汉峰站':'东海上站','白鹅岭站':'云谷上站','玉屏站':'玉屏上站'}
const station={'十八罗汉峰站':'east','白鹅岭站':'yungu','玉屏站':'yuping','白亭站':'east','慈光阁站':'yuping','云谷寺站':'yungu','松谷站':'taiping','丹霞站':'taiping','排云溪站':'xihai','天海站':'xihai'}
const approach={'黄山东大门':'东门没有步行上山的替代通道。先核实东海索道，再从十八罗汉峰站的已绘步道试走。',
 '白亭站':'白亭是东海索道下站。这里没有直达山顶的已绘登山道。',
 '东门游客中心':'先确认东海索道；站内换乘未画成步道。',
 '九天峰站':'东海索道转角中站，不作中途下车或步行起点。',
 '慈光阁站':'下站与已绘步道之间有资料缺口。不要把车站当作登山口。',
 '云谷寺站':'下站与登山口的接驳尚未核清，不能跨空白连线。',
 '黄山南大门':'南门须乘景交去慈光阁或云谷寺，不以公路代步道。',
 '黄山北大门':'太平索道检修中，未核实入口接登山步道，不能作为缆车替代方案。',
 '西海大峡谷北口':'西海大峡谷冬封，不安排进峡谷。','西海大峡谷南口':'西海大峡谷冬封，不安排进峡谷。',
 '丹霞站':'太平索道 12 月 14–29 日停运，不能在此乘缆车。','松谷站':'太平索道 12 月 14–29 日停运。'}
const nav=new Map()
for(const e of F.net)if(!e.closed&&B.s[e.id]){
 const [m,u,d,g]=B.len[e.id]
 for(let rev of [false,true]){
   const a=rev?e.b:e.a,b=rev?e.a:e.b
   if(!nav.has(a))nav.set(a,[])
   nav.get(a).push({id:e.id,a,b,rev,m,g,u:rev?d:u,d:rev?u:d,type:e.type,way:e.w})
 }
}
function reason(n,o){
 const a=area(n)
 if(!a)return '图中没有这个已核对的地物，未安排步行。'
 if(a.closed)return a.closed+'。'
 if(approach[n])return approach[n]
 if(!nav.has(n))return '已绘步道没有接到该点。'
 if(station[n]&&o.stops.includes(station[n]))return '关联索道已模拟停运，不把本站作为乘降接驳点。'
 if(nav.get(n).every(e=>o.bans.includes(e.id)))return '通向这里的已绘步道均已模拟封闭。'
 return ''
}
const options=o=>Object.keys(F.p).filter(n=>!reason(n,o))
const valid=(e,o)=>!o.bans.includes(e.id)
function path(a,b,o){
 if(!nav.has(a)||!nav.has(b))return null
 const open=new Map([[a,0]]),seen=new Set(),pred=new Map()
 while(open.size){
  let best=Infinity,node
  for(const [n,v] of open)if(v<best){best=v;node=n}
  if(node===b)break
  open.delete(node);seen.add(node)
  for(const edge of nav.get(node)){
   if(seen.has(edge.b)||!valid(edge,o))continue
   const c=best+edge.m
   if(c<(open.get(edge.b)??Infinity)){open.set(edge.b,c);pred.set(edge.b,edge)}
  }
 }
 const part=[]
 for(let v=b;v!==a;){
   const e=pred.get(v);if(!e)return null
   part.unshift(e);v=e.a
 }
 return part
}
function xyz(ps,d){
 const b=atIndex(ps,d)
 return b.point
}
function atIndex(ps,d){
 let lo=0,hi=ps.length-1
 while(hi-lo>1){const m=(lo+hi)>>1;if(ps[m][4]<=d)lo=m;else hi=m}
 const a=ps[lo],b=ps[hi],f=cap((d-a[4])/(b[4]-a[4]||1),0,1)
 return {index:lo,point:a.map((x,i)=>x+f*(b[i]-x))}
}
const bearing=(p,q)=>(Math.atan2(q[0]-p[0],p[1]-q[1])*180/Math.PI+360)%360
const compass=a=>['北','东北','东','东南','南','西南','西','西北'][Math.round(((a%360+360)%360)/45)%8]
const angle=(a,b)=>((b-a+540)%360)-180
function turnText(turn){
 const d=Math.abs(turn),side=turn>0?'右':'左'
 return d<24?'顺着走':d<54?'向'+side+'前方':d<125?side+'转':d<155?'向'+side+'后方':'原路折回'
}
function stepAngle(e){
 const points=B.s[e.id],start=e.rev?points.at(-1):points[0],d=e.rev?Math.max(e.m-9,0):Math.min(9,e.m)
 const p=e.rev?points.toReversed?.()||[...points].reverse():points
 const i=p.findIndex(a=>e.rev?a[3]<=d+.002:a[3]>=d-.002)
 let t=p.at(-1)
 if(i>0){
   const a=p[i-1],b=p[i],u=cap((d-a[3])/(b[3]-a[3]||1),0,1)
   t=[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])]
 }
 return bearing(start,t)
}
// A label describes the nearest mapped landmark along that branch. It is not
// the text of a physical road sign. Stop at another fork unless unambiguous.
function nextLabel(edge,o){
 let e=edge,seen=new Set([e.a]),len=0
 for(let i=0;i<15;i++){
   if(seen.has(e.b))break
   len+=e.m;seen.add(e.b)
   if(area(e.b)&&!reason(e.b,o))return e.b
   const next=(nav.get(e.b)||[]).filter(a=>!seen.has(a.b)&&valid(a,o))
   if(next.length!==1||len>440)break
   e=next[0]
 }
 return '下一处分岔'
}
function fork(r,j){
 const c=r.nodes[j],e=r.chain[j],prev=r.chain[j-1]
 if(!c||!e)return null
 const rows=(nav.get(c.name)||[]).filter(a=>valid(a,r.o))
 return rows.map(a=>{
   const bearingOut=stepAngle(a),selected=a.id===e.id,back=!!prev&&a.id===prev.id
   return {id:a.id,heading:bearingOut,delta:angle(c.inAngle,bearingOut),selected,back,name:selected?c.next:nextLabel(a,r.o),kind:roadNames[a.type]}
 }).sort((a,b)=>a.delta-b.delta)
}
function short(name,idx){return area(name)?name:('第 '+(idx+1)+' 处分岔')}
function join(names,o,chain,limits){
 let m=0,u=0,d=0,g=0,time=0,repeat=0
 const used=new Set(),p=[],legs=[],nodes=[],waypointIndices=new Set(limits)
 for(let i=0;i<chain.length;i++){
  const e=chain[i],scan=B.s[e.id],speed=e.type==='steps'?48:e.type==='cliff'?43:61
  const runM=e.m/speed+e.u/10+e.d/25
  if(used.has(e.id))repeat+=e.m;used.add(e.id)
  const exits=(nav.get(e.a)||[]).filter(n=>valid(n,o))
  nodes.push({name:e.a,j:i,d:m,time,ix:Math.max(0,p.length-1),exits:exits.length,waypoint:waypointIndices.has(i)})
  const start=e.rev?scan.at(-1):scan[0]
  if(i&&dist(p.at(-1),start)>.025)return {error:'相邻步道不是同一端点，已停止计算。'}
  if(!i)p.push([start[0],start[1],start[2],0,0])
  let up=0,down=0,last=start
  for(let k=1;k<scan.length;k++){
   const a=e.rev?scan[scan.length-1-k]:scan[k],D=e.rev?e.m-a[3]:a[3],Y=a[2]-last[2]
   up+=Math.max(0,Y);down+=Math.max(0,-Y)
   p.push([a[0],a[1],a[2],time+D/speed+up/10+down/25,m+D])
   last=a
  }
  const n=e.b
  m+=e.m;u+=e.u;d+=e.d;g+=e.g;time+=runM
  p.at(-1)[3]=time;p.at(-1)[4]=m
  legs.push([n,p.length-1,e.type,nav.get(n).filter(x=>valid(x,o)).length,e.id])
 }
 nodes.push({name:chain.at(-1).b,j:chain.length,d:m,time,ix:p.length-1,exits:legs.at(-1)[3],waypoint:true})
 const track={m,g,u,d,min:Math.ceil(time*o.rate),sec:time*60,p,legs}
 const choices=[],preview=[],stopNames=[]
 for(const c of nodes){
    const n=c.j,inEdge=chain[n-1],e=chain[n]
    c.inAngle=inEdge?bearing(xyz(p,c.d-Math.min(9,inEdge.m)),p[c.ix]):stepAngle(e)
    c.outAngle=e?stepAngle(e):c.inAngle
    c.turn=Math.round(angle(c.inAngle,c.outAngle))
    c.back=!!inEdge&&!!e&&e.id===inEdge.id
    c.fork=!!inEdge&&!!e&&(c.exits>2||c.back)
    c.next=nodes.slice(n+1).find(z=>area(z.name)&&(!reason(z.name,o)||z.waypoint)&&area(z.name).type!=='junction'&&area(z.name).type!=='service')?.name||names.at(-1)
    c.prefer=!!e&&!!inEdge&&(c.waypoint||c.back||c.exits>=3&&Math.abs(c.turn)>36)
    c.displayName=area(c.name)?c.name:c.fork?'岔路 '+(choices.length+1):'步道路段'
    c.instruction=e?(inEdge?(c.back?'沿原路折回':turnText(c.turn)):'向'+compass(c.outAngle)+'出发'):'到达已绘步道端点'
    if(c.fork)choices.push(c)
    if(area(c.name)&&area(c.name).type!=='junction'&&area(c.name).type!=='service'&&!reason(c.name,o))stopNames.push(c.name)
    if(!inEdge||!e||c.waypoint||c.fork&&(!preview.length||c.d-preview.at(-1).d>=34||c.prefer))preview.push(c)
 }
 // 30–50 m chords for illustration. Not a measured flight of stairs.
 let hard=null
 const step=Math.min(45,m)
 for(let i=0;i<m;i+=Math.max(5,step*.4)){
   const lo=Math.min(i,Math.max(0,m-step)),a=xyz(p,lo),b=xyz(p,lo+step),dz=b[2]-a[2]
   if(!hard||Math.abs(dz)>Math.abs(hard.dz))hard={m:step,d:lo,dz}
   if(lo+step>=m)break
 }
 const s={key:'chosen',kind:'步行',name:names[0]+' → '+names.at(-1),a:0,b:track.min,start:0,end:track.min,track,foot:true,flag:'sat',i:0,names}
 const result={custom:true,names,chain,nodes,limits,track,used,repeat,choices,preview,stopNames,hard,o,list:[s],max:track.min}
 result.at=d=>T.state(result,xyz(p,d)[3]/time*track.min)
 result.active=d=>{
   let j=0
   while(j<nodes.length-1&&nodes[j+1].d<=d+.0001)j++
   return nodes[j]
 }
 return result
}
function route(names,o=T.defaults()){
 if(!Array.isArray(names)||names.length<2||names.length>4)return {error:'请选择起点、终点，最多再加两处途经点。'}
 const chain=[],limits=[]
 for(let i=0;i<names.length;i++){
   const n=names[i],why=reason(n,o)
   if(why)return {error:(area(n)?n+'：':'')+why}
   if(i===0)continue
   const a=names[i-1]
   if(n===a)return {error:'相邻两站相同，请换个地点。往返可在中间加一站。'}
   const leg=path(a,n,o)
   if(!leg)return {error:'「'+a+'」至「'+n+'」没有连续、可用于预演的已绘步道。遇到缺口或管制就停下，不按直线连接。'}
   chain.push(...leg);limits.push(chain.length)
 }
 return join(names,o,chain,limits)
}
// The two known halves flanking the disputed section may be resumed from an exact
// playback link only. No new general graph endpoints; reject a cross-gap or a new via.
function boundary(names){
 if(!Array.isArray(names)||names.length!==2)return null
 for(const key of ['beforeGap','afterGap']){
   const [a,b]=T.tt[key]
   if(a===names[0]&&b===names[1])return {key,reverse:false}
   if(a===names[1]&&b===names[0])return {key,reverse:true}
 }
 return null
}
function resume(names,o=T.defaults()){
 const h=boundary(names)
 if(!h)return route(names,o)
 const limit=F.r[h.key].legs.map(l=>l[4]);if(h.reverse)limit.reverse()
 const chain=path(names[0],names[1],o)
 if(!chain||chain.length!==limit.length||chain.some((e,i)=>e.id!==limit[i]||F.net[e.id].closed)){
   return {error:'该侧步道现在不连通，不跨越百步云梯待核段。'}
 }
 const r=join(names,o,chain,[chain.length])
 if(!r.error)r.boundary=h.key
 return r
}
function empty(o){return {o,list:[],used:new Set(),custom:true}}
function compare(o=T.defaults()){
 const list=['排云型旅','白云宾馆'].map(n=>route(['白鹅岭站',n],o))
 const r=empty(o);r.list=list.flatMap((a,i)=>a.error?[]:[{...a.list[0],flag:i?'other':'sat',future:i===1}])
 for(const a of list)for(const id of a.used||[])r.used.add(id)
 return {list,plan:r}
}
root.HS_ROUTES={route,resume,boundary,options,empty,compare,compass,reason,turnText,fork,roadNames,aliases,station,atIndex}
})(typeof window==='undefined'?globalThis:window);


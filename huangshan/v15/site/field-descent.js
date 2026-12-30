/* Optional exit comparison. Use only the three inspected chains; never infer that a
 * route is clear on the day or substitute a shortest-path detour in a named preview.
 * These records depend on the exact field-net / 3D data revision. */
(function(root){
'use strict'
const F=root.HS_FIELD,T=root.HS_PLAN,R=root.HS_ROUTES
const choices={
 ridge:{
   title:'经光明顶',short:'飞来石 · 光明顶',station:'白鹅岭站',service:'yungu',lift:'云谷索道',exit:'云谷寺站',
   parts:[
    {key:'toRidge',names:['排云型旅','飞来石','光明顶'],ids:[20,14,13,104,103,139,138,180,173,172,170],name:'排云 → 飞来石 → 光明顶',note:'若核实主脊开放，沿排云亭方向岔路、排云亭东侧岔路前往飞来石，不下峡谷。遇雾、风雪、结冰就停止，听现场安排。'},
    {key:'toYungu',names:['光明顶','白鹅岭站'],ids:[170,101,100,156,99,39,37,36,38,35,34],name:'光明顶 → 白鹅岭站',note:'朝白鹅岭、云谷索道方向，不走海心亭、鳌鱼洞。白鹅岭与白鹅岭站是两个点，以下行购票处的现场指示为准。'}
   ]
 },
 north:{
   title:'经黑虎松',short:'团结松 · 黑虎松',station:'白鹅岭站',service:'yungu',lift:'云谷索道',exit:'云谷寺站',
   parts:[
    {key:'toYungu',names:['排云型旅','黑虎松','白鹅岭站'],ids:[20,14,15,146,106,105,75,74,77,76,80,81,84,83,87,30,29,35,34],name:'排云 → 黑虎松 → 白鹅岭站',note:'向西海饭店、团结松和黑虎松方向走。在黑虎松附近找云谷索道，不走石笋矼、东海索道方向。北楼旁楼廓和已绘步道有局部重合，以现场为准。'}
   ]
 },
 eastback:{
   title:'东海原侧下山',short:'黑虎松 · 轩辕云道',station:'十八罗汉峰站',service:'east',lift:'东海索道',exit:'白亭站',
   parts:[
    {key:'toEast',names:['排云型旅','黑虎松','十八罗汉峰站'],ids:[20,14,15,146,106,105,75,74,77,76,80,81,84,83,87,88,91,89,10,12],name:'排云 → 黑虎松 → 东海上站',note:'仅当轩辕云道反向通行及东海下行均获确认。大段重走昨日路。西海饭店旁步道看现场，黑虎松后往东海站方向，不下云谷。'}
   ]
 }
}
function dayOne(o){
 const first=T.itinerary({...o,route:'stay'})
 const history=first.by.hotel?first.list.filter(s=>s.foot&&s.a<1440).flatMap(s=>s.track.legs):[]
 return {ids:new Set(history.map(l=>l[4])),known:!!first.by.hotel,first}
}
function route(id,o=T.defaults(),history=null){
 const v=Object.hasOwn(choices,id)?choices[id]:null
 if(!v)return {error:'没有这条已复核的备选方案。'}
 const stop=v.service==='yungu'?'云谷':'东海'
 if(o.stops.includes(v.service))return {...v,id,error:stop+'索道模拟停运，本方案不作接驳。'}
 const missing=v.parts.some(x=>x.ids.some(i=>o.bans.includes(i)||!F.net[i]||F.net[i].closed))
 if(missing)return {...v,id,error:'本方案含封闭路段，不推测绕行。'}
 const walk=(names,ids)=>{
   const r=R.route(names,o)
   if(r.error)return r
   if(r.chain.length!==ids.length||r.chain.some((e,i)=>e.id!==ids[i]))return {error:'当前路网与已核路线不符，不自动换道。'}
   return r
 }
 const fullNames=v.parts.flatMap((t,j)=>t.names.slice(j?1:0)),ids=v.parts.flatMap(p=>p.ids)
 const full=walk(fullNames,ids)
 if(full.error)return {...v,id,error:full.error}
 const parts=[]
 let allocated=0,raw=0
 for(const x of v.parts){
   const w=walk(x.names,x.ids)
   if(w.error)return {...v,id,error:w.error}
   raw+=w.track.sec*o.rate/60
   // One ceiling for the complete route, not one extra minute per leg.
   const next=Math.ceil(raw)
   parts.push({...x,walk:w,minutes:next-allocated});allocated=next
 }
 const h=history||dayOne(o)
 const overlap=h.known?full.chain.reduce((m,e)=>m+(h.ids.has(e.id)?e.m:0),0):null
 return {...v,...full,id,parts,overlap,historyKnown:h.known,gateGap:F.p[v.station].gap,hotelGap:F.p['排云型旅'].gap,rest:id==='ridge'?25:0}
}
function pair(o=T.defaults()){
 const hist=dayOne(o)
 const list=['ridge','north'].map(id=>route(id,o,hist)),east=route('eastback',o,hist)
 const p=R.empty(o);p.dual=true
 for(const [i,a] of list.entries()){
   if(a.error)continue
   p.list.push({...a.list[0],flag:i?'other':'sat',future:i===1})
   for(const id of a.used)p.used.add(id)
 }
 return {list,plan:p,east,historyKnown:hist.known,origin:'排云型旅',station:'白鹅岭站'}
}
function at(r,minutes){
 if(!r||r.error)return null
 const t=T.cap(Number(minutes)||0,0,r.track.min)
 const p=T.state(r,t),n=r.nodes.filter(a=>a.d>p.pt[4]+.1&&(a.waypoint||F.p[a.name]&&F.p[a.name].type!=='junction'&&F.p[a.name].type!=='service'))[0]
 return {...p,left:r.track.min-t,done:t>=r.track.min,nextName:n?.name||r.names.at(-1)}
}
function split(pair){
 const [a,b]=pair.list
 if(!a||!b||a.error||b.error)return null
 let j=0
 while(j<Math.min(a.chain.length,b.chain.length)&&a.chain[j].id===b.chain[j].id&&a.chain[j].a===b.chain[j].a)j++
 const point=a.nodes[j]
 return {meters:point.d,name:point.name,absolute:point.time*pair.plan.o.rate,heading:[a.nodes[j].outAngle,b.nodes[j].outAngle],positions:pair.list.map(r=>r.at(point.d))}
}
root.HS_DESCENT={choices,route,pair,dayOne,at,split}
})(typeof window==='undefined'?globalThis:window);


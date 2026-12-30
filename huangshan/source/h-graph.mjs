
/* Huangshan H — policy-preserving choices over the graph already served by G.
   Only display / input adapters. No new edges, trails, GPS, or opening rules. */
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const DISTANCE_EPS=.025
// Keep the next decision in route distance, including the final metre before a fork.
export const isFork=s=>s.exits?.length>2
export const forkHere=c=>c.route?.stops.find(s=>isFork(s)&&Math.abs(s.d-c.d)<=DISTANCE_EPS)
export const nextFork=c=>c.route?.stops.find(s=>isFork(s)&&s.d>c.d)
export const remainingLabel=d=>d>0&&d<1?'不足 1 米':meters(d)
export function departure(path,incoming){
 const a=path.at(0),b=path.at(Math.min(6,path.length))
 const heading=northLocal(b.x-a.x,b.z-a.z)
 if(!incoming)return heading.text
 const angle=(heading.degree-incoming.degree+360)%360
 const turn=['↑ 直行','↗ 右前','→ 右转','↘ 右后','↓ 回转','↙ 左后','← 左转','↖ 左前'][Math.round(angle/45)%8]
 return turn+' · '+heading.text
}
export const visibleName=n=>typeof n==='string'&&n.length>0&&!/^路口\d{3,}$/.test(n)
export const shortName=n=>visibleName(n)?n.replace(/^黄山(?=[东西南北]大门)/,'').replace('十八罗汉峰站','十八罗汉峰站'):'步道路口'
export const meters=x=>Number.isFinite(x)?(x>999?(x/1000).toFixed(x>10000?1:2)+' 公里':Math.max(0,Math.round(x))+' 米'):''
// A title describes the current location. A map pin may carry a place
// name only beside the actual stop, never the last endpoint visited.
export function trailLabel({route,d}){
 const stops=route?.stops
 if(!stops?.length||!Number.isFinite(d))return '已绘步道'
 let previous,next
 for(const s of stops){
   if(!visibleName(s.name))continue
   if(s.d<=d)previous=s
   else{next=s;break}
 }
 const closest=!next||previous&&d-previous.d<=next.d-d?previous:next
 if(!closest)return '已绘步道'
 if(Math.abs(closest.d-d)<2)return shortName(closest.name)
 if(previous&&next)return shortName(previous.name)+'至'+shortName(next.name)
 return shortName(closest.name)+'方向步道'
}
export function pointSegment(x,z,a,b){
 const X=b.x-a.x,Z=b.z-a.z,t=clamp(((x-a.x)*X+(z-a.z)*Z)/(X*X+Z*Z||1))
 const at={x:a.x+t*X,z:a.z+t*Z,y:a.y+t*(b.y-a.y),d:a.d+t*(b.d-a.d)}
 return {t,at,gap:Math.hypot(x-at.x,z-at.z)}
}
const yFrom=(r,d,network,approx)=>typeof network.alongRoad==='function'?network.alongRoad(r,d).y:approx
function certifiedPair(route,r,inverse=false){
 const e=r.e,n=inverse?[e.b,e.a]:[e.a,e.b]
 const p=route.policy.plan(n)
 if(p?._roads?.length!==1||p._roads[0]!==r)return null
 return {names:n,route:p,inverse}
}
export function mapGraph({network,route}){
 const roads=network.roads||[],index=new Map(),step=96,intern=new WeakMap()
 const at=(x,z)=>Math.floor(x/step)+':'+Math.floor(z/step)
 for(const [id,r] of roads.entries()){
   for(let i=0;i+1<r.pts.length;i++){
     const p=r.pts[i],q=r.pts[i+1],o={r,p,q,i,id}
     for(let a=Math.floor(Math.min(p.x,q.x)/step);a<=Math.floor(Math.max(p.x,q.x)/step);a++){
       for(let b=Math.floor(Math.min(p.z,q.z)/step);b<=Math.floor(Math.max(p.z,q.z)/step);b++){
         const k=a+':'+b;if(!index.has(k))index.set(k,[]);index.get(k).push(o)
       }
     }
   }
 }
 function closed(r){return r.e.closed||network.excluded?.(r.e,route.blocked)||false}
 let policyToken=''
 function token(){
   return [...route.blocked].sort().join(';')
 }
 function choices(r){
   if(closed(r))return null
   const k=token(),cached=intern.get(r)
   if(cached?.k===k)return cached.offer
   const offer=certifiedPair(route,r)||certifiedPair(route,r,true)
   intern.set(r,{k,offer});return offer
 }
 function look(x,z,radius=80,{allowRestricted=false,exclude=null,test=null}={}){
   if(!Number.isFinite(x+z+radius)||radius<0)return null
   let closest=null
   for(let a=Math.floor((x-radius)/step);a<=Math.floor((x+radius)/step);a++){
     for(let b=Math.floor((z-radius)/step);b<=Math.floor((z+radius)/step);b++){
       for(const {r,p,q,i,id} of index.get(a+':'+b)||[]){
          // Many probes near a bank or steep trail fit inside a few metres.
          // Eliminate segments outside their bounding square before computing
          // the projection. Keep original traversal order and tie policy.
          const bound=closest?closest.gap:radius
          if(Math.max(p.x,q.x)<x-bound||Math.min(p.x,q.x)>x+bound||
             Math.max(p.z,q.z)<z-bound||Math.min(p.z,q.z)>z+bound||exclude?.has(r))continue
          const d=pointSegment(x,z,p,q)
          if(d.gap>radius||closest&&d.gap>closest.gap-DISTANCE_EPS)continue
          const off=d.at.d,offer=choices(r)
          if(!offer&&!allowRestricted)continue
          const record={r,i,id,offer,at:{...d.at,y:yFrom(r,off,network,d.at.y)},gap:d.gap}
          if(test&&!test(record))continue
          closest=record
       }
     }
   }
   return closest
 }
 function seek(record,inverse=false){
   const active=record&&choices(record.r)
   if(!active||!Number.isFinite(record.at?.d))return null
   const offer=inverse?certifiedPair(route,record.r,!active.inverse)||active:active
   return {names:offer.names,route:offer.route,d:clamp(offer.inverse?record.r.length-record.at.d:record.at.d,0,offer.route.length)}
 }
 function inProgress(record){
   const c=route.cursor
   if(!c?.route||!record?.offer)return null
   const out=[]
   for(let i=0;i<c.route._roads.length;i++){
      if(c.route._roads[i]!==record.r)continue
      const l=c.route.legs[i]
      const d=l.d+(l.a===record.r.e.a?record.at.d:record.r.length-record.at.d)
      out.push(clamp(d,0,c.route.length))
   }
   return out.sort((a,b)=>Math.abs(a-c.d)-Math.abs(b-c.d))[0]??null
 }
 function edgeAt(key,t){
   const r=roads[key]
   if(!r||!Number.isFinite(t))return null
   const d=clamp(t)*r.length,p=network.alongRoad(r,d)
   return {r,at:{x:p.x,y:p.y,z:p.z,d},offer:choices(r)}
 }
 function nextArms(name,back='',limit=3){
   const graph=network.adj
   const options=[]
   for(const arm of graph.get(name)||[]){
      if(arm.b===back||!choices(arm.road))continue
      const confirmed=route.policy.plan([name,arm.b]);if(!confirmed||confirmed._roads[0]!==arm.road)continue
      let end=arm.b,old=name,turn=arm,visited=new Set([name,arm.b]),d=arm.road.length
      while(!visibleName(end)&&d<720&&visited.size<=14){
         const choices2=(graph.get(end)||[]).filter(k=>k.b!==old&&!visited.has(k.b)&&!!choices(k.road))
         if(choices2.length!==1)break
         turn=choices2[0]
         visited.add(turn.b);old=end;end=turn.b;d+=turn.road.length
      }
      const longer=end===arm.b?confirmed:route.policy.plan([name,end])
      const complete=longer?._roads[0]===arm.road?longer:confirmed
      const target=complete.legs.at(-1).b
      options.push({name:shortName(target),names:[name,target],d:0,up:complete.up,length:complete.length,rough:arm.road.e.type})
   }
   return options.sort((a,b)=>Number(visibleName(b.names[1]))-Number(visibleName(a.names[1]))||a.length-b.length).slice(0,limit)
 }
 function pathLandmark(name,x,z,maxNear=74,opts={}){
   const {stand=()=>true,height=()=>0,preferred=[]}=opts
   const ahead=[...preferred]
   const seen=new Set(ahead.map(n=>n.join('|')))
   for(const a of nextArms(name,'',6))if(!seen.has(a.names.join('|'))){seen.add(a.names.join('|'));ahead.push(a.names)}
   for(const names of ahead){
      const p=route.policy.plan(names)
      if(p?.length){
        const at=p.at(0),gap=Math.hypot(at.x-x,at.z-z)
        if(gap<maxNear&&stand(at.x,at.z,at.y)){return {names,route:p,d:0,gap,at}}
      }
   }
   const end=look(x,z,maxNear,{test:rec=>{
      if(!stand(rec.at.x,rec.at.z,rec.at.y))return false
      const ground=height(x,z)
      if(!Number.isFinite(ground))return false
      const rise=Math.abs(rec.at.y-ground),slope=rise/Math.max(4,rec.gap)
      return rise<16&&slope<.41
   }})
   const pick=end&&seek(end)
   return pick?{...pick,gap:end.gap,at:end.at}:null
 }
 return {look,choices,closed,seek,edgeAt,inProgress,roads,nextArms,pathLandmark}
}
export function northLocal(dX,dZ){
  const degree=(Math.atan2(dX,-dZ)*180/Math.PI+360)%360
  const text=['正北','东北','正东','东南','正南','西南','正西','西北'][Math.round(degree/45)%8]
  return {text,degree}
}
export const gates=Object.freeze({
 east:{name:'黄山东大门',label:'东大门',stage:'东门方向 · 模拟起点',entry:'白亭站',upper:'十八罗汉峰站',line:'东海索道',trail:['十八罗汉峰站','石笋矼'],
   warning:'东门图钉是交通点，并非检票口；这里只预演接驳。',signal:'可预演上山'},
 south:{name:'黄山南大门',label:'南大门',stage:'汤口方向 · 模拟起点',entry:'慈光阁站',upper:'玉屏站',line:'玉屏索道',trail:['玉屏站','迎客松'],
   warning:'南门到慈光阁是接驳示意，不沿公路安排步行。',signal:'可预演上山'},
 north:{name:'黄山北大门',label:'北大门',stage:'松谷方向 · 只看位置',entry:'松谷站',upper:'丹霞站',line:'太平索道',trail:null,
   warning:'太平索道在本演示中不开放。不能从这个点上山。',signal:'索道不开放',limited:true},
 west:{name:'黄山西大门',label:'西大门',stage:'峡谷方向 · 只看位置',entry:null,upper:null,line:null,trail:null,
   warning:'西门没有接入本演示的可走路线。不会补画穿过峡谷的路。',signal:'未接入可走线',limited:true}
})
export const gateKey=new Map(Object.entries(gates).map(([k,g])=>[g.name,k]))
export const quick=Object.freeze({
 '排云型旅':[['排云型旅','丹霞峰'],['排云型旅','排云亭']],
 '石笋矼':[['石笋矼','始信峰'],['石笋矼','十八罗汉峰站']],
 '始信峰':[['始信峰','北海'],['始信峰','石笋矼']],
 '北海':[['北海','猴子观海'],['北海','始信峰']],
 '丹霞峰':[['丹霞峰','排云型旅'],['丹霞峰','排云亭']],
 '排云亭':[['排云亭','排云型旅'],['排云亭','飞来石']],
 '光明顶':[['光明顶','飞来石'],['光明顶','白云宾馆']],
 '迎客松':[['迎客松','玉屏站']],
 '飞来石':[['飞来石','光明顶'],['飞来石','排云亭']],
 '十八罗汉峰站':[['十八罗汉峰站','石笋矼']],
 '玉屏站':[['玉屏站','迎客松']],
 '白鹅岭站':[['白鹅岭站','北海']],
 '西海饭店':[['西海饭店','排云亭'],['西海饭店','北海']]
})


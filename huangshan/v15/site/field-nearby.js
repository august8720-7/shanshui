/* 近邻并不等于可直达。方位取地物中心，首段取步道起点，耗时复用同一寻路器。
 * 不将门、站房、转角站和相距很近但分属不同连通分量的地物擅自接通。 */
(function(root){
'use strict'
const F=root.HS_FIELD,R=root.HS_ROUTES,T=root.HS_PLAN
const lines=[['白亭站','九天峰站','十八罗汉峰站'],['云谷寺站','白鹅岭站'],['慈光阁站','玉屏站'],['松谷站','丹霞站'],['排云溪站','天海站']]
const entries={
 '黄山东大门':['东海索道'],'黄山西大门':['三溪口','西海大峡谷'],
 '黄山北大门':['太平索道','北门登山步道'],'黄山南大门':['玉屏索道','云谷索道']
}
const hotels=['排云型旅','西海饭店','白云宾馆','狮林大酒店','北海宾馆','玉屏楼宾馆']
const anchors={
 '排云型旅':['丹霞峰','排云亭','丹霞站','飞来石','白鹅岭站','十八罗汉峰站'],
 '西海饭店':['排云型旅','排云亭','丹霞峰','团结松','白鹅岭站','十八罗汉峰站'],
 '白云宾馆':['海心亭','光明顶','鳌鱼峰','飞来石','白鹅岭站','玉屏站'],
 '狮林大酒店':['清凉台','猴子观海','曙光亭','北海','排云型旅','白鹅岭站','十八罗汉峰站'],
 '北海宾馆':['梦笔生花','团结松','黑虎松','排云型旅','白鹅岭站','十八罗汉峰站'],
 '玉屏楼宾馆':['迎客松','玉屏站','天都峰','莲花峰','一线天','光明顶'],
 '白鹅岭站':['排云型旅','白云宾馆','始信峰','北海','光明顶'],
 '玉屏站':['迎客松','玉屏楼宾馆','半山寺','光明顶'],
 '十八罗汉峰站':['石笋矼','始信峰','北海','排云型旅'],
 '丹霞峰':['排云型旅','排云亭','丹霞站','飞来石'],
 '排云亭':['排云型旅','丹霞峰','飞来石','西海大峡谷北口'],
 '石笋矼':['十八罗汉峰站','始信峰','黑虎松','排云型旅'],
 '光明顶':['飞来石','白云宾馆','鳌鱼峰','白鹅岭站','排云型旅','玉屏站'],
 '北海':['猴子观海','黑虎松','团结松','排云型旅','白鹅岭站','十八罗汉峰站'],
 '迎客松':['玉屏站','玉屏楼宾馆','天都峰','莲花峰','鳌鱼洞'],
 '鳌鱼洞':['鳌鱼峰','海心亭','百步云梯','迎客松'],
 '白鹅岭':['白鹅岭站','光明顶','排云型旅','白云宾馆'],
 '飞来石':['光明顶','排云亭','排云型旅','白云宾馆']
}
const own=(o,n)=>Object.hasOwn(o,n)
const is=(n)=>own(F.p,n)
const distance=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' 米'
const bearing=(a,b)=>(Math.atan2(b[0]-a[0],a[1]-b[1])*180/Math.PI+360)%360
const dir=angle=>R.compass(angle)
function precise(a){
 const dirs=['北','东','南','西'],base=Math.round(a/90),delta=Math.round(a-90*base)
 if(Math.abs(delta)<3)return dirs[base%4]
 if(Math.abs(delta)>=43)return dir(a)
 return dirs[base%4]+'偏'+dirs[(base+(delta>0?1:3))%4]+Math.abs(delta)+'°'
}
const label=n=>R.aliases[n]||n
function relation(from,to,o){
 if(!is(from)||!is(to)||from===to)return null
 const a=F.p[from],b=F.p[to],len=T.dist(a.c,b.c),angle=bearing(a.c,b.c),toDir=dir(angle)
 const route=R.route([from,to],o),r=route.track
 const data={name:to,len,dir:toDir,angle,available:!!r}
 if(r){
   const e=route.nodes[0],gap=T.dist(route.track.p[0],route.track.p.at(-1))
   Object.assign(data,{length:r.m,time:r.min,up:r.u,down:r.d,angle0:e.outAngle,head:dir(e.outAngle),detour:gap>35?r.m/gap:null})
 }else{
   const why=R.reason(to,o)||R.reason(from,o)||''
   data.reason=why||'已绘路网不连通或包含管制段'
 }
 return data
}
function near(key,o){
 if(!is(key))return []
 const p=F.p[key]
 if(['gate','service'].includes(p.type))return []
 const direct=n=>T.dist(p.c,F.p[n].c)
 const candidates=own(anchors,key)?anchors[key].filter(is):Object.keys(F.p).filter(n=>n!==key&&!['gate','service','junction'].includes(F.p[n].type)).sort((a,b)=>direct(a)-direct(b)).slice(0,4)
 return candidates.map(n=>relation(key,n,o)).filter(Boolean)
}
function install({place,launch}){
 const $=s=>document.getElementById(s),el=(n,t,c)=>{const v=document.createElement(n);if(t)v.textContent=t;if(c)v.className=c;return v}
 const btn=(t,cb,kind)=>{const b=el('button',t,kind);b.type='button';b.onclick=cb;return b}
 const details=$('neighbors'),rail=$('transferSteps'),summary=$('nearbyTitle'),items=$('nearbyList')
 function inspector(key,o){
   rail.hidden=details.hidden=true
   details.open=false;items.replaceChildren();rail.replaceChildren()
   const l=T.names.indexOf(key),ll=lines.findIndex(line=>line.includes(key))
   let path=l>=0?lines[l]:entries[key]
   if(path==null&&ll>=0)path=[T.names[ll]]
   if(path){
     rail.hidden=false
     const stopped=l>=0&&(l>2||o.stops.includes(T.lifts[l]))
     const note=l>=0?(stopped?'停运 · 仅看站点位置':l===4?'地轨站点':'乘行方向 · 下站至上站'):ll>=0?'所属线路':'附近地物 · 非步道'
     rail.append(el('strong',note))
     const list=el('div')
     for(const n of path){
       if(list.childElementCount&&l>=0)list.append(el('span','›'))
       list.append(btn(n,()=>place(n)))
     }
     rail.append(list)
     if(l>=0&&!stopped){
       const from=lines[l].at(-1),to=['石笋矼','排云型旅','迎客松'][l]
       const r=relation(from,to,o)
       if(r&&r.available){
         const link=btn('从已绘上站步道继续 → '+to+' · '+r.time+' 分',()=>launch(from,to),'near-start')
         link.title='不含站内换乘和未绘道路'
         rail.append(link)
       }
     }
   }
   if(!is(key))return
   const a=F.p[key],rows=near(key,o)
   if(!rows.length)return
   const first=rows.find(r=>r.available)
   details.hidden=false
   summary.textContent=first?'看周边 · 到'+label(first.name)+'约 '+first.time+' 分':'看周边 · 方位与限制'
   if(first){
     const lead=el('p',label(first.name)+'在'+precise(first.angle)+'，已绘步道先往'+precise(first.angle0)+'。地物相距约 '+distance(first.len)+'，沿路约 '+distance(first.length)+'。','near-lead')
     if(first.len<28)lead.textContent='这里的图标中心与步道端点不一定重合。'
     items.append(lead)
   }
   for(const r of rows){
     const row=btn('',r.available?()=>launch(key,r.name):()=>place(r.name),'near-row')
     const left=el('span'),right=el('span')
     left.append(el('b',label(r.name)),el('small',r.dir+' · 直线 '+distance(r.len)))
     if(r.available){
       right.append(el('b',distance(r.length)+' / '+r.time+' 分 ›'),el('small','先往'+r.head+' · ↑'+Math.round(r.up)+' ↓'+Math.round(r.down)+' m'))
       row.setAttribute('aria-label','预演从'+key+'到'+r.name+'的步道，约 '+r.time+' 分钟')
       row.dataset.to=r.name
     }else{
       right.append(el('b','仅看位置 ›'),el('small',r.reason))
       row.classList.add('near-no');row.title=r.reason
       row.setAttribute('aria-label',r.name+'仅看位置。'+r.reason)
     }
     row.append(left,right);items.append(row)
   }
   const gap=a.gap>=5?'此处图标至已绘路端约 '+a.gap+' 米。':''
   items.append(el('p',gap+'方位按地物中心计算；步行从已绘路端起算，数字不含站内接驳。直线不是路线。','near-note'))
   details.ontoggle=()=>{if(details.open&&$('point').open)details.scrollIntoView({block:'start',behavior:'instant'})}
 }
 return {inspector}
}
root.HS_NEAR={install,near,relation,lines,hotels}
})(typeof window==='undefined'?globalThis:window)


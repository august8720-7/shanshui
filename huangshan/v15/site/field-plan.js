/* 冬日两天 · 计划引擎。不定位用户、不储存行程、不请求路况。
 * 步行由同版 3D 路网和地表编译出来；用分段累计时间确定当前位置，不能跨洞补线。
 * 计划时钟和播放时钟分离：住宿折叠为短区间，时刻仍为北京时间。 */
(function(root){
'use strict'
const data=root.HS_FIELD
const lifts=['east','yungu','yuping','taiping','xihai']
const names=['东海索道','云谷索道','玉屏索道','太平索道','西海地轨']
const cap=(v,a,b)=>Math.min(b,Math.max(a,v))
const fmt=(t)=>String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(Math.floor(t)%60).padStart(2,'0')
const day=t=>['周六','周日','周一'][Math.floor(t/1440)]||'次日'
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const full=(t)=>day(t)+' '+fmt(t)
const dur=m=>{m=Math.round(m);return m>=60?Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分':''):m+' 分钟'}
const keyForIdx=i=>lifts[i]
const firstPoint=k=>data.r[k].p[0], lastPoint=k=>data.r[k].p.at(-1), place=k=>data.p[k].c
function wire(k,reverse=false){
 // The base ribbon lies on the plan-centre of the ropeway. The moving
 // arrow is driven by the exact lateral lane of this revision's 3D car.
 // Retain the flat guide if the optional visual asset is missing.
 const e=root.HS_CHAIRS?.[k]
 if(e?.name===names[k]&&Array.isArray(e.p)&&e.p.length>1){
   const list=reverse?e.p.slice().reverse():e.p,m=e.m
   const car=list.map(a=>reverse?[a[5],a[6]]:[a[0],a[1]])
   const p=list.map(a=>[(a[0]+a[5])*.5,(a[1]+a[6])*.5,a[2],reverse?1-a[3]:a[3],reverse?m-a[4]:a[4]])
   return {p,m,car,reverse,turn:e.turn===null?null:reverse?1-e.turn:e.turn}
 }
 let p=data.lifts[k].map(a=>a.slice());if(reverse)p.reverse()
 let m=0
 p.forEach((a,i)=>{if(i)m+=dist(a,p[i-1]);a.push(null,m,m)})
 return {p,m}
}
const cable=[wire(0),wire(2,true),wire(1,true),wire(0,true)]
function busMinute(raw){
 // A scenario, not an inventory lookup. There is no overnight transfer.
 if(!/^\d{3,4}$/.test(String(raw??'')))return 550
 const m=Number(raw)
 return m>=420&&m<=1080?m:550
}
function defaults(url=''){
 const query=new URLSearchParams(url)
 const bans=[...new Set((query.get('ban')||'').split(',').filter(t=>/^\d+$/.test(t)&&Number(t)<data.net.length).map(Number).filter(i=>!data.net[i].closed))]
 const stops=[...new Set((query.get('stop')||'').split(',').filter(k=>lifts.slice(0,3).includes(k)))]
 const extra=(query.get('via')||'').split(',')
 return {bans,stops,rate:query.get('pace')==='snow'?1.5:1,route:['south','ifclear','stay','ridge','north','eastback'].includes(query.get('plan'))?query.get('plan'):'south',dawn:query.get('sun')!=='skip',
   bus:busMinute(query.get('bus')),delay:cap(Math.round((Number(query.get('late'))||0)/15)*15,0,90),shixin:extra.includes('shixin'),monkey:extra.includes('monkey'),pavilion:extra.includes('pavilion')}
}
function query(opts,onlyClosures=false){
 const o=[]
 const add=(k,v)=>{if(v!==''&&v!=null)o.push(k+'='+String(v))}
 add('ban',opts.bans.join(','));add('stop',opts.stops.join(','))
 if(!onlyClosures){
  if(opts.rate>1)add('pace','snow');if(opts.route!=='south')add('plan',opts.route)
  if(!opts.dawn)add('sun','skip');if(opts.delay)add('late',opts.delay);if(busMinute(opts.bus)!==550)add('bus',busMinute(opts.bus))
  add('via',['shixin','monkey','pavilion'].filter(k=>opts[k]).join(','))
 }
 return o.length?'?'+o.join('&'):''
}
const danger=(o,k)=>data.r[k]?.legs?.some(l=>o.bans.includes(l[4]))||false
const kSteps=['eastwalk','tiger','beihai','pine','stay']
const tt={eastwalk:['十八罗汉峰站','石笋矼'],tiger:['石笋矼','黑虎松'],beihai:['黑虎松','北海'],pine:['北海','团结松'],stay:['团结松','排云型旅'],dawn:['排云型旅','丹霞峰'],back:['丹霞峰','排云型旅'],rock:['排云型旅','飞来石'],summit:['飞来石','光明顶'],sea:['光明顶','海心亭'],aoyu:['海心亭','鳌鱼峰','鳌鱼洞'],beforeGap:['鳌鱼洞','路口075'],afterGap:['路口061','迎客松'],exit:['迎客松','玉屏站'],beginning:['石笋矼','始信峰','黑虎松'],monkey:['北海','猴子观海','北海'],pavilion:['排云型旅','排云亭','排云型旅']}
// 07:15–08:46 and the former 09:10 transfer are examples, not reservations.
function approach(o){
 const depart=busMinute(o.bus),north=526,change=depart-north,arrival=depart+80
 const clear=arrival+45+o.delay,minimum=20
 const pace=k=>Math.ceil(data.r[k].sec/60*o.rate)
 const direct=clear+30+10+kSteps.reduce((s,k)=>s+pace(k),0)+25
 const margin=16*60+30-direct
 let why=''
 if(o.stops.includes('east'))why='东海索道模拟停运，先核准上山方式，不换乘。'
 else if(kSteps.some(k=>danger(o,k)))why='东海索道上站至排云沿线受限，先核准安全通路。'
 else if(change<=0)why='接驳发车不晚于高铁到达。这个组合赶不上，需另查接驳。'
 else if(change<minimum)why='换乘只有 '+change+' 分钟，不足本页预留的 20 分钟。请另查接驳，不要跑着赶车。'
 else if(margin<0)why='直达排云也可能晚于本页预留的 16:30。不要摸黑赶路，先问酒店与景区，必要时改期。'
 return {depart,north,change,arrival,clear,minimum,direct,margin,why}
}
function itinerary(o){
 let t=435,linear=0,list=[],alerts=[],future=false,flagSun=false
 const ban=k=>danger(o,k),speed=o.rate,entry=place('东门游客中心'),base=lastPoint('stay'),eastStop=o.stops.includes('east')
 const rate=s=>Math.ceil(s*speed)
 const support=(key,kind,name,mins,at,note,more={})=>{
   const b=t+Math.max(1,Math.ceil(mins)),d=b-t
   // 住宿不占去半条轨道；休息和跨城可拖动，也可直接跳过。
   const dt=kind==='宿'?38:kind==='停'?12:kind==='等'?Math.min(45,d):d
   const f={key,kind,name,a:t,b,at,note,i:list.length,start:linear,end:linear+dt,future,...more}
   list.push(f);t=b;linear+=dt;return f
 }
 function pause(key,name,mins,at,note,more={}){return support(key,'停留',name,mins,at,note,more)}
 function trail(k,title,note,flag='sat'){
   if(ban(k))throw Error('行程不可越过模拟关闭路段 '+k)
   const r=data.r[k]
   return support(k,'步行',title,rate(r.sec/60),null,note,{track:r,flag,names:tt[k],foot:true})
 }
 function finish(reason,venue,section='east',where=null){
   alerts.push(reason)
   support('halt','停','到这里先停下',1,venue,reason,{halt:true,section,where})
   return done()
 }
 function done(){
   const stats=[]
   for(let i=0;i<2;i++){
    const parts=list.filter(x=>Math.floor(x.a/1440)===i&&x.foot)
    stats.push({m:parts.reduce((v,a)=>v+a.track.m,0),minutes:parts.reduce((v,a)=>v+a.b-a.a,0),up:parts.reduce((v,a)=>v+a.track.u,0),down:parts.reduce((v,a)=>v+a.track.d,0)})
   }
   const used=new Set();let retraced=0
   list.filter(x=>x.foot).forEach(x=>{
    let before=0
    x.track.legs.forEach(l=>{const len=x.track.p[l[1]][4]-before;before+=len;if(used.has(l[4]))retraced+=len;used.add(l[4])})
   })
   let by=Object.fromEntries(list.map(s=>[s.key,s]))
   return {o,list,alerts,start:list[0].a,end:t,max:linear,stats,by,used,retraced,flagSun}
 }
 const trailClosed=kSteps.some(ban)
 const link=approach(o),late=link.direct
 const lightEnd=16*60+30
 const why=trailClosed?'你把东海上站至排云沿途的步道设为不通。没有确认替代路线前，不乘缆车上山。':eastStop?'你把东海索道设为停运。东门没有步行上山的备用道；改期或先向景区核实其他预约。':link.why
 if(eastStop||trailClosed){
   return finish(why,entry,'east','黄山东大门')
 }
 support('train','铁路','杭州东 → 黄山北',91,null,'G2185 为时刻参考，未订票。'+(link.why?'这组接驳有风险，请先调整。':'黄山北换乘留 '+link.change+' 分钟。冬季专线班次须另核。'),{section:'east',ref:'07:15 → 08:46'})
 if(link.why)return finish(link.why,null,'east')
 support('interchange','等','黄山北 · 旅游客运中心',link.change,null,'在黄山旅游客运中心确认直达谭家桥东大门的班车，不坐去汤口的车。预留 '+link.change+' 分钟，不保证衔接。',{section:'east'})
 support('tanjia','接驳','黄山北 → 谭家桥东门',80,null,'发车为假设，按 6 月开线公告约 80 分钟估。只认东大门游客中心，冬季时刻、路况需另查。',{section:'east',focus:entry})
 pause('gate','东门验票、排队',45+o.delay,entry,'在谭家桥东门游客中心确认东海索道、轩辕云道和往排云步道。图标只指方向，随检票标识走。不通就别上山。',{where:'黄山东大门',section:'east'})
 support('east','索道','白亭 → 十八罗汉峰',30,null,'乘东海索道上山，约 30 分钟。九天峰是转角中站，不安排中途上下缆车。',{track:cable[0],flag:'lift',where:'东海索道',section:'east'})
 pause('connect','上站出站 · 找轩辕云道',10,place('十八罗汉峰站'),'站点至已绘步道相距约 24 米，站内外接驳未实测。先看指示牌，不按直线走。',{where:'十八罗汉峰站',section:'east',gap:true})
 trail('eastwalk','轩辕云道 → 石笋矼','沿已绘步道向西。报道约 1.4 公里、约 1 小时；模型按起伏另算，雪天只在确认开放后出发。')
 // Optional detours are individually checked and only included if the daylight budget permits.
 let extraBudget=lightEnd-late
 function optional(ok,k,m){
  if(!ok)return false
  const name={beginning:'始信峰',monkey:'猴子观海',pavilion:'排云亭'}[k]
  if(ban(k)||speed>1||extraBudget<m){
   alerts.push(name+'支线已略过：'+(ban(k)?'存在模拟封路。':speed>1?'慢行档优先留足日照。':'日照缓冲不足。'))
   return false
  }
  extraBudget-=m;return true
 }
 if(optional(o.shixin,'beginning',rate(data.r.beginning.min-data.r.tiger.min)+10)){
   trail('beginning','经始信峰支线 → 黑虎松','看清支路牌后再上。需沿部分原路返回；风雪、湿滑或限行便跳过。')
   pause('shixinrest','支线拍照与避让余量',10,lastPoint('beginning'),'这是行程缓冲，不代表现场设有休息点。',{where:'黑虎松'})
 }else trail('tiger','石笋矼 → 黑虎松','去黑虎松方向，不为凑景点绕去狭窄支线。地面结冰或起雾先问工作人员。')
 trail('beihai','黑虎松 → 北海','经梦笔生花附近向北海。地物中心与路端不完全重合。')
 pause('lunch','北海 · 补给休整',25,lastPoint('beihai'),'检查余时与能见度；已晚就省去可选支线。',{where:'北海',section:'hotel'})
 if(optional(o.monkey,'monkey',rate(data.r.monkey.min)+8)){
   trail('monkey','北海 ↔ 猴子观海','这是一段折返支线，不是去酒店的捷径。观景点有积雪时取消。')
   pause('monkeyrest','支线观景与避让余量',8,lastPoint('monkey'),'不要为拍照跨过围栏。',{where:'北海'})
 }
 trail('pine','北海 → 团结松','向西，经北海公厕附近前往团结松。')
 trail('stay','团结松 → 排云型旅','从西海饭店一带接入排云型旅东侧支路。已绘路端距建筑中心约 7 米，门口看现场。')
 if(optional(o.pavilion,'pavilion',rate(data.r.pavilion.min)+10)){
   pause('drop','先到店 · 放行李',10,base,'先问排云亭方向是否开放；排云亭不等于西海大峡谷。',{where:'排云型旅'})
   trail('pavilion','排云型旅 ↔ 排云亭','原路往返，绝不进入西海大峡谷冬封区。')
 }
 const sunriseAllowed=o.dawn&&!ban('dawn')&&!ban('back')
 if(o.dawn&&!sunriseAllowed)alerts.push('丹霞峰步道模拟封闭，已取消日出往返。')
 const begin=1440+(sunriseAllowed?345:420)
 support('hotel','宿','排云型旅 · 过夜',begin-t,base,'西海景区，丹霞峰下。向前台核对次晨能见度、路面、开放和下山线。休息时段在滑轨上已压缩。',{where:'排云型旅',section:'hotel'})
 if(sunriseAllowed){
   flagSun=true
   pause('morning','先问清晨路况',20,base,'当前预报偏雪雾，不建议摸黑登峰。下列仅供好转、放行且结伴时预演。',{where:'排云型旅',section:'dawn',warn:true})
   trail('dawn','排云型旅 → 丹霞峰','仅在前台确认安全、结伴并配齐防滑照明后再走。门前岔路转向北侧登阶口。','sun')
   support('firstlight','等','等天光 · 预留缓冲',1440+419-t,lastPoint('dawn'),'留在开放的安全观景处，不攀爬围栏外岩面。雾、结冰或封路时直接取消。',{where:'丹霞峰',section:'dawn'})
   pause('sun','丹霞峰 · 日出预案',41,lastPoint('dawn'),'平地理论约 06:59，东偏南。模型显示前方还有山脊，不等于能见日出；勿为等天晴冒险。',{where:'丹霞峰',section:'dawn'})
   trail('back','丹霞峰 → 排云型旅','沿同一路段反向下阶，台阶方向与上山相反。','sun')
 }else{
   pause('sleepIn','不登峰 · 留在酒店',30,base,'取消丹霞峰往返，不设替代观景路。',{where:'排云型旅',section:'dawn'})
 }
 const alternate=['ridge','north','eastback'].includes(o.route)
 const checkout=alternate?'下山备选只有在前台确认沿途步道、索道及山下接驳都通时才考虑。没有明确答复就先留在酒店。':'先问光明顶、鳌鱼洞、百步云梯主梯及玉屏索道是否连续可通。不明确就先留在酒店。'
 pause('check','早餐、退房前核实下撤',1440+510-t,base,checkout,{where:'排云型旅',section:'south',warn:true})
 if(alternate){
   const pick=root.HS_DESCENT?.route(o.route,o)
   if(!pick||pick.error)return finish((pick?.error||'未加载这份备选路网。')+'先问排云前台，不自动换成其他路线。',base,'south','排云型旅')
   future=true
   for(const [i,leg] of pick.parts.entries()){
      if(i)pause('pauseTop','光明顶 · 再核验',pick.rest,lastPoint('summit'),'再次确认白鹅岭、云谷索道和景交，遇风雪或停运立即按工作人员安排。',{where:'光明顶',section:'south',warn:true})
      support(leg.key,'步行',leg.name,leg.minutes,null,leg.note,{track:leg.walk.track,flag:'sun2',names:leg.names,foot:true,section:'south'})
   }
   const east=pick.service==='east',last=pick.track.p.at(-1)
   pause('queue',pick.station+' · 接驳与排队',45,last,'已绘步道与站点约有 '+pick.gateGap+' 米图上缺口，按站内外指示走。预留 45 分钟问询和排队，不代表实时等候。',{where:pick.station,section:'south',gap:true})
   if(t>=1440+16*60+10)return finish('预计已接近常规末班，不排固定返程，请提前向工作人员确认下山方式。',last,'south',pick.station)
   support(east?'eastdown':'yungu','索道',pick.station+' → '+pick.exit,east?30:12,null,east?'按约 30 分钟留量，中站不安排上下客。东门与汤口不同，先问接驳。':'按 12 分钟留量，不是实时运行时间。下站在云谷寺，需再换景交。',{track:east?cable[3]:cable[2],flag:'down',where:pick.lift,section:'south'})
   if(east){
      support('homecheck','停','东门返程另确认',1,place('白亭站'),'东门往黄山北的周日班次未核实，出发前另确认接驳和车票。没有接驳保证，不计算固定返杭车次。',{halt:true,section:'east',where:'白亭站'})
      return done()
   }
 }else{
 const closed=o.route==='stay'||o.stops.includes('yuping')||['rock','summit','sea','aoyu','beforeGap','afterGap','exit'].some(ban)
 if(closed){
   return finish((o.stops.includes('yuping')?'玉屏索道模拟停运。':o.route==='stay'?'前山未放行。':'已将前山相关步道设为封闭。')+'不再排南下和固定返程。请先问前台与工作人员如何安全下撤。',base,'south','排云型旅')
 }
 future=true
 trail('rock','排云型旅 → 飞来石','以下为晴好且全程放行时的预案。向排云亭方向岔路、排云亭东侧岔路走，不下峡谷。','sun2')
 trail('summit','飞来石 → 光明顶','沿主脊接近光明顶，爬升较集中。若沿线起雾或结冰，听从现场安排。','sun2')
 pause('pauseTop','光明顶 · 再核验',25,lastPoint('summit'),'确认海心亭、鳌鱼洞、百步云梯主梯和玉屏线。不要逆走一线天。',{where:'光明顶',section:'south',warn:true})
 trail('sea','光明顶 → 海心亭','往天海、海心亭方向。不下西海大峡谷。','sun2')
 trail('aoyu','海心亭 → 鳌鱼峰、鳌鱼洞','图上能到洞附近，不等于下方主梯已放行。以现场标志为准，不逆走一线天。','sun2')
 if(o.route!=='ifclear'){
   support('south','停','前山通道尚待核实',1,lastPoint('aoyu'),'百步云梯莲花洞栈道检修，主梯是否另有放行线未核实。这里不画贯通线，也不排固定返程。',{halt:true,section:'south',where:'鳌鱼洞',gap:true})
   return done()
 }
 trail('beforeGap','洞口以下 · 仅至已绘端点','仅模拟主梯获准通行时的时间。轨迹在资料缺口前停止；不是现场放行依据。','sun2')
 support('south','待核','主梯接驳 · 不画路线',rate(45),null,'这里只给 45 分钟情景余量，非实测。莲花洞栈道禁止进入；无明确开放主路就取消前山。',{gap:true,section:'south',focus:place('百步云梯')})
 trail('afterGap','缺口另一侧 → 迎客松','仅作玉屏一侧的独立预演。未核实缺口，不从一侧硬穿到另一侧。','sun2')
 pause('welcome','迎客松 · 观景',15,lastPoint('afterGap'),'按当日限流进出，排队较长时直接略过。',{where:'迎客松',section:'south'})
 trail('exit','迎客松 → 玉屏站','玉屏楼附近需短距离折返。步道路端到站点另有约 12 米未核实，不画直线。','sun2')
 pause('queue','玉屏站 · 排队余量',35,lastPoint('exit'),'冬季常规索道至 16:40，不要卡末班。玉屏下山去慈光阁站。',{where:'玉屏站',section:'south'})
 if(t>=1440+16*60+10)return finish('预计已接近常规末班，停止推算下山和返程时间，请更早向工作人员确认。',lastPoint('exit'),'south','玉屏站')
 support('yuping','索道','玉屏 → 慈光阁',12,null,'玉屏索道下行时长按 12 分钟留量，非实时运行时间。',{track:cable[1],flag:'down',where:'玉屏索道',section:'south'})
 }
 const footStation=alternate?'云谷寺站':'慈光阁站'
 pause('shuttle','等景交 · 去汤口',18,place(footStation),'南门下行景交常规至 17:10，风雪时可能调整。',{where:footStation,section:'south'})
 if(t>=1440+16*60+45)return finish('临近景交末班，后续时刻取消；请按景区安排。',place(footStation),'south',footStation)
 support('southgate','接驳','景交 → 汤口南门',31,null,'南门不是东门。若车停在谭家桥，需另安排取车，此时间未含往返。',{section:'south',focus:place('黄山南大门')})
 support('station','接驳','汤口 → 黄山北',85,null,'为公路和车站换乘暂留 85 分钟，非班次。车次、路况和检票时间以当天为准。',{section:'south',focus:place('黄山南大门')})
 const home=1440+18*60+13
 if(t<=home-35){
   support('wait','等','黄山北 · 进站候车',home-t,null,'这只是车站余量示例。未购票；需重新核实 12306 与实际抵达时间。',{section:'south'})
   support('return','铁路','黄山北 → 杭州东',96,null,'D5580 18:13 → 19:49 为参考，仅在全程放行、接驳顺利且有余票时成立。',{section:'south'})
 }else return finish('到站已不足 35 分钟缓冲，不再安排 18:13 的 D5580。确认安全下山后另选车次，别为赶车抢走。',null,'south')
 return done()
}

function state(plan,relative){
 const v=cap(relative,0,plan.max)
 let i=plan.list.findIndex(a=>v<a.end-.0000001);if(i<0)i=plan.list.length-1
 const s=plan.list[i],u=cap((v-s.start)/(s.end-s.start),0,1)
 const t=s.a+(s.b-s.a)*u
 let pt=s.at,angle=0,remain=null,idx=0,stage=null
 if(s.track){
   const ps=s.track.p,q=u*ps.at(-1)[3]
   let lo=0,hi=ps.length-1
   while(hi-lo>1){const mid=(lo+hi)>>1;if(ps[mid][3]<=q)lo=mid;else hi=mid}
   const a=ps[lo],b=ps[hi],part=cap((q-a[3])/(b[3]-a[3]||1),0,1)
   idx=lo
   pt=a.map((n,i)=>n===null?null:n+(b[i]-n)*part)
   if(s.track.car){
     const c=s.track.car
     for(let axis=0;axis<2;axis++)pt[axis]=c[lo][axis]+(c[hi][axis]-c[lo][axis])*part
   }
   remain=Math.max(0,s.track.m-pt[4])
   const left=ps[Math.max(0,lo-(s.foot?2:0))],right=ps[Math.min(ps.length-1,hi+(s.foot?3:0))]
   angle=Math.atan2(right[0]-left[0],left[1]-right[1])
   if(s.foot){stage=s.track.legs.find(l=>l[1]>idx)||s.track.legs.at(-1)}
 }
 return {v,u,i,s,t,pt,angle,idx,remain,stage,next:plan.list[i+1],prev:plan.list[i-1],future:s.future||!!s.warn||s.flag==='sun'}
}
function atClock(plan,t){
 const s=plan.list.find(a=>t<a.b)||plan.list.at(-1)
 return s.start+cap((t-s.a)/(s.b-s.a),0,1)*(s.end-s.start)
}
function anchor(plan,id){
 const {by}=plan
 let s=by[id]
 if(id==='dawn')s=by.sun||by.sleepIn
 if(id==='south')s=by.south||by.toRidge||by.toYungu||by.toEast||by.halt||by.check
 if(id==='route')s=by.east
 if(id==='beihai')s=by.lunch
 if(id==='yuping')s=by.yuping||by.south||by.halt||by.check
 return s||by.halt||plan.list[0]
}
// Trip context lives in the URL only. A 3D round trip may change the simulated
// closures, so restore the clock with the CURRENT graph rather than trusting an old
// segment index. Matches are exact ordered stop names; an unverified gap is never
// interpolated. Manual walks remain manual walks.
function ferry(o,origin=0,anchor='',paper=''){
 const q=query(o)
 const ctx=[]
 if(Number.isFinite(origin)&&origin>=435&&origin<2880)ctx.push('origin='+origin.toFixed(4))
 if(typeof anchor==='string'&&/^[a-z][a-zA-Z]{1,17}$/.test(anchor))ctx.push('anchor='+anchor)
 if(['swipe','satellite','official'].includes(paper))ctx.push('paper='+paper)
 return q+(ctx.length?(q?'&':'?')+ctx.join('&'):'')
}
function recover(p,search='',raw=''){
 const q=new URLSearchParams(search),args=new URLSearchParams(raw)
 const chosen=k=>args.get(k)
 const origin=q.get('origin'),key=q.get('anchor')
 const v=chosen('view')||q.get('paper')
 const paper=['swipe','satellite','official'].includes(v)?v:''
 const result={paper,from:null,leg:null,value:null,notice:''}
 if(!/^\d{3,4}(?:\.\d{1,4})?$/.test(origin||'')||+origin<435||+origin>=2880)return result
 result.from=cap(+origin,p.start,p.end)
 const s=Object.hasOwn(p.by,key)?p.by[key]:null
 if(!raw){
    result.value=atClock(p,result.from)
    if(s&&+origin>=s.a&&+origin<s.b)result.leg=s.key
    else if(p.by.halt)result.notice='路况模拟已改变，时间轴按当前限制重新计算。'
    return result
 }
 if(args.has('ride')){
    const d=chosen('at'),side=chosen('down'),line=chosen('ride')
    if(!['east','yungu','yuping','eastdown'].includes(key)||!names.slice(0,3).includes(line))return result
    if(!s&&p.by.halt){
       result.leg='halt';result.value=p.by.halt.start
       result.notice='模拟管制已改变，先停在核验处。'
       return result
    }
    // An unrelated sightseeing ride must never take over the personal plan.
    if(!s||s.kind!=='索道'||s.where!==line||+origin<s.a-.0001||+origin>s.b+.0001)return result
    if(![null,'0','1'].includes(side)||(s.flag==='down')!==(side==='1'))return result
    if(!/^(?:0|1|0?\.\d{1,9}|1\.0{1,9})$/.test(d||''))return result
    result.leg=key;result.value=Math.min(s.end-.000001,s.start+Number(d)*(s.end-s.start))
    return result
 }
 if(!args.has('walk')||!key)return result
 if(!s&&p.by.halt){
    result.value=p.by.halt.start
    result.leg='halt'
    result.notice='这条行程出现模拟限制，先停在核验处。'
    return result
 }
 if(!s?.foot||s.gap||s.names.join(',')!==chosen('walk'))return result
 const d=chosen('d')
 if(!/^\d{1,5}(?:\.\d{1,4})?$/.test(d||''))return result
 const ps=s.track.p,full=ps.at(-1),m=cap(+d,0,full[4])
 if(m+.01<+d||!full[3])return result
 let a=0,b=ps.length-1
 while(b-a>1){const j=(a+b)>>1;if(ps[j][4]<=m)a=j;else b=j}
 const width=ps[b][4]-ps[a][4],f=width?cap((m-ps[a][4])/width,0,1):0
 const t=ps[a][3]+(ps[b][3]-ps[a][3])*f
 const progress=cap(t/full[3],0,1)
 result.leg=key
 result.value=Math.min(s.end-.00001,s.start+progress*(s.end-s.start))
 return result
}


function walkURL(plan,st,eye=false,paper=''){
 const s=st.s
 const url='./'+ferry(plan.o,st.t,s.key,paper)
 if(s.foot&&!s.gap){
   const ns=s.names.join(',')
   return url+'#walk='+encodeURIComponent(ns)+'&d='+Math.max(0,st.pt[4]).toFixed(2)+(eye?'&eye=1':'')
 }
 if(s.kind==='索道'&&s.track&&names.slice(0,3).includes(s.where)){
    return url+'#ride='+encodeURIComponent(s.where)+'&at='+st.u.toFixed(7)+(s.flag==='down'?'&down=1':'')
 }
 if(s.key==='sun'||s.key==='firstlight')return url+'#sun='+cap(Math.round(st.t-1440),390,480)
 if(s.where)return url+'#place='+encodeURIComponent(s.where)
 return url
}
function override(plan,k,v){
 const o=Object.assign({},plan.o,{[k]:v})
 return itinerary(o)
}
root.HS_PLAN={defaults,query,approach,itinerary,state,atClock,anchor,walkURL,ferry,recover,override,day,dur,fmt,full,cap,dist,lifts,names,keyForIdx,tt,danger}
})(typeof window==='undefined'?globalThis:window);


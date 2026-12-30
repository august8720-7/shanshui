// Alternate spellings return a named, existing object only. They never create
// a walking node, assume an open gate or merge two similarly named locations.
const aka={
  排云型旅:'排云旅 排云楼 排云酒店 排云宾馆 排云型旅酒店 排云旅酒店 排云楼宾馆 云野 云野酒店 云野排云型旅 云野排云旅 排云楼酒店 住处 我的酒店', 
  东海索道:'东大门索道 东门索道 东海缆车 谭家桥索道 东海线',
  白亭站:'东海索道下站 东海下站 东门下站 东海缆车下站 白亭',
  十八罗汉峰站:'东海索道上站 东海上站 东海缆车上站 罗汉峰站 十八罗汉峰 十八罗汉峰上站 轩辕云道 轩辕栈道',
  九天峰站:'东海索道中站 东海中站 东海转角站 九天峰转角站 东海索道转角站',
  白鹅岭站:'云谷索道上站 云谷上站 云谷缆车上站 白鹅新站 白鹅岭索道站',
  云谷寺站:'云谷索道下站 云谷下站 云谷寺索道站',
  玉屏站:'玉屏索道上站 玉屏上站 玉屏楼站 前山上站',
  慈光阁站:'玉屏索道下站 玉屏下站 慈光阁下站 前山下站',
  玉屏索道:'前山索道 慈光阁索道 玉屏缆车',
  云谷索道:'后山索道 云谷寺索道 白鹅岭索道 云谷缆车',
  丹霞站:'太平索道上站 太平上站 丹霞峰站',
  松谷站:'太平索道下站 太平下站 松谷庵站',
  太平索道:'北门索道 太平缆车',
  排云溪站:'西海地轨下站 西海地轨谷底站 地轨下站',
  天海站:'西海地轨上站 地轨上站',
  西海地轨:'西海观光缆车 西海大峡谷缆车 网红小火车 西海小火车',
  黄山东大门:'东门 东大门 谭家桥',
  黄山西大门:'西门 西大门 小岭脚',
  黄山南大门:'南门 南大门 汤口',
  黄山北大门:'北门 北大门 松谷',
  丹霞峰:'日出 日落 晨光 看日出',
  石笋矼:'石笋岗 石笋罡',
  鳌鱼峰:'鳌鱼山 鳌鱼头',猴子观海:'石猴 猴子看海',
}
const lead=['排云型旅','东海索道','丹霞峰','光明顶','迎客松','飞来石','始信峰','白鹅岭站','白云宾馆']
const weight=n=>{const i=lead.indexOf(n);return i<0?0:lead.length-i}
const trim=x=>String(x||'').normalize('NFKC').replaceAll('雲','云').toLowerCase().replace(/[\s@·＠｜•—]/g,'')
export function catalogue(items,query='',kinds){
 const q=trim(query)
 const out=[]
 for(let t of items){
   if(t.kind==='junction'||kinds&&!kinds.includes(t.kind))continue
   const n=trim(t.name),r=trim(t.region)+' '+trim(t.poiRegion)
   const words=((aka[t.name]||'')+' '+(t.poiAlias||'')).split(' ').map(trim).filter(Boolean)
   let score=!q?0:n===q?9:words.includes(q)?8:n.startsWith(q)?7:n.includes(q)?6:words.some(w=>w.startsWith(q))?5:words.some(w=>w.includes(q))?4:r.includes(q)?1:-1
   if(score<0)continue
   out.push({t,score})
 }
 return out.sort((a,b)=>b.score-a.score||weight(b.t.name)-weight(a.t.name)).map(o=>o.t)
}


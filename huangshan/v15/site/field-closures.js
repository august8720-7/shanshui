/* 在地图原有折线上看管制，不绘制“禁行区”多边形，不判断现场围栏位置。
 * 灰紫仅表示本次预演的模拟；不可把它当作当日官方关闭。
 */
(function(root){
'use strict'
const F=root.HS_FIELD,P=root.HS_PLAN
const sources={
 repair:['11 月 13 日维修通告','https://api.app.anhuinews.com/appcontent/9747228.html'],
 winter:['11 月 27 日冬封公告','https://feng.ifeng.com/c/8yTrv1qEg2n'],
 cable:['12 月 3 日检修通告','https://feng.ifeng.com/c/8yYTWuGpN99'],
 osm:['OSM 方向记录','https://www.openstreetmap.org/way/712507348']
}
const catalogue=[
 ['steps','amber','主梯待核','百步云梯','莲花洞栈道自 11 月 13 日维修。图中 3 段是保守排除的相邻步道，并非断言整条主梯都封了。未核通前，不从鳌鱼洞接到迎客松。','repair',['百步云梯','莲花亭','鳌鱼洞','迎客松']],
 ['slot','amber','单向待核','一线天','旧路网标为只上不下；这不是当天放行通知。预演两个方向都不用这里，也不能反向绕开百步云梯。','osm',['一线天','鳌鱼峰','鳌鱼洞','百步云梯']],
 ['north','red','年检停运','太平索道','12 月 14 日至 29 日，丹霞站至松谷站停运。丹霞站靠近酒店，不代表能从这里下山，也不等于丹霞峰同时封闭。','cable',['太平索道','丹霞站','松谷站','排云型旅','丹霞峰'],3],
 ['canyon','red','冬封','西海大峡谷','12 月 1 日起峡谷冬封，观光地轨停运。排云型旅在西海景区，前往酒店不必进入峡谷。','winter',['西海大峡谷','西海大峡谷北口','西海大峡谷南口','排云溪站','天海站','西海地轨','排云型旅'],4],
 ['west','red','入口关闭','西大门','11 月 13 日起相关步道维修，12 月 1 日起冬季关闭。步仙桥至三溪口不可替代。西门至已绘步道接线待核，留空不连。','repair',['黄山西大门','步仙桥','三溪口','排云溪站']],
 ['tiandu','red','冬封','天都峰','12 月 1 日起进入冬封期。不要把前山这条支线接进玉屏索道下山行程。','winter',['天都峰','迎客松','玉屏站']],
 ['lotus','red','轮休','莲花峰','莲花峰继续封闭轮休。莲花亭与莲花峰不是同一处，图中两段只指通峰支路。','winter',['莲花峰','莲花亭','迎客松']]
]
function groups(o={}){
 const rows=catalogue.map(([key,tint,status,title,body,src,names,lift])=>({
    key,tint,status,title,body,source:sources[src],names,
    roads:F.net.filter(e=>e.closed.includes(title)).map(e=>e.id),
    lines:lift==null?[]:[lift]
 }))
 const roads=Array.from(new Set((o.bans||[]).filter(id=>F.net[id]&&!F.net[id].closed)))
 const lines=Array.from(new Set((o.stops||[]).map(n=>P.lifts.indexOf(n)).filter(i=>i>=0&&i<3)))
 if(roads.length||lines.length){
   rows.unshift({key:'assume',tint:'sim',status:'仅模拟',title:'本次预演',names:lines.map(i=>P.names[i]),
     body:'这些是你在当前预演中关闭的线路，不是实际发布的停运或封路通告。点亮的路段或索道可查看细节。',roads,lines})
 }
 for(const row of rows){
   row.note=[row.roads.length?row.roads.length+' 段步道':'',...row.lines.map(i=>P.names[i])].filter(Boolean).join(' · ')
 }
 return rows
}
function install({map,modal,options,focusRelief}){
 const $=id=>document.getElementById(id),key=$('key'),bar=$('ruleTray'),dialog=$('riskPanel'),change=$('ruleChange'),target=$('ruleList')
 const add=(tag,parent,txt,cls)=>{
   const node=document.createElement(tag)
   if(txt)node.textContent=txt
   if(cls)node.className=cls
   parent.append(node)
   return node
 }
 let active=null
 function show(row){
   active=row;bar.hidden=!row;key.hidden=!!row||map.mode!=='relief'
   if(row){
     change.textContent=(row.key==='steps'?'主梯':row.title)+' · '+(row.key==='steps'?'待核':row.status)
     change.title=row.title+' / '+row.note+'，切换其他路段'
     change.setAttribute('aria-label',row.title+'，'+row.status+'，'+row.note+'。切换其他路段')
     bar.dataset.tint=row.tint
   }
 }
 function open(){
   target.replaceChildren()
   for(const row of groups(options())){
     const block=add('article',target);block.dataset.tint=row.tint
     const btn=add('button',block,null,'ruleLocate')
     btn.type='button';btn.dataset.mark=row.key
     btn.setAttribute('aria-label','在图上定位'+row.title+'，'+row.status+'，'+row.note)
     if(active?.key===row.key)btn.setAttribute('aria-current','true')
     add('span',btn,row.status,'ruleState')
     add('b',btn,row.title)
     add('span',btn,'看位置 ›','ruleLink')
     add('p',block,row.body)
     const foot=add('footer',block)
     add('small',foot,row.note)
     if(row.source){
       const link=add('a',foot,row.source[0]+' ↗')
       link.href=row.source[1];link.target='_blank';link.rel='noopener noreferrer'
     }
     btn.onclick=()=>{
       dialog.close()
       focusRelief();map.focusRule(row);change.focus({preventScroll:true})
     }
   }
   modal('riskPanel')
   const current=target.querySelector('[aria-current]')
   if(current){current.focus({preventScroll:true});current.scrollIntoView({block:'nearest'})}
 }
 key.onclick=$('riskCatalog').onclick=change.onclick=open
 $('ruleBack').onclick=()=>{
   map.endRule(true)
   if(!key.hidden)key.focus({preventScroll:true})
 }
 function direct(value){
   const row=groups(options()).find(x=>x.key===value)
   if(row){focusRelief();map.focusRule(row);change.focus({preventScroll:true})}
   else open()
 }
 return {show,open,direct,get active(){return active}}
}
root.HS_RESTRICTIONS={groups,install}
})(window)


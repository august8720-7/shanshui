/* 黄山北返程余量：只读取同一版步道与索道计划，不修改时间轴。
 * 不查余票，不保存具体车票。等待额外时间放在下行缆车上车前；
 * 汤口至车站余量含公路、候车和两端换乘。 */
(function(root){
'use strict'
const T=root.HS_PLAN
const day=1440,minute=(h,m)=>h*60+m,fmt=T.fmt
const standard=Object.freeze({train:minute(18,13),late:0,road:85,entry:35})
const limits=Object.freeze({stopLift:minute(16,10),stopBus:minute(16,45)})
const routeName=Object.freeze({
 north:'经黑虎松 · 云谷下',ridge:'经光明顶 · 云谷下',eastback:'东海原侧下山',south:'前山待核实',stay:'排云暂留',ifclear:'玉屏下 · 假设全线放行'
})
const title=k=>Object.hasOwn(routeName,k)?routeName[k]:'尚未选定下山路线'
function valid(v) {
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
 return !!v&&int(v.train,300,1439)&&int(v.late,0,150)&&int(v.road,85,205)&&int(v.entry,35,95)
}
function clock(str){
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(str||''))return null
 const m=Number(str.slice(0,2))*60+Number(str.slice(3))
 return m>=300?m:null
}
// Build once on entry. During scrubbing the graph and walking times stay
// fixed; the model neither replans nor silently selects another descent.
function compile(o,compare=false){
 return (compare?['ridge','north']:[o.route]).map(id=>{
   const base={id,name:title(id),conditional:id==='ifclear'}
   const reject=why=>({...base,why})
   if(!Object.hasOwn(routeName,id))return reject('先选定经过核实的下山线。')
   const p=T.itinerary({...o,route:id}),b=p.by
   if(!b.hotel)return reject('周六这组接驳或步道无法连续到店。先解决上山问题。')
   if(id==='stay')return reject('已取消下山预演。请向前台确认安全下撤方式。')
   if(id==='south')return reject('百步云梯主梯待核实，前山不算通。别沿一线天逆行。')
   if(id==='eastback')return reject(b.eastdown?'东门不是汤口。往黄山北的周日接驳未确认，不排车次。':'东海回程受限，不安排接驳。')
   const service=id==='ifclear'?b.yuping:b.yungu
   if(!service||!b.queue||!b.shuttle||!b.southgate||!b.station){
     return reject(b.halt?.note||'步道、索道或接驳受限，不推算到站时间。')
   }
   const e={...base,
      // Round projected departure and arrival up, rather than promise spare time.
      ends:Math.ceil(b.queue.a-day),queue:Math.ceil(b.queue.b-b.queue.a),
      lift:Math.ceil(service.a-day),valley:Math.ceil(service.b-day),
      shuttle:Math.ceil(b.southgate.a-day),gate:Math.ceil(b.southgate.b-day),
      liftName:service.where,foot:b.shuttle.where,
      walk:p.stats[1].minutes
   }
   if(e.lift-e.ends!==e.queue||e.valley<e.lift||e.shuttle<e.valley||e.gate<e.shuttle||e.gate>=day)
       return reject('接驳顺序与计划不符，停止估算。')
   return e
 })
}
function evaluate(src,v=standard){
 const base={id:src.id,name:src.name,conditional:src.conditional}
 const halt=(why,kind='blocked')=>({...base,why,kind})
 if(src.why)return halt(src.why)
 if(!valid(v))return halt('请填写周日黄山北 05:00–23:59 的发车时间。','invalid')
 const late=v.late,lift=src.lift+late,shuttle=src.shuttle+late
 if(lift>=limits.stopLift)return halt('索道预估上车已到 '+fmt(lift)+'，触及 16:10 停算线。不压缩排队、不赶末班。','cutoff')
 if(shuttle>=limits.stopBus)return halt('景交预估发车已到 '+fmt(shuttle)+'，触及 16:45 停算线。先咨询现场。','cutoff')
 const gate=src.gate+late,station=gate+v.road,board=station+v.entry,spare=v.train-board
 if(board>=day)return halt('估算已跨过周日，另核返程日期。','cutoff')
 const kind=spare<0?'missed':spare<30?'tight':'estimate'
 return {...src,kind,late,road:v.road,entry:v.entry,train:v.train,lift,shuttle,gate,station,board,spare,valley:src.valley+late}
}
function summary(r){
 if(r.why)return r.why
 const n=Math.abs(r.spare)
 const t=n<60?n+' 分钟':Math.floor(n/60)+' 小时'+(n%60?' '+n%60+' 分':'')
 return (r.spare<0?'差 ':r.spare<30?'仅余 ':'另余 ')+t
}
const API=root.HS_BUDGET={standard,limits,clock,compile,evaluate,valid,summary}

API.install=({prefs,compare,pause})=>{
 const $=k=>document.getElementById(k),dlg=$('homeBudget')
 const el=(name,txt,c)=>{const n=document.createElement(name);if(txt!=null)n.textContent=txt;if(c)n.className=c;return n}
 let source=[],rows=[],active=false
 const values=()=>({train:clock($('homeTicket').value),late:+$('homeDelay').value,road:+$('homeRoad').value,entry:+$('homeEntry').value})
 function row(src){
   const section=el('article',null,'hb-card'),h=el('h3',src.name)
   const amount=el('b','', 'hb-amount'),times=el('ol',null,'hb-times'),note=el('p')
   section.dataset.route=src.id
   const header=el('div',null,'hb-head')
   header.append(h,amount);section.append(header,times,note)
   $('homeOutput').append(section)
   return r=>{
     section.dataset.status=r.kind
     amount.hidden=times.hidden=!!r.why
     if(r.why){
       amount.textContent='';times.replaceChildren()
       note.textContent=r.why
       return
     }
     amount.textContent=summary(r)
     const pairs=[[r.lift,r.conditional?'玉屏下行':'云谷下行'],[r.gate,'到汤口'],[r.station,'到黄山北'],[r.board,'含进站']]
     times.replaceChildren(...pairs.map(([t,name])=>{
        const h=el('li');h.append(el('strong',fmt(t)),el('span',name));return h
     }))
     let heading=r.conditional?'主梯通行未确认。':''
     let text=r.kind==='missed'?'余量不够，请改晚班，不要加快下山。':r.kind==='tight'?'余量偏少，雪天建议另选更晚的车。':'已扣 '+r.entry+' 分钟进站，不含取车或用餐。'
     note.textContent=heading+text
   }
 }
 function update(){
   const v=values(),ok=valid(v),exp=$('homeAssumptions')
   $('homeLateVal').textContent=v.late?'多 '+v.late+' 分钟':'不加时'
   $('homeDelay').setAttribute('aria-valuetext',$('homeLateVal').textContent)
   $('homeRoadVal').textContent=v.road+' 分'
   $('homeEntryVal').textContent=v.entry+' 分'
   for(const k of ['Road','Entry'])$('home'+k).setAttribute('aria-valuetext',$('home'+k+'Val').textContent)
   $('homeTicket').setAttribute('aria-invalid',String(!ok))
   $('homeSample').textContent=!ok?'发车时间须在 05:00–23:59。':v.train===standard.train?'18:13 只是示例。按车票改，非实时班次。':'按你的输入试算 '+fmt(v.train)+'，非实时班次。'
   $('homeBasis').textContent=ok?'汤口至黄山北 '+v.road+' 分 · 进站 '+v.entry+' 分':'发车时间须在 05:00–23:59'
   let text=[]
   const states=source.map(s=>evaluate(s,v))
   states.forEach((r,i)=>{rows[i](r);text.push(r.name+'，'+summary(r))})
   $('homeLive').textContent=text.join('；')
   const common='按 08:30 从排云出发。'
   const desc=source.filter(s=>!s.why).map(s=>(source.length>1?s.name.split(' · ')[0]+' ':'')+fmt(s.ends)+' 到步道终点，预留 '+s.queue+' 分钟接驳排队。').join('')
   exp.textContent=desc?common+desc+'下行索道 12 分，等景交 18 分，到汤口再坐 31 分。换车、路况和余票另核。':'先核对路线。不推算受阻方案的到站和返杭时间。'
 }
 function reset(){
   $('homeTicket').value=fmt(standard.train)
   $('homeDelay').value=standard.late
   $('homeRoad').value=standard.road
   $('homeEntry').value=standard.entry
   update()
 }
 function open(o,dual=false,canCompare=!dual){
   pause()
   source=compile(o,dual)
   const alt=$('homeCompare')
   alt.hidden=!canCompare||o.route==='stay'||!T.itinerary({...o,route:'stay'}).by.hotel
   alt.textContent=dual?'回到原方案':'只比云谷两条下山线'
   alt.onclick=()=>{open(o,!dual,true);alt.focus({preventScroll:true})}
   $('homeOutput').replaceChildren()
   rows=source.map(row)
   active=source.some(r=>!r.why)
   $('homeControls').hidden=$('homeMore').hidden=$('homeReset').hidden=!active
   $('homeMore').open=false
   $('homeBrief').textContent=active?
     '仅在步道、索道和接驳都放行时试算。'+(dual?'两条都从云谷下，东门接驳另核。':source[0]?.conditional?'百步云梯缺口不补线，45 分钟只是情景余量。':''):'这条行程目前不能接续。'
   $('homePace').textContent=(o.rate===1?'成人常速':'慢行 ×1.5')+' · 12 月 20 日'
   update()
   // A native nested dialog returns focus and the scroll position to
   // the selected route. No pushState, cookie, remote call or background poll.
   if(!dlg.open)dlg.showModal()
   dlg.querySelector('.scrollBody').scrollTop=0
 }
 for(const id of ['homeTicket','homeDelay','homeRoad','homeEntry'])for(const what of ['input','change'])$(id).addEventListener(what,update)
 $('homeReset').onclick=reset
 $('exitBudget').onclick=()=>open(compare(),true)
 $('prefsBudget').onclick=()=>open(prefs())
 reset()
 return {open}
}
})(typeof window==='undefined'?globalThis:window)


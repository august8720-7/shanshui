import {legalFragment,isMouth} from './boundaries.js'
// Halted cable lines are not boarding/transfer points. Nearby hiking segments
// remain usable unless independently closed. Never mark an entire region closed.
export function transitPolicy({lines,blocked,by,network}){
 const terminals=new Map()
 for(const line of lines){terminals.set(line.a,line);terminals.set(line.b,line);if(line.name==='东海索道')terminals.set('九天峰站',line)}
 function stop(n){
    if(n==='九天峰站')return '不作乘降'
    const l=terminals.get(n)
    if(!l)return ''
    if(l.closed)return l.name==='太平索道'?'年检停运':'冬季停运'
    return blocked.has(l.name)?'模拟停运':''
 }
 function why(n){
    const p=by.get(n)
    if(!p)return '未知地点'
    if(p.closed)return p.closed
    if(isMouth(n))return '西海大峡谷冬季封闭，不作进峡谷的起终点。'
    if(stop(n))return terminals.get(n).name+' · '+stop(n)+'，不能在此乘降或接驳。'
    if(!p.access&&p.kind!=='junction')return '此处没有已核实的步行接驳。'
    const next=network.adj.get(n)
    if(!next||!next.length)return '已绘步道没有接入此处。'
    if(next.every(b=>network.excluded(b.road.e,blocked)))return '连接这里的已绘步道已关闭或临时排除。'
    return ''
 }
 const plan=names=>{
    if(!Array.isArray(names)||names.length<2||names.some(why)||names.some((n,i)=>i&&names[i-1]===n))return null
    const r=network.plan(names,blocked)
    return r&&legalFragment(names,r,network.roads)?r:null
 }
 return {stop,why,plan,terminals}
}
const compass=['北','东','南','西']
export const bearingText=(dx,dz)=>{
 const bearing=(Math.atan2(dx,-dz)*180/Math.PI+360)%360,i=Math.round(bearing/90),error=bearing-i*90
 return {bearing,word:compass[i%4]+(Math.abs(error)<6?'':'偏'+compass[(i+(error>0?1:3))%4]+Math.round(Math.abs(error))+'°')}
}
export const meters=d=>d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
export function nearList({p,places,by,position,policy}){
 const a=position(p),n=p.name,pai=n==='排云型旅',hotel=p.kind==='hotel'
 const distance=o=>{const q=position(o);return Math.hypot(q.x-a.x,q.z-a.z)}
 const near=places.filter(o=>o!==p&&!['junction','service'].includes(o.kind)).sort((v,w)=>distance(v)-distance(w))
 let links=(pai?['丹霞峰','排云亭','丹霞站','西海饭店'].map(x=>by.get(x)):near.slice(0,4)).filter(Boolean)
 if(hotel){
   const stations=near.filter(x=>x.kind==='station')
   const upper=stations.filter(o=>policy.terminals.get(o.name)?.b===o.name)
   const usable=upper.map(o=>({o,r:policy.plan([n,o.name])})).filter(x=>x.r).sort((a,b)=>a.r.length-b.r.length)
   links.push(stations[0],usable[0]?.o)
 }
 const stopA=policy.stop(n),openA=!policy.why(n)
 const items=[...new Set(links.filter(Boolean))].map(o=>{
    const b=position(o).sub(a),d=Math.hypot(b.x,b.z),{bearing,word}=bearingText(b.x,b.z)
    const held=policy.stop(o.name)||stopA
    const why=policy.why(o.name)
    const title=held||o.closed?'受限':'方位'
    const line=policy.terminals.get(o.name)
    const ride=line?'<small>'+line.name+(o.name===line.b?'上站':o.name===line.a?'下站':'中站')+'</small>':''
    const r=!openA||why?null:policy.plan([n,o.name])
    const info=r?'<span>步行 '+meters(r.length)+' · '+r.minutes+' 分</span><small>↑ '+Math.round(r.up)+' m　直线 '+meters(d)+'</small>':'<span>直线 '+meters(d)+'</span><small class="'+(held||o.closed?'warn':'')+'">'+(held||(o.closed?'暂不规划':'未确认步道'))+'</small>'
    const label=word+'，'+(r?'按步道去'+o.name:'只查看'+o.name+'的位置')
    const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path transform="rotate('+bearing.toFixed(2)+' 12 12)" d="M12 4 L16.3 17 12 14.7 7.7 17 Z"/></svg>'
    return '<div class="poiRow'+(r?' hasWalk':'')+'" data-around="'+o.name+'"><button data-point="'+o.name+'" aria-label="查看'+o.name+'，'+word+'">'+icon+'<span><b>'+o.name+'</b><small>'+word+'</small>'+ride+'</span></button><button class="poiMeasure" data-'+(r?'walk-to':'point')+'="'+o.name+'" aria-label="'+label+'">'+info+(r?'<i>›</i>':'')+'</button></div>'
 }).join('')
 return '<h3>相邻地点 · 北向方位</h3><div class="poiRows">'+items+'</div>'
}


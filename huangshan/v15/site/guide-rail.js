import {lengthText,lineGaps} from './lift-facts.js'
import {lineProfile,profileSVG} from './ropeway-route.js'
export function railCard(line,height,closed,down=false){
 const f=line.facts,geo=lineProfile(line,height,240,down)
 const lore=f.note
 const first=line.index===0?'九天峰上下客待核，预演坐全程。东门无步行上山替代线。':down?'下站接驳与末班时间需出发前另核。':lore
 const [from,to]=down?[line.b,line.a]:[line.a,line.b]
 const swap=closed?'':'<button id="reverseLine" aria-label="切换为随车'+(down?'上山':'下山')+'" aria-pressed="'+down+'">⇄ 换向</button>'
 const sample=line.index===0?'约 30 分钟':''
 return '<h2>'+line.name+'</h2><div class="railName"><b>'+from+'</b><i aria-hidden="true"></i><b>'+to+'</b>'+swap+'</div>'+
    '<p class="railFacts">'+[f.kind,lengthText(f.distance),'升高 '+lengthText(f.rise),sample].filter(Boolean).join(' · ')+'</p>'+
    (closed?'<p class="note">'+(line.closed||'已模拟停运，禁止乘车接驳。')+'</p>':'')+
    '<div class="row"><button id="entire" aria-pressed="true">整线</button><button id="side" aria-pressed="false">侧看</button>'+
    '<button class="solid" id="ride" '+(closed?'disabled':'')+'>'+(closed?'停运中':down?'随车下山':'随车上山')+'</button></div>'+
    '<div class="row"><button id="lower">下站</button>'+(line.index===0?'<button id="middle">转角站</button>':'')+'<button id="upper">上站</button><button id="join" '+(closed?'hidden':'')+'>'+(down?'去上站':'衔接步道')+'</button></div>'+
    '<div class="railKey'+(closed?' quiet':'')+'"><div><label>地势与缆线 · 纵向放大</label><span>'+(closed?'仅供辨认':'点曲线选位置')+'</span></div>'+
    '<button id="railChart" aria-label="选择一个位置，暂停查看缆车与地形" '+(closed?'disabled':'')+'>'+profileSVG(geo,true)+geo.stops.map(({xy:[x,y]})=>'<i style="left:'+x/10+'%;top:'+y+'%"></i>').join('')+'</button></div>'+
    '<p>'+first+'</p>'+
    '<details class="railSources"><summary>长度、站房和开放情况</summary><p>长度与高差采用公示数据；图中地形按约 30 米高程格网估算。站房、线形与演示速度只帮助辨认，不是测量或发车数据。'+lineGaps(line)+'</p>'+
    (line.desc.includes('年检：')?'<p>年检：'+line.desc.split('年检：')[1]+'</p>':'')+
    '<p><a href="'+f.source+'" rel="noreferrer" target="_blank">公示资料 ↗</a>　<a href="'+line.source+'" rel="noreferrer" target="_blank">停运公告 ↗</a></p></details>'
}
// Draw a direction, not a presumed service. A closed line stays dotted and
// receives no up arrows even if it is selected.
export function routeAccent(c,pts,stop,focus){
 const p=pts[0],q=pts.at(-1),colour=stop?'#8a3524':focus?'#164530':'#244b3f'
 c.save()
 if(!focus)c.globalAlpha=.81
 c.lineJoin='round';c.lineCap='round'
 c.beginPath();for(let [x,y] of pts)c.lineTo(x,y)
 if(focus){
   c.strokeStyle='#163b2d45';c.lineWidth=10;c.stroke()
 }
 c.strokeStyle=focus?'#fff7d9':'#ffffe3bc';c.lineWidth=focus?6.2:4.2;c.stroke()
 c.strokeStyle=colour;c.setLineDash(stop?[6,4]:[]);c.lineWidth=focus?3.7:2.2;c.stroke();c.setLineDash([])
 if(focus&&!stop){
   const len=Math.hypot(p[0]-q[0],p[1]-q[1])
   let count=Math.max(1,Math.min(7,Math.round(len/97)))
   for(let n=0;n<count;n++){
     const j=Math.min(pts.length-1,Math.max(1,Math.round((n+.47)*pts.length/count)))
     const [x,y]=pts[j],r=pts[j-1]
     c.save();c.translate(x,y);c.rotate(Math.atan2(y-r[1],x-r[0]))
     c.beginPath();c.moveTo(6,0);c.lineTo(-3,-5);c.lineTo(-.5,0);c.lineTo(-3,5);c.closePath()
     c.strokeStyle=colour;c.lineWidth=2.8;c.stroke();c.fillStyle='#ffdb8a';c.fill()
     c.restore()
   }
 }
 for(const [x,y] of [p,q]){
    c.fillStyle=colour;c.strokeStyle='#fffdf4';c.lineWidth=focus?2.2:1.6;c.beginPath();c.arc(x,y,focus?6.5:4,0,Math.PI*2);c.fill();c.stroke()
    if(focus){c.fillStyle='#ffdc95';c.beginPath();c.arc(x,y,2.32,0,Math.PI*2);c.fill()}
 }
 c.restore()
}


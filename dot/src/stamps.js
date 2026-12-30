// Ten hand-drawn seal designs. Both the on-screen stamp book and saved postcard
// share these paths, as well as the shoreline and place coordinates of the walk.
import {byId} from './places.js'
import {icon} from './icons.js'
import {rng} from './math.js'
const seals={
 su:'M6 29Q24 11 42 29M6 34L11 30H17A7 7 0 0 1 31 30H37L42 34M10 22V28M17 17V24M24 16V22M31 17V24M38 22V28M14 36H27M23 40H37M6 7Q19 7 29 12M12 8Q11 12 8 17M18 9Q18 13 15 14M24 11L22 14M32 9L34 11L37 8',
 lotus:'M24 30Q14 20 24 7Q34 20 24 30ZM24 30Q12 30 10 14L19 18M24 30Q36 30 38 14L29 18M15 26L6 22Q12 34 24 31Q36 34 42 22L33 26M24 32V40M8 36H17M30 36H39M16 40H31',
 ping:'M32 7A8 8 0 1 0 40 18A10 10 0 0 1 32 7ZM6 31H42M9 30V22H23V30M16 22V30M6 21Q13 19 16 14Q19 19 26 21ZM16 14V10M30 26H39M14 35H26M30 35H38M24 39H32',
 duan:'M6 31Q15 19 24 19Q33 19 42 31M6 32H16A8 8 0 0 1 32 32H42M18 37H30M11 40H20M24 7V15M20 9L28 13M20 13L28 9M8 16H14M11 13V19M34 16H40M37 13V19',
 willow:'M7 40Q17 32 16 20Q13 14 7 13M14 39Q21 32 21 19Q22 12 34 8M17 21Q18 10 13 7M28 10Q37 10 40 15M34 10Q40 22 34 30M29 11Q34 18 29 24M24 13Q29 22 25 30M12 14Q8 19 9 27M23 35H39M28 40H35M27 28Q30 27 31 31Q33 27 37 27',
 fish:'M12 25Q20 9 39 19Q35 30 13 28L7 35L8 25L6 18ZM29 17Q25 22 31 27M33 21L34 21M16 20L12 15L23 16M18 29L21 33L25 29M6 12H15M17 37H35M30 40H39M26 9Q28 5 30 9Q28 13 26 9M35 12L36 12',
 lei:'M24 6V10M16 15L24 10L32 15ZM18 16V19L14 21H34L30 19V16M17 22V25L12 27H36L31 25V22M16 28V31L10 33H38L32 31V28M15 34V37L8 39H40L33 37V34M22 17V18M26 17V18M23 23V24M23 29V30M23 35V36M12 9A4 4 0 1 1 11 9Z',
 peaks:'M6 33L16 11L22 24M17 31L28 7L42 33M12 20L16 17L19 19M23 19L28 15L34 20M6 28H19M28 24H41M14 36H34M23 40H40M8 10L10 12L13 9',
 bell:'M15 31Q17 27 17 20Q17 13 24 13Q31 13 31 20Q31 27 34 31L36 33H12ZM21 12V9Q24 5 27 9V12M16 25H32M17 21H31M21 37Q24 42 27 37M12 16Q7 22 11 27M36 16Q41 22 37 27M8 12L6 16M40 12L42 16',
 moon:'M31 11A5 5 0 1 0 21 11A5 5 0 1 0 31 11M6 32H42M8 32V25L12 21L16 25V32M12 21V17M20 32V26L24 22L28 26V32M24 22V19M32 32V25L36 21L40 25V32M36 21V17M12 26V28M24 27V29M36 26V28M9 36H18M24 36H39M17 40H30'
}
const order=Object.keys(seals)
const sealFrame='M9 2H38Q46 2 46 9V38Q46 46 38 46H9Q2 46 2 39V9Q2 2 9 2Z'
function glyph(id){
 return '<svg width="46" height="46" viewBox="0 0 48 48" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="'+sealFrame+'" stroke-width="2.8"/><path d="'+seals[id]+'"/></svg>'
}
export function book(ex){
 const joined=ex.ten===10
 const intro=joined?'十景已集齐，收下一张西湖纪念笺吧。':'走近景点即可集印，点印章也能前往。'
 const cards=order.map(id=>{
  const hit=ex.visited.has(id),title=byId[id].title
  return '<button class="mark'+(hit?' stamped':'')+'" data-place="'+id+'" aria-label="前往'+title+'，'+(hit?'已集印':'待集印')+'">'+glyph(id)+'<span><b>'+title+'</b><small>'+(hit?'已集印':'待集印')+'</small></span></button>'
 })
 return '<p class="marks-intro">'+intro+'</p><div class="mark-grid">'+cards.join('')+'</div><button class="start save-marks" data-act="print">'+icon('download',16)+' 保存纪念笺</button>'
}
const family='"Songti SC","STSong","Noto Serif CJK SC","Microsoft YaHei",serif'
const red='#b43b26',green='#204e48',sage='#61847c',paper='#faf6e9',brass='#a79167'
function mapArtwork(ctx,w,ex){
 ctx.save()
 ctx.beginPath();ctx.rect(80,240,1340,987);ctx.clip()
 ctx.save();ctx.translate(799,738);ctx.scale(.241,.241)
 const grad=ctx.createLinearGradient(-1680,-1740,1590,1710)
 grad.addColorStop(0,'#78a798');grad.addColorStop(.57,'#b4d5c7');grad.addColorStop(1,'#7db2ad')
 ctx.lineJoin=ctx.lineCap='round'
 for(const pool of w.water){
  ctx.beginPath()
  for(const f of pool){
   ctx.moveTo(f[0],f[1])
   for(let i=2;i<f.length;i+=2)ctx.lineTo(f[i],f[i+1])
   ctx.closePath()
  }
  ctx.strokeStyle='#70a99b38';ctx.lineWidth=21;ctx.stroke()
  ctx.fillStyle=grad;ctx.fill('evenodd')
  ctx.save();ctx.clip('evenodd')
  ctx.strokeStyle='#faf7ee55';ctx.lineWidth=25;ctx.stroke()
  ctx.strokeStyle='#346b645f';ctx.lineWidth=5.4;ctx.stroke()
  ctx.restore()
 }
 for(const route of [w.routes.su,w.routes.yuhu,w.routes.bai]){
  ctx.strokeStyle=brass;ctx.lineWidth=9;ctx.beginPath()
  ctx.moveTo(route[0].x,route[0].z)
  for(const p of route)ctx.lineTo(p.bx,p.bz)
  ctx.stroke()
 }
 ctx.restore()
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='500 32px '+family;ctx.fillStyle='#30685e';ctx.fillText('西   湖',889,641)
 for(const [i,id] of order.entries()){
  const p=byId[id],x=799+.241*p.x,y=738+.241*p.z,hit=ex.visited.has(id)
  ctx.beginPath();ctx.arc(x,y,23,0,Math.PI*2)
  ctx.fillStyle=hit?red:paper;ctx.fill()
  ctx.lineWidth=3.3;ctx.strokeStyle=hit?paper:sage;ctx.stroke()
  ctx.fillStyle=hit?paper:green;ctx.font='600 23px '+family
  ctx.fillText(String(i+1),x,y-1)
 }
 ctx.font='600 23px '+family
 ctx.fillStyle=ex.visited.has('yuhu')?red:green
 ctx.fillText('浴 鹄 湾',489,1182)
 ctx.beginPath();ctx.arc(558,1177,7,0,Math.PI*2);ctx.fill()
 ctx.fillStyle=green;ctx.fillText('北',1320,346)
 ctx.beginPath();ctx.moveTo(1320,374);ctx.lineTo(1336,436);ctx.lineTo(1320,423);ctx.lineTo(1304,436);ctx.closePath();ctx.fill()
 ctx.restore()
}
export function keepsake(w,ex,date=new Date()){
 const sheet=document.createElement('canvas')
 sheet.width=1500;sheet.height=1900
 const ctx=sheet.getContext('2d',{alpha:false})
 ctx.fillStyle=paper;ctx.fillRect(0,0,1500,1900)
 ctx.fillStyle=green;ctx.font='105px Brush,'+family;ctx.fillText('西湖漫游',86,172)
 ctx.fillStyle=red;ctx.beginPath();ctx.roundRect(523,88,44,86,6);ctx.fill()
 ctx.fillStyle=paper;ctx.textAlign='center';ctx.font='34px Brush,'+family
 ctx.fillText('杭',545,123);ctx.fillText('州',545,161)
 ctx.textAlign='right';ctx.fillStyle=green;ctx.font='600 39px '+family
 ctx.fillText('十景印记   '+ex.ten+' / 10',1405,132)
 ctx.fillStyle=sage;ctx.font='26px '+family
 const dateText=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',timeZone:'Asia/Shanghai'}).format(date)
 ctx.fillText(dateText,1405,179)
 mapArtwork(ctx,w,ex)
 ctx.strokeStyle=brass;ctx.lineWidth=2
 for(const y of [223,1246,1754]){ctx.beginPath();ctx.moveTo(90,y);ctx.lineTo(1410,y);ctx.stroke()}
 ctx.strokeRect(35,35,1430,1830)
 ctx.lineJoin=ctx.lineCap='round'
 for(const [i,id] of order.entries()){
  const x=220+265*(i%5),y=1375+242*Math.floor(i/5)
  const hit=ex.visited.has(id)
  ctx.save();ctx.translate(x,y);ctx.rotate(hit?Math.sin(i*13+7)*.066:0)
  ctx.scale(2.87,2.87);ctx.translate(-24,-24)
  ctx.strokeStyle=hit?red:'#adbaaf'
  ctx.lineWidth=2.65;ctx.stroke(new Path2D(sealFrame))
  ctx.lineWidth=2;ctx.stroke(new Path2D(seals[id]))
  ctx.restore()
  ctx.fillStyle=hit?green:'#7b9187';ctx.font='600 29px '+family;ctx.textAlign='center'
  ctx.fillText((i+1)+'  '+byId[id].title,x,y+108)
 }
 ctx.fillStyle=green;ctx.font='27px '+family;ctx.textAlign='left';ctx.fillText('杭州  ·  西湖十景',92,1817)
 ctx.fillStyle=sage;ctx.font='21px sans-serif';ctx.textAlign='right';ctx.fillText('© OpenStreetMap contributors',1407,1817)
 // Add a light paper grain at postcard resolution, never in the live renderer.
 const pixels=ctx.getImageData(0,0,1500,1900),rand=rng(581501)
 for(let i=0;i<pixels.data.length;i+=4){
  const delta=rand(-4.4,4.4)
  for(let j=0;j<3;j++)pixels.data[i+j]+=delta
 }
 ctx.putImageData(pixels,0,0)
 return sheet
}
export function saveKeepsake(w,ex){
 const a=document.createElement('a')
 a.download='西湖漫游 · 十景印记.png'
 a.href=keepsake(w,ex).toDataURL('image/png')
 document.body.appendChild(a);a.click();a.remove()
}

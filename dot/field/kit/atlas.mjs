/** A north-up enamel-panel artwork derived from the same metric lake as the scene.
 * Re-render at any usable pixel width. The shoreline source stays in lake.bin and
 * in the unmodified regional OSM PBF. All type uses the included OFL font.
 */
import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
import fs from 'node:fs'
import path from 'node:path'
import {decode} from '../../src/world.js'
import {prepareFocus} from '../../src/focus.js'
import {project} from '../../src/math.js'
import {root,catalog,read,put,newTarget} from '../../pipeline/common.mjs'
const out=path.resolve(process.argv[2]||'exports/GuideMap')
const size=Number(process.argv[3]||4096)
if(!Number.isInteger(size)||size<1024||size>16384||size%8!==0)throw Error('Choose width 1024 to 16384, divisible by eight.')
newTarget(out)
const type=GlobalFonts.registerFromPath(path.join(root,'masters/font/MaShanZheng-Regular.ttf'),'Guide')
const latin=GlobalFonts.registerFromPath(path.join(root,'field/data/fonts/LiberationSans-Regular.ttf'),'Latin')
const semibold=GlobalFonts.registerFromPath(path.join(root,'field/data/fonts/LiberationSans-Bold.ttf'),'Heavy')
if(!latin||!semibold||!type)throw Error('Ma Shan Zheng required')
const w=decode(fs.readFileSync(path.join(root,'public/lake.bin')))
prepareFocus(w)
const route=w.routes.su
const nodes=read(path.join(root,'field/data/osm.json')).nodes
const marks=Object.entries(catalog.slots).filter(([id,d])=>id.startsWith('su-')&&d.bridge).map(([id,d])=>{
 const [x,y]=d.anchor
 const a=route.map(e=>{
  const s=project(e,x,-y)
  return [Math.hypot(x-e.x-e.dx*s,-y-e.z-e.dz*s),e.d+s]
 }).sort((a,b)=>a[0]-b[0])[0]
 return {id,title:d.label,x,z:-y,offset:a[0],distance:a[1]}
}).sort((a,b)=>a.distance-b.distance)
if(marks[0].id!=='su-yingbo'||marks.length!==6||marks.some(p=>p.offset>2))throw Error('Check bridge sequence')
const paint=createCanvas(size,size*5/8)
const ctx=paint.getContext('2d')
ctx.scale(size/2048,size/2048)
const dark='#163e39',leaf='#307160',bronze='#9b673d',ink='#193933',red='#ae4129'
const draw=(txt,x,y,px,c=ink,a='left',width=2000)=>{
 const latinOnly=!/[一-龥]/.test(txt)
 const smallNumber=latinOnly&&/^[0-9]$/.test(txt)
 ctx.font=latinOnly?(smallNumber?px*.9+'px Heavy':px*.93+'px Latin'):px+'px Guide'
 ctx.fillStyle=c
 ctx.textAlign=a
 ctx.textBaseline='middle'
 ctx.fillText(txt,x,y,width)
}
const box=(x,y,w,h,t)=>{ctx.fillStyle=t;ctx.fillRect(x,y,w,h)}
const line=(x,y,b,c,k,t)=>{ctx.strokeStyle=t;ctx.lineWidth=k;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(b,c);ctx.stroke()}
const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
const pathShape=(coords,close)=>{
 ctx.moveTo(coords[0],coords[1])
 for(let i=2;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1])
 if(close)ctx.closePath()
}
const sx=.25,ox=675,oy=628
const P=(x,z)=>[ox+x*sx,oy+z*sx]
const title=(txt,x,z,px=26,align='center',col=dark)=>{
 const [u,v]=P(x,z)
 ctx.save();ctx.font=px+'px Guide';ctx.textAlign=align;ctx.textBaseline='middle'
 ctx.strokeStyle='#f7f4dd';ctx.lineWidth=5;ctx.lineJoin='round';ctx.strokeText(txt,u,v);draw(txt,u,v,px,col,align);ctx.restore()
}
box(0,0,2048,1280,'#f9f3db')
box(0,0,2048,14,dark);box(0,1266,2048,14,dark)
ctx.save()
ctx.beginPath();ctx.rect(40,44,1172,1156);ctx.clip()
box(40,44,1172,1156,'#d4e0c5')
ctx.save()
ctx.translate(ox,oy);ctx.scale(sx,sx)
ctx.lineJoin=ctx.lineCap='round'
for(const t of w.trees)if(t.h>3.5)dot(t.x,t.z,t.h*2.1,'#8bb37a2b')
for(const b of w.houses){
 ctx.beginPath();pathShape(b.f,true);ctx.fillStyle='#c9bfa9';ctx.fill()
}
for(const pool of w.water){
 ctx.beginPath()
 for(const f of pool)pathShape(f,true)
 ctx.lineWidth=11;ctx.strokeStyle='#659b96';ctx.stroke()
 ctx.fillStyle='#89bdb5';ctx.fill('evenodd')
 ctx.save();ctx.clip('evenodd')
 for(const [width,color] of [[59,'#e9efda48'],[23,'#e9efda80'],[7,'#d9e5ceaa']]){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 ctx.restore()
}
for(const p of w.paths){
 ctx.beginPath();pathShape(p.f,false);ctx.strokeStyle=p.type===1?'#fff7e5':'#f2f4d99f'
 ctx.lineWidth=Math.max(p.w,3.2);ctx.stroke()
}
for(const [id,col,thickness] of [['bai',bronze,12],['yuhu','#236757',18],['su',red,20]]){
 const points=w.routes[id];ctx.beginPath();ctx.moveTo(points[0].x,points[0].z)
 for(const p of points)ctx.lineTo(p.bx,p.bz)
 ctx.strokeStyle='#fff6df';ctx.lineWidth=thickness+9;ctx.stroke()
 ctx.strokeStyle=col;ctx.lineWidth=thickness;ctx.stroke()
}
ctx.restore()
draw('西   湖',...P(540,-165),70,'#1f6663','center')
draw('W E S T   L A K E',...P(540,84),20,'#1f6663','center')
title('西里湖',-1290,-85)
title('岳庙',-1160,-1267)
title('北山街',-222,-1535,27)
title('白堤',178,-1184,29)
title('断桥',636,-1730)
title('孤山',-434,-1030)
title('湖心亭',-196,-316,24)
title('三潭印月',-13,780,26)
title('杨公堤',-1780,140,27)
title('花港观鱼',-850,1257)
title('长桥公园',864,1189,24)
title('北里湖',-166,-1830,24)
title('湖滨',1712,-822)
title('曲院风荷',-1570,-790,28)
title('雷峰塔',322,1519)
title('浴鹄湾',-1180,1983,36,'center',leaf)
title('霁虹桥',-1254,1680,25)
const [tx,tz]=P(-994,1739)
dot(tx,tz,9,'#faf1d6');dot(tx,tz,6,leaf)
for(const [i,item] of marks.entries()){
 const [x,z]=P(item.x,item.z)
 dot(x,z,21,'#fff8e1')
 dot(x,z,18,red)
 draw(String(i+1),x,z-1,26,'white','center')
 const delta=[0,1,3,6,6,-8][i]
 line(x+18,z,x+33,z+delta,2,red)
 title(item.title,item.x+150,item.z+4*delta,25,'left',red)
}
const [ex,ny]=nodes.find(p=>p.id===4427429072).grid
const [mx,my]=P(ex,-ny)
dot(mx-11,my,5,dark);line(mx-14,my,mx-74,my-39,3,dark)
line(mx-74,my-39,mx-214,my-39,3,dark)
title('导览图位置',ex-584,-ny-240,23)
draw('北',111,101,27,dark,'center')
ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(111,127);ctx.lineTo(89,185);ctx.lineTo(111,174);ctx.lineTo(133,185);ctx.closePath();ctx.fill()
line(86,1145,211,1145,4,dark);line(86,1138,86,1152,3,dark);line(211,1138,211,1152,3,dark)
draw('500 m',148,1122,20,ink,'center')
ctx.restore()
ctx.strokeStyle='#647e6c';ctx.lineWidth=1.8;ctx.strokeRect(40,44,1172,1156)
draw('杭州西湖',1300,103,37,bronze)
draw('苏堤六桥',1283,210,123,dark)
draw('S U   C A U S E W A Y',1302,311,31,leaf)
line(1303,367,1960,367,2,'#baaa87')
draw('由南向北',1303,415,33,dark)
draw('距路线起点',1955,415,28,bronze,'right')
line(1349,505,1349,1005,3,'#b27758')
for(const [i,d] of marks.entries()){
 const yy=502+100*i
 dot(1349,yy,29,red);draw(String(i+1),1349,yy-1,36,'white','center')
 draw(d.title,1418,yy,50,dark)
 draw(Math.round(d.distance/10)*10+' m',1950,yy,37,leaf,'right')
}
line(1303,1065,1960,1065,2,'#baaa87')
draw('全线约 '+(route[0].total/1000).toFixed(1)+' 公里',1303,1120,40,dark)
draw('本图标示虚拟游线，距离按模型估算。',1303,1182,28,bronze,'left',670)
draw('© OpenStreetMap contributors   /   ODbL 1.0',40,1235,23,leaf)
draw('HANGZHOU    /    WEST LAKE',1960,1235,20,leaf,'right')
fs.mkdirSync(out)
fs.writeFileSync(path.join(out,'guide.png'),paint.toBuffer('image/png'),{flag:'wx'})
put(path.join(out,'route.json'),{width:size,source:'public/lake.bin',length:route[0].total,northUp:true,marks})
console.log(out,route[0].total,marks.map(p=>Math.round(p.distance)))

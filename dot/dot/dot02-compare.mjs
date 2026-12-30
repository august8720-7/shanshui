// Assemble native canvas renders without filters or any image processing.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const root=fileURLToPath(new URL('../',import.meta.url))
process.chdir(root)
const dirA=process.argv[2]||'QA/raw01',dirB=process.argv[3]||'QA/raw02',dest=process.argv[4]||'exports/WestLake-Compare.html'
const read=folder=>JSON.parse(fs.readFileSync(path.join(folder,'report.json')))
const a=read(dirA),b=read(dirB)
assert.deepEqual(a.plan,b.plan)
assert.equal(a.results.length,16);assert.equal(b.results.length,16)
const notes=[
 ['西廊望水','走进长廊后，头顶的瓦片局部淡出，可以看清人物脚下的木板和前方的路。'],
 ['武状元坊','屋脊、挑檐和柱础留在原位，入口两侧增加景石和花境。步道不再伸进车行道。'],
 ['南岸转角','看路肩从近到远的过渡，以及新加的景石、林下草和露出水面的岸线。'],
 ['穿廊入夜','夜色里沿柱脚和木板看灯光的衰减。人物上方保留一小片透视窗口。'],
 ['霁虹桥','看石栏和木桩落在水面的投影，桥面风化与真实镜面反射是两套效果。'],
 ['牌坊正面','切回人眼高度。看匾额周边木作、铜线、翼角及门下石板，不更换原有匾额。'],
 ['廊灯','视线回到檐下。夜灯不只亮起灯体，也照向周围的木构件。'],
 ['南岸回望','在原岸边机位看水色、倒影和桥与湖岸相接的地方。'],
 ['苏堤春晓','看柳干的分枝、堤岸植被、石板缝和树影。这里沿用原来的桥体。'],
 ['三潭印月','看塔身孔洞的暖色如何带到石质表面，再落进月光里的湖水。'],
 ['长桥夕照','远景保留雷峰塔、游船和群山，近景看石栏、荷叶、金色水光和高光层次。'],
 ['曲院风荷','看荷叶间的透光、水面起伏与远近植物对比。'],
 ['雷峰塔','看檐口、背光立柱和抬升的石路。建筑主体仍是原工程的资产。'],
 ['断桥残雪','沿桥面看积雪、可见石材和冷色环境光的关系。'],
 ['集贤亭','看临水亭榭、台阶和倒影，尤其是背光面。'],
 ['全湖鸟瞰','用于核对原地理布局。高空仍优先使用原工程的简化地形和街区。']
]
const time={day:'晴昼',afternoon:'午后',sunset:'夕照',night:'月夜'}
const data=[]
const audit=[]
for(let i=0;i<notes.length;i++){
 const p=a.results[i],q=b.results[i]
 for(const key of ['input','origin','lens','mode','follow','sky','season','pixel','file'])assert.deepEqual(p[key],q[key],'pair '+i+' '+key)
 for(const frame of [p,q]){
  assert.equal(frame.glErr,0);assert.deepEqual(frame.errors,[]);assert.deepEqual(frame.pixel,[1440,900])
 }
 const [old,current]=[dirA,dirB].map(d=>fs.readFileSync(path.join(d,p.file)))
 const hash=buf=>createHash('sha256').update(buf).digest('hex')
 audit.push({title:notes[i][0],key:a.plan[i],lens:p.lens,origin:p.origin,time:p.sky,season:p.season,pixel:p.pixel,sha256:[hash(old),hash(current)]})
 const img=v=>'data:image/jpeg;base64,'+v.toString('base64')
 data.push({name:notes[i][0],note:notes[i][1],sky:time[p.sky],lens:p.follow?'2.5D 跟随':p.mode==='air'?'鸟瞰':p.mode==='boat'?'船上':'地面',a:img(old),b:img(current)})
}
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.mkdirSync('QA',{recursive:true})
const template=fs.readFileSync('dot/dot02-viewer.html','utf8')
fs.writeFileSync(dest,template.replace('__PAIRS__',JSON.stringify(data)),{flag:'wx'})
fs.writeFileSync('QA/pairs.json',JSON.stringify({capture:'1440 × 900, WebGL2, quality=high, t=13.5, JPEG .94',pairs:audit},null,2))
console.log('PASS 16 identical camera poses, resolutions, weather, origins, no shader errors. Output',fs.statSync(dest).size,'bytes')

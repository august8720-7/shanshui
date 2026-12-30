// Bake an editable camera path from the same metric trails as the interactive viewer.
// No video, external service or Blender context is needed for trajectory generation.
import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {ensure,sceneFile,hash,job,newTarget,read,root} from '../pipeline/common.mjs'
import {model} from './studio.mjs'
import {bearing,rad,turn} from '../src/math.js'
import {verifyPublished} from '../pipeline/publish.mjs'
import {inspectGLB} from '../src/model-format.js'
import {contactData,ContactLayer} from '../src/contacts.js'
const string={type:'string'}
const {values:opts,positionals}=parseArgs({
 options:{route:string,from:string,to:string,seconds:string,height:string,pitch:string,fov:string,fps:string,
  'web-nav':{type:'boolean'},list:{type:'boolean'}},allowPositionals:true
})
const {ex,w}=model()
const routes=ex.trips
if(opts.list){
 for(const t of Object.values(routes)){
  console.log(t.id,t.title,t.length.toFixed(2)+' m',t.stops?.map(s=>s.name+' '+s.d.toFixed(1)).join(', ')||'')
 }
 process.exit(0)
}
if(positionals.length!==2)throw Error('npm run travel -- Studio-02 MyTour --route yuhu --from 399 --to 411 --seconds 8')
const [src,dst]=positionals
const file=ensure(sceneFile(src)),out=sceneFile(dst)
newTarget(out)
const before=hash(file)
const fps=Number(opts.fps||24)
if(!Number.isInteger(fps)||fps<=0||fps>240)throw Error('请检查帧率')
if(opts['web-nav']){
 for(const [id,row] of Object.entries(verifyPublished().assets)){
  const g=inspectGLB(fs.readFileSync(path.join(root,'public',row.near.path)),id)
  const nav=contactData(g,id)
  if(nav)w.contacts.set(id,new ContactLayer(id,nav))
 }
}
const clips=[]
function clip(id,from,to,seconds,options={}){
 const t=routes[id]
 const frames=Math.max(2,Math.round(seconds*fps))
 if(!t||![from,to,seconds].every(Number.isFinite)||!(from<to&&from>=0&&to<=t.length&&seconds>0&&frames<=1048500))throw Error('请检查路线、长度范围和时长 '+id)
 const boat=t.mode==='boat'
 const pitch=Number(opts.pitch??options.pitch??(boat?.5:-1.85))
 const fov=Number(opts.fov??options.fov??(boat?46:56))
 const height=Number(opts.height??options.height??(boat?2.1:1.667))
 if(!(height>0&&fov>=1&&fov<=150&&Math.abs(pitch)<89))throw Error('请检查镜头高度、竖向视场与仰角')
 const starts=options.name||t.title
 const points=[]
 ex.startRoute(id)
 let yaw
 const step=Math.max(1,Math.round(fps/6))
 for(let frame=0;frame<frames;frame=Math.min(frames-1,frame+step)){
  const d=from+(to-from)*frame/(frames-1),q=t.at(d)
  ex.seek(d)
  const target=options.target
  const aim=target?bearing(q.x,q.z,target[0],target[1]):options.yaw!==undefined?options.yaw*rad:ex.yaw
  yaw=yaw===undefined?aim:yaw+turn(yaw,aim)
  if(!(boat?w.navigable(q.x,q.z,2):w.walkable(q.x,q.z)))throw Error('路线与几何冲突 '+id+' '+d.toFixed(2)+'m')
  const y=(boat?0:w.floor(q.x,q.z))+height
  points.push([frame,q.x,-q.z,y,yaw])
  if(frame===frames-1)break
 }
 // Circular angle unwrapping above and a symmetric filter prevent a camera spin at ±180°.
 const smooth=points.map((p,i)=>{
  let v=0
  for(let j=-2;j<=2;j++)v+=[1,4,6,4,1][j+2]*points[Math.min(points.length-1,Math.max(0,i+j))][4]
  return [p[0],p[1],p[2],p[3],v/16]
 })
 clips.push({name:starts,id,from,to,frames,pitch,fov,height,points:smooth})
}
if(!opts.route||opts.route==='highlights'){
 const six=routes.bridges.stops
 clip('cove',9,25,6,{name:'浴鹄湾 · 南岸回望',target:[-994,1739],pitch:.05,fov:41})
 clip('yuhu',399,411,8,{name:'霁虹桥 · 穿过西廊',yaw:62.4,pitch:2.65,fov:57})
 clip('yuhu',443,456,8,{name:'霁虹桥 · 登上桥心',pitch:1.1,fov:55})
 clip('su',1790,1803,8,{name:'苏堤 · 近压堤桥',pitch:-1.9,fov:54})
 for(const s of six)clip('bridges',s.d-9,s.d+9,5,{name:'水上看桥 · '+s.name,target:[s.tx,s.tz],pitch:.7,fov:47})
}else{
 const t=routes[opts.route]
 if(!t||typeof t.at!=='function')throw Error('选择 yuhu、su、bridges、bai、lake、cove 或 loop')
 const a=Number(opts.from??0),b=Number(opts.to??t.length)
 clip(opts.route,a,b,Number(opts.seconds??((b-a)/t.speed)))
}
const info=read(path.join(root,'assets/slots.json'))
const contract={world:info.world,schema:info.schema}
const args={out,contract,fps,clips,webNav:!!opts['web-nav'],sha256:before}
job('../scripts/travel.py',args,file)
if(hash(file)!==before)throw Error('输入文件在制作过程中有修改')
job('../scripts/travel.py',{...args,verify:true},out)
console.log('Verified editable camera sequence',out,clips.length,'shots',clips.reduce((n,c)=>n+c.frames,0),'frames')

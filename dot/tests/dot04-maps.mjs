import assert from 'node:assert/strict'
import {createCanvas,GlobalFonts} from '@napi-rs/canvas'
import {writeFile,mkdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {model} from '../scripts/studio.mjs'
import {fitChart,paintChart} from '../src/dot04-atlas.js'
import {paintBase} from '../src/atlas.js'
import {stationAt} from '../src/dot03-clock.js'

let fonts=[]
try{
 fonts=String(execFileSync('fc-list',[':lang=zh','file'],{stdio:['ignore','pipe','ignore']})).trim().split('\n')
}catch{}
if(process.platform==='win32'){
 const prefix=process.env.WINDIR||'C:/Windows'
 fonts.push(prefix+'/Fonts/msyh.ttc')
}
for(const line of fonts){
 const file=line.replace(/:$/, '')
 if(file) try{GlobalFonts.registerFromPath(file,'Noto Sans CJK SC')}catch{}
}
globalThis.document={createElement(name){
 assert.equal(name,'canvas')
 return createCanvas(1,1)
}}
const {w,ex}=model()
const floor=paintBase(w)
const out=process.env.OUT||'qa04/maps-cpu'
await mkdir(out,{recursive:true})
const collected=[]
for(const [id,m] of Object.entries(ex.trips)){
 for(const [W,H] of [[112,75],[146,102],[184,122],[220,147],[208,121],[320,240]]){
  for(const local of [false,true]){
   const d=id==='yuhu'?31:m.length*.434,p=m.at(d)
   const route={model:m,d},q=m.at(Math.min(m.length,d+1.4))
   const yaw=Math.atan2(q.x-p.x,p.z-q.z)
   const target=createCanvas(W*3,H*3),g=target.getContext('2d')
   g.scale(3,3)
   const next=stationAt(m,d).next
   const at=paintChart(g,floor,W,H,{p,yaw,heading:yaw,route,local,next})
   const fit=local?fitChart(W,H,[p.x-230,p.z-245,p.x+230,p.z+245],0):fitChart(W,H)
   assert(Math.abs(at.player[0]-fit.X(p.x))<1e-9&&Math.abs(at.player[1]-fit.Z(p.z))<1e-9)
   assert(at.scale>0&&Number.isFinite(at.scale)&&Math.abs(at.scale-fit.s)<1e-12)
   if(local)assert(Math.hypot(at.player[0]-W/2,at.player[1]-H/2)<1e-8)
   const pix=g.getImageData(0,0,W*3,H*3).data
   assert(pix[3]===255&&pix.at(-1)===255)
   if(['yuhu','bridges','loop'].includes(id)&&!local||id==='yuhu')await writeFile(out+'/'+id+'-'+W+(local?'-local':'')+'.png',target.toBuffer('image/png'))
   collected.push({id,W,H,local,p:{x:p.x,z:p.z},next:next?.name||null,at})
  }
 }
}
await writeFile(out+'/report.json',JSON.stringify({cases:collected.length,collected},null,2)+'\n')
console.log('PASS',collected.length,'real map transformations, seven routes, independent of WebGL.')


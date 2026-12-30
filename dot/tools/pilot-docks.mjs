import {readFileSync} from 'node:fs'
import {decode} from '../src/world.js'
import {prepareFocus} from '../src/focus.js'
import {byId} from '../src/places.js'
const w=decode(readFileSync('public/lake.bin'));prepareFocus(w)
const regions=[
 ['长桥·双投以外',793,1017,120],['浴鹄湾·西岸',-1076,1830,110],['浴鹄湾·南岸',-984,1855,90],
 ['曲院风荷',-1441,-743,160],['平湖秋月',-176,-972,160],['集贤亭外岸',1426,-894,160],
 ['湖滨 · 水上平台',1369,-1242,160],['孤山近湖心',-432,-1040,170],
 ['柳浪闻莺',743,421,200],['苏堤东岸',-823,-120,250],['苏堤南岸',-306,1360,200],
 ['花港观鱼',-615,1340,230],['小瀛洲',-91,397,190],['湖心亭',-214,-375,130]
]
const twice=x=>Math.round(x*100)/100
const catalogs=[]
for(const [name,X,Z,r] of regions){
 const nearby=w.coast.filter(e=>Math.hypot((e.x+e.bx)*.5-X,(e.z+e.bz)*.5-Z)<r+e.len*.5)
 const hits=[]
 for(const e of nearby){
  if(e.len<.24)continue
  for(let i=.21;i<e.len;i+=1.13){
   const x=e.x+e.dx*i,z=e.z+e.dz*i
   let nx=-e.dz,nz=e.dx
   if(!w.lake(x-nx*.8,z-nz*.8)){nx=-nx;nz=-nz}
   if(!w.lake(x-nx*.7,z-nz*.7)||w.lake(x+nx*.7,z+nz*.7))continue
   const coast={x,z,nx,nz}
   const at=(m,o=0)=>({x:x+nx*m+nz*o,z:z+nz*m-nx*o})
   const nav=(m,o=0)=>{const c=at(m,o);return w.navigable(c.x,c.z,4.051)}
   const validWalk=(m,o=0)=>{const c=at(m,o);return w.walkable(c.x,c.z,.31)&&!w.building(c.x,c.z)&&Math.abs(w.floor(c.x,c.z)-1.11)<.50}
   let dock=null
   for(let d=4.12;d<5.2;d+=.17){if(nav(-d)){dock=at(-d);dock.setback=d;break}}
   if(!dock)continue
   if(![-1,-2,-3,-5,-7].every(s=>nav(-dock.setback+s))||![-.65,0,.65].every(o=>nav(-dock.setback-.44,o)))continue
   if(![.39,.69,.98,1.37,1.87,2.38].every(s=>validWalk(s))||![-.35,.35].every(o=>validWalk(1.31,o)))continue
   const off=at(.65),dest=at(2.38),step=at(1.1)
   const y=w.floor(off.x,off.z),y1=w.floor(dest.x,dest.z),delta=Math.abs(y-y1)
   if(delta>.42)continue
   const path=w.path(dest.x,dest.z)
   if(!path||path.p.type===1||path.p.type===3||path.p.rise>.32)continue
   if([.7,2.9,-1.6].some(s=>{let c=at(s);const a=w.path(c.x,c.z,true);return a&&(a.p.type===3||a.p.rise>.35)}))continue
   const clearance=[.5,.9,1.3,-.6].map(m=>{const p=at(m);return w.collision(p.x,p.z,false,.8)?.kind||''})
   const humanScore=path.p.name==='临水栈道'?4:path.p.type===5?3:path.p.type===0?2:0
   const score=humanScore+Math.min(path.r,4)*.18-dock.setback*.12-delta*.65-Math.hypot(x-X,z-Z)*.006-clearance.filter(Boolean).length
   hits.push({...coast,score,land:{...dest,y:y1},off:{...off,y},step:{...step,y:w.floor(step.x,step.z)},dock,path:[path.p.id,path.p.type,path.p.name,path.r],yaw:Math.atan2(nx,-nz)})
  }
 }
 const picks=[]
 for(const c of hits.sort((a,b)=>b.score-a.score)){
  if(picks.some(k=>Math.hypot(c.x-k.x,c.z-k.z)<20))continue
  if(picks.length>=6)break
  picks.push(c)
 }
 catalogs.push({name,anchors:[X,Z],hits:hits.length,picks})
}
console.log(JSON.stringify(catalogs))

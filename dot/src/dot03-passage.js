// Dot03 · local clearances on the two inherited walks. Park01 remains the
// authority for the route, its endpoints, stops and all other roads. A few
// stations bend around a solid bench, rail, or hall post. Reparameterising
// by actual distance keeps a constant speed while the player is yielding.
// Disable with ?passage=0 or supply a replacement table. Never write to GIS.
import {corridors} from './dot03-pockets.js'
import {known} from '../field/dot03-heritage/hosts.js'
import {clamp,smooth,rad} from './math.js'

function compatible(name,entry){
 const item=entry?.entries?.get(name)
 if(!item?.active)return true // matching procedural fallback in the SAT scan
 return !!known[name]?.includes(item.active.sha256)
}
function owner(lane){
 const start=lane.legs[0].lo
 return lane.name==='yuhu'?['yuhu-jihong',start<450?'yuhu-west':'yuhu-east']:
   start===6465?['xiling']:start>=10582?['shuangtou']:[]
}
function unpack(lane,R){
 const [a,b]=lane.origin,w=lane.w,h=lane.h,scale=1/lane.step
 const hosts=owner(lane)
 const isCurrent=()=>hosts.every(k=>compatible(k,R.refined))
 const fields=lane.run.split(':').map(encoded=>{
  const row=[]
  for(let j=0;j<encoded.length;j+=4)row.push(parseInt(encoded.slice(j,j+2),16),parseInt(encoded.slice(j+2,j+4),16))
  return row
 })
 const bins=lane.sight?new Uint32Array(w*h):null
 if(bins){
  let index=0
  for(const line of lane.sight.data.split(':')){
   const [n,bits]=line.split('.').map(v=>parseInt(v,36))
   if(!Number.isInteger(n)||n<1||index+n>w*h||bits<0||bits>134217727)throw Error('坏镜头遮挡表')
   bins.fill(bits,index,index+n);index+=n
  }
  if(index!==w*h)throw Error('缺失镜头遮挡行')
 }
 const left=a-.5*lane.step,right=a+(w-.5)*lane.step,near=b-.5*lane.step,far=b+(h-.5)*lane.step
 // Intersect the segment, not a few points on it. This covers the half-open
 // 11 cm row runs even if a swift diagonal only crosses one cell corner.
 function crosses(x,z,X,Z){
  if(Math.max(x,X)<left||Math.min(x,X)>right||Math.max(z,Z)<near||Math.min(z,Z)>far)return false
  const ax=(x-a)*scale,az=(z-b)*scale,ex=(X-a)*scale,ez=(Z-b)*scale,dx=ex-ax,dz=ez-az
  const lo=Math.max(0,Math.round(Math.min(az,ez))),hi=Math.min(h-1,Math.round(Math.max(az,ez)))
  for(let j=lo;j<=hi;j++){
   const row=fields[j]
   if(!row.length)continue
   const k=dz?(j-.5-az)/dz:0,m=dz?(j+.5-az)/dz:1
   const px=ax+dx*Math.max(0,Math.min(k,m)),qx=ax+dx*Math.min(1,Math.max(k,m))
   const start=Math.round(Math.min(px,qx)),last=Math.round(Math.max(px,qx))
   for(let i=0;i<row.length;i+=2){
    if(last<row[i])break
    if(start<=row[i+1])return isCurrent()
   }
  }
  return false
 }
 // Grid walk on the optical boom. The step scout alone can miss a
 // triangle near one corner of an 11 × 11 × 25 cm occupied cell, even
 // though the gap for passing the walker remains completely clear.
 function trace(x,y,z,sx,sy,sz,limit){
  if(!bins||!isCurrent())return Infinity
  const X=(x-a)*scale+.5,Z=(z-b)*scale+.5,Y=(y-lane.sight.base)*4+.5
  const dx=sx*scale,dz=sz*scale,dy=sy*4
  let first=0,last=limit
  function slab(o,d,n){
   if(Math.abs(d)<1e-14)return o>=0&&o<n
   const q=-o/d,r=(n-o)/d
   first=Math.max(first,Math.min(q,r));last=Math.min(last,Math.max(q,r))
   return first<=last
  }
  if(!slab(X,dx,w)||!slab(Y,dy,27)||!slab(Z,dz,h))return Infinity
  const inside=first+Math.min(1e-8,(last-first)*.5)
  let i=Math.floor(X+dx*inside),j=Math.floor(Y+dy*inside),k=Math.floor(Z+dz*inside)
  const I=Math.sign(dx),J=Math.sign(dy),K=Math.sign(dz)
  const ax=dx===0?Infinity:Math.abs(1/dx)
  const ay=dy===0?Infinity:Math.abs(1/dy)
  const az=dz===0?Infinity:Math.abs(1/dz)
  let tx=I?(i+(I>0?1:0)-X)/dx:Infinity
  let ty=J?(j+(J>0?1:0)-Y)/dy:Infinity
  let tz=K?(k+(K>0?1:0)-Z)/dz:Infinity
  while(first<=last&&i>=0&&i<w&&j>=0&&j<27&&k>=0&&k<h){
   if(bins[k*w+i]&(1<<j))return first
   first=Math.min(tx,ty,tz)
   if(first>last)break
   if(tx<=first+1e-12){i+=I;tx+=ax}
   if(ty<=first+1e-12){j+=J;ty+=ay}
   if(tz<=first+1e-12){k+=K;tz+=az}
  }
  return Infinity
 }
 return {lane,isCurrent,crosses,trace,near(x,z,r){return x+r>=left&&x-r<=right&&z+r>=near&&z-r<=far},
  screen(x,y,z){
   if(!bins||x<left||x>=right||z<near||z>=far)return false
   const p=Math.round((y-lane.sight.base)*4)
   if(p<0||p>26)return false
   const id=Math.round((z-b)*scale)*w+Math.round((x-a)*scale)
   return !!(bins[id]&(1<<p))&&isCurrent()
  },
  contains(x,z){
  const j=Math.round((z-b)*scale)
  if(j<0||j>=h)return false
  const i=Math.round((x-a)*scale)
  if(i<0||i>=w)return false
  const row=fields[j]
  for(let k=0;k<row.length;k+=2)if(i>=row[k]&&i<=row[k+1])return isCurrent()
  return false
 }}
}
function compile(branch,route){
 const {lo,hi,guide}=branch,steps=[]
 if(guide.length<4||guide.length%2)return null
 const a=route.at(lo),b=route.at(hi),n=guide.length
 if(Math.hypot(a.x-guide[0],a.z-guide[1])>.005||Math.hypot(b.x-guide[n-2],b.z-guide[n-1])>.005)return null
 let total=0,prev=a
 for(let i=2;i<n;i+=2){
  const q=i+2===n?b:{x:guide[i],z:guide[i+1]}
  const length=Math.hypot(q.x-prev.x,q.z-prev.z)
  if(length<1e-8)continue
  const dx=(q.x-prev.x)/length,dz=(q.z-prev.z)/length
  steps.push({x:prev.x,z:prev.z,from:total,length,dx,dz})
  total+=length;prev=q
 }
 if(!steps.length)return null
 return {lo,hi,total,steps}
}

function fitWalk(raw,edges,pockets){
 const runs=[]
 for(const p of pockets){
  const parts=p.lane.legs.map(b=>compile(b,raw))
  if(parts.some(m=>!m))continue
  for(const part of parts)runs.push({...part,current:p.isCurrent})
  p.ready=true
 }
 if(!runs.length)return raw
 runs.sort((a,b)=>a.lo-b.lo)
 let offset=0,limit=-1
 for(const r of runs){
  if(r.lo<limit)throw Error('相邻让行带重叠')
  r.start=r.lo+offset
  offset+=r.total-(r.hi-r.lo)
  r.end=r.hi+offset;r.delta=offset;limit=r.hi
 }
 function toDistance(station){
  let shift=0
  for(const r of runs){
   if(station<r.lo)break
   if(station<r.hi)return r.start+r.total*(station-r.lo)/(r.hi-r.lo)
   shift=r.delta
  }
  return station+shift
 }
 function toStation(d){
  let shift=0
  for(const r of runs){
   if(d<r.start)break
   if(d<r.end)return r.lo+(r.hi-r.lo)*(d-r.start)/r.total
   shift=r.delta
  }
  return d-shift
 }
 const length=raw.length+offset
 function at(distance){
  const d=clamp(distance,0,length)
  let shift=0
  for(const r of runs){
   if(d<r.start)break
   if(d<r.end){
    const original=raw.at(r.lo+(r.hi-r.lo)*(d-r.start)/r.total)
    if(!r.current())return original
    const t=d-r.start
    for(const e of r.steps)if(t<=e.from+e.length+.0000001){
     const dx=t-e.from
     return {...original,x:e.x+e.dx*dx,z:e.z+e.dz*dx,dir:Math.atan2(e.dx,-e.dz)}
    }
    return raw.at(r.hi)
   }
   shift=r.delta
  }
  return raw.at(d-shift)
 }
 // A small shoulder-camera arc turns with the walkway rather than
 // snapping through the stone cap at 西泠桥. Near 霁虹桥 the forward
 // view follows the open bay alongside the column, not the seat back.
 // This affects only the autodirected shoulder view and only on these
 // checked, metre-matched passages. A new host invalidates it immediately.
 const oblique=runs.find(a=>raw.id==='loop'&&a.lo===6465&&a.hi===6474)
 const porch=runs.find(a=>raw.id==='yuhu'&&a.lo===517&&a.hi===521.4904)
 function escort(d){
  if(oblique&&d>=oblique.start-1&&d<oblique.end+3&&oblique.current()){
   const m=toStation(d)
   return -13.2*rad*smooth(6464.6,6469.2,m)*(1-smooth(6471.45,6476.5,m))
  }
  if(porch&&d>=porch.start-3&&d<porch.end+12&&porch.current()){
   const m=toStation(d)
   return rad*smooth(514.7,519.65,m)*(17.5-7.4*smooth(520.7,523.45,m))*(1-smooth(524.95,530.7,m))
  }
  return 0
 }
 // The arcade turns through a very narrow passage. Plan the dolly
 // *before* the first post and stay on the same focal scale past the
 // final corner. An actual hit may still shorten the arm at any time.
 function arcade(d){
  if(!porch||d<porch.start-3||d>porch.end+14||!porch.current())return Infinity
  const m=toStation(d)
  const strength=smooth(514.93,519.62,m)*(1-smooth(528.22,532.89,m))
  return 4.08-strength*2.216
 }
 const stops=raw.stops.map(p=>({...p,d:toDistance(p.d)}))
 const knots=edges.filter(e=>!runs.some(r=>e.d>=r.lo&&e.d<=r.hi))
  .map(e=>({d:toDistance(e.d),x:e.x,z:e.z}))
 for(const r of runs){
  for(const e of r.steps)knots.push({d:r.start+e.from,x:e.x,z:e.z})
  const p=raw.at(r.hi);knots.push({d:r.end,x:p.x,z:p.z})
 }
 knots.sort((a,b)=>a.d-b.d);knots.push(at(length))
 return {...raw,at,stops,knots,length,escort,arcade,rawAt:raw.at,referenceLength:raw.length,toDistance,toStation,
  reference:raw,passages:runs.map(({lo,hi,start,end})=>({lo,hi,start,end}))}
}

export function installPassages(w,ex,R,table=corridors){
 if(w.passage)return w.passage
 const prior=new Map(),applied=new Map(),pockets=table.map(b=>unpack(b,R))
 for(const id of new Set(table.map(b=>b.name))){
  const route=ex.trips[id]
  if(!route||route.mode!=='walk')continue
  const fitted=fitWalk(route,w.routes[id],pockets.filter(q=>q.lane.name===id))
  if(fitted===route)continue
  prior.set(id,route);applied.set(id,fitted)
  ex.trips[id]=fitted
 }
 const active=pockets.filter(p=>p.ready)
 const proof={active:active.length,applied,
 near(x,z,r){
  for(const p of active)if(p.near(x,z,r))return true
  return false
 },
 firstScreen(x,y,z,sx,sy,sz,limit){
  if(!(Number.isFinite(limit)&&limit>=0))return Infinity
  let hit=Infinity
  const reach=limit*Math.max(Math.abs(sx),Math.abs(sz))+.1
  for(const p of active)if(p.near(x,z,reach)){
   hit=Math.min(hit,p.trace(x,y,z,sx,sy,sz,Math.min(hit,limit)))
  }
  return hit
 },
 screen(x,y,z){
  for(const p of active)if(p.screen(x,y,z))return true
  return false
 },
 crosses(x,z,X,Z){
  for(const p of active)if(p.crosses(x,z,X,Z))return true
  return false
 },
 contains(x,z){
  for(const p of active)if(p.contains(x,z))return true
  return false
 },release(){
  for(const [id,raw] of prior)if(ex.trips[id]===applied.get(id))ex.trips[id]=raw
  if(w.passage===proof)delete w.passage
 }}
 if(active.length)w.passage=proof
 return proof
}


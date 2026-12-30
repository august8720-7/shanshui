// Dot03 • local centreline fitting. Read the SAT samples with inherited
// source, active near and far meshes. Emit a new *optional* route overlay.
// No GLB, GIS or trip data is edited. All units are metres.
//   node dot/dot03-bake-steps.mjs old-crossings.json > draft-pockets.js
import fs from 'node:fs'
import assert from 'node:assert/strict'
const reports=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p)))
const list=reports.flatMap(r=>r.bands||[])
const round=x=>Math.round(1e5*x)/1e5
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
function pointDistance(p,a,b){
 const d=[b[0]-a[0],b[1]-a[1]]
 const t=Math.max(0,Math.min(1,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/(d[0]*d[0]+d[1]*d[1]+1e-10)))
 return dist(p,mix(a,b,t))
}
function fit(b){
 const {name,width:w,height:h,cells,origin,step,path}=b
 const N=w*h
 const locate=p=>Math.round((p[1]-origin[1])/step)*w+Math.round((p[0]-origin[0])/step)
 const world=k=>[origin[0]+(k%w)*step,origin[1]+Math.floor(k/w)*step]
 const ok=k=>cells[k]==='.'
 const free=p=>{
  if(!ok(locate(p)))return false
  for(const k of [-.011,.011])for(const j of [-.011,.011])if(!ok(locate([p[0]+k,p[1]+j])))return false
  return true
 }
 const span=(a,b)=>{
  const n=Math.ceil(dist(a,b)/.011)
  for(let j=1;j<=n;j++)if(!free(mix(a,b,j/n)))return false
  return true
 }
 const clearance=new Uint8Array(N).fill(12),near=new Float32Array(N).fill(-1)
 const flood=[]
 for(let i=0;i<N;i++)if(!ok(i)){clearance[i]=0;flood.push(i)}
 for(let j=0;j<flood.length;j++){
  const k=flood[j],t=clearance[k]+1
  if(t>11)continue
  for(const s of [1,-1,w,-w,w-1,w+1,-w-1,-w+1]){
   if(k+s<0||k+s>=N||Math.abs(k%w-(k+s)%w)>1||clearance[k+s]<=t)continue
   clearance[k+s]=t;flood.push(k+s)
  }
 }
 const prior=(k,q)=>{
  if(near[k]===-1){
   let d=10
   for(let i=1;i<path.length;i++)d=Math.min(d,pointDistance(q,path[i-1],path[i]))
   near[k]=d
  }
  return near[k]
 }
 function guide(start,last){
  assert(free(start),'Original start blocked '+name+' '+start.join(','))
  assert(free(last),'Original end blocked '+name+' '+last.join(','))
  const root=locate(start),end=locate(last)
  const scores=new Float64Array(N).fill(Infinity)
  const parents=new Int32Array(N).fill(-1)
  const cand=[]
  scores[root]=0
  cand.push([root,0,0])
  let done=false
  while(cand.length){
   let index=0
   for(let j=1;j<cand.length;j++)if(cand[j][2]<cand[index][2])index=j
   const [k,g]=cand[index]
   cand[index]=cand[cand.length-1];cand.pop()
   if(k===end){done=true;break}
   if(g>scores[k]+.0001)continue
   const previous=parents[k]
   for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]){
    const n=k+di+dj*w
    if(!ok(n)||Math.abs(n%w-k%w)>1||di&&dj&&(!ok(k+di)||!ok(k+dj*w)))continue
    const move=di&&dj?Math.SQRT2:1
    const q=world(n)
    const d=prior(n,q),turn=previous>=0&&n-k!==k-previous?.073:0
    const edge=.94*Math.max(0,4.41-clearance[n])**2/11
    const cost=g+move*(1+.48*d+edge)+turn
    if(cost+.0001>=scores[n])continue
    scores[n]=cost;parents[n]=k
    cand.push([n,cost,cost+dist(last,q)/step])
   }
  }
  assert(done,'No guide path in '+name+' at '+b.start)
  const points=[last.slice(0,2)]
  for(let i=parents[end];i!==root&&i>=0;i=parents[i])points.push(world(i))
  points.push(start.slice(0,2));points.reverse()
  // A constrained fairing pass rounds the grid staircases. Every accepted
  // control and connecting chord is checked against the same solid masks.
  for(let loop=0;loop<21;loop++){
   for(let j=1;j+1<points.length;j++){
    const a=points[j-1],c=points[j+1],m=points[j],p=mix(m,mix(a,c,.5),.58)
    if(!free(p)||!span(a,p)||!span(p,c))continue
    if(clearance[locate(m)]>1&&clearance[locate(p)]===1)continue
    points[j]=p
   }
  }
  const out=[points[0]]
  let pivot=0
  while(pivot<points.length-1){
   let to=pivot+1
   for(let j=pivot+2;j<points.length;j++){
    let near=true
    for(let k=pivot+1;k<j;k++)if(pointDistance(points[k],points[pivot],points[j])>.012){near=false;break}
    if(!near||!span(points[pivot],points[j]))break
    to=j
   }
   out.push(points[to]);pivot=to
  }
  let L=0,off=0,min=100
  for(let i=1;i<out.length;i++){
   const a=out[i-1],c=out[i]
   L+=dist(a,c)
   for(let m=0;m<=80;m++){
    const p=mix(a,c,m/80);min=Math.min(min,clearance[locate(p)])
    off=Math.max(off,prior(locate(p),p))
   }
  }
  console.error(name,start[2],last[2],out.length,'extra',round(L-(last[2]-start[2])),'offset',round(off),'min',min)
  assert(min>0)
  return {lo:round(start[2]),hi:round(last[2]),guide:out.flatMap(p=>p.map(round))}
 }
 const anchors=[path[0],...b.stops.filter(p=>p.d>b.start&&p.d<b.end).map(p=>[p.x,p.z,p.d]),path.at(-1)]
 const legs=[]
 for(let j=1;j<anchors.length;j++)legs.push(guide(anchors[j-1],anchors[j]))
 // Store only the structural obstacles, never path or shoreline data.
 // Two hex bytes at each start/end are grid indices, not game coordinates.
 const run=[]
 let count=0
 for(let j=0;j<h;j++){
  let row=''
  for(let i=0;i<w;){
   if('X#'.includes(cells[j*w+i])){
    const k=i
    while(i<w&&'X#'.includes(cells[j*w+i]))i++
    row+=k.toString(16).padStart(2,'0')+(i-1).toString(16).padStart(2,'0')
    count+=i-k
   }else i++
  }
  run.push(row)
 }
 assert(w<=256)
 // The camera can see over handrails but must duck in front of an eave.
 // RLE over rows with identical vertical occupancy, in 25 cm bands.
 let sight
 if(b.sight){
  const spans=[]
  for(let i=0;i<b.sight.length;){
   const bits=b.sight[i],at=i
   while(i<b.sight.length&&b.sight[i]===bits)i++
   spans.push((i-at).toString(36)+'.'+bits.toString(36))
  }
  sight={base:b.skybase,data:spans.join(':')}
 }
 return {name,origin:origin.map(round),step,w,h,count,run:run.join(':'),legs,sight}
}
const lanes=list.map(fit)
console.log('// Generated by dot/dot03-bake-steps.mjs from actual Park01 face tests.\\n// Same metre-space guide indices; no changes to the original GIS, GLB or stop tables.\\nexport const corridors=['.replaceAll('\\n','\n'))
for(const lane of lanes)console.log(JSON.stringify(lane)+',')
console.log(']')


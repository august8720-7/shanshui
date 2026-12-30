// Offline, deterministic routing. The web viewer only needs the resulting polylines.
import {hypot,clamp} from '../src/math.js'
import {widthAt} from '../src/world.js'
function push(q,it){
 let i=q.length
 while(i>0){
  const j=(i-1)>>1
  if(q[j][0]<=it[0])break
  q[i]=q[j];i=j
 }
 q[i]=it
}
function pop(q){
 const it=q[0],end=q.pop()
 if(!q.length)return it
 let i=0,j=1
 while(j<q.length){
  if(j+1<q.length&&q[j+1][0]<q[j][0])j++
  if(q[j][0]>=end[0])break
  q[i]=q[j];i=j;j=i*2+1
 }
 q[i]=end;return it
}
const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
function mid(a,b,u){
 return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
}
export function edgeSafe(w,a,b,r=.31){
 const n=Math.ceil(gap(a,b)/.118)
 for(let j=0;j<=n;j++)if(!w.walkable(...mid(a,b,j/(n||1)),r))return false
 return true
}
function stepCost(w,x,z,r){
 if(!w.walkable(x,z,r))return Infinity
 let road=w.path(x,z)
 let cost=2.62
 if(road){
  const {p,r:space}=road,off=clamp(1-space/widthAt(p))
  cost=[1,1.45,1,1,1.22,1][p.type]+off*off*.43
 }else if(w.bankDist(x,z)<1.05)cost+=4
 if(w.collision(x,z,false,1))cost+=1.5
 return cost
}
function lineCost(w,a,b,r){
 if(!edgeSafe(w,a,b,r))return Infinity
 const len=gap(a,b),n=Math.ceil(len/.36)
 let cost=0,last=w.floor(...a)
 for(let j=1;j<=n;j++){
  const p=mid(a,b,j/n)
  const here=w.floor(...p)
  if(Math.abs(last-here)>.38)return Infinity
  cost+=stepCost(w,...p,r)*len/n+Math.abs(last-here)
  last=here
 }
 return cost
}
function reduce(w,points,r){
 const res=[points[0]],sums=[0]
 for(let i=1;i<points.length;i++)sums.push(sums.at(-1)+lineCost(w,points[i-1],points[i],r))
 if(!Number.isFinite(sums.at(-1)))throw new Error('Steep path')
 for(let i=0;i<points.length-1;){
  let j=i+1
  while(j+1<points.length&&sums[j+1]-sums[i]<32)j++
  for(;j>i+1;j--){
   if(lineCost(w,points[i],points[j],r)<=(sums[j]-sums[i])*1.11+.21)break
  }
  res.push(points[j]);i=j
 }
 // A short quadratic transition makes changes of direction easier to follow on foot.
 const rounded=[res[0]]
 for(let j=1;j<res.length-1;j++){
  let a=res[j-1],p=res[j],b=res[j+1]
  let newPoints
  for(const cut of [5.5,3,1.5,.7]){
   const h=mid(p,a,Math.min(.43,cut/gap(p,a))),k=mid(p,b,Math.min(.43,cut/gap(p,b)))
   const d=[h,...[.2,.4,.6,.8].map(u=>mid(mid(h,p,u),mid(p,k,u),u)),k]
   if(d.every((v,i)=>!i||edgeSafe(w,d[i-1],v,r))&&d.every(v=>w.path(...v)||!w.path(...p))){
    newPoints=d;break
   }
  }
  rounded.push(...(newPoints||[p]))
 }
 rounded.push(res.at(-1))
 return rounded.filter((a,i)=>i===0||i===rounded.length-1||gap(a,rounded[i-1])>.025)
}
export function route(w,a,b,step=1,pad=67,r=.33){
 if(!w.walkable(...a,r)||!w.walkable(...b,r))throw new Error('Invalid endpoints '+JSON.stringify([a,b]))
 if(gap(a,b)<step&&edgeSafe(w,a,b))return [a,b]
 const nX=Math.round((b[0]-a[0])/step),nZ=Math.round((b[1]-a[1])/step),l=Math.ceil(pad/step)
 const width=Math.abs(nX)+2*l+1,height=Math.abs(nZ)+l*2+1
 const x0=l+Math.max(0,-nX),z0=l+Math.max(0,-nZ)
 const start=x0+z0*width,end=start+nX+nZ*width,N=width*height
 const score=new Float64Array(N).fill(Infinity),cost=new Float32Array(N),prev=new Int32Array(N),done=new Uint8Array(N)
 const xy=d=>d===end?b:[a[0]+(d%width-x0)*step,a[1]+(Math.floor(d/width)-z0)*step]
 let q=[[0,start]];score[start]=0;cost[start]=1
 while(q.length){
  const [,cur]=pop(q)
  if(done[cur])continue
  if(cur===end){
   const path=[b]
   for(let m=cur;m!==start;m=prev[m])path.push(xy(prev[m]))
   return reduce(w,path.reverse(),r)
  }
  done[cur]=1
  const u=xy(cur),y=w.floor(...u)
  for(let t of [-width-1,-width,-width+1,-1,1,width-1,width,width+1]){
   const v=cur+t
   if(v<width||v>=N-width||v%width===0||v%width===width-1||done[v]||cost[v]===Infinity)continue
   const p=xy(v)
   if(!cost[v])cost[v]=stepCost(w,...p,r)
   if(!Number.isFinite(cost[v]))continue
   const diff=Math.abs(w.floor(...p)-y)
   const g=score[cur]+gap(u,p)*(cost[v]+cost[cur])/2+1.9*diff
   if(g>=score[v]||diff>.68*gap(u,p)+.13)continue
   if(!w.walkable(...mid(u,p,.5),r)||!edgeSafe(w,u,p,r))continue
   prev[v]=cur;score[v]=g;push(q,[g+gap(p,b)*1.16,v])
  }
 }
 throw new Error('No route from '+a+' to '+b)
}
export function footPoint(w,v,radius=16){
 let nearest=null,dist=radius
 for(const p of w.paths){
  for(const e of p.segments){
   const d=clamp((v[0]-e.x)*e.dx+(v[1]-e.z)*e.dz,0,e.len)
   const q=[e.x+d*e.dx,e.z+d*e.dz]
   const dd=gap(v,q)
   if(dd<dist&&w.walkable(...q,.35)){
    nearest=q;dist=dd
   }
  }
 }
 if(nearest)return nearest
 const q=w.nearest(...v,false,radius)
 if(!q)throw new Error('No usable point around '+v)
 return [q.x,q.z]
}

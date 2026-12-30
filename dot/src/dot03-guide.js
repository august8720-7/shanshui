// Deliberately short-range navigation, not a real-world walking map.
// Test the registered artist decks and obstacles, not just the shoreline.
// Every proposed shortcut samples the physical footprint and deck height.
import {hypot,clamp} from './math.js'
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function clearLine(w,a,b,margin=.204){
 if(w.passage?.crosses?.(a.x,a.z,b.x,b.z))return false
 const s=Math.max(1,Math.ceil(distance(a,b)/.167))
 let floor=w.floor(a.x,a.z)
 for(let i=1;i<=s;i++){
  const x=a.x+(b.x-a.x)*i/s,z=a.z+(b.z-a.z)*i/s
  if(!w.walkable(x,z,margin))return false
  const next=w.floor(x,z)
  if(Math.abs(next-floor)>.318)return false
  floor=next
 }
 return true
}
class Frontier{
 constructor(){this.heap=[]}
 add(p){
  const a=this.heap
  let i=a.length
  while(i){
   const k=(i-1)>>1
   if(a[k].f<=p.f)break
   a[i]=a[k];i=k
  }
  a[i]=p
 }
 pop(){
  const a=this.heap,p=a[0],end=a.pop()
  if(a.length){
   let i=0
   while(2*i+1<a.length){
    let child=2*i+1
    if(child+1<a.length&&a[child+1].f<a[child].f)child++
    if(a[child].f>=end.f)break
    a[i]=a[child];i=child
   }
   a[i]=end
  }
  return p
 }
}
const neighbours=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]]
const unpack=(last,end)=>{
 const points=[end]
 for(let n=last;n;n=n.parent)points.push({x:n.x,z:n.z})
 return points.reverse()
}
function smooth(w,points){
 const out=[]
 let i=0
 while(i<points.length-1){
  let j=points.length-1
  while(j>i+1&&!clearLine(w,points[i],points[j]))j--
  out.push(points[j]);i=j
 }
 return out
}
const route=(start,points,expanded,corrected)=>{
 let p=start,length=0
 for(const a of points){length+=distance(p,a);p=a}
 return {points,length,expanded,corrected}
}
export function localWalk(w,start,wish,limit=2950){
 const d=distance(start,wish)
 if(!Number.isFinite(d)||d<.12||d>78.01)return null
 const end=w.walkable(wish.x,wish.z,.204)?{...wish}:w.nearest(wish.x,wish.z,false,1.61)
 if(!end)return null
 const corrected=distance(end,wish)>.19
 if(clearLine(w,start,end))return route(start,[end],0,corrected)
 const scale=d<9.5?.35:d<29?.484:.629
 const padding=clamp(d*.56,4.2,17.9)
 const dx=end.x-start.x,dz=end.z-start.z
 const minX=Math.floor((Math.min(dx,0)-padding)/scale),maxX=Math.ceil((Math.max(dx,0)+padding)/scale)
 const minZ=Math.floor((Math.min(dz,0)-padding)/scale),maxZ=Math.ceil((Math.max(dz,0)+padding)/scale)
 const key=(x,z)=>x*8192+z,open=new Frontier(),records=new Map()
 const first={x:start.x,z:start.z,i:0,j:0,g:0,f:d,grid:0}
 records.set(0,first);open.add(first)
 let expanded=0
 while(open.heap.length&&expanded<limit){
  const n=open.pop()
  if(records.get(n.grid)!==n)continue
  n.done=true;expanded++
  const h=distance(n,end)
  if((expanded<=16||h<scale*2.8||expanded%25===0)&&clearLine(w,n,end)){
   const points=smooth(w,unpack(n,end))
   const result=route(start,points,expanded,corrected)
   return result.length<=Math.max(16,d*2.9+5)?result:null
  }
  for(const [u,v] of neighbours){
   const i=n.i+u,j=n.j+v
   if(i<minX||i>maxX||j<minZ||j>maxZ)continue
   const grid=key(i,j),old=records.get(grid)
   if(old===null||old?.done)continue
   const stride=scale*(u*v?Math.SQRT2:1)
   if(old&&old.g<=n.g+stride)continue
   const x=start.x+i*scale,z=start.z+j*scale
   if(!w.walkable(x,z,.212)){records.set(grid,null);continue}
   const point={x,z,i,j,grid,parent:n}
   if(!clearLine(w,n,point))continue
   const walk=w.path(x,z)
   const penalty=walk?walk.r>.39?0:.083:.22
   const g=n.g+stride*(1+penalty)
   if(old&&old.g<=g)continue
   point.g=g;point.f=g+1.076*distance(point,end)
   records.set(grid,point);open.add(point)
  }
 }
 return null
}
export class LocalGuide{
 constructor(world){this.w=world;this.clear()}
 clear(){
  this.points=[];this.goal=null;this.at=0;this.stall=0;this.replanned=false;this.progress=-1;this.best=Infinity
 }
 set(start,wish){
  const result=localWalk(this.w,start,wish)
  this.clear()
  if(!result)return null
  Object.assign(this,result);this.goal=this.points.at(-1)
  return this.goal
 }
 next(p){
  while(this.at<this.points.length-1&&distance(p,this.points[this.at])<.046)this.at++
  return this.points[this.at]||null
 }
 watch(p,dt,speed){
  if(!this.goal)return false
  const d=distance(p,this.points[this.at])
  if(this.progress!==this.at||d<this.best-.021){
   this.progress=this.at;this.best=d;this.stall=0
  }else this.stall+=dt
  // A tangential slide can have nonzero speed without ever approaching
  // the waypoint. Allow one new route if a streamed-in asset blocked it.
  if(this.stall<(speed<.078?.31:.59))return true
  if(this.replanned)return false
  const goal=this.goal
  const result=localWalk(this.w,p,goal)
  if(!result)return false
  Object.assign(this,result)
  this.replanned=true;this.stall=0;this.at=0;this.progress=-1;this.best=Infinity
  return true
 }
 *dots(p,interval=.82,maxDistance=24){
  let d=0,next=.58
  for(let i=this.at;i<this.points.length;i++){
   const q=this.points[i],len=distance(p,q)
   while(next<d+len-.09&&next<maxDistance){
    const t=(next-d)/len
    const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t
    yield {x,z,y:this.w.floor(x,z)+.047,d:next}
    next+=interval
   }
   if(next>=maxDistance)return
   d+=len;p=q
  }
 }
}


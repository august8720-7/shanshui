export const PI=Math.PI, TAU=2*PI, rad=PI/180, {hypot,sin,cos,sqrt,floor,min,max,abs,atan2}=Math
export const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const mix=(a,b,f)=>a+(b-a)*f
export const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const ease=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-dt*rate))
export const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
export const bearing=(x,z,tx,tz)=>atan2(tx-x,z-tz)
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function rng(seed){
 let s=seed|0
 return (lo=0,hi=1)=>{
  s|=0;s=s+0x6D2B79F5|0
  let t=Math.imul(s^s>>>15,1|s)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return lo+(hi-lo)*((t^t>>>14)>>>0)/4294967296
 }
}
export function shade(c,f){
 return (min(255,(c>>16)*f)<<16)|(min(255,((c>>8)&255)*f)<<8)|min(255,(c&255)*f)
}
export function tint(c,d,t){
 return (mix(c>>16,d>>16,t)<<16)|(mix((c>>8)&255,(d>>8)&255,t)<<8)|mix(c&255,d&255,t)
}
export function rgb(c){
 return [(c>>16)/255,((c>>8)&255)/255,(c&255)/255]
}
export function pointIn(poly,x,z){
 let inside=false
 for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
  if((poly[i+1]>z)!=(poly[j+1]>z)&&x<(poly[j]-poly[i])*(z-poly[i+1])/(poly[j+1]-poly[i+1])+poly[i])inside=!inside
 }
 return inside
}
export class Index{
 constructor(size=48){this.size=size;this.cells=new Map()}
 key(x,z){return floor(x/this.size)*32768+floor(z/this.size)}
 put(obj,x,z,x1=x,z1=z,r=0){
  const s=this.size
  for(let i=floor((min(x,x1)-r)/s);i<=floor((max(x,x1)+r)/s);i++){
   for(let j=floor((min(z,z1)-r)/s);j<=floor((max(z,z1)+r)/s);j++){
    const k=i*32768+j
    if(!this.cells.has(k))this.cells.set(k,[])
    this.cells.get(k).push(obj)
   }
  }
 }
 at(x,z){return this.cells.get(this.key(x,z))||[]}
 nearby(x,z,r,fn){
  const s=this.size
  for(let i=floor((x-r)/s);i<=floor((x+r)/s);i++){
   for(let j=floor((z-r)/s);j<=floor((z+r)/s);j++){
    const a=this.cells.get(i*32768+j)
    if(a)for(let k=0;k<a.length;k++)fn(a[k])
   }
  }
 }
}
export function segment(x,z,bx,bz){
 let dx=bx-x,dz=bz-z,len=hypot(dx,dz)||.001
 return {x,z,bx,bz,dx:dx/len,dz:dz/len,len}
}
export function project(e,x,z){
 return clamp(e.dx*(x-e.x)+e.dz*(z-e.z),0,e.len)
}
export function edgeDist(e,x,z){
 const t=project(e,x,z)
 return hypot(x-e.x-e.dx*t,z-e.z-e.dz*t)
}
export function along(e,d,off=0){
 return [e.x+e.dx*d-e.dz*off,e.z+e.dz*d+e.dx*off]
}
export function pathPoints(flat,closed=false){
 const edges=[]
 let total=0
 for(let j=2;j<flat.length+(closed?2:0);j+=2){
  const e=segment(flat[j-2],flat[j-1],flat[j%flat.length],flat[(j+1)%flat.length])
  e.d=total;total+=e.len;edges.push(e)
 }
 // Shared mitres keep both sides continuous around a turn.
 const miter=(a,b)=>{
  const k=1/max(.63,1+a.dx*b.dx+a.dz*b.dz)
  return [-(a.dz+b.dz)*k,(a.dx+b.dx)*k]
 }
 for(let i=0;i<edges.length;i++){
  const e=edges[i],a=edges[i-1]||(closed?edges.at(-1):e),b=edges[i+1]||(closed?edges[0]:e)
  e.l=miter(a,e);e.r=miter(e,b);e.total=total
 }
 return edges
}
export function parallel(e,d,o=0){
 let t=d/e.len
 return [e.x+e.dx*d+mix(e.l[0],e.r[0],t)*o,e.z+e.dz*d+mix(e.l[1],e.r[1],t)*o]
}
export function onLine(edges,d,o=0){
 let lo=0,hi=edges.length-1
 while(lo<hi){
  const j=(lo+hi)>>1
  if(edges[j].d+edges[j].len<d)lo=j+1
  else hi=j
 }
 const e=edges[lo]
 const t=clamp(d-e.d,0,e.len)
 const [x,z]=parallel(e,t,o)
 return {x,z,e,t,dir:atan2(e.dx,-e.dz)}
}

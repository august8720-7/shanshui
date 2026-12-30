import {clamp,mix} from './routes.mjs'

// Each segment occupies all cells touched by its bounding box. Shortest
// distance is tested on the actual segment, never just on its vertices.
export function proximity(network){
 const bins=new Map(),cell=18
 const key=(i,j)=>i*65536+j
 const floor=x=>Math.floor(x/cell)
 for(const edge of network.edges){
   if(edge.mode==='lift')continue
   const {pts}=edge
   for(let i=1;i<pts.length;i++){
     const a=pts[i-1],b=pts[i],u=b.x-a.x,v=b.z-a.z
     const span={a,b,edge,u,v,inv:1/(u*u+v*v||1)}
     for(let h=floor(Math.min(a.x,b.x));h<=floor(Math.max(a.x,b.x));h++)
       for(let k=floor(Math.min(a.z,b.z));k<=floor(Math.max(a.z,b.z));k++){
         const n=key(h,k)
         let list=bins.get(n)
         if(!list)bins.set(n,list=[])
         list.push(span)
       }
   }
 }
 function nearest(x,z,d,unrestricted=false,abort=false){
   let best=d*d,span,t
   const right=floor(x+d),south=floor(z+d)
   for(let j=floor(z-d);j<=south;j++)for(let i=floor(x-d);i<=right;i++){
     const candidates=bins.get(key(i,j))
     if(!candidates)continue
     for(const s of candidates){
       const {a,edge,u,v,inv}=s
       if(edge.limited&&!unrestricted)continue
       const dx=x-a.x,dz=z-a.z,r=clamp((dx*u+dz*v)*inv)
       const value=(dx-u*r)**2+(dz-v*r)**2
       if(value>=best)continue
       if(abort)return true
       best=value;span=s;t=r
     }
   }
   return span?{edge:span.edge,gap:Math.sqrt(best),d:mix(span.a.d,span.b.d,t),y:mix(span.a.y,span.b.y,t)}:null
 }
 const look=(x,z,d,o={})=>!!nearest(x,z,d,o.allowRestricted,true)
 return {nearest,look}
}

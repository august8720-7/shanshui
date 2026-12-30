// Paved approaches have a thin second course above the old walking
// layer (normally 6.6 to 11 mm). Follow the faces actually installed.
// This small, read-only projected index is not a collision layer.
import * as T from 'three'
const key=(i,j)=>i*12000+j
export function leafBed(layers=[]){
 const tiles=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 let indexed=0
 for(const group of layers){
  if(!group)continue
  group.updateWorldMatrix(true,true)
  group.traverse(mesh=>{
   if(!mesh.isMesh||mesh.isInstancedMesh||!['heritageSlab','slab'].includes(mesh.userData.key))return
   const g=mesh.geometry,points=g.getAttribute('position'),id=g.getIndex()
   if(!id)return
   for(let n=0;n<id.count;n+=3){
    a.fromBufferAttribute(points,id.getX(n)).applyMatrix4(mesh.matrixWorld)
    b.fromBufferAttribute(points,id.getX(n+1)).applyMatrix4(mesh.matrixWorld)
    c.fromBufferAttribute(points,id.getX(n+2)).applyMatrix4(mesh.matrixWorld)
    const x0=Math.min(a.x,b.x,c.x),x1=Math.max(a.x,b.x,c.x),z0=Math.min(a.z,b.z,c.z),z1=Math.max(a.z,b.z,c.z)
    if(x1-x0>9||z1-z0>9)continue
    const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,d=ux*vz-uz*vx
    if(Math.abs(d)<1e-7)continue
    const f={x:a.x,z:a.z,p:a.y,m:b.y-a.y,n:c.y-a.y,a:vz/d,b:-vx/d,c:-uz/d,d:ux/d}
    for(let j=Math.floor(z0);j<=z1;j++)for(let i=Math.floor(x0);i<=x1;i++){
     const k=key(i,j),list=tiles.get(k)
     if(list)list.push(f);else tiles.set(k,[f])
    }
    indexed++
   }
  })
 }
 function top(x,z,base){
  const list=tiles.get(key(Math.floor(x),Math.floor(z)))
  if(!list)return 0
  let lift=0
  for(const f of list){
   const u=x-f.x,v=z-f.z
   const s=f.a*u+f.b*v,t=f.c*u+f.d*v
   if(s<-.0001||t<-.0001||s+t>1.0001)continue
   const h=f.p+f.m*s+f.n*t-base
   if(h>lift&&h<.019)lift=h
  }
  return lift
 }
 return {top,faces:indexed,cells:tiles.size,dispose:()=>tiles.clear()}
}


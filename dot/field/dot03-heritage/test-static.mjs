// Data-level audit, not a claim that meshes are watertight or that adjacent
// components never intersect. Face identity excludes UV and colour because
// duplicated coincident surfaces can still drift apart in a later revision.
import assert from 'node:assert/strict'
export function auditStatic(root){
 const stats={meshes:0,stored:0,expanded:0,flat:0,duplicate:0,smallest:Infinity}
 root.traverse(mesh=>{
  if(!mesh.isMesh)return
  const g=mesh.geometry,pos=g.attributes.position.array,index=g.index.array
  const N=pos.length/3
  assert.ok(Number.isSafeInteger(N*N*N))
  const positions=new Map(),locations=new Uint32Array(N)
  for(let j=0;j<N;j++){
   const key=pos[j*3]+' '+pos[j*3+1]+' '+pos[j*3+2]
   if(!positions.has(key))positions.set(key,positions.size)
   locations[j]=positions.get(key)
  }
  const faces=new Set()
  for(let j=0;j<index.length;j+=3){
   const a=index[j],b=index[j+1],c=index[j+2]
   const i=locations[a],k=locations[b],l=locations[c]
   const first=Math.min(i,k,l),last=Math.max(i,k,l)
   const id=(first*N+(i+k+l-first-last))*N+last
   if(faces.has(id))stats.duplicate++
   faces.add(id)
   const A=3*a,B=3*b,C=3*c
   const x=pos[B]-pos[A],y=pos[B+1]-pos[A+1],z=pos[B+2]-pos[A+2]
   const X=pos[C]-pos[A],Y=pos[C+1]-pos[A+1],Z=pos[C+2]-pos[A+2]
   const area=.5*Math.hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X)
   if(area<1e-10)stats.flat++
   stats.smallest=Math.min(stats.smallest,area)
  }
  stats.meshes++
  stats.stored+=index.length/3
  stats.expanded+=index.length/3*(mesh.isInstancedMesh?mesh.count:1)
 })
 assert.equal(stats.flat,0)
 assert.equal(stats.duplicate,0)
 return stats
}

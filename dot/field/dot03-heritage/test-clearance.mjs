// Continuous clearance is not implied: these are conservative sampled
// body boxes along the author's original Explorer centrelines. All trim
// is included, even unknown/inactive GLB-slot attachments. Only NEW
// geometry is under test; not the original bridge, foliage or GLB decks.
import * as T from 'three'
import assert from 'node:assert/strict'

export function certifySweep(w,kit,ex,list){
 const pitch=.119,cell=2.4
 const grid=value=>Math.floor(value/cell),key=(i,j)=>32768*i+j
 const cells=new Map(),routes={},issues=[]
 function sample(route,x,z,mode,d){
  const id=key(grid(x),grid(z))
  if(!cells.has(id))cells.set(id,[])
  cells.get(id).push({route,x,z,d,boat:mode==='boat'})
 }
 const report={pitch,routeSamples:0,sites:list.length,routes,triangles:0,tests:0,intersections:0}
 for(const r of Object.values(ex.trips)){
  const n=Math.ceil(r.length/pitch)
  for(let i=0;i<=n;i++){
   const d=r.length*i/n,p=r.at(d)
   sample(r.id,p.x,p.z,r.mode,d)
  }
  report.routeSamples+=n+1
  routes[r.id]=n+1
 }
 for(const p of list)sample('place:'+p.id,p.x,p.z,p.mode,0)
 // Skip the deck and its floor relief. The smaller lower-leg profile does
 // not falsely classify the uphill corner of a sloped stone as a post.
 const profile={feet:[.201,.138,.242],torso:[.277,.232,1.855],boat:[1.35,.083,2.7]}
 report.profile=profile
 const tri=new T.Triangle(),box=new T.Box3(),cube=new T.Box3(),M=new T.Matrix4(),J=new T.Matrix4()
 function intersects(s,profile){
  const [r,lo,hi]=profile
  if(s.x+r<box.min.x||s.z+r<box.min.z||s.x-r>box.max.x||s.z-r>box.max.z)return false
  const y=s.y??(s.y=s.boat?0:w.floor(s.x,s.z))
  if(y+hi<box.min.y||y+lo>box.max.y)return false
  report.tests++
  cube.min.set(s.x-r,y+lo,s.z-r)
  cube.max.set(s.x+r,y+hi,s.z+r)
  return cube.intersectsTriangle(tri)
 }
 kit.updateWorldMatrix(true,true)
 for(const part of kit.children)part.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,attr=g.attributes.position,index=g.index?.array
  const name=part.userData.detailId+':'+o.userData.key
  const length=o.isInstancedMesh?o.count:1
  for(let i=0;i<length;i++){
   M.copy(o.matrixWorld)
   if(o.isInstancedMesh){o.getMatrixAt(i,J);M.multiply(J)}
   const points=Array.from({length:attr.count},(_,slot)=>
    new T.Vector3().fromBufferAttribute(attr,slot).applyMatrix4(M))
   const count=index?.length??points.length
   report.triangles+=count/3
   for(let j=0;j<count;j+=3){
    tri.a=points[index?index[j]:j]
    tri.b=points[index?index[j+1]:j+1]
    tri.c=points[index?index[j+2]:j+2]
    box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
    const radius=profile.boat[0]+.001
    const x0=grid(box.min.x-radius),x1=grid(box.max.x+radius)
    const z0=grid(box.min.z-radius),z1=grid(box.max.z+radius)
    for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++){
     const group=cells.get(key(a,b))
     if(!group)continue
     for(const s of group){
      const hit=s.boat?intersects(s,profile.boat):intersects(s,profile.feet)||intersects(s,profile.torso)
      if(!hit)continue
      report.intersections++
      if(issues.length<6)issues.push({...s,component:name})
     }
    }
   }
  }
 })
 assert.ok(report.tests>0&&report.routeSamples>100000)
 assert.equal(report.intersections,0,JSON.stringify(issues))
 return report
}

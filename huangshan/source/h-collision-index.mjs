// Both the camera and pedestrian use the same immutable, world-space index.
// The surface never changes the mesh, its visibility, or the public road rules.
const built=new WeakMap()
const opaque=m=>!!m&&m.visible!==false&&(!m.transparent||m.opacity>.73)
export function staticSurface(T,mesh,{cell=2.8,max=262144}={}){
  const g=mesh.geometry,p=g.attributes.position,i=g.index
  const count=Math.floor((i?.count??p.count)/3)
  if(count<48||count>max||!(cell>0)||g.morphAttributes?.position?.length||mesh.isSkinnedMesh||mesh.isInstancedMesh)return null
  const {start,count:limit}=g.drawRange
  const multi=Array.isArray(mesh.material)
  const groups=multi?g.groups:[{start:0,count:count*3,materialIndex:0}]
  if(start%3||groups.some(r=>r.start%3))return null
  const enabled=groups.map(r=>opaque(multi?mesh.material[r.materialIndex]:mesh.material))
  const key=[cell,start,limit,p.version,i?.version,...mesh.matrixWorld.elements,
    ...groups.map((r,n)=>[r.start,r.count,enabled[n]].join('/'))].join(':')
  const prev=built.get(mesh)
  if(prev?.p===p&&prev.i===i&&prev.key===key)return prev.surface

  // Store integer face offsets in each column instead of retaining one
  // JavaScript object per face. Paiyun's window trim alone has 109,272 faces.
  const at=new Float64Array(p.count*3),faces=new Uint32Array(count*3)
  const bounds=new Float64Array(count*6),stamp=new Uint32Array(count)
  const grid=new Map(),wide=[]
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),touch=new T.Vector3(),end=new T.Vector3()
  const bin=x=>Math.floor(x/cell),pad=1e-5
  for(let n=0;n<p.count;n++)a.fromBufferAttribute(p,n).applyMatrix4(mesh.matrixWorld).toArray(at,3*n)
  let triangleCount=0
  for(const [n,r] of groups.entries()){
    if(!enabled[n])continue
    const stop=Math.min(count*3,start+limit,r.start+r.count)
    for(let j=Math.max(start,r.start);j+2<stop;j+=3){
      const face=j/3,k=face*6
      const A=(i?i.getX(j):j)*3,B=(i?i.getX(j+1):j+1)*3,C=(i?i.getX(j+2):j+2)*3
      const x=Math.min(at[A],at[B],at[C])-pad,X=Math.max(at[A],at[B],at[C])+pad
      const y=Math.min(at[A+1],at[B+1],at[C+1])-pad,Y=Math.max(at[A+1],at[B+1],at[C+1])+pad
      const z=Math.min(at[A+2],at[B+2],at[C+2])-pad,Z=Math.max(at[A+2],at[B+2],at[C+2])+pad
      if(!Number.isFinite(x+y+z+X+Y+Z)||stamp[face])continue
      stamp[face]=1;triangleCount++
      faces[j]=A;faces[j+1]=B;faces[j+2]=C
      bounds[k]=x;bounds[k+1]=X;bounds[k+2]=y;bounds[k+3]=Y;bounds[k+4]=z;bounds[k+5]=Z
      const left=bin(x),right=bin(X),north=bin(z),south=bin(Z)
      if((right-left+1)*(south-north+1)>65){wide.push(face);continue}
      for(let u=left;u<=right;u++){
        let row=grid.get(u)
        if(!row)grid.set(u,row=new Map())
        for(let v=north;v<=south;v++){
          let list=row.get(v)
          if(!list)row.set(v,list=[])
          list.push(face)
        }
      }
    }
  }
  let pass=1
  function query(ray,length,closest=null){
    const o=ray.origin
    ray.at(length,end)
    const x=Math.min(o.x,end.x)-pad,y=Math.min(o.y,end.y)-pad,z=Math.min(o.z,end.z)-pad
    const X=Math.max(o.x,end.x)+pad,Y=Math.max(o.y,end.y)+pad,Z=Math.max(o.z,end.z)+pad
    if(!Number.isFinite(x+y+z+X+Y+Z)||length<(closest?0:.001))return false
    if(++pass===4294967295){stamp.fill(0);pass=1}
    function check(list){
      if(!list)return false
      for(let n=0;n<list.length;n++){
        const face=list[n],k=face*6
        if(stamp[face]===pass)continue
        stamp[face]=pass
        if(bounds[k]>X||bounds[k+1]<x||bounds[k+2]>Y||bounds[k+3]<y||bounds[k+4]>Z||bounds[k+5]<z)continue
        const j=face*3
        a.fromArray(at,faces[j]);b.fromArray(at,faces[j+1]);c.fromArray(at,faces[j+2])
        if(!ray.intersectTriangle(a,b,c,false,touch))continue
        const d=touch.distanceToSquared(o)
        if(closest){
          if(d<closest.d&&d<=length*length&&closest.accept(faces[j]/3,faces[j+1]/3,faces[j+2]/3)){
            closest.d=d;closest.point.copy(touch)
          }
        }else if(d>=1e-6&&d<=length*length)return true
      }
      return false
    }
    if(check(wide))return true
    for(let u=bin(x);u<=bin(X);u++){
      const row=grid.get(u)
      if(row)for(let v=bin(z);v<=bin(Z);v++)if(check(row.get(v)))return true
    }
    return false
  }
  function crosses(ray,length){return query(ray,length)}
  // The root contact probe uses both sides and accepts only rock faces.
  // Check every candidate, since a closer non-rock surface can overlap it.
  function nearest(ray,length,accept,point){
    const result={d:Infinity,accept,point}
    query(ray,length,result)
    return result.d<Infinity
  }
  const surface={crosses,nearest,triangleCount,bytes:at.byteLength+faces.byteLength+bounds.byteLength+stamp.byteLength}
  built.set(mesh,{p,i,key,surface})
  return surface
}

// Optional QA for the exact Park01 asset revision shipped with this
// project; this is deliberately NOT a generic glTF loader. Decode the source
// accessors and object transforms, use the native ENU anchors, then compare
// each local trim with both of its original levels. This examines parallel,
// nearly coplanar contacts, not arbitrary overlaps, hidden joins or normals.
import * as T from 'three'
import assert from 'node:assert/strict'
import {slotOrigin,contract} from '../../src/slots.js'

export function certifyFaces(kit,park,read){
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const m4=()=>new T.Matrix4()
function enumerate(id,level,accept){
 const a=park.assets[id],merged=a[level]
 const bytes=read('authoring/field/Park01/'+merged.path)
 const n=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+n))
 const bin=bytes.subarray(28+n)
 const origin=v3(a.anchor[0],a.anchor[2],-a.anchor[1])
 if(contract.slots[id])assert.deepEqual(origin.toArray(),slotOrigin(id))
 let count=0
 for(let node of json.nodes){
  assert.ok(!node.children&&!node.matrix&&node.mesh!=null)
  const model=m4().compose(v3(...(node.translation??[])).add(origin),new T.Quaternion(...(node.rotation??[])),v3(...(node.scale??[1,1,1])))
  for(let p of json.meshes[node.mesh].primitives){
   const P=json.accessors[p.attributes.POSITION],I=json.accessors[p.indices]
   const V=json.bufferViews[P.bufferView],B=json.bufferViews[I.bufferView]
   assert.equal(P.componentType,5126);assert.equal(I.componentType,5123)
   const i=(P.byteOffset||0)+(V.byteOffset||0),j=(I.byteOffset||0)+(B.byteOffset||0)
   const array=Array.from({length:P.count},(_,m)=>{
    const s=i+m*(V.byteStride||12)
    return v3(bin.readFloatLE(s),bin.readFloatLE(s+4),bin.readFloatLE(s+8)).applyMatrix4(model)
   })
   const pt=k=>array[bin.readUInt16LE(j+k*2)]
   for(let m=0;m<I.count;m+=3){
    accept(pt(m),pt(m+1),pt(m+2),node.name)
    count++
   }
  }
 }
 assert.equal(count,merged.triangles)
 return count
}
function fixtures(id,accept){
 let count=0
 kit.traverse(o=>{
  if(!o.isMesh)return
  let parent=o.parent,host,tag
  while(parent&&parent!==kit){
   host??=parent.userData.fitTo;tag??=parent.userData.detailId
   parent=parent.parent
  }
  if(!host&&tag==='yuhu')host='yuhu-jihong'
  if(id!==host)return
  const g=o.geometry,P=g.attributes.position,I=g.index?.array
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   const M=o.matrixWorld.clone()
   if(o.isInstancedMesh){const t=m4();o.getMatrixAt(i,t);M.multiply(t)}
   const arr=Array.from({length:P.count},(_,k)=>v3().fromBufferAttribute(P,k).applyMatrix4(M))
   const v=k=>arr[I?I[k]:k]
   for(let j=0;j<(I?.length??arr.length);j+=3){
    accept(v(j),v(j+1),v(j+2),tag+'/'+o.userData.key)
    count++
   }
  }
 })
 return count
}
const normal=(a,b,c)=>T.Triangle.getNormal(a,b,c,v3())
const dim=(n,k)=>Math.abs(n.getComponent(k))
const drop=n=>dim(n,0)>dim(n,1)?dim(n,0)>dim(n,2)?0:2:dim(n,1)>dim(n,2)?1:2
const PROJECT=(p,k)=>k===0?[p.y,p.z]:k===1?[p.z,p.x]:[p.x,p.y]
const cross=([a,b],[c,d],[x,y])=>(c-a)*(y-b)-(d-b)*(x-a)
function areaOfOverlap(T,clip){
 const k=drop(T.n)
 let pts=T.v.map(p=>PROJECT(p,k))
 const q=clip.v.map(p=>PROJECT(p,k)),sign=Math.sign(cross(q[0],q[1],q[2]))
 for(let edge=0;edge<3;edge++){
  const start=q[edge],end=q[(edge+1)%3]
  const next=[]
  let p=pts.at(-1),s=sign*cross(start,end,p)
  for(const b of pts){
   const t=sign*cross(start,end,b)
   if(s>0!==t>0){
    const ratio=s/(s-t)
    next.push([p[0]+(b[0]-p[0])*ratio,p[1]+(b[1]-p[1])*ratio])
   }
   if(t>=0)next.push(b)
   p=b;s=t
  }
  pts=next
  if(pts.length<3)return 0
 }
 let area=0
 for(let i=1;i<pts.length-1;i++)area+=cross(pts[0],pts[i],pts[i+1])
 return Math.abs(area)*.5/dim(T.n,k)
}
const tol=.0025,exact=.00034
const block=v=>Math.floor(v/.823)
const key=(a,b,c)=>a*4294967296+b*65536+c
function scanCells(box,fn){
 const ax=block(box.min.x),bx=block(box.max.x)
 const ay=block(box.min.y),by=block(box.max.y)
 const az=block(box.min.z),bz=block(box.max.z)
 for(let a=ax;a<=bx;a++)for(let b=ay;b<=by;b++)for(let c=az;c<=bz;c++)fn(key(a,b,c))
}
const data={}
let inputs=0,shown=0,tests=0,exactArea=0,closeArea=0
for(const id of Object.keys(park.assets)){
 const cells=new Map()
 const record=data[id]={}
 let serial=1
 record.added=fixtures(id,(a,b,c,label)=>{
  const n=normal(a,b,c)
  if(!n.lengthSq())return
  const v=[a,b,c],box=new T.Box3().setFromPoints(v).expandByScalar(tol)
  const f={n,v,box,label,tick:0,h:a.dot(n)}
  scanCells(box,k=>{
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(f)
  })
 })
 shown+=record.added
 for(const level of ['near','far']){
  const pairs={}
  const count=enumerate(id,level,(a,b,c,name)=>{
   const n=normal(a,b,c)
   if(!n.lengthSq())return
   const v=[a,b,c],box=new T.Box3().setFromPoints(v)
   const t={v,n},tick=++serial
   scanCells(box,k=>{
    const batch=cells.get(k)
    if(!batch)return
    for(const f of batch){
     if(tick===f.tick)continue
     f.tick=tick
     if(!box.intersectsBox(f.box)||Math.abs(n.dot(f.n))<.99998)continue
     tests++
     const gap=Math.max(...v.map(p=>Math.abs(p.dot(f.n)-f.h)))
     if(gap>tol)continue
     const area=areaOfOverlap(t,f)
     if(area<1.e-6)continue
     const label=f.label+' <> '+name
     const item=pairs[label]??={exact:0,close:0,pairs:0,largest:0}
     if(gap<=exact){item.exact+=area;exactArea+=area}
     else{item.close+=area;closeArea+=area}
     item.pairs++
     if(area>item.largest){
      item.largest=area
      item.sample={added:f.v.map(p=>p.toArray()),host:v.map(p=>p.toArray()),gap}
     }
    }
   })
  })
  inputs+=count
  record[level]={count,pairs}
 }
}
 const layers=Object.keys(data).length
 for(const [id,item] of Object.entries(data)){
  assert.ok(item.added>0,id+' / no new trim sampled')
  for(const level of ['near','far']){
   assert.ok(item[level].count>0)
   const conflicts=Object.keys(item[level].pairs)
   assert.equal(conflicts.length,0,id+'/'+level+' near-coplanar: '+conflicts.slice(0,5).join(', '))
  }
 }
 assert.ok(layers===14&&tests>0&&inputs>0&&shown>0)
 return {hosts:layers,levels:layers*2,sourceTriangles:inputs,attachedTriangles:shown,parallel:tests,
  limits:{minAbsoluteNormalDot:.99998,maxNormalGap:tol,minOverlapArea:.000001},
  area:exactArea+closeArea}
}

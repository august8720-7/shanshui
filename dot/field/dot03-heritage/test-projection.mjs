// Project-specific precision witness: two close horizontal meshes near
// (1360, -1240). This is an emulation, not a reading of the GPU depth buffer.
// Rasterize the original triangles at pixel centres; no AA and no occlusion
// from third objects. The authored clearance is 9 mm in project coordinates.
import * as T from 'three'
import {Batch} from '../../src/mesh.js'
import {baseVS} from '../../src/shaders.js'
import assert from 'node:assert/strict'
const W=1232,H=770
const pose=[1365.41781,18.6,-1222.46664,-.3881500917332793,-.13520449308610205,-.05768275005180975,.9097977531755272,57]
const ids=[[523,350],[554,367],[573,371],[606,382],[635,405]]
const f=Math.fround
function multiply(m,v){
 return [0,1,2,3].map(i=>f(f(f(f(m[i]*v[0])+f(m[4+i]*v[1]))+
   f(m[8+i]*v[2]))+f(m[12+i]*v[3])))
}
function scan(g,y,project){
 const p=g.attributes.position.array,I=g.index.array,points=[]
 for(let i=0;i<p.length;i+=3)points.push(Math.abs(p[i+1]-y)>.0001?null:project([p[i],p[i+1],p[i+2]]))
 const depth=new Float32Array(W*H)
 for(let j=0;j<I.length;j+=3){
  const a=points[I[j]],b=points[I[j+1]],l=points[I[j+2]]
  if(!a||!b||!l)continue
  const U=b[0]-a[0],V=b[1]-a[1],R=l[0]-a[0],S=l[1]-a[1],det=U*S-V*R
  if(Math.abs(det)<1e-12)continue
  const left=Math.max(0,Math.floor(Math.min(a[0],b[0],l[0])))
  const right=Math.min(W-1,Math.max(a[0],b[0],l[0]))
  const top=Math.max(0,Math.floor(Math.min(a[1],b[1],l[1])))
  const bottom=Math.min(H-1,Math.max(a[1],b[1],l[1]))
  for(let z=top;z<=bottom;z++)for(let x=left;x<=right;x++){
   const dx=x+.5-a[0],dz=z+.5-a[1],u=(dx*S-dz*R)/det,v=(dz*U-dx*V)/det
   if(u<0||v<0||u+v>1)continue
   depth[z*W+x]=a[2]+u*(b[2]-a[2])+v*(l[2]-a[2])
  }
 }
 return depth
}
export function checkProjection(w,kit){
 const compact=baseVS.replaceAll(/\s+/g,'')
 const active=compact.includes('gl_Position=projectionMatrix*(viewMatrix*p);')?'viewFirst':
  compact.includes('gl_Position=projectionMatrix*viewMatrix*p;')?'fusedMatrices':'other'
 const stats={active,pose,pixels:ids,size:[W,H],clip:[.12,19500],method:'CPU Float32 emulation · 24-bit illustrative depth'}
 const c=new T.PerspectiveCamera(pose[7],W/H,...stats.clip)
 c.position.fromArray(pose)
 c.quaternion.fromArray(pose,3)
 c.updateProjectionMatrix()
 c.updateMatrixWorld(true)
 let piece
 kit.traverse(o=>{
  if(o.parent?.userData?.fittingId==='quay:0'&&o.userData.key==='heritageCedar')piece=o.geometry
 })
 assert.ok(piece,'Dock board geometry required')
 const floor=new Batch()
 floor.polygon([w.jetties[0]],1.17,0xd8bc86,2.4)
 const surf=floor.geometry()
 const P=c.projectionMatrix.elements.map(f),V=c.matrixWorldInverse.elements.map(f)
 const PV=[0,4,8,12].flatMap(i=>multiply(P,V.slice(i,i+4)))
 const eye=pose.slice(0,3).map(f)
 for(const mode of ['fusedMatrices','relativeEye','viewFirst','reference64']){
  function project(p){
   let v=[...p,1]
   if(mode==='fusedMatrices')v=multiply(PV,v)
   else if(mode==='relativeEye'){
    const diff=p.map((x,i)=>f(x-eye[i]))
    v=multiply(P,[...multiply(V,[...diff,0]).slice(0,3),1])
   }else if(mode==='viewFirst')v=multiply(P,multiply(V,v))
   else{
    const q=new T.Vector3(...p).project(c)
    return [(q.x+1)*W/2,(1-q.y)*H/2,q.z*8388607.5+8388607.5]
   }
   return [(v[0]/v[3]+1)*W/2,(1-v[1]/v[3])*H/2,v[2]/v[3]*8388607.5+8388607.5]
  }
  const S=scan(surf,1.17,project),B=scan(piece,1.179,project)
  let n=0,over=0,near=0,low=1e9,high=-1e9
  for(let i=0;i<S.length;i++)if(B[i]&&S[i]){
   const gap=S[i]-B[i]
   n++;low=Math.min(gap,low);high=Math.max(gap,high)
   if(gap<0)over++
   if(gap<3)near++
  }
  stats[mode]={covered:n,reversed:over,marginUnder3:near,min:low,max:high,
    witness:ids.map(([x,z])=>S[z*W+x]-B[z*W+x])}
 }
 surf.dispose()
 assert.ok(stats.viewFirst.covered>110000)
 assert.equal(stats.viewFirst.reversed,0)
 assert.ok(stats.viewFirst.min>8)
 return stats
}

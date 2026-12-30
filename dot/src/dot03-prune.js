// Project the real seat orientation and lamp bases onto the planting bed.
// Register no navigation obstacles; this affects leaf batches only. An editor
// can delete or relocate a host and rebuild the same reversible screen.
import * as T from 'three'
import {Index} from './math.js'
const gardens=new WeakMap()
function protect(o,k){
 const c=new T.Vector3(k.x,k.y,k.z).applyMatrix4(o.matrixWorld)
 const a=k.a||0,u=new T.Vector3(Math.cos(a),0,Math.sin(a)).transformDirection(o.matrixWorld)
 const x=c.x,z=c.z,wide=k.w/2,length=k.l/2,m=Math.hypot(wide,length)
 const d=(X,Z)=>{
  const vx=X-x,vz=Z-z
  if(!a&&!u.z&&k.name==='lamppost')return Math.hypot(vx,vz)-wide
  const dx=Math.abs(vx*u.x+vz*u.z)-wide,dz=Math.abs(vx*u.z-vz*u.x)-length
  return dx>0&&dz>0?Math.hypot(dx,dz):Math.max(dx,dz)
 }
 return {
  name:k.name,root:o,x,z,y:c.y,u,m,
  posts:[{x,z,r:m+.32}],floors:{cells:new Map()},distance:d,
  obstacle(X,Z,r=.32){
   // The existing adapter supplies 36 cm for general plinths. Around
   // a bench leave room for meadow grass to border, not cover, the feet.
   const slack=r===.36?.19:Math.max(.16,r)
   return Math.abs(X-x)<=m+slack&&Math.abs(Z-z)<=m+slack&&d(X,Z)<slack
  }
 }
}
export function furnitureMasks(w,camera){
 const g=gardens.get(w)
 if(!g)return []
 return g.all.filter(t=>t.root.parent&&t.root.visible&&
  Math.abs(camera.x-t.x)<62&&Math.abs(camera.z-t.z)<62)
}
// Protect a woody shrub as one unit instead of trimming its tips down to
// a rectangular hole. Only static procedural leaf indices can be isolated.
// Incoming GLBs, source vertices, terrain and movement data are never edited.
export function plantRoom(w,scene){
 gardens.get(w)?.dispose()
 const index=new Index(24),all=[],meshes=[],edits=[]
 scene.traverse(o=>{
  if(o.xhFixtures){
   o.updateWorldMatrix(true,false)
   for(const k of o.xhFixtures){
    const obj=protect(o,k)
    all.push(obj);index.put(obj,obj.x,obj.z,obj.x,obj.z,obj.m+3.2)
   }
  }
  if(o.geometry?.userData?.xhSprouts)meshes.push(o)
 })
 let pruned=0,scanned=0
 const identity=new T.Matrix4()
 for(const mesh of meshes){
  const root=mesh.parent
  mesh.updateWorldMatrix(true,false)
  if(!mesh.matrixWorld.equals(identity)||mesh.isInstancedMesh)continue
  const rows=mesh.geometry.userData.xhSprouts,taken=[]
  for(const row of rows){
   scanned++
   if(!row.cuts)continue
   if(index.at(row.x,row.z).some(s=>s.distance(row.x,row.z)<row.r*.91))taken.push(row)
  }
  if(!taken.length)continue
  pruned+=taken.length
  for(const [j,key] of ['foliage','leaves'].entries()){
   const m=j===0?mesh:root.children.find(g=>g.userData.key===key)
   const g=m?.geometry,idx=g?.index
   if(!idx)continue
   const clean=new idx.array.constructor(idx.count)
   let read=0,write=0
   for(const row of taken){
    const start=row.cuts[j*2],end=row.cuts[j*2+1]
    if(start<read||end>idx.count||end<start)throw Error('Bad sprig indexing')
    clean.set(idx.array.subarray(read,start),write)
    write+=start-read;read=end
   }
   clean.set(idx.array.subarray(read),write)
   write+=idx.count-read
   if(write===idx.count)continue
   const filtered=new T.BufferGeometry()
   for(const [key,a] of Object.entries(g.attributes))filtered.setAttribute(key,a)
   filtered.setIndex(new T.BufferAttribute(clean.subarray(0,write),1))
   filtered.boundingSphere=g.boundingSphere?.clone()||null
   filtered.userData={...g.userData}
   if(!j)filtered.userData.xhSprouts=rows.filter(row=>!taken.includes(row))
   m.geometry=filtered
   edits.push({m,g,filtered})
  }
 }
 const handle={all,pruned,scanned,edits,dispose(){
  if(gardens.get(w)!==handle)return
  for(const {m,g,filtered} of edits){
   if(m.geometry===filtered)m.geometry=g
   filtered.dispose()
  }
  gardens.delete(w)
 }}
 gardens.set(w,handle)
 return handle
}


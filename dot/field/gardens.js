import {liveMasks,applyOnce} from './dot03-steward.js'
/** Only the staged build uses this adapter. For each newly loaded WALK surface
 * or BLOCK footprint, temporarily omit nearby understory triangles. No new RNG
 * calls, and no changes to positions, UVs or the original geometry cache.
 */
import {Understory as Seeded} from './gardens-r2.js'
export * from './gardens-r2.js'
const state=new WeakMap()
const caps=new WeakMap()
function bounds(layer){
 if(caps.has(layer))return caps.get(layer)
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
 function grow(x,z,r=0){
  west=Math.min(west,x-r);east=Math.max(east,x+r)
  north=Math.min(north,z-r);south=Math.max(south,z+r)
 }
 for(const tiles of layer.floors.cells.values())for(const t of tiles){
  grow(t.x,t.z);grow(t.x+t.ux,t.z+t.uz);grow(t.x+t.vx,t.z+t.vz)
 }
 for(const p of layer.posts)grow(p.x,p.z,p.r)
 const answer={west:west-1.5,east:east+1.5,north:north-1.5,south:south+1.5}
 caps.set(layer,answer)
 return answer
}
const footprint=(a,x,z)=>{
 const b=bounds(a)
 if(x<b.west||x>b.east||z<b.north||z>b.south)return false
 if(a.obstacle(x,z,.36))return true
 if(!a.floors.cells.size)return false
 if(a.height(x,z)>-Infinity)return true
 for(const dx of [-.31,.31])for(const dz of [-.31,.31])if(a.height(x+dx,z+dz)>-Infinity)return true
 return false
}
export function shade(geometry,layers){
 let original=state.get(geometry)
 if(!original&&!layers.length)return 0
 const indices=geometry.index
 if(!indices)return 0
 const a=indices.array
 if(!original){
  original=a.slice()
  state.set(geometry,original)
 }
 if(!layers.length){
  a.set(original)
  indices.needsUpdate=true
  geometry.setDrawRange(0,Infinity)
  state.delete(geometry)
  return 0
 }
 const p=geometry.attributes.position.array
 let write=0
 const skip=i=>{
  const v=3*original[i],u=3*original[i+1],t=3*original[i+2]
  const x=(p[v]+p[u]+p[t])/3,z=(p[v+2]+p[u+2]+p[t+2])/3
  for(const layer of layers)if(footprint(layer,x,z))return true
  return false
 }
 for(let i=0;i<original.length;i+=3){
  if(skip(i))continue
  a[write++]=original[i];a[write++]=original[i+1];a[write++]=original[i+2]
 }
 geometry.setDrawRange(0,write)
 indices.needsUpdate=true
 return (a.length-write)/3
}
export class Understory extends Seeded{
 create(i,j){
  const result=super.create(i,j)
  result.userData.cell=[i,j]
  return result
 }
 update(camera,complete=true){
  const old=this.ring.epoch
  super.update(camera,complete)
  if(!this.root.visible)return
  const visible=liveMasks(this.w,camera)
  if(this.last?.length===visible.length&&old===this.ring.epoch&&visible.every((a,i)=>a===this.last[i]))return
  this.last=visible
  this.masked=0
  for(const obj of this.pool.values()){
   const [i,j]=obj.userData.cell
   const x=i*this.size,z=j*this.size
   const layers=visible.filter(layer=>{
    const c=bounds(layer)
    return x+this.size>=c.west&&x<=c.east&&z+this.size>=c.north&&z<=c.south
   })
   this.masked+=applyOnce(obj,layers,shade)
  }
 }
}

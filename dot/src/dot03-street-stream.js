// Stream trims, not landmarks. Roofs, walls and navigation stay resident.
// Geometries are owned by cells; materials and textures are shared globally.
// CPU export still builds everything using the exact same detail function.
import * as T from 'three'
import {tileKey,Model,destroy} from './mesh.js'
const aperture=124
export class StreetStream{
 constructor(w,mats,root,build){
  this.w=w;this.mats=mats;this.build=build
  this.group=new T.Group();this.group.name='沿街构件 · 流式'
  root.add(this.group)
  this.bounds=new Map();this.resident=new Map();this.frame=0
  this.totalBuilt=0;this.totalEvicted=0;this.maxCells=38;this.targetBytes=26*1048576
  this.bytes=0;this.visible=0
 }
 add(spec){
  const {x,z,f}=spec.house
  const key=tileKey(x,z,aperture)
  if(!this.bounds.has(key))this.bounds.set(key,{key,a:Infinity,b:Infinity,c:-Infinity,d:-Infinity,plans:[]})
  const cell=this.bounds.get(key)
  cell.plans.push(spec)
  for(let i=0;i<f.length;i+=2){
   cell.a=Math.min(cell.a,f[i]);cell.b=Math.min(cell.b,f[i+1])
   cell.c=Math.max(cell.c,f[i]);cell.d=Math.max(cell.d,f[i+1])
  }
 }
 create(cell){
  const model=new Model()
  const data={key:cell.key,modern:0,courts:0}
  for(const meta of cell.plans)this.build(this.w,model,meta,data)
  const piece=model.build(this.mats,'沿街 · '+cell.key)
  let bytes=0
  piece.traverse(o=>{
   if(!o.geometry)return
   const g=o.geometry
   for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
   bytes+=g.index.array.byteLength
  })
  const card={data,bytes,piece,stamp:this.frame}
  this.group.add(piece);this.resident.set(cell.key,card)
  this.bytes+=bytes;this.totalBuilt++
  return card
 }
 update(eye,reach=1,overhead=false,complete=false){
  const r=275*reach
  this.group.visible=!overhead
  if(overhead)return false
  const moved=!this.last||this.last.distanceToSquared(eye)>16
  if(!complete&&!moved&&!this.pending&&this.reach===reach)return false
  this.reach=reach;this.last=eye.clone()
  this.frame++
  const candidates=[]
  for(const cell of this.bounds.values()){
   const x=Math.max(0,cell.a-eye.x,eye.x-cell.c)
   const z=Math.max(0,cell.b-eye.z,eye.z-cell.d)
   const d=x*x+z*z
   if(d<(r+12)**2)candidates.push([cell,d])
  }
  candidates.sort((a,b)=>a[1]-b[1]||a[0].key-b[0].key)
  const budget=complete?Infinity:this.frame===1?7:2
  let made=0,visible=0
  this.pending=false
  for(const [cell,d] of candidates){
   let card=this.resident.get(cell.key)
   if(!card){
    if(made>=budget&&d>49**2){this.pending=true;continue}
    card=this.create(cell);made++
   }
   card.stamp=this.frame
   visible++
  }
  const spare=[]
  for(const card of this.resident.values()){
   card.piece.visible=card.stamp===this.frame
   if(!card.piece.visible)spare.push(card)
  }
  if(this.resident.size>this.maxCells||this.bytes>this.targetBytes){
   spare.sort((a,b)=>a.stamp-b.stamp)
   for(const card of spare){
    if(this.resident.size<=this.maxCells&&this.bytes<=this.targetBytes)break
    this.resident.delete(card.data.key);destroy(card.piece)
    this.bytes-=card.bytes;this.totalEvicted++
   }
  }
  this.visible=visible
  return made>0
 }
 dispose(){
  for(const card of this.resident.values())destroy(card.piece)
  this.group.removeFromParent()
  this.resident.clear();this.bounds.clear();this.bytes=0;this.visible=0
 }
}


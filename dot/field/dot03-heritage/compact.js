// Vertex welding is lossless in position. It cannot join a hard edge, trim
// seam or painted boundary. Normals and unit-square UVs retain 16-bit
// precision on WebGL2; tiled (> 1) UVs remain Float32. Artist data is never
// passed to this function. Use {compact:false} for full legacy attributes.
import {BufferAttribute} from 'three'
const {round,min,max}=Math

function packNormals(src){
 const dst=new Int16Array(src.length)
 for(let i=0;i<src.length;i++){
  const v=src[i]
  if(!Number.isFinite(v)||v>1.000001||v< -1.000001)throw Error('Invalid heritage normal at '+i)
  dst[i]=round(max(-1,min(1,v))*32767)
 }
 return dst
}
function packUV(src){
 for(let i=0;i<src.length;i++){
  if(!Number.isFinite(src[i]))throw Error('Invalid heritage UV at '+i)
  if(src[i]<0||src[i]>1)return src
 }
 const dst=new Uint16Array(src.length)
 for(let i=0;i<src.length;i++)dst[i]=round(src[i]*65535)
 return dst
}
function copy(src,stride,order,count){
 const out=new src.constructor(count*stride)
 let j=0
 for(let i=0;i<count;i++){
  const k=order[i]*stride
  out[j++]=src[k]
  out[j++]=src[k+1]
  if(stride===3)out[j++]=src[k+2]
 }
 return out
}
export function compact(g){
 const attrs=g.attributes,vertex=attrs.position,coordinates=attrs.uv
 const colour=attrs.color
 if(g.groups.length||!vertex||!coordinates||!colour||!attrs.normal||!g.index||Object.keys(attrs).length!==4)return
 if(!(vertex.array instanceof Float32Array)||!(colour.array instanceof Uint8Array))return
 const N=vertex.count
 if(N<3)return
 const idx=g.index.array,p=vertex.array,n=packNormals(attrs.normal.array),c=colour.array,t=packUV(coordinates.array)
 const keys=new Int32Array(p.buffer,p.byteOffset,p.length)
 const size=1<<Math.ceil(Math.log2(N*1.82)),mask=size-1
 const occupied=new Int32Array(size).fill(-1),slot=new Uint32Array(N)
 const keep=new Uint32Array(N)
 let count=0
 for(let i=0;i<N;i++){
  const a=i*3,u=i*2
  // Mix all position bits, not just low mantissas of metre-scale values.
  let h=Math.imul(keys[a],-1640531527)^Math.imul(keys[a+1],2246822519)^Math.imul(keys[a+2],3266489917)
  h=Math.imul(h^(h>>>16),0x85ebca6b)
  let j=(h^(h>>>13))&mask
  for(;;j=(j+1)&mask){
   const q=occupied[j]
   if(q<0){
    occupied[j]=i;slot[i]=count;keep[count++]=i
    break
   }
   const b=q*3,v=q*2
   if(p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2]&&
      n[a]===n[b]&&n[a+1]===n[b+1]&&n[a+2]===n[b+2]&&
      c[a]===c[b]&&c[a+1]===c[b+1]&&c[a+2]===c[b+2]&&
      t[u]===t[v]&&t[u+1]===t[v+1]){
    slot[i]=slot[q]
    break
   }
  }
 }
 const I=count<65535?Uint16Array:Uint32Array,remap=new I(idx.length)
 const cuts=g.userData.heritageCuts||[]
 let k=0,level=0
 for(let i=0;i<idx.length;i+=3){
  while(level<cuts.length&&cuts[level].offset===i)cuts[level++].offset=k
  const a=idx[i]*3,b=idx[i+1]*3,d=idx[i+2]*3
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
  const vx=p[d]-p[a],vy=p[d+1]-p[a+1],vz=p[d+2]-p[a+2]
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  if(x*x+y*y+z*z<=1e-24)continue // coincident poles / zero-area tangencies
  remap[k++]=slot[idx[i]]
  remap[k++]=slot[idx[i+1]]
  remap[k++]=slot[idx[i+2]]
 }
 if(!k)throw Error('Empty heritage surface')
 g.setAttribute('position',new BufferAttribute(count===N?p:copy(p,3,keep,count),3))
 g.setAttribute('normal',new BufferAttribute(count===N?n:copy(n,3,keep,count),3,true))
 g.setAttribute('color',new BufferAttribute(count===N?c:copy(c,3,keep,count),3,true))
 g.setAttribute('uv',new BufferAttribute(count===N?t:copy(t,2,keep,count),2,t instanceof Uint16Array))
 g.setIndex(new BufferAttribute(k===idx.length?remap:remap.slice(0,k),1))
}

// A second terrain mesh for distant views and low-power devices. The two
// triangles incident on an edge share a split flag so tile seams stay closed.
// Bounds are evaluated bottom-up from the original 24m height samples.
import * as T from 'three'
import {deckPoint} from './landscape.js'
import {rng,shade} from './math.js'
import {Batch} from './mesh.js'
export function simplifyGrid(info,threshold=1.25,tile=64){
 const {height:h,half,blocked,step}=info,N=half*2,W=N+1
 if(N%tile!==0||tile&(tile-1))throw Error('DEM tile must be a power of two dividing '+N)
 const cut=new Uint8Array(W*W),wet=new Uint8Array(N*N)
 for(const i of blocked)wet[i]=1
 const cm=threshold*100
 // Preserve the transition between all wet and dry cells exactly, independent
 // of height tolerance. Neighbouring land and water patches use the full contours.
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const w=z*N+x,i=z*W+x
  if(x>0&&wet[w-1]!==wet[w])cut[i]=cut[i+W]=1
  if(z>0&&wet[w-N]!==wet[w])cut[i]=cut[i+1]=1
 }
 const err=(i,d)=>Math.abs(h[i]-(h[i-d]+h[i+d])*.5)>(h[i]<136?Math.min(cm,6):cm)
 for(let s=1;s<tile;s*=2){
  const offset=s*W,d1=offset+s,d2=offset-s
  for(let z=0;z<=N;z+=s){
   const edge=z%(2*s)===0
   for(let x=edge?s:0;x<=N;x+=2*s){
    const i=z*W+x
    if(cut[i]||err(i,edge?s:offset)||s>1&&(cut[i-d1/2]||cut[i-d2/2]||cut[i+d1/2]||cut[i+d2/2]))cut[i]=1
   }
  }
  for(let z=s;z<N;z+=2*s)for(let x=s;x<N;x+=2*s){
   const i=z*W+x
   if(cut[i]||err(i,d1)||err(i,d2)||cut[i-s]||cut[i+s]||cut[i-offset]||cut[i+offset])cut[i]=1
  }
 }
 // Every finest water cell must be dropped, including isolated one-cell holes.
 const depth=2*Math.log2(tile)
 const meshes=[],indices=new Int32Array(W*W)
 let sheet
 function vertex(i){
  if(indices[i])return indices[i]-1
  const x=(i%W-half)*step,z=(Math.floor(i/W)-half)*step
  const nx=(h[i-1]-h[i+1])*.01||0,nz=(h[i-W]-h[i+W])*.01||0
  const mag=Math.hypot(nx,nz,2*step)
  const j=sheet.vertex([x,h[i]*.01,z],[nx/mag,step*2/mag,nz/mag],0xffffff,x/5,z/5)
  indices[i]=j+1
  return j
 }
 function triangulate(i,j,k,level){
  const m=(i+j)>>1
  if(level>0&&cut[m]){
   triangulate(k,i,m,level-1);triangulate(j,k,m,level-1);return
  }
  const x=Math.floor((i%W+j%W+k%W)/3)
  const z=Math.floor((Math.floor(i/W)+Math.floor(j/W)+Math.floor(k/W))/3)
  if(wet[z*N+x])return
  sheet.ind.push(vertex(i),vertex(j),vertex(k))
 }
 for(let z=0;z<N;z+=tile)for(let x=0;x<N;x+=tile){
  sheet=new Batch()
  for(let row=z;row<=z+tile;row++)indices.fill(0,row*W+x,row*W+x+tile+1)
  const a=z*W+x,b=a+tile,c=a+tile*W,d=c+tile
  triangulate(c,b,a,depth);triangulate(b,c,d,depth)
  if(sheet.ind.length)meshes.push(sheet.geometry())
 }
 return meshes
}
export function quickGround(info,mats){
 const g=new T.Group()
 g.name='远景 · 高程简模'
 for(const geo of simplifyGrid(info,4.83,128)){
  const mesh=new T.Mesh(geo,mats.land)
  mesh.userData.key='land'
  g.add(mesh)
 }
 return g
}

// The full street mesh is made of thousands of individual walls and roofs.
// At 1.55 km and above, retain the silhouettes of larger blocks and crossings.
export function distantCity(w,mats){
 const b=new Batch(),r=rng(16863)
 for(const h of w.houses){
  if(h.feature||h.h<10.7&&h.role!==2)continue
  // Preserve the mapped outline of each roof, including courtyards and bends.
  const f=h.f,n=f.length
  let area=0
  for(let i=0;i<n;i+=2)area+=f[i]*f[(i+3)%n]-f[i+1]*f[(i+2)%n]
  if(Math.abs(area)<540&&h.h<19)continue
  const height=Math.max(3.1,h.h)
  const base=h.y-1.32
  const wall=shade(h.role===2?0xc8b598:0xcacac2,r(.67,1.17))
  const roof=h.role===2?0x725d56:shade(0x989d9a,r(.8,1.23))
  const top=base+height
  b.polygon([f],top,roof,4)
  for(let j=0;j<n;j+=2){
   const x=f[j],z=f[j+1],u=f[(j+2)%n],v=f[(j+3)%n]
   b.quad([x,base,z],[u,base,v],[u,top,v],[x,top,z],wall)
  }
 }
 for(const path of w.paths){
  if(path.type<2||path.type===4&&path.w<4)continue
  for(const e of path.segments){
   const span=path.w*.5
   const lift=.32+Math.min(path.rise*.64,1.8)
   const corner=(d,s)=>deckPoint(w,e,d,s*span,lift)
   b.quad(corner(0,-1),corner(0,1),corner(e.len,1),corner(e.len,-1),path.type===2?0xc5bd9d:0xc6c1ae,1,1,[0,1,0])
  }
 }
 const city=new T.Mesh(b.geometry(),mats.plain)
 city.name='高空远景 · 城区与堤桥'
 return city
}

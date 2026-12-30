// Spatial bins for the real elevation grid. Values in the compact element
// buffer are still the SAME world-kernel indices seen by gl_VertexID. No
// trees are moved, re-seeded or interpolated between frames.
//
// A shader point jitters within [-.766,1.766] of its integer cell. Its top
// fits within 16 m above the interpolated ground. Culling bounds expand both
// those margins; the upper and lower terrain bounds cover all four vertices
// of every intersecting GLO-30 cell. The only cost when stationary is one
// matrix comparison per band.
export function canopyWindow(T,{g,h,geom,band,cells}){
 const side=16,N=g.length,R=band[2],M=band[1],scale=band[0]
 const index=new T.BufferAttribute(new Uint32Array(cells*cells),1)
 index.setUsage(T.DynamicDrawUsage)
 const frustum=new T.Frustum(),basis=new T.Matrix4(),last=new T.Matrix4()
 const box=new T.Box3(),origin=new T.Vector3(),lo=box.min,hi=box.max
 let rowKey=Infinity,colKey=Infinity,first=true
 const blocks=[]
 function cell(x){
    let a=0,b=N-1
    while(b>a+1){
      let mid=(a+b)>>1
      if(x<g[mid])b=mid;else a=mid
    }
    return a
 }
 for(let iv=0;iv<cells;iv+=side)for(let iu=0;iu<cells;iu+=side){
    const U=Math.min(cells,iu+side),V=Math.min(cells,iv+side)
    const list=new Uint32Array((U-iu)*(V-iv))
    let t=0
    for(let j=iv;j<V;j++)for(let i=iu;i<U;i++)list[t++]=i+j*cells
    const ox=iu-cells/2,oz=iv-cells/2
    blocks.push({ox,oz,ex:U-cells/2,ez:V-cells/2,list,box:new T.Box3(),enabled:false,show:false})
 }
 geom.setIndex(index)
 function refresh(u,v){
   for(let b of blocks){
     const left=(b.ox+u-1)*scale,top=(b.oz+v-1)*scale,right=(b.ex+u+1)*scale,bottom=(b.ez+v+1)*scale
     if(left>11502||right< -11502||top>11502||bottom< -11502){b.enabled=false;continue}
     const x0=cell(left),x1=cell(right)+1,z0=cell(top),z1=cell(bottom)+1
     let y0=Infinity,y1=-Infinity
     for(let k=z0;k<=z1;k++){
       for(let i=k*N+x0,e=k*N+x1;i<=e;i++){
          const y=h[i];if(y<y0)y0=y;if(y>y1)y1=y
       }
     }
     b.box.min.set(left-1,y0-8,top-1)
     b.box.max.set(right+1,y1+20,bottom+1)
     b.enabled=true
   }
 }
 function visit(camera){
    if(!camera)return
    const p=camera.position
    const u=Math.floor(Math.fround(p.x)/Math.fround(scale)),v=Math.floor(Math.fround(p.z)/Math.fround(scale))
    basis.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(!first&&u===colKey&&v===rowKey&&last.equals(basis))return
    if(u!==colKey||v!==rowKey){refresh(u,v);colKey=u;rowKey=v}
    last.copy(basis);frustum.setFromProjectionMatrix(basis)
    let dirty=first
    for(let b of blocks){
       let visible=b.enabled&&frustum.intersectsBox(b.box)
       if(visible){
         box.copy(b.box)
         origin.copy(p).clamp(lo,hi)
         if(origin.distanceToSquared(p)>(R+2)*(R+2))visible=false
         else{
           const dx=Math.max(p.x-lo.x,hi.x-p.x),dy=Math.max(p.y-lo.y,hi.y-p.y),dz=Math.max(p.z-lo.z,hi.z-p.z)
           if(dx*dx+dy*dy+dz*dz<(M-2)*(M-2))visible=false
         }
       }
       if(b.show!==visible){dirty=true;b.show=visible}
    }
    first=false
    if(!dirty)return
    let count=0
    for(let b of blocks)if(b.show){index.array.set(b.list,count);count+=b.list.length}
    geom.setDrawRange(0,count)
    if(count){
      index.clearUpdateRanges();index.addUpdateRange(0,count);index.needsUpdate=true
    }
 }
 return visit
}


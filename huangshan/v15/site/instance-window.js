// Stream only the visible subset of a deterministic instance pool.
// The transforms, local colours and random sequence are never recalculated
// because of camera rotation. This is for decorative, unparented, non-physics
// meshes, never for route surfaces, the current traveller or POI markers.
export function instanceWindow(T,meshes,{preserve=0}={}){
 const fp=new T.Frustum(),last=new T.Matrix4(),basis=new T.Matrix4()
 const hold=preserve*preserve
 let cache=null
 const create=m=>{
   if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
   const s=m.geometry.boundingSphere,n=m.instanceMatrix.count
   // Use a sphere about the local foot, enclosing any shader shrink.
   const extent=s.radius+s.center.length()
   const verts=new Float32Array(n*16),colors=new Float32Array(n*3)
   const radii=new Float32Array(n),visible=new Int32Array(n)
   let count=0
   function refresh(){
     count=m.count;visible.fill(-1)
     verts.set(m.instanceMatrix.array.subarray(0,count*16))
     colors.set(m.instanceColor.array.subarray(0,count*3))
     for(let j=0;j<count;j++){
       const i=16*j
       let x=0,y=0,z=0
       for(let k=0;k<3;k++){
         const a=i+4*k
         const d=verts[a]**2+verts[a+1]**2+verts[a+2]**2
         if(k===0)x=d;else if(k===1)y=d;else z=d
       }
       const sheared=verts[i+1]!==0||verts[i+9]!==0
       radii[j]=.647+extent*Math.sqrt(hold>0||sheared?x+y+z:Math.max(x,y,z))
     }
   }
   const fr=fp.planes
   function crop(camera){
     const pos=camera?.position
     let draw=0,start=Infinity
     const matrix=m.instanceMatrix.array,colour=m.instanceColor.array
     scan:for(let j=0;j<count;j++){
       const i=16*j,x=verts[i+12],y=verts[i+13],z=verts[i+14]
       const radius=radii[j]
       if(pos&&(!hold||(x-pos.x)**2+(y-pos.y)**2+(z-pos.z)**2>hold)){
          for(let k=0;k<6;k++){
             const r=fr[k],d=r.normal
             if(x*d.x+y*d.y+z*d.z+r.constant< -radius)continue scan
          }
       }
       if(visible[draw]!==j){
         visible[draw]=j
         if(start>draw)start=draw
         for(let k=0;k<16;k++)matrix[draw*16+k]=verts[i+k]
         for(let k=0;k<3;k++)colour[draw*3+k]=colors[j*3+k]
       }
       draw++
     }
     m.count=draw;m.visible=draw>0
     m.userData.unculledCount=count
     if(start<draw)for(const a of [m.instanceMatrix,m.instanceColor]){
       // Dynamic updates may occur before the scene is first drawn or while
       // a parent layer is hidden. Always upload the complete live prefix.
       a.clearUpdateRanges();a.addUpdateRange(0,draw*a.itemSize);a.needsUpdate=true
     }
   }
   return {refresh,crop}
 }
 return (camera,renew=false)=>{
   if(!cache)cache=meshes.map(create)
   if(camera){
      basis.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      if(!renew&&last.equals(basis))return
      last.copy(basis);fp.setFromProjectionMatrix(basis)
   }
   for(const pool of cache){
     if(renew)pool.refresh()
     pool.crop(camera)
   }
 }
}


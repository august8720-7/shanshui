// Render the same frame with a colour-ID material on the tracked subject.
// No captured screenshot is taken from either measurement pass. Count the
// central subject pixels with scene depth, then isolated against the sky.
function inspect(){
 const {trip,people,fleets,camera,renderer,T,scene}=trek
 const mode=trip.current.edge.mode,root=mode==='bus'?fleets.bus:mode==='lift'?fleets.gondola:people.body
 const data={pos:Object.values(trip.position()).slice(0,3),id:trip.current.edge.id,d:trip.current.d,
   here:trip.here(),mode,eye:camera.position.toArray(),fov:camera.fov,info:renderer.info.memory}
 const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
 const at=root.position.clone();at.y+=mode==='bus'?1.49:mode==='lift'?1.15:.94;at.project(camera)
 const cx=Math.round(.5*(1+at.x)*w),cy=Math.round(.5*(1+at.y)*h)
 const x=Math.max(0,cx-441),y=Math.max(0,cy-383)
 const W=Math.min(w-x,882),H=Math.min(h-y,766)
 const rgba=new Uint8Array(W*H*4)
 const mask=new Uint8Array(W*H)
 let common=0,minRow=h,maxRow=-1
 function red(register){
   gl.readPixels(x,y,W,H,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
   let total=0,min=h,max=0
   for(let k=0;k<rgba.length;k+=4){
     if(rgba[k]>222&&rgba[k+1]<35&&rgba[k+2]>208){
       total++;const row=Math.floor(k/4/W)
       if(register)mask[k/4]=1
       else if(mask[k/4]){
         common++
         minRow=Math.min(minRow,row);maxRow=Math.max(maxRow,row)
       }
       min=Math.min(min,row);max=Math.max(max,row)
     }
   }
   return {total,height:Math.max(0,max-min+1)}
 }
 const original=camera.layers.mask,materials=[]
 const profile=new T.MeshBasicMaterial({color:0xff00ff,side:T.DoubleSide,fog:false,toneMapped:false})
 try{
   root.traverse(o=>{if(o.isMesh){materials.push([o,o.material,o.layers.mask]);o.material=profile;o.layers.enable(29)}})
   renderer.render(scene,camera)
   const exposed=red(true)
   camera.layers.set(29)
   renderer.render(scene,camera)
   const isolated=red(false)
   // Multisampled silhouette edges can cross a colour threshold differently
   // against sky and foliage. Measure only pixels common to both masks.
   // Keep the original counts alongside the intersection for comparison.
   const visible={total:common,height:Math.max(0,maxRow-minRow+1)}
   return {...data,frame:[w,h],pixel:[cx,h-cy],exposed,isolated,visible,
     fringe:exposed.total-common,raw:exposed.total/Math.max(isolated.total,1),
     ratio:common/Math.max(isolated.total,1)}
 }finally{
   camera.layers.mask=original
   for(const [o,m,l] of materials){o.material=m;o.layers.mask=l}
   profile.dispose();renderer.render(scene,camera)
 }
}

module.exports=inspect

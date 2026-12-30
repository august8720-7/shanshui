// Honour "reduce motion": no idle background animation when looking at
// a fixed map. Interactive walks, car tours, dawn movement and all user
// changes render normally. The renderer explicitly preserves the last canvas.
export function stillFrame(T,canvas){
 const pref=matchMedia('(prefers-reduced-motion: reduce)')
 const last=new T.Matrix4(),view=new T.Matrix4()
 let enabled=pref.matches,dirty=true,w=-1,h=-1,oldSun=-1,oldRide=-1,oldStep=-1
 const touch=()=>{dirty=true}
 const listen=()=>{enabled=pref.matches;dirty=true}
 if(pref.addEventListener)pref.addEventListener('change',listen)
 else pref.addListener?.(listen)
 for(const event of ['input','change','click','keydown','keyup','wheel','pointerdown','pointerup','hashchange','resize','pageshow','visibilitychange','webglcontextrestored']){
   window.addEventListener(event,touch,{passive:true,capture:true})
 }
 document.fonts?.ready.then(touch)
 return (camera,sun,ride,walk)=>{
   if(!enabled)return true
   view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   if(!dirty&&last.equals(view)&&w===canvas.width&&h===canvas.height&&sun===oldSun&&ride===oldRide&&walk===oldStep)return false
   last.copy(view);w=canvas.width;h=canvas.height
   oldSun=sun;oldRide=ride;oldStep=walk;dirty=false
   return true
 }
}


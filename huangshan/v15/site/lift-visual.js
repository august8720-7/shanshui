// Visual bounds of the scenic miniature. Give the stylised, wider cars space
// on either side of the centreline without moving a single measured control
// in plan. This is NOT a vertical survey, nor data for any working installation.
export function keepAboveTerrain(height,p,q,sag,dir,side,offset,drop,wide,isFixedL,isFixedR){
 const dx=q.x-p.x,dz=q.z-p.z,step=Math.ceil(Math.hypot(dx,dz)/1.33)
 const halfWidth=wide?3.24:1.406,halfLength=wide?4.78:1.354,head=wide?1.51:1.208
 let lift=0
 // Re-use the cross-slope sample in order to account for the extremities
 // of the vehicle. Station heights are immutable and take precedence.
 for(let j=0;j<=step;j++){
   const t=j/step,x=p.x+dx*t,z=p.z+dz*t
   const y=p.y*(1-t)+q.y*t-4*t*(1-t)*sag-drop-head
   let floor=-Infinity
   for(let s of [-1,1]){
      const u=x+s*side.x*offset,v=z+s*side.z*offset
      for(let w of [-halfWidth,halfWidth]){
         const a=u+side.x*w,b=v+side.z*w
         const c=dir.x*halfLength,d=dir.z*halfLength
         floor=Math.max(floor,height(a+c,b+d),height(a-c,b-d))
      }
   }
   const d=floor+1.53-y
   if(d<=0)continue
   const weight=isFixedL?t:isFixedR?1-t:1
   if(weight>.074)lift=Math.max(lift,d/weight)
 }
 if(lift>0){
   if(!isFixedL)p.y+=lift
   if(!isFixedR)q.y+=lift
 }
}
// Car orientation is derived from a horizontal tangent and pitch. A shortest-
// arc XZ→XYZ quaternion undesirably rolls a sloping tram sideways near −Z.
export function orientCar(T,object,dir,train=false){
 object.rotation.set(train?-Math.atan2(dir.y,Math.hypot(dir.x,dir.z)):0,Math.atan2(dir.x,dir.z),0,'YXZ')
}
// An abbreviated transfer curve keeps the little cars from popping across the
// line at a terminus. It is entirely inside the implied station loading zone.
export function cycleCars(T,{total,offset,train,wide,locate}){
 const bend=train||wide?0:Math.PI*offset,L=total+bend,reach=1.87
 function phase(t){
    const row=t>=1?1:0,d=(t-row)*L
    if(d<=total||!bend)return locate(row?1-d/total:d/total,row?-1:1)
    const u=(d-total)/bend,theta=u*Math.PI,s=row?-1:1
    const a=locate(row?0:1,s),w=locate(row?0:1,-s)
    const p=a.p.clone().lerp(w.p,.5-.5*Math.cos(theta)).addScaledVector(a.dir,s*reach*Math.sin(theta))
    const tangent=new T.Vector3(a.dir.z,0,-a.dir.x)
    const dir=a.dir.clone().multiplyScalar(s*reach*Math.cos(theta)).addScaledVector(tangent,-s*offset*Math.sin(theta)).normalize()
    return {p,dir}
 }
 return {phase,half:L,at:t=>t*total/L}
}


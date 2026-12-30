import {T} from './craft.mjs'

// Reject a static batch only when one complete cross-section of the
// camera-to-box pyramid passes below the measured mountain. Use the
// minimum of every grid corner under that section, including its rim.
// A triangle's interpolated height never drops below its lowest vertex.
export function horizon(land,groups,docks){
 const aprons=docks.filter(d=>d.edge.mode==='bus'&&!d.high).map(d=>d.at(10.375,6.26))
 const p=land.ground.geometry.attributes.position,dim=Math.round(Math.sqrt(p.count))
 const axis=Float32Array.from({length:dim},(_,i)=>p.getX(i))
 const points=p.array
 const cut=land.group.getObjectByName('步道贴地｜仅可视切坡')
 let delta=0
 if(cut)cut.traverse(o=>{
   if(!o.geometry)return
   const v=o.geometry.attributes.position
   for(let i=0;i<v.count;i++)delta=Math.max(delta,land.height(v.getX(i),v.getZ(i))-v.getY(i))
 })
 const rows=[]
 for(const root of groups){
   root.updateWorldMatrix(true,true)
   for(const obj of root.children){
     if(!obj.visible)continue
     const bounds=new T.Box3().setFromObject(obj)
     if(!bounds.isEmpty())rows.push({obj,min:bounds.min,max:bounds.max})
   }
 }
 function cell(x){
   let i=0,j=dim-1
   while(j-i>1){const k=(i+j)>>1;if(x<axis[k])j=k;else i=k}
   return i
 }
 const sample=[.593,.396,.769,.231,.866,.133,.469,.704,.312,.935]
 function under(eye,min,max){
   if(eye.y>2070)return false
   if(eye.x>min.x-487&&eye.z>min.z-487&&eye.x<max.x+487&&eye.z<max.z+487)return false
   const {x,z,y}=eye
   for(const u of sample){
     const alt=y+(max.y-y)*u+delta+6.3
     if(alt>1871)continue
     const a=x+(min.x-x)*u-5,b=x+(max.x-x)*u+5
     const c=z+(min.z-z)*u-5,d=z+(max.z-z)*u+5
     // Do not infer a solid occluder from the height raster where the
     // colour pass cuts through it for water, forecourts or platforms.
     if(a<=8534&&b>=8119&&c<=-290&&d>=-523||a<=-185&&b>=-211&&c<=-282&&d>=-312)continue
     if(aprons.some(([x,z])=>a<x+23&&b>x-23&&c<z+23&&d>z-23))continue
     if(a<axis[0]||c<axis[0]||b>=axis[dim-1]||d>=axis[dim-1])continue
     const left=cell(a),right=cell(b)+1,top=cell(c),bottom=cell(d)+1
     if((right-left+1)*(bottom-top+1)>1445)continue
     let hidden=true
     for(let k=top;k<=bottom&&hidden;k++){
       const end=(k*dim+right)*3+1
       for(let j=(k*dim+left)*3+1;j<=end;j+=3)if(points[j]<=alt){hidden=false;break}
     }
     if(hidden)return true
   }
   return false
 }
 let old=new T.Vector3(Infinity,Infinity,Infinity)
 const stats={delta,batches:rows.length,hidden:0}
 function update(camera){
   if(old.distanceToSquared(camera.position)<15.54)return
   old.copy(camera.position)
   let skip=0
   for(const {obj,min,max} of rows){
     obj.visible=!under(old,min,max)
     if(!obj.visible)skip++
   }
   stats.hidden=skip
 }
 return {update,stats,rows}
}

// A two-joint yoke under the traveller's jacket. Upper rings are stitched
// to the waist; the blend fades to zero above the knee. This rig has only
// two independent 3D hip pieces, so a full skinned draw is unnecessary.
// Vertices are evaluated afresh from bind pose; no accumulated distortion.
import {Matrix4,Vector3,DynamicDrawUsage} from 'three'
import {smooth} from './math.js'

export function hemJoint(leg,torso){
 const piece=leg.children[0].geometry
 const pos=piece.attributes.position
 const source=pos.array.slice(),n=pos.count,indices=[],weights=[]
 for(let i=0;i<n;i++){
  const y=pos.getY(i)
  if(y<-.24)continue
  indices.push(i);weights.push(smooth(-.17,-.051,y))
 }
 pos.setUsage(DynamicDrawUsage)
 piece.computeBoundingSphere()
 piece.boundingSphere.radius+=.048
 const hipToChest=new Matrix4(),chestToHip=new Matrix4()
 const pivot=new Vector3(),bind=new Vector3(),offset=leg.position.x
 return ()=>{
  leg.updateMatrix()
  hipToChest.copy(torso.matrix).invert().multiply(leg.matrix)
  chestToHip.copy(hipToChest).invert()
  for(let k=0;k<indices.length;k++){
   const i=indices[k],w=weights[k]
   bind.fromArray(source,i*3)
   pivot.copy(bind).applyMatrix4(hipToChest)
   bind.x+=offset
   pivot.lerp(bind,w)
   // A high bent knee may move in front of the hem when running
   // uphill. Do not shorten the leg: guide the cloth *under* the edge.
   // The projection is local and fades before the lower cargo pocket.
   if(pivot.y>-.079){
    const r=Math.sqrt((pivot.x/.154)**2+(pivot.z/.100)**2)
    if(r>1){
     const t=(1/r-1)*smooth(-.091,-.066,source[i*3+1])
     pivot.x*=1+t;pivot.z*=1+t
     const y=pivot.y
     const lower=1-smooth(.18,.224,Math.abs(pivot.z))
     pivot.y-=Math.max(0,y+.060)*lower*smooth(-.079,-.055,y)*(1-smooth(-.095,-.074,source[i*3+1]))
    }
   }
   pivot.applyMatrix4(chestToHip)
   pos.setXYZ(i,pivot.x,pivot.y,pivot.z)
  }
  pos.needsUpdate=true
 }
}

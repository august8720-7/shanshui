// Contact shadows use each boot's post-solve heel and forefoot. One draw
// for all contacts, fixed-size storage. A lifted foot has a softer edge.
// This changes neither body position nor support on stone and bridge decks.
import * as T from 'three'
import {shoeLevel} from '../src/dot03-landings.js'
import {smooth} from '../src/math.js'

export function footShade(count){
  const floor=new T.PlaneGeometry(1.07,.86)
  floor.rotateX(-Math.PI*.5)
  const darkness=new T.InstancedBufferAttribute(new Float32Array(count*3),1)
  darkness.setUsage(T.DynamicDrawUsage)
  floor.setAttribute('contact',darkness)
  const ink=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`
      attribute float contact;
      varying vec3 spot;
      void main(){
        spot=vec3(uv*2.-1.,contact);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 spot;
      void main(){
        float d=dot(spot.xy,spot.xy);
        if(d>1.)discard;
        float fall=exp(-d*3.75)*(1.-smoothstep(.58,1.,d));
        gl_FragColor=vec4(.023,.027,.026,spot.z*fall);
      }`})
  const mesh=new T.InstancedMesh(floor,ink,count*3)
  const a=new T.Vector3(),b=new T.Vector3(),pose=new T.Object3D()
  const align=(w,p,level)=>{
    const y=shoeLevel(w,p.x,p.z,w.floor(p.x,p.z))
    return Math.abs(y-level)<.244?y:level
  }
  mesh.grounding=(index,h,entry,w)=>{
    const {floor,scale}=entry
    // The original broad ambient shadow occupies index 3*i.
    darkness.setX(index*3,.34)
    for(let n=0;n<2;n++){
      const shoe=h.legs[n].shoe
      shoe.updateWorldMatrix(true,false)
      a.set(0,-.061,.059).applyMatrix4(shoe.matrixWorld)
      b.set(0,-.061,-.153).applyMatrix4(shoe.matrixWorld)
      const y0=align(w,a,floor),y1=align(w,b,floor)
      const lift=Math.max(0,Math.min(a.y-y0,b.y-y1))
      const t=smooth(.005,.166,lift)
      const k=index*3+n+1
      const grade=Math.atan2(y1-y0,Math.hypot(a.x-b.x,a.z-b.z))
      pose.position.set((a.x+b.x)/2,(y0+y1)/2+.011,(a.z+b.z)/2)
      pose.rotation.set(grade,Math.atan2(a.x-b.x,a.z-b.z),0,'YXZ')
      pose.scale.set(scale*(.37+.18*t),1,scale*(.71+.21*t))
      pose.updateMatrix()
      mesh.setMatrixAt(k,pose.matrix)
      darkness.setX(k,.648-.592*t)
    }
    if(!index)darkness.needsUpdate=true
  }
  return mesh
}

// Variation is tied to the individual and time, not the pooled body
// slot. Hands used by conversation props keep their authored pose.
export function bearingPose(h,entry,t){
  if(!h.outing)return
  const {neighbor:a,speed,r}=entry
  const i=r.id,q=i*2.39996,walk=smooth(.07,.72,speed)
  const rest=1-walk,breath=Math.sin(t*.93+q)
  const glance=Math.sin(t*.413+q*.62)*Math.sin(.147*t+q*.22)
  const sense=a?.mate?.x!=null?1:0
  const yaw=sense?Math.atan2(a.mate.x-a.q.x,a.q.z-a.mate.z)-a.yaw:0
  const focus=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  const strength=Math.min(1,Math.max(-1,focus))
  h.head.rotation.y+=-.49*strength+.147*glance*(1-sense*.64)
  h.head.rotation.z+=.031*Math.sin(t*.52+q)*rest
  h.head.rotation.x+=.042*breath*(rest+.22)
  h.torso.rotation.y-=.18*strength
  h.torso.rotation.z+=rest*(Math.cos(q)*.027+glance*.015)
  for(const {upper,forearm,side} of h.arms){
    if(side<0&&a?.profile?.prop)continue
    const axis=side>0?1.0:-.73
    upper.rotation.x+=axis*(.15*Math.cos(q)+.067*breath)*(rest+.29)
    upper.rotation.z+=side*(.027+.038*Math.sin(q+side)+.022*glance)
    forearm.rotation.x+=rest*(.17+.13*Math.cos(q+1.6*side)-.038*breath)
  }
}

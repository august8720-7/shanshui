
import {clamp} from './h-graph.mjs'
import {staticSurface} from './h-collision-index.mjs'
/* The gated local stage is virtual sightseeing, not a road. Keep its motion
   separate from G's measured trail solver and retain that solver unmodified. */
const P=Math.PI,exp=Math.exp
const approach=(a,b,dt,tau)=>a+(b-a)*(1-exp(-dt/tau))
const deltaAngle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const damping=(a,b,dt,tau)=>approach(a,b,Math.max(0,dt),tau)
export function screenDrive(side,front,yaw){
 const x=clamp(Number(side)||0,-1,1),z=clamp(Number(front)||0,-1,1)
 return [ x*Math.cos(yaw)-z*Math.sin(yaw), -x*Math.sin(yaw)-z*Math.cos(yaw) ]
}
function footContact(actor,groundX,base,lift){
 const H=(u,v)=>groundX(actor.position.x+u,actor.position.z+v)+lift-base
 const y=actor.rotation.y,U=Math.sin(y),Z=Math.cos(y)
 const surface=z=>H(U*z,Z*z)
 surface.grade=clamp((surface(.5)-surface(-.5)),-.90,.90)
 surface.step=clamp(.455/Math.sqrt(1+(surface.grade/.40)**2),.22,.455)
 surface.sole=(m,f,phase,blend,pitch)=>{
   const a=m.rotation.y,c=Math.cos(a),s=Math.sin(a),sway=.011*Math.cos(phase)*blend
   const x=f.s*.093+sway,z=f.z
   const v=Math.sin(pitch),w=Math.cos(pitch)
   let support=-Infinity
   // Foot centre and eight perimeter samples of the existing boot's sole.
   // Lift enough for the raised edge; don't overwrite G's precise step solver.
   for(let i=-1;i<8;i++){
      const u=x+(i>=0?.078*Math.cos(P*i*.25):0)
      const o=i>=0?.146*Math.sin(P*i*.25)+.021:.02
      const Y=-.083*w-o*v
      const q=z+o*w-.083*v
      support=Math.max(support,H(c*u+s*q,-s*u+c*q)-Y)
   }
   return support-.086*w
 }
 return surface
}
// Geometric stand check uses real exported mesh bounds only. Do not raycast
// tree sprites, decals or terrain; their presence is not a hiking rule.
export function lookClearance({T,height,sites,cable,gateFixture,accelerate=true}){
  const cell=18,blocks=new Map(),ray=new T.Raycaster(),memo=new Map()
  const origin=new T.Vector3(),dest=new T.Vector3(),dir=new T.Vector3(),hits=[]
  const R=.272,spokes=[[1,0],[.7071,.7071],[0,1],[-.7071,.7071]]
  let ready=false
  function bake(){
    const seen=new Set()
    for(const group of [sites?.hotels,sites?.sights,cable?.group,gateFixture?.group]){
      group?.updateWorldMatrix(true,true)
      group?.traverse(o=>{
        if(seen.has(o)||!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes?.position||o.userData?.cosmetic)return
        const geo=o.geometry
        if(!geo.boundingBox)geo.computeBoundingBox()
        const b=geo.boundingBox?.clone().applyMatrix4(o.matrixWorld)
        if(!b||b.isEmpty()||!Number.isFinite(b.min.x+b.max.x+b.min.y+b.max.y+b.min.z+b.max.z))return
        if(b.max.x-b.min.x>74||b.max.z-b.min.z>74||b.max.y-b.min.y<.12)return
        seen.add(o)
        const ent={o,b}
        for(let u=Math.floor(b.min.x/cell);u<=Math.floor(b.max.x/cell);u++){
          for(let v=Math.floor(b.min.z/cell);v<=Math.floor(b.max.z/cell);v++){
             const k=u+':'+v
             if(!blocks.has(k))blocks.set(k,[]);blocks.get(k).push(ent)
          }
        }
      })
    }
    ready=true
  }
  function gather(x,z,y,X,Z,Y){
     const r=new Set()
     for(let u=Math.floor(x/cell);u<=Math.floor(X/cell);u++){
        for(let v=Math.floor(z/cell);v<=Math.floor(Z/cell);v++){
          for(const q of blocks.get(u+':'+v)||[]){
             const b=q.b
             if(b.min.x<=X&&b.max.x>=x&&b.min.z<=Z&&b.max.z>=z&&b.min.y<=Y&&b.max.y>=y)r.add(q)
          }
        }
     }
     return [...r]
  }
  function cross(c,x,y,z,X,Y,Z){
     origin.set(x,y,z);dest.set(X,Y,Z);dir.subVectors(dest,origin)
     const len=dir.length()
     if(len<1e-5)return false
     dir.multiplyScalar(1/len)
     // Both directions catch the outward face of the front-side stone/wall.
     for(let i=0;i<2;i++){
       ray.set(i?dest:origin,dir);ray.near=.001;ray.far=len
       for(const o of c){
          if(accelerate&&o.surface===undefined)o.surface=staticSurface(T,o.o)
          if(o.surface){if(i===0&&o.surface.crosses(ray.ray,len))return true;continue}
          hits.length=0
          ray.intersectObject(o.o,false,hits)
          for(const h of hits){
            const mat=Array.isArray(o.o.material)?o.o.material[h.face?.materialIndex||0]:o.o.material
            if(mat?.visible!==false&&(!mat?.transparent||mat.opacity>.73))return true
          }
       }
       dir.negate()
     }
     return false
  }
  const freeAt=(x,z,y)=>{
     // Above the roof, not just just above head height. Starting inside a
     // station / pavilion is not a valid stance. Sub-decimetre cache only.
     const c=gather(x-R-.001,z-R-.001,y+.17,x+R+.001,z+R+.001,y+22)
     if(!c.length)return true
     for(const [u,v] of [[0,0],[-R,0],[R,0],[0,-R],[0,R],[-.19,.19],[.19,-.19],[-.19,-.19],[.19,.19]]){
       if(cross(c,x+u,y+22,z+v,x+u,y+.17,z+v))return false
     }
     for(const l of [.225,.55,.91,1.24,1.53])for(const [dx,dz] of spokes){
        if(cross(c,x-dx*R,y+l,z-dz*R,x+dx*R,y+l,z+dz*R))return false
     }
     return true
  }
  function clear(x,z,y=height(x,z)){
     if(!Number.isFinite(x+z+y))return false
     if(!ready)bake()
     const token=Math.round(x*48)+':'+Math.round(z*48)+':'+Math.round(y*26)
     const found=memo.get(token);if(found!==undefined)return found
     let free=false
     try{free=freeAt(x,z,y)}catch{}
     if(memo.size>3000)memo.clear()
     memo.set(token,free)
     return free
  }
  clear.sweep=(a,b)=>{
     if(!ready)bake()
     const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
     if(len<.001)return true
     const c=gather(Math.min(a.x,b.x)-R,Math.min(a.z,b.z)-R,Math.min(a.y,b.y)+.18,Math.max(a.x,b.x)+R,Math.max(a.z,b.z)+R,Math.max(a.y,b.y)+1.64)
     if(!c.length)return true
     const U=dx/len,V=dz/len
     try{
       for(const r of [-.224,-.112,0,.112,.224]){
          const L=Math.sqrt(R*R-r*r)
          const x=-U*L+V*r,z=-V*L-U*r,X=U*L+V*r,Z=V*L-U*r
          for(const h of [.24,.66,1.05,1.47])if(cross(c,a.x+x,a.y+h,a.z+z,b.x+X,b.y+h,b.z+Z))return false
       }
       return true
     }catch{return false}
  }
  // UI only. Reuse the immutable mesh index without changing movement or routing.
  clear.obscured=(a,b)=>{
     if(!ready)bake()
     const c=gather(Math.min(a.x,b.x),Math.min(a.z,b.z),Math.min(a.y,b.y),
                    Math.max(a.x,b.x),Math.max(a.z,b.z),Math.max(a.y,b.y))
               .filter(({o})=>o.visible&&(o.userData.occluderId||o.userData.landmark))
     return c.length>0&&cross(c,a.x,a.y,a.z,b.x,b.y,b.z)
  }
  clear.sight=(a,b)=>{
     if(!ready)bake()
     if(![a.x,a.z,a.y,b.x,b.z,b.y].every(Number.isFinite))return false
     const X=b.x-a.x,Z=b.z-a.z,len=Math.hypot(X,Z)
     const c=gather(Math.min(a.x,b.x)-.17,Math.min(a.z,b.z)-.17,Math.min(a.y,b.y)+1.13,
                    Math.max(a.x,b.x)+.17,Math.max(a.z,b.z)+.17,Math.max(a.y,b.y)+1.49)
     try{
       // Held up by the measured ground and exactly checked against the mesh.
       for(let t=.16;t<.90;t+=.12)if(height(a.x+X*t,a.z+Z*t)>a.y+(b.y-a.y)*t+.99)return false
       const U=Z/Math.max(.001,len),V=-X/Math.max(.001,len)
       for(const [h,q] of [[1.31,0],[1.42,-.125],[1.42,.125]]){
          if(cross(c,a.x+U*q,a.y+h,a.z+V*q,b.x+U*q,b.y+h,b.z+V*q))return false
       }
       return true
     }catch{return false}
  }
  return clear
}
function maskSlope(height,x,z){
 const dx=(height(x+.46,z)-height(x-.46,z))/.92,dz=(height(x,z+.46)-height(x,z-.46))/.92
 return Math.hypot(dx,dz)
}
export function chooseLocalSupport({x,z,wishX=x,wishZ=z,height,clear,limit=0,known=false}){
 if(!Number.isFinite(x+z+wishX+wishZ))return null
 const p=height(wishX,wishZ)
 if(Number.isFinite(p)&&maskSlope(height,wishX,wishZ)<(known?.58:.42)&&clear(wishX,wishZ,p)){
   return {x:wishX,z:wishZ,y:p,gap:Math.hypot(wishX-x,wishZ-z)}
 }
 // Only model viewing space. We never step through a barrier in this probe.
 if(limit<.15)return null
 for(let r=.74;r<=limit+.01;r+=.74){
   for(let i=0;i<12;i++){
      const a=P*i/6+.41*r,u=wishX+r*Math.sin(a),v=wishZ+r*Math.cos(a),h=height(u,v)
      if(maskSlope(height,u,v)>.39||!Number.isFinite(h)||Math.abs(h-p)>.86||!clear(u,v,h))continue
      // A point across a rail or a cliff does not count as same-side stance.
      let close=true
      for(let f of [.3,.53,.76]){
         const X=wishX+f*(u-wishX),Z=wishZ+f*(v-wishZ),Y=height(X,Z)
         if(!Number.isFinite(Y)||maskSlope(height,X,Z)>.57){close=false;break}
      }
      if(close)return {x:u,z:v,y:h,gap:Math.hypot(u-x,v-z)}
   }
 }
 return null
}
// Camera-only terrain envelope. Sample supports in metres, independently of
// display resolution. This does not alter the height field or permitted roads.
export function landscapeLens({height}){
  const n=72, step=2*Math.PI/n
  const table=new Float32Array(n)
  let x=Infinity,z=Infinity
  function update(at){
    if(Math.hypot(x-at.x,z-at.z)<2)return
    x=at.x;z=at.z
    for(let i=0;i<n;i++){
      const u=Math.sin(i*step),v=Math.cos(i*step)
      let slope=0
      for(let d=3;d<=98;d+=d<20?2:5){
        const y=height(x+d*u,z+d*v)
        if(!Number.isFinite(y))continue
        // A rock just above ankle level shouldn't force a high view. At
        // distance the bottom edge of an orthographic view needs headroom.
        slope=Math.max(slope,(y-at.y-1.05)/d)
      }
      table[i]=Math.atan(Math.min(2.3,slope))
    }
  }
  function safeTilt(at,yaw,pitch){
    update(at)
    const index=yaw/step,j=Math.floor(index),t=index-j
    let limit=0
    for(let d=-4;d<=4;d++){
      const k=((j+d)%n+n)%n
      const a=table[k]+(table[(k+1)%n]-table[k])*t
      limit=Math.max(limit,a+.063-.021*d*d)
    }
    return Math.max(pitch,limit)
  }
  function inset(value,radius){
    const excess=Math.abs(value)-radius*.46
    return excess<=0?0:Math.sign(value)*(excess-radius*.15*(1-Math.exp(-excess/(radius*.15))))
  }
  function frame(eye,center,at,yaw,tilt,half,aspect,distance){
    const a=safeTilt(at||center,yaw,tilt)
    const u=Math.sin(yaw),v=Math.cos(yaw),c=Math.cos(a),s=Math.sin(a)
    // Only nudge the framing as the projected traveller approaches an edge.
    // Leave the direction, zoom, selected landmark and feet unchanged.
    if(at){
      const dx=at.x-center.x,dy=at.y+.86-center.y,dz=at.z-center.z
      const h=inset(dx*v-dz*u,half*aspect)
      const k=inset(dy*c-(dx*u+dz*v)*s,half)
      center.x+=h*v-k*u*s;center.y+=k*c;center.z-=h*u+k*v*s
    }
    eye.set(center.x+u*c*distance,center.y+s*distance,center.z+v*c*distance)
  }
  // Inspect the lower edge of the actual orthographic near plane in world
  // coordinates. The uphill corner can be inside the DEM, even when the
  // ray through the hiker is clear. Change only depth and keep the scale.
  function depthMargin(view,projection){
    const half=1/projection[5],width=1/projection[0]
    const base=Math.max(18,1.43*Math.hypot(width,half))
    const v=-(1+projection[13])*half,depth=-(1+projection[14])/projection[10]
    const n=Math.min(32,Math.max(8,Math.ceil(width/5)))
    let extra=0,previous=0,lastGap=0
    for(let test=0;test<5;test++){
      let gap=Infinity
      const back=base+extra+depth
      for(let j=0;j<=n;j++){
        const u=(2*j/n-1-projection[12])*width
        const x=view[12]+view[0]*u+view[4]*v+view[8]*back
        const y=view[13]+view[1]*u+view[5]*v+view[9]*back
        const z=view[14]+view[2]*u+view[6]*v+view[10]*back
        const floor=height(x,z)
        if(Number.isFinite(floor))gap=Math.min(gap,y-floor)
      }
      if(gap>=2||extra>=168)break
      // The actual rate of clearance depends on the bank's grade as well
      // as the camera pitch. Re-estimate it after the first probe.
      const gain=extra>previous?(gap-lastGap)/(extra-previous):.32*view[9]
      previous=extra;lastGap=gap
      extra=Math.min(168,extra+(2.01-gap)/Math.max(.12,gain))
    }
    return base+extra
  }
  return {frame,safeTilt,depthMargin}
}

export function stagedWalk({actor,height,clear}){
 let ox=0,oz=0,radius=0,lift=0,gait=0,blend=0,t=0,vx=0,vz=0,last=0,target=null
 let running=false
 function plant(at,{extent=0,pad=0,heading=0}={}){
   if(!at){running=false;target=null;return false}
   const {x,z}=at,y=height(x,z)
   if(!Number.isFinite(x+y+z))return false
   ox=x;oz=z;radius=extent;lift=pad
   actor.position.set(x,y+pad,z);actor.rotation.y=heading
   actor.visible=true
   vx=vz=blend=gait=last=0;target=null;running=true
   actor.userData.pose?.(0,0,footContact(actor,height,y+pad,pad),{time:t})
   return true
 }
 function seek(x,z){
   if(!running||radius<.05||!Number.isFinite(x+z)||Math.hypot(x-ox,z-oz)>radius)return false
   const y=height(x,z);if(!Number.isFinite(y)||!clear(x,z,y)||maskSlope(height,x,z)>.66)return false
   target={x,z};return true
 }
 function update(dt,{x=0,z=0,boost=false,paused=false,look=0,nod=0}={}){
   if(!running||!actor.visible)return false
   dt=clamp(dt,0,.075);t+=dt
   const p=actor.position,manual=Math.hypot(x,z)
   if(manual>.03)target=null
   if(paused)stop(false)
   if(target){
      x=target.x-p.x;z=target.z-p.z
      if(Math.hypot(x,z)<.105){target=null;x=z=0}
   }
   const l=Math.hypot(x,z)
   const Y=height(p.x,p.z),steep=maskSlope(height,p.x,p.z)
   const v=(boost?2.40:1.43)*(1-clamp(steep*.51,0,.47))*Math.min(1,l)
   let speed=0
   vx=approach(vx,l>.02?x/l*v:0,dt,l>.02?.145:.112)
   vz=approach(vz,l>.02?z/l*v:0,dt,l>.02?.145:.112)
   const a=p.x+vx*dt,b=p.z+vz*dt,g=height(a,b)
   if(Number.isFinite(g)&&Math.hypot(a-ox,b-oz)<radius+.0001&&Math.abs(g-Y)<.08+.59*Math.hypot(a-p.x,b-p.z)&&clear(a,b,g)&&(!clear.sweep||clear.sweep({x:p.x,z:p.z,y:Y},{x:a,z:b,y:g}))){
     speed=Math.hypot(a-p.x,b-p.z)/Math.max(1e-4,dt)
     p.set(a,g+lift,b)
   }else{vx=vz=0;target=null}
   if(speed>.022){
      const e=deltaAngle(actor.rotation.y,Math.atan2(vx,vz))
      actor.rotation.y+=clamp(e*(1-exp(-dt*13)),-dt*8.5,dt*8.5)
   }else if(l>.08&&radius>0){
      // At an edge, pivot to look without stepping onto the landscape.
      const e=deltaAngle(actor.rotation.y,Math.atan2(x,z))
      actor.rotation.y+=clamp(e*(1-exp(-dt*8)),-dt*4.5,dt*4.5)
   }
   const support=footContact(actor,height,p.y,lift)
   support.step=clamp(support.step+Math.max(0,speed-1.45)*.11,.21,.534)
   gait=(gait+Math.min(dt*12.2,P*speed*dt/support.step))%(P*2)
   blend=approach(blend,clamp(speed/.83),dt,speed>.14?.117:.182)
   last=speed
   actor.userData.pose?.(gait,blend,support,{time:t,look,nod})
   return speed>.015
 }
 function stop(immediate=true){target=null;if(immediate){vx=vz=0;last=0}}
 return {plant,update,stop,seek,cancel(){running=false;stop()},get step(){return {speed:last,phase:gait,blend,radius,anchor:[ox,oz]}},get active(){return running}}
}
export function choiceNear({actor,visitors=[],clear,active=true,stage,always=3.3}){
 if(!active||!actor?.visible)return null
 const p=actor.position;let best=null
 for(const [i,o] of visitors.entries()){
   if(!o?.visible)continue
   const q=o.position,d=Math.hypot(q.x-p.x,q.z-p.z)
   if(d<.66||d>always||Math.abs(p.y-q.y)>.67||best&&best.distance<d-.05)continue
   let here=clear.sight?clear.sight(p,q):true
   if(!clear.sight)for(const f of [.22,.45,.67,.85]){
      if(!clear(p.x+(q.x-p.x)*f,p.z+(q.z-p.z)*f,p.y+(q.y-p.y)*f)){here=false;break}
   }
   if(here)best={slot:i,object:o,distance:d,stage}
 }
 return best
}
export function allowAcknowledgement(actor){
 const original=actor.userData.pose
 if(!original||actor.userData.hSocial)return
 const social={warmth:0,looking:0,frame:0}
 actor.userData.hSocial=social
 actor.userData.pose=(phase,v,ground,life)=>{
    const k=clamp(social.warmth),n=Math.sin(Math.max(0,1-k)*2*P)
    original(phase,v,ground,{...(life||{}),
      look:(life?.look??0)+social.looking*k*.29,nod:(life?.nod??0)+(.102*Math.max(0,n))*k,greet:k})
 }
}


// A view-only check against the actual station, hotel and landmark meshes.
// The collision and route layers always keep their authored geometry.
import {staticSurface} from './h-collision-index.mjs'

export function foreground({T,sites}){
  const rows=[],ray=new T.Raycaster()
  const origin=new T.Vector3(),dir=new T.Vector3(),hit=new T.Vector3()
  sites.group.updateWorldMatrix(true,true)
  sites.group.traverse(o=>{
    const g=o.geometry
    if(!o.isMesh||o.isInstancedMesh||!g||!o.material?.isMeshStandardMaterial)return
    const building=g.attributes.hsFinish,rock=g.attributes.lmData
    if(!building&&!rock)return
    if(!g.boundingBox)g.computeBoundingBox()
    const bounds=g.boundingBox.clone().applyMatrix4(o.matrixWorld)
    if(bounds.max.y-bounds.min.y<2)return
    rows.push({o,bounds,building})
  })
  // A map object's centroid can be inside a building. Prefer an already
  // validated path landing there, never invent a route to the door.
  function covered(p){
    origin.set(p.x,p.y+1.9,p.z)
    ray.set(origin,dir.set(0,1,0));ray.far=46
    return rows.some(row=>ray.ray.intersectsBox(row.bounds)&&
      ray.intersectObject(row.o,false).some(h=>row.building||row.o.geometry.attributes.lmData.getZ(h.face.a)<.5))
  }
  const near=[]
  let x=Infinity,z=Infinity
  function refresh(at){
    if((at.x-x)**2+(at.z-z)**2<100)return
    x=at.x;z=at.z;near.length=0
    for(const row of rows){
      if(row.bounds.distanceToPoint(at)<65)near.push(row)
    }
  }
  function blocks(at,u,v,pitch){
    const c=Math.cos(pitch)
    dir.set(u*c,Math.sin(pitch),v*c)
    origin.set(at.x,at.y+.31,at.z).addScaledVector(dir,.28)
    ray.set(origin,dir);ray.far=60
    for(const row of near){
      if(row.bounds.max.y<origin.y||!ray.ray.intersectBox(row.bounds,hit)||hit.distanceToSquared(origin)>3600)continue
      if(row.surface===undefined)row.surface=staticSurface(T,row.o)
      if(row.surface?row.surface.crosses(ray.ray,60):ray.intersectObject(row.o,false).length)return true
    }
    return false
  }
  // Search a small fan around the requested bearing when a solid facade
  // swallows the traveller. A clear shoulder is preferable to a top-down
  // view. Never feed this adjustment back into the player's orbit controls.
  const previous=new T.Vector3(Infinity,0,0)
  let lastAngle=0,lastPitch=0
  let oldYaw=0,oldPitch=0,goalYaw=0,goalPitch=0,shift=0,lift=0
  function solve(at,yaw,pitch,dt,instant=false){
    refresh(at)
    const jump=previous.distanceToSquared(at)>36
    if(jump||previous.distanceToSquared(at)>.04||Math.abs(yaw-oldYaw)>.007||Math.abs(pitch-oldPitch)>.007){
      previous.copy(at);oldYaw=yaw;oldPitch=pitch
      const clear=(d,p)=>!blocks(at,Math.sin(yaw+d),Math.cos(yaw+d),p)
      let best=Infinity,offset=0,rise=0
      if(near.length&&!clear(0,pitch)){
        // Keep the same shoulder across a row of windows. An abrupt switch
        // from a left detour to a right one used to sweep through the wall.
        const prior=jump?0:shift,sign=prior<0?-1:1
        for(let i=0;i<24;i++){
          const d=Math.ceil(i/2)*sign*(i%2?1:-1)*.14
          const across=d*prior<-.014
          const cost=Math.abs(d)+.23*Math.abs(d-prior)+(across?.46:0)
          if(cost>=best)continue
          for(const p of [pitch,Math.min(pitch+.18,1.18),Math.max(pitch,1.18)]){
            const total=cost+(p-pitch)*1.65
            if(total>=best||p<pitch||!clear(d,p))continue
            offset=d;rise=p-pitch;best=total
          }
        }
      }
      goalYaw=offset;goalPitch=rise
    }
    const step=Math.min(.034,Math.max(0,dt))
    const gain=1-Math.exp(-step/.119)
    const follow=(origin,goal,rate)=>instant||jump?goal:
      origin+Math.max(-rate*step,Math.min(rate*step,(goal-origin)*gain))
    shift=follow(shift,goalYaw,2.87);lift=follow(lift,goalPitch,2.09)
    // As an orbit grazes an edge, protect the actual ray as well as
    // the eventual target. A damped steering offset alone arrives late.
    if(near.length&&!instant&&!jump){
      const look=(a,b)=>!blocks(at,Math.sin(a),Math.cos(a),b)
      const az=yaw+shift,el=pitch+lift
      const side=Math.atan2(Math.sin(lastAngle-yaw),Math.cos(lastAngle-yaw))
      if((goalYaw||goalPitch)&&Math.abs(goalYaw-shift)<.42&&
        Math.abs(side-goalYaw)<.54&&!look(az,el)&&look(lastAngle,lastPitch)){
        let lo=0,hi=1
        const lean=lastPitch-pitch
        for(let i=0;i<5;i++){
          const t=(lo+hi)*.5
          if(look(lastAngle+(shift-side)*t,lastPitch+(lift-lean)*t))lo=t
          else hi=t
        }
        shift=side+(shift-side)*lo;lift=lean+(lift-lean)*lo
      }
    }
    if(Math.abs(shift-goalYaw)<.0001)shift=goalYaw
    if(Math.abs(lift-goalPitch)<.0001)lift=goalPitch
    lastAngle=yaw+shift;lastPitch=pitch+lift
    return {yaw:yaw+shift,pitch:Math.min(1.24,pitch+lift),shift,lift}
  }
  return {covered,solve}
}

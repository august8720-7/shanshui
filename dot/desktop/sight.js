// 【推断】在同一个可站位置取景。只改变视野、相机俯角和光轴，
// 不放大人物或地标。原作者给出的全景范围仍是滚轮拉远的上限。
import {rad,smooth,mix,edgeDist} from '../src/math.js'
import {widthAt} from '../src/world.js'
import {slotOrigin} from '../src/slots.js'

// These are variations of the gallery camera only. Geographic positions
// stay in places.js. New stops can use the original lens by supplying {}.
// walk = frame width, tilt, orbit offset and lead (metres, degrees).
// eye = yaw offset, pitch offset and vertical field (degrees).
export const scenicStops={
  yuhu:{eye:[2,-1,39]},baybridge:{},chang:{},ping:{eye:[6,-2,46]},
  ji:{eye:[-2,-1,48]},su:{eye:[3,-2,46]},lang:{walk:[14.7,19.4,-105,3.54]},
  bai:{},duan:{},lei:{},ruan:{walk:[26,26,5,7.55]},willow:{walk:[23,29,43,7.05],path:[-1,0]},
  wuzhuang:{eye:[0,-1,43],frame:[4.3,1.8,8,42]}
}

export function shapeArrivals(profiles){
  const frames={...scenicStops,fountain:{walk:[76,36,26,19.4]}}
  for(const [id,view] of Object.entries(frames)){
    if(view.walk)profiles[id]=[...view.walk,profiles[id][4]]
  }
  return profiles
}

// 【推断】沿步道找观景位置；只有原模型已确认可走的点才参与。
function pathStop(w,place){
  const [dx,dz]=scenicStops[place.id].path
  for(let n=0;n<23;n++){
    const x=place.x+dx*n*.64,z=place.z+dz*n*.64
    const at=w.path(x,z,false,.37)
    if(at&&at.p.type===0&&w.walkable(x,z,.41))return {...place,x,z}
  }
  return place
}

// Same original WALK profile as field/kit/waiting.py. A margin here
// controls foliage only. It never changes the walkable or collision map.
const platforms=[['field-gate',-2.7,.07],['field-opposite',177.3,.59]].map(([id,deg,center])=>{
  const [x,,z]=slotOrigin(id)
  return {x,z,c:Math.cos(deg*rad),s:Math.sin(deg*rad),center}
})
export function atPlatform(x,z,margin=0){
  for(const p of platforms){
    const dx=x-p.x,dz=z-p.z
    if(Math.abs(dx)+Math.abs(dz)>8+2*margin)continue
    if(Math.abs(dx*p.c+dz*p.s+1.14)<3+margin&&Math.abs(-dx*p.s+dz*p.c+p.center)<1.35+margin)return true
  }
  return false
}
function inRoad(w,x,z){
  return w.pathIndex.at(x,z).some(e=>e.path.type===1&&edgeDist(e,x,z)<widthAt(e.path)+.19)
}

// 【推断】原作者的候车站取景点在车道中线。沿用原地标和方向，
// 只把玩家落在原站台左端。范围见 field/kit/waiting.py 的 WALK 四角。
export function landing(w,place){
  if(scenicStops[place.id]?.path)return pathStop(w,place)
  if(place.mode==='boat'||!place.marker||w.path(place.x,place.z)?.p.type!==1)return place
  if(place.id!=='field-gate'){
    // 【推断】站在原取景点到目标方向上最近的已绘人行段，保留参观点
    // 和原地图标注。没有可靠人行段时让旧版落脚规则继续处理。
    const yaw=place.yaw*rad
    for(let j=1;j<=25;j++){
      const d=.37*j,x=place.x+d*Math.sin(yaw),z=place.z-d*Math.cos(yaw)
      const segment=w.path(x,z,false,.32)
      if(!segment||segment.p.type===1||segment.p.type<3&&inRoad(w,x,z))continue
      if(w.walkable(x,z,.39))return {...place,x,z}
    }
    return place
  }
  const [x,,z]=place.marker,a=place.yaw*rad,c=Math.cos(a),s=Math.sin(a)
  for(const [u,v] of [[-3.48,.18],[-3.39,.48],[-2.73,.37],[.98,.48]]){
    const X=x+c*u-s*v,Z=z+s*u+c*v
    if(w.walkable(X,Z,.42)&&!w.lake(X,Z)&&w.path(X,Z)?.p.type!==1)
      return {...place,x:X,z:Z,yaw:place.yaw+36}
  }
  return null
}

export function composeStop(f,place,span,tilt,offset){
  if(f.classic||f.projection==='ortho')return
  f.span=Math.min(37,span)
  if(span<95)return
  const high=place.pitch>14
  // A foreground building that requires a large lateral shift for its full
  // aerial silhouette has a shorter clear path back through the trees.
  const framed=high&&Math.abs(offset)>48
  f.visit.lens={span,tilt:-tilt*rad,offset:offset*rad,
    angle:high?5.6:16.4,field:high?82.5:26,
    shift:high?.49:.32,lead:framed?6.5:high?1.17:4.6}
  f.span=31
}

// The opening view and the long telephoto are two points on one continuous
// lens. Walking, dragging, and using the wheel hand control back immediately.
export function focusStop(f,dt,snap){
  const v=f.visit,lens=v?.lens
  if(!lens||f.projection==='ortho')return null
  if(v.closing&&!v.departure)v.departure={from:f.pitch,elapsed:0}
  const move=v.departure
  if(move&&!snap)move.elapsed+=Math.min(dt,.04)
  const progress=move?smooth(0,1.23,move.elapsed):0
  const a=(1-smooth(31,v.span,f.liveSpan))*(1-progress)
  if(!f.userOrbit&&!v.closing){
    f.orbitGoal=v.yaw+(1-a)*lens.offset
    f.pitchGoal=mix(lens.tilt,-lens.angle*rad,a)
  }
  if(move&&!f.userOrbit)f.pitchGoal=mix(move.from,-44*rad,progress)
  if(!f.userOrbit)f.lead=mix(f.lead,lens.lead,a)
  f.shiftGoal*=1-a
  return {field:mix(14,lens.field,a),shift:lens.shift*a}
}
// Keep the pair and the other visitors close to the same lawful arrival.
export function gardenParties(w,areas,byId){
  const {x,z}=pathStop(w,byId.willow)
  return [...areas,{key:'willow',at:[x,z],yaw:-.179,spread:32,walk:4,pair:[8.1,-1.6]}]
}


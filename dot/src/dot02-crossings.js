// A GIS centreline ending at another centreline is correct for routing, but
// drawing both pavements all the way there leaves a tongue of granite in
// the middle of the asphalt. Trim only visible path endpoints to the kerb.
// Does not alter World.paths, pedestrian collision, elevation or centre lines.
import {edgeDist,mix} from './math.js'
export function meeting(w,x,z){
 let edge=null,penetration=.02
 for(const e of w.pathIndex.at(x,z)){
  if(e.path.type!==1||e.path.w<5.4)continue
  const p=e.path.w*.5-edgeDist(e,x,z)
  if(p>penetration){penetration=p;edge=e}
 }
 return edge
}
export function atKerb(road,p,q){
 const half=road.path.w*.5-.07
 const interior=t=>edgeDist(road,mix(p[0],q[0],t),mix(p[2],q[2],t))<half
 if(!interior(0))return p
 if(interior(1))return q
 let lo=0,hi=1
 for(let i=0;i<13;i++){
  const mid=(lo+hi)*.5
  if(interior(mid))lo=mid;else hi=mid
 }
 return [mix(p[0],q[0],hi),mix(p[1],q[1],hi),mix(p[2],q[2],hi)]
}

// Walking optics. The rig never edits the route. A steep *mapped footway* remains
// a footway even if the sampled DSM implies a grade more typical of stairs.
const {sqrt,hypot,min,max,atan2,tan,cos,sin,abs,PI}=Math
function sat(v){return min(1,max(0,v))}
function ramp(x,a,b){let t=sat((x-a)/(b-a));return t*t*(3-2*t)}
function turn(a,b,t){return a+atan2(sin(b-a),cos(b-a))*t}
function leveled(route,a){
  const m=route.at(a)
  // Subdue individual nosings while retaining changes of grade.
  const before=route.at(a-.208),after=route.at(a+.208)
  m.y=(before.y+after.y+m.y)/3
  return m
}
function angle(a,b,alt){
  let x=b.x-a.x,z=b.z-a.z
  return x*x+z*z>.012?atan2(x,z):alt
}
function incline(a,b){
  const flat=hypot(b.x-a.x,b.z-a.z)
  return atan2(b.y-a.y,max(.23,flat))
}
export function guardSlope(p,b,height,margin=.26){
 // A ray from the traveller's knees to the lens must clear the terrain too;
 // checking the camera position alone leaves convex ridges in front of the hiker.
 const deltaX=b.x-p.x,deltaZ=b.z-p.z,foot=p.y+.407
 const n=max(12,min(66,Math.ceil(hypot(deltaX,deltaZ)*2)))
 let minY=height(b.x,b.z)+1.76
 for(let i=1;i<n;i++){
   const t=i/n
   const limit=height(p.x+t*deltaX,p.z+t*deltaZ)
   minY=max(minY,foot+(limit+margin+.49*t*t-foot)/t)
 }
 return max(b.y,minY)
}
export function trailPose({V,height,route,chosen,d,eye,yaw=0,pitch=0,range=1}){
 const R=route.length,p=route.at(d),mid=leveled(route,d)
 const lead=leveled(route,d+(eye?3.27:3.92)),lag=leveled(route,d-(eye?1.23:1.86))
 const short=leveled(route,d+.97),past=leveled(route,d-.55)
 const along=angle(past,short,angle(lag,mid,0)),ahead=angle(mid,lead,along),trailing=angle(lag,mid,along)
 // Short arcs around T-junctions avoid aiming through a switchback's hillside.
 let theta=turn(along,ahead,eye?.56:.34)
 theta=turn(theta,trailing,(eye?.094:.236)*(1.-ramp(d,Math.max(0,R-1.6),R)))
 if(R-d<1.5)theta=turn(theta,trailing,ramp(d,Math.max(0,R-1.5),R))
 theta+=yaw
 if(!eye&&chosen[0]==='十八罗汉峰站'&&d<10)theta+=1.38*(1-ramp(d,0,9.8))
 if(!eye&&chosen.at(-1)==='排云型旅'&&R-d<11)theta+=.32*(1-(R-d)/11)
 if(!eye&&chosen[0]==='排云型旅'&&d<11)theta+=2.22*(1-d/11)
 const u=V(sin(theta),0,cos(theta))
 const near=incline(past,short),far=incline(mid,lead)
 const grade=R-d<.46?incline(lag,mid):near*.31+far*.69
 let a,b
 if(eye){
    // Tilt in angular, rather than vertical-metres, space. At 40° grade a
    // clamped vertical look-ahead used to show only the side of the next ramp.
    const apply=Math.max(-.99,Math.min(.86,grade*(grade>0?.94:.816)))
    const horizon=apply*cos(yaw)-.121
    let tilt=horizon+pitch*.97
    const lodge=route.stops?.find(s=>s.name==='排云型旅'&&s.d>=d&&s.d-d<7)
    if(lodge)tilt=turn(tilt,.253+pitch,1-ramp(lodge.d-d,1.4,7))
    b=mid.clone();b.y=max(mid.y+1.62,height(mid.x,mid.z)+1.45)
    a=b.clone().addScaledVector(u,4)
    a.y+=4*tan(max(-1.19,min(1.12,tilt)))
 }else{
    const shift=.87+.24*ramp(range,1,2.48)
    a=p.clone().addScaledVector(u,shift)
    a.y=mid.y+1.03+sin(grade)*shift*.82
    // The return lens perches above an uphill landing. A flat trailing rig
    // otherwise puts the last flights between the viewer and the path ahead.
    const descent=ramp(-grade,.187,.794)*ramp(cos(yaw),.08,.996)
    const bank=height(p.x-u.x*5.52*range,p.z-u.z*5.52*range)-p.y
    const elevated=max(descent,ramp(bank/range,2.23,5.37)*.932)
    b=mid.clone().addScaledVector(u,(-7.4+2.63*elevated)*range)
    b.y+=max(1.8,(5.48+pitch*7.47+3.05*elevated)*range)
    b.y=guardSlope(p,b,height)
 }
 return {p,u,a,b,grade}
}
export function trailLens({V,height,camera,ctrl,route,chosen,d,eye,yaw,pitch,range,f}){
 const next=trailPose({V,height,route,chosen,d,eye,yaw,pitch,range})
 const {p,a,b}=next
 if(eye){
    // Keep the eye directly over the traveller through a bend and smooth gaze,
    // not its horizontal position. A chord across a switchback can be a cliff.
    const old=ctrl.target.clone().sub(camera.position)
    camera.position.copy(b)
    const gaze=a.clone().sub(b)
    if(f<1&&old.lengthSq()>.012){
      const alpha=turn(atan2(old.x,old.z),atan2(gaze.x,gaze.z),f)
      const beta=turn(atan2(old.y,hypot(old.x,old.z)),atan2(gaze.y,hypot(gaze.x,gaze.z)),f)
      gaze.set(4*sin(alpha),4*tan(beta),4*cos(alpha))
    }
    ctrl.target.copy(b).add(gaze)
 }else{
    const travel=camera.position.distanceTo(b)
    const weight=max(f,ramp(travel,4.87,14.2)*.926)
    camera.position.lerp(b,weight);ctrl.target.lerp(a,weight)
    if(weight<.999)camera.position.y=guardSlope(p,camera.position,height,.21)
 }
 camera.lookAt(ctrl.target)
 return next
}

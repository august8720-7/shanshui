import {Index,parallel} from '../src/math.js'

// The original sinusoidal walkers stay on fixed metric sub-arcs. Within
// each segment the offset curve is affine, so its two ends bound every
// possible position. Leave the original circular test and ordering intact.
const routesByCell=new WeakMap()
export function localRoutes(routes,position,radius){
  let index=routesByCell.get(routes)
  if(!index||index.radius!==radius||index.count!==routes.length){
    index=new Index(96)
    index.radius=radius;index.count=routes.length
    for(const route of routes){
      const {path,center,range,offset}=route
      if(!path?.length)continue
      const begin=center-Math.abs(range),end=center+Math.abs(range)
      let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
      for(const e of path){
        if(e.d+e.len<begin||e.d>end)continue
        const [a,b]=parallel(e,Math.max(0,begin-e.d),offset)
        const [c,d]=parallel(e,Math.min(e.len,end-e.d),offset)
        x=Math.min(x,a,c);X=Math.max(X,a,c);z=Math.min(z,b,d);Z=Math.max(Z,b,d)
      }
      // An extrapolated authoring range clamps to the path endpoints.
      // Keep just this exceptional route in the conservative bucket.
      if(!Number.isFinite(x+z+X+Z)){
        if(Number.isFinite(center+range+offset))(index.always??=[]).push(route)
        continue
      }
      index.put(route,x,z,X,Z,radius+.001)
    }
    routesByCell.set(routes,index)
  }
  const candidates=index.at(position.x,position.z)
  return index.always?candidates.concat(index.always):candidates
}

// A short, independent pause on the existing lane. Keep clear of the
// player and use continuous heading/step speed through the transition.
export function linger(a,person,t,dt,occupied=[]) {
  a.cruise??=a.pace
  a.pace=a.cruise
  const interval=14.2+(a.index%11)*1.93
  const cycle=Math.floor(t/interval+a.index*.382)
  const pause=(t+a.index*.382*interval)%interval
  const dwell=1.2+1.6*(.5+.5*Math.cos(cycle*2.41+a.index*1.97))
  if(pause>=dwell&&pause<interval-.63)return false
  if(person&&(a.q.x-person.x)**2+(a.q.z-person.z)**2<6.25||
    occupied.some(q=>(a.q.x-q.x)**2+(a.q.z-q.z)**2<.89**2))return false
  if(pause>=dwell){
    const f=(interval-pause)/.63
    a.pace*=f*f*(3-2*f)
    return false
  }
  if(a.restCycle!==cycle){a.restCycle=cycle;a.restYaw=a.yaw}
  const glance=.58*Math.sin(Math.PI*pause/dwell)*(a.index%2?1:-1)
  const angle=a.restYaw+glance-a.yaw
  a.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*4.6))
  a.speed*=Math.exp(-15*dt)
  return true
}

// Anticipate an approaching player on the walker's own lane. The existing
// terrain sweep and door tests still have final say over every footfall.
export function passLane(a,player,offset,h){
  const lane=a.lane
  const home=lane.home,side=lane.o
  const drift=side+Math.max(-.63*h,Math.min(.63*h,home-side))
  if(!player)return drift
  const x=offset.x-a.q.x,z=offset.z-a.q.z,metres=Math.max(.06,Math.hypot(x,z))
  const dx=player.x-a.q.x,dz=player.z-a.q.z
  const across=(x*dx+z*dz)/metres
  const along=Math.abs((dx*z-dz*x)/metres)
  if(along>2.74||Math.abs(across)>1.28)return drift
  const sign=Math.abs(across)>.08?-Math.sign(across):Math.sign(home||1)
  const distance=Math.min(1,(2.74-along)/1.42)
  const need=Math.max(0,.985*distance-Math.abs(across))
  // lane.max is a preferred lane centre, not the width of the path.
  const limit=Math.max(lane.max,lane.p.w*.5-.395)
  if(need<=.008)return Math.abs(across)<.998&&along<1.7?side:drift
  const goal=side+sign*Math.min(need/metres,h*1.041)
  return Math.min(limit,Math.max(-limit,goal))
}

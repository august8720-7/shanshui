// 【推断】背景游船只在原航段旁通过水域与净空检测的范围内掉头。
// No player routes, waypoints, moorings or shore contacts are added here.
const {sin,cos,PI,hypot,min,max,ceil}=Math
const clearance=p=>p.big?10.7:4.6
const turn=p=>min(p.big?7.6:3.4,p.ampl*.81)

// Reserve the swept hulls, not their positions at a favoured time. Every
// stadium point is at most "width" metres from its centre segment. Samples
// are <= 0.8 m apart; distance to a segment is 1-Lipschitz. A spare 0.41 m
// therefore covers the gaps for inter-boat separation, even if one yields.
function reserve(p,earlier,width){
  const gap=clearance(p)+width+.41
  const n=ceil(2*p.ampl/.8)
  let begin=null,occupied=null
  for(let i=0;i<=n;i++){
    const d=p.ampl*(2*i/n-1)
    const x=p.x+p.dx*d,z=p.z+p.dz*d
    let free=true
    for(const q of earlier){
      const {low,high,reach}=q.span
      const t=max(low,min(high,q.dx*(x-q.x)+q.dz*(z-q.z)))
      if((x-q.x-t*q.dx)**2+(z-q.z-t*q.dz)**2<(gap+reach)**2){free=false;break}
    }
    if(!free){begin=null;continue}
    begin??=d
    if(!occupied||d-begin>occupied.high-occupied.low){
      occupied={low:begin,high:d,width,reach:clearance(p)+width}
    }
  }
  return occupied
}
export function separate(ships){
  const booked=[]
  for(const p of ships){
    const reach=p.ampl+clearance(p)+turn(p)+1
    const earlier=booked.filter(q=>hypot(q.x-p.x,q.z-p.z)<reach+q.ampl+q.span.reach)
    for(const factor of [1,.63,.38,0]){
      const width=turn(p)*factor
      const span=earlier.length?reserve(p,earlier,width):
        {low:-p.ampl,high:p.ampl,width,reach:clearance(p)+width}
      if(!span||span.high-span.low<min(p.ampl*.7,p.big?15:6))continue
      p.span=span
      booked.push(p)
      break
    }
  }
}

// Two tangent runs joined by half-circles. The bow follows the derivative,
// including the entire turn. 's' and the arc length are both in metres.
function lane(p,c,s,out){
  const {radius:r,half,run}=c
  const back=s>=half
  if(back)s-=half
  const angle=max(0,(s-run)/r)
  const sign=back?-1:1
  const forward=c.center+sign*(min(run,s)-run*.5+r*sin(angle))
  const side=-sign*r*cos(angle)
  out.x=p.x+p.dx*forward-p.dz*side
  out.z=p.z+p.dz*forward+p.dx*side
  out.heading=p.dir+angle+(back?PI:0)
  return out
}

export function channel(w,p){
  const margin=clearance(p)
  const {low,high,width:limit}=p.span||{low:-p.ampl,high:p.ampl,width:turn(p)}
  const center=(low+high)*.5,ampl=(high-low)*.5
  const q={}
  for(const width of [1,.63,.38]){
    const radius=width*min(limit,ampl*.81)
    if(radius<(p.big?2.46:1.06))continue
    const run=2*(ampl-radius),half=run+PI*radius
    const c={radius,run,half,margin,center}
    const n=ceil(2*half/.8)
    let open=true
    for(let i=0;i<n;i++){
      lane(p,c,2*half*i/n,q)
      if(!w.navigable(q.x,q.z,margin+.41)){open=false;break}
    }
    if(open)return c
  }
  // Too narrow for a turning basin. Work within the measured line, and
  // let a sculler check the boat at the end before changing direction.
  let a=high,b=low,start=b
  const n=ceil(2*ampl/.68)
  let found=false
  for(let i=0;i<=n;i++){
    const d=low+(high-low)*i/n
    if(!w.navigable(p.x+p.dx*d,p.z+p.dz*d,margin)){
      start=null;continue
    }
    if(start===null)start=d
    if(!found||d-start>b-a){a=start;b=d;found=true}
  }
  return {margin,radius:0,active:found,center:(a+b)*.5,length:found?(b-a)*.5:0}
}

export function sample(p,c,t,out={}){
  const {phase,omega,ampl,big}=p
  // Integrated, bounded speed variation. The stroke, displacement and
  // the height of the wake use the same clock without accumulating dt.
  const slow=.028+.0043*phase,quick=.136+.0081*phase
  const u=slow*t+phase*1.71,v=quick*t+phase*.63
  const stroke=(big?1.26:1.57+.037*phase)*t+phase+.69*sin(v)
  const time=t-.35*cos(u)/slow+.14*sin(v)/quick
  const pace=1+.35*sin(u)+.14*cos(v)
  out.stroke=stroke
  if(c.radius){
    const speed=ampl*omega*(big?.8:.74)
    const distance=time*speed+(phase/(2*PI))*c.half*2
    const s=distance-2*c.half*Math.floor(distance/(2*c.half))
    lane(p,c,s,out)
    out.speed=pace*speed
  }else{
    const q=time*omega+phase
    const d=c.center+c.length*sin(q)
    out.x=p.x+p.dx*d;out.z=p.z+p.dz*d
    const u=max(0,min(1,.5-cos(q)*1.46))
    out.heading=p.dir+PI*(u*u*(3-2*u))
    out.speed=Math.abs(c.length*omega*pace*cos(q))
  }
  out.pull=min(1.07,.17+out.speed)
  return out
}

export function row(w,p,t){
  p.course??=channel(w,p)
  const next=sample(p,p.course,t,p.motion??={})
  next.speed*=1-(p.yield||0)
  return next
}

// The player must remain outside the existing exclusion distance. Make the
// sculler yield early to avoid a disappearing boat during a normal approach.
export function giveWay(p,t,ride){
  if(p.previous===undefined||Math.abs(t-p.previous)>1.2||t<p.previous){
    p.lag=0;p.previous=t
  }
  const dt=t-p.previous
  p.previous=t
  if(ride&&p.motion&&dt>0){
    const dx=ride.x-p.motion.x,dz=ride.z-p.motion.z
    const d=hypot(dx,dz)
    const approach=dx*sin(p.motion.heading)-dz*cos(p.motion.heading)
    if(approach>0){
      const limit=p.big?12.5:6.2
      const slowdown=max(0,min(1,(limit+8-d)/6))
      p.lag+=dt*slowdown
      p.yield=slowdown
      return t-p.lag
    }
  }
  p.yield=0
  return t-p.lag
}

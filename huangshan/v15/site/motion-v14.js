const travelBand=.009
// A visual rail over the *same* measured route distance. route.at stays on
// the visible, piecewise constant treads and is still authoritative for maps,
// altitude labels, timings and route endpoints. Never add a graph edge here.
const {abs,min,max,hypot,sin,cos,exp,atan2,PI}=Math
export const limit=(x,a=0,b=1)=>max(a,min(b,x))
export const ease=x=>{x=limit(x);return x*x*x*(10+x*(6*x-15))}
const blend=(a,b,t)=>a+(b-a)*t
const secant=(p,q)=>(q.y-p.y)/(q.d-p.d||1)
const index=(pts,d)=>{
 let lo=0,hi=pts.length-1
 while(lo+1<hi){
  let m=(hi+lo)>>>1
  if(pts[m].d>d)hi=m
  else lo=m
 }
 return lo
}
const profiles=new WeakMap()

// Convert reverse and forward legs into a single unquantised elevation
// profile, merging shared junctions. Stored lazily: most candidates a user
// previews in the route picker are never entered.
function profile(route){
 let pts=profiles.get(route)
 if(pts)return pts
 pts=[]
 for(let i=0;i<route.legs.length;i++){
   const l=route.legs[i],r=route._roads[i],rev=r.e.a!==l.a
   for(let j=i?1:0;j<r.pts.length;j++){
     const p=r.pts[rev?r.pts.length-1-j:j]
     pts.push({d:l.d+(rev?r.length-p.d:p.d),y:p.y})
   }
 }
 profiles.set(route,pts)
 return pts
}

// Exact convolution of the polyline with a compact biweight kernel, not
// an n-frame average. Each corner adds its change of grade multiplied by
// the integral of a unit hinge. This keeps a constant slope exactly and
// does not feed 15 cm stair jumps back into the follow or eye camera.
// Endpoint reflections preserve the exact elevations of the first/last node.
function railY(pts,d,h,i=index(pts,d)){
 const last=pts.length-1,p=pts[i],q=pts[i+1],end=pts[last].d
 let y=p.y+secant(p,q)*(d-p.d)
 if(!(h>0)||last===1)return y
 h=min(h,end*.5)
 const kernel=u=>{
   u=abs(u)/h
   if(u>=1)return 0
   const v=1-u,v2=v*v
   return h*v2*v2*(5+u*(4+u))*.03125
 }
 for(let j=max(1,index(pts,d-h));j<last&&pts[j].d<d+h;j++){
   const p=pts[j]
   if(p.d<=d-h)continue
   const gap=kernel(d-p.d)-(d<h?kernel(d+p.d):0)-(end-d<h?kernel(2*end-d-p.d):0)
   y+=(secant(p,pts[j+1])-secant(pts[j-1],p))*gap
 }
 return y
}
export function glidePoint(route,d,halfSpan=.68){
 d=limit(d,0,route.length)
 const p=route.at(d)
 p.y=railY(profile(route),d,halfSpan)
 return p
}
export function address(route,d){
 d=limit(d,0,route.length)
 const i=index(route.stops,d),l=route.legs[i],r=route._roads[i],rev=l.a!==r.e.a
 return {r,d:limit(rev?r.length-(d-l.d):d-l.d,0,r.length),dir:rev?-1:1}
}
export function roadFrame(r,d){
 d=limit(d,0,r.length)
 const pts=r.pts,i=index(pts,d),p=pts[i],q=pts[i+1],f=(d-p.d)/(q.d-p.d)
 return {r,d,i,x:blend(p.x,q.x,f),z:blend(p.z,q.z,f),nx:blend(p.nx,q.nx,f),nz:blend(p.nz,q.nz,f),
   taper:blend(p.taper??1,q.taper??1,f),y:railY(pts,d,.38,i)}
}

// Enclose the actual tread surface from above over a short shoe clearance
// band. At an upward riser the toe starts to lift *before* the edge; a heel
// coming down clears the same edge before it settles. Only the ankle solver
// samples this function. The camera and the pelvis never read raw stairs.
function contactY(r,d,at,pad=.246){
 d=limit(d,0,r.length)
 const pts=r.pts,i=at??index(pts,d),p=pts[i],q=pts[i+1],n=p.steps||1
 const m=(q.d-p.d)/n,k=min(n-1,Math.floor((d-p.d)/m))
 const step=(q.y-p.y)/n,x=d-p.d-k*m
 const y=p.steps?p.y+(k+.5)*step:p.y+x*step/m
 const span=min(pad,.49*m)
 if(x<span){
   const a=pts[i-1]
   const left=k?y-step:a?.steps?p.y+(a.y-p.y)/(2*a.steps):p.y
   if(left>y)return y+(left-y)*ease(1-x/span)
 }
 if(m-x<span){
   const b=pts[i+2]
   const right=k<n-1?y+step:q.steps&&b?q.y+(b.y-q.y)/(2*q.steps):q.y
   if(right>y)return y+(right-y)*ease(1-(m-x)/span)
 }
 return y
}
// Estimate the horizontal distance per metre of path (which includes
// height). The solver's z is in the avatar's *horizontal* local frame.
export function terrain(track,d,face,scale,base){
 const full=!!track.legs
 const at=full?x=>track.glide(x,.79):x=>roadFrame(track,x)
 const a=max(0,d-.60),b=min(track.length,d+.60),p=at(a),q=at(b)
 const run=hypot(q.x-p.x,q.z-p.z)
 const grade=face*(q.y-p.y)/max(run,.15),ratio=limit(run/(b-a||1),.60,1.12)
 const home=full?address(track,d):{r:track,d,dir:1}
 const surface=z=>{
   const v=face*scale*z/ratio
   const u=home.d+v*home.dir
   const s=full&&(u<0||u>home.r.length)?address(track,d+v):null
   return ((s?contactY(s.r,s.d):contactY(home.r,u))-base)/scale
 }
 surface.spineOffset=(railY(full?profile(track):track.pts,d,.92)-base)/scale
 surface.grade=limit(grade,-1.18,1.18)
 surface.ratio=ratio
 surface.step=limit(.489/Math.sqrt(1+(surface.grade/.418)**2),.19,.489)
 surface.sole=(actor,foot,phase,v,pitch)=>soleTarget(home,scale,base,actor,foot,phase,v,pitch,surface.quick||0)
 return surface
}
const ang=(a,b)=>atan2(sin(b-a),cos(b-a))

// Stateful but frame-rate independent presentation. Timeline progress and
// closure policy are entirely owned by routing.js; visitors cannot hold an
// input, change an ETA, cause an auto-advance or move a selected route.
export function locomotion(person,guests,closed){
 let route=null,dist=0,phase=0,stride=0,face=1,goal=0,run=false,frameDt=1/60
 let ground,relative=null,tPrev=null,prepared=false,sampleTime=0,simTime=0
 const empty=()=>({x:0,z:0,yielding:false,holding:false,face:1})
 let steering=empty()
 function place(dt,speed,seek){
   const a=address(route,dist),center=route.glide(dist,.38)
   relative=guests.prepare(a,sampleTime,dt,speed,closed(),seek)
   const {x,z,yielding,holding}=relative
   steering={x,z,yielding,holding,face}
   person.position.set(center.x+x,center.y,center.z+z)
   const b=route.glide(dist+1.17),p=route.glide(dist-1.17)
   if(hypot(b.x-p.x,b.z-p.z)>.001)goal=atan2(face*(b.x-p.x),face*(b.z-p.z))
   if(seek)person.rotation.y=goal
   ground=terrain(route,dist,face,1,center.y)
   ground.quick=.276*ease((speed-1.1)/2.15)
 }
 function move(r,d=0,opts={}){
   if(!r){
     route=null;dist=phase=stride=0;run=prepared=false;relative=null;steering=empty()
     guests.reset();person.visible=false
     return
   }
   const dt=limit(opts.dt??frameDt,0,.15),prev=route
   const delta=d-dist,travel=abs(delta)
   // A large distance alone does not mean "seek": at 64x an ordinary
   // rendered frame can cross several metres, especially on a slow device.
   const seek=prev!==r||opts.seek===true||travel>max(1.9,38*dt+.035)
   if(prev!==r)person.visible=true
   route=r;dist=limit(d,0,r.length)
   if(seek){phase=stride=0;run=false;face=opts.direction<0?-1:1}
   else if(travel>.00001){face=Math.sign(delta);run=true}
   const speed=seek?0:min(38,travel/max(1e-3,dt))
   sampleTime=simTime+dt;prepared=true
   place(dt,speed,seek)
   if(!seek&&travel>.00001){
     const step=PI*travel*ground.ratio/ground.step
     // Slow play is distance-phased. High-speed previews are deliberately
     // cadence-limited, instead of strobing many full strides between frames.
     phase=(phase+min(step,dt*9.37,1.0))%(PI*2)
   }
 }
 function pose(t){
   const dt=frameDt=limit(tPrev==null?1/60:t-tPrev,0,.15)
   tPrev=t
   // Advance ambient walkers on the same capped simulation clock as
   // travel. Returning from a hidden tab must not jump an NPC through us.
   if(!prepared)sampleTime=simTime+dt
   simTime=sampleTime
   if(!route)return
   if(!prepared)place(dt,0,false)
   const yaw=person.rotation.y,turn=ang(yaw,goal)
   person.rotation.y=yaw+limit(turn*(1-exp(-dt*16)),-7.8*dt,7.8*dt)
   const moving=run?limit(1-abs(turn)/PI,.18,1):0
   stride+=(moving-stride)*(1-exp(-dt*(run?14:9)))
   if(stride<1e-4)stride=0
   run=prepared=false
   if(person.visible)person.userData.pose(phase,stride,ground,{
     time:simTime,look:relative.glance*face,nod:relative.nod,passing:relative.pressure
   })
 }
 return {move,pose,steering:()=>steering,time:()=>sampleTime}
}


// The two boot rings are measured in the same local coordinates as the
// hiker lathe. Include the outer welt: it projects a few mm past the tread.
const soles=[[0,-.086,.020]]
for(const [x,y,z,r] of [[.074,-.085,.032,.144],[.079,-.063,.033,.148]]){
 for(let i=0;i<12;i++)soles.push([x*cos(PI*i/6),y,z+r*sin(PI*i/6)])
}
// Invert each existing deck strip in plan to find the exact tread beneath a
// sole vertex. Interpolated side normals rotate on a hairpin; z alone cannot
// tell whether the left and right boots are on the same step.
function deckContact(r,i,x,z,pad){
 const pts=r.pts,p=pts[i],q=pts[i+1]
 if(!p||!q||p.port||q.port||p.taper<.99||q.taper<.99)return -Infinity
 const dx=q.x-p.x,dz=q.z-p.z,px=x-p.x,pz=z-p.z
 const nx=q.nx-p.nx,nz=q.nz-p.nz
 const A=dz*nx-dx*nz,B=px*nz-pz*nx+dz*p.nx-dx*p.nz,C=px*p.nz-pz*p.nx
 const det=B*B-4*A*C
 if(det<0||abs(B)<1e-9)return -Infinity
 const f=abs(A)<1e-7?-C/B:2*C/(-B-Math.sign(B)*Math.sqrt(det))
 if(f<-.000001||f>1.000001)return -Infinity
 const ux=p.nx+nx*f,uz=p.nz+nz*f
 const side=((px-dx*f)*ux+(pz-dz*f)*uz)/(ux*ux+uz*uz||1)
 if(abs(side)>r.width*.5)return -Infinity
 return contactY(r,p.d+f*(q.d-p.d),i,pad)
}
function soleTarget(home,scale,base,actor,foot,phase,v,pitch,quick){
 const pad=travelBand+.213*max(ease(foot.fold/.16),quick)
 const {r,d}=home,i=index(r.pts,d),{s,z}=foot
 const a=actor.rotation.y,b=a-.035*sin(phase)*v,cx=cos(b),sz=sin(b)
 const sway=.011*cos(phase)*v
 const x0=actor.position.x+scale*(cx*.093*s+sz*z+cos(a)*sway)
 const z0=actor.position.z+scale*(-sz*.093*s+cx*z-sin(a)*sway)
 const c=cos(pitch),sn=sin(pitch)
 let support=-Infinity
 for(let j=0;j<soles.length;j++){
    const vertex=soles[j],u=vertex[0],y=vertex[1],w=vertex[2]
    const along=w*c+y*sn
    const x=x0+scale*(cx*u+sz*along),zz=z0+scale*(-sz*u+cx*along)
    let h=deckContact(r,i,x,zz,pad)
    if(h===-Infinity)h=max(deckContact(r,i-1,x,zz,pad),deckContact(r,i+1,x,zz,pad))
    if(Number.isFinite(h))support=max(support,(h-base)/scale-y*c+w*sn)
 }
 return support-.086*c
}

// Two-link sagittal IK in the hiker's +Z frame. The travel rail is smooth;
// ankles, heel and forefoot use the deck's short riser-clearance envelope.
const {PI,sin,cos,abs,sqrt,min,max,acos,atan2,floor,hypot}=Math
const clamp=(n,a,b)=>max(a,min(b,n))
const shin=.389,thigh=.392,sole=.086,reach=shin+thigh-.0015
const softMin=(a,b,r)=>min(a,b)-r*.25*max(0,1-abs(a-b)/r)**2
const period=2*PI

// A planted foot travels backwards at exactly the speed of the root on a
// constant grade at normal playback. During the swing it returns on a cubic
// with the same endpoint velocities, avoiding the skating of a sine wave.
function stepPoint(phase,s,v,length){
 let f=phase/period+(s<0?.25:-.25)
 f-=floor(f)
 const u=max(0,2*f-1),fold=sin(PI*u)**2*v
 const t=(1-4*f+4*u*u*(3-2*u))*v
 return {s,t,fold,z:.5*length*t}
}
export function footCycle(phase,blend,ground=()=>0,actor=null){
 const v=clamp(blend,0,1),weight=cos(phase),stride=sin(phase)
 const grade=ground.grade??clamp((ground(.32)-ground(-.32))/.64,-1.18,1.18)
 const steep=abs(grade),length=ground.step??clamp(.489/hypot(1,grade/.418),.19,.489)
 const legs=[]
 // Low-frequency body effort, not a sequence of raw stair heights. A soft
 // reach limit leaves the shin just short of locking on steep descents.
 const posture=.858-.011*steep-(.025+.022*stride*stride+.084*steep)*v
 let pelvis=posture
 for(const s of [-1,1]){
   const a=stepPoint(phase,s,v,length)
   const {z,fold}=a
   const pitch=clamp(-.81*Math.atan(grade),-.538,.538)+.107*fold
   const c=cos(pitch),sn=sin(pitch),pivot=z-sole*sn
   const fitted=actor&&ground.sole?ground.sole(actor,a,phase,v,pitch):-Infinity
   const contact=Number.isFinite(fitted)?fitted:max(ground(pivot-.112*c)-.112*sn,ground(pivot),ground(pivot+.176*c)+.176*sn)
   const lift=(.101+.077*min(1,steep*1.9))*fold
   const y=contact+sole*c+lift+.002
   pelvis=softMin(pelvis,y+sqrt(max(.1,reach*reach-z*z)),.041)
   legs.push({...a,y,pitch,contact})
 }
 // Transfer weight upward on a high step rather than folding the front
 // knee into the chest. Do not over-extend the loaded leg on the low side.
 let upper=1.15,lower=.462
 for(const {z,y,contact,pitch} of legs){
   upper=min(upper,y+sqrt(max(.1,reach*reach-z*z)))
   lower=max(lower,contact+sole*cos(pitch)+.002+sqrt(max(0,.209**2-z*z)))
 }
 pelvis=min(upper,-softMin(-pelvis,-lower,.028))
 for(const foot of legs){
   // A raised tread is itself a lift. On an exceptionally steep DEM
   // seam don't add the entire flat-ground swing arc above a high step.
   const {z,pitch}=foot
   const limit=pelvis-sqrt(max(0,.258**2-z*z))
   const floor=foot.contact+sole*cos(pitch)+.002
   const y=foot.y=max(floor,softMin(foot.y,limit,.03)),dy=pelvis-y
   const knee=acos(clamp((dy*dy+z*z-thigh*thigh-shin*shin)/(2*thigh*shin),-.9996,.99998))
   const hip=atan2(-z,dy)-atan2(shin*sin(knee),thigh+shin*cos(knee))
   foot.hip=hip;foot.knee=knee;foot.ankle=pitch-hip-knee
 }
 // A little spine extension takes up a knee bend without locking the
 // ankle or snapping the eye line. The top of the trouser geometry remains
 // behind the storm jacket hem even at full extension.
 const target=posture-pelvis+(ground.spineOffset||0)
 const spine=softMin(.061,-softMin(.041,-target,.021),.026)
 return {pelvis,legs,stride,weight,v,grade,spine}
}

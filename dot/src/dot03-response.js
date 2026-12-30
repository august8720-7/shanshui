// A human pace is a property of the traveller, not the observer's lens.
// The command is immediate; speed ramps continuously. At key-up the feet
// never keep drifting under input menus. Closed-form integration prevents
// 30/60/120 Hz clients from walking different distances on level ground.
export const walkRate=1.66,jogRate=3.65
export class FootResponse{
 constructor(){this.reset()}
 reset(){this.v=0;this.x=0;this.z=0}
 drive(side,forward,speed,dt){
  const n=Math.hypot(side,forward)
  if(n<.00001||speed<=0){this.reset();return 0}
  if(!(dt>0))return this.v
  const dx=side/n,dz=forward/n
  const turn=dx*this.x+dz*this.z
  if(turn<-.26)this.v*=.42
  this.x=dx;this.z=dz
  const tau=this.v>speed?.048:speed>walkRate+.1?.116:.061
  const k=-Math.expm1(-dt/tau)
  const mean=speed+(this.v-speed)*k*tau/dt
  this.v+=(speed-this.v)*k
  return mean
 }
}

// One delayed frame, initial shader compilation or opening a sheet must not
// permanently reduce desktop quality. Cap resolution during real pressure;
// leave High and Eco choices untouched. Motion impulses share a 220ms tail
// so a few short taps don't repeatedly reallocate all render targets.
export class FramePacer{
 constructor(){
  this.reset()
 }
 reset(){
  this.last=-Infinity;this.active=false;this.hold=-Infinity
  this.mode='';this.over=0;this.under=0;this.minimum=0
  this.drops=0;this.recovers=0;this.since=-Infinity;this.limited=false
 }
 observe(now,motion,R,studio=false){
  const mode=R.quality+(R.soft?':soft':':native')+(studio?':studio':'')
  if(mode!==this.mode){this.reset();this.mode=mode;R.throttle=false}
  const delay=now-this.last
  const valid=motion&&this.active&&delay>5&&delay<235
  this.last=now;this.active=motion
  if(studio||R.quality==='high'){this.limited=false;return false}
  if(motion)this.hold=now+218
  if(R.quality==='auto'&&!R.soft){
   if(valid){
    if(!R.throttle){
     this.over=Math.max(0,this.over+(delay>46?1:delay<36?-1.25:-.3))
     if(this.over>=22){
      R.throttle=true;this.drops++;this.over=0;this.under=0
      // Back off if restoring the full-resolution frame quickly overloads.
      this.minimum=now+Math.min(22800,this.since+13500>=now?10900:5100)
     }
    }else{
     this.under=Math.max(0,this.under+(delay<27?1:delay>38?-4:-.375))
     if(this.under>=136&&now>=this.minimum){
      this.under=0;this.over=0;this.since=now;this.recovers++
      R.throttle=false
     }
    }
   }else if(!motion||delay>=235){
    this.over=0;this.under=0
   }
  }
  this.limited=(R.soft||R.quality==='eco'||R.throttle)&&now<this.hold
  return this.limited
 }
}

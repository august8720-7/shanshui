// Camera-space sweep for the chase rig. Distances use scene metres.
// Never compromise a hard collision to ease a camera cut: retract first,
// recover slowly. Ground level and physical proxy contacts stay authoritative.
import {clamp,sin,cos,turn,smooth,ease,hypot} from './math.js'
import {southGate} from './dot02-walk.js'
export const gateYaw=.143
export class ShoulderRig{
 constructor(){this.reset()}
 reset(){this.arm=0;this.ready=false;this.justBlocked=false}
 solve(world,p,level,yaw,pitch,dt,boat=false,aspect=1.6,cap=Infinity){
  const dx=p.x-southGate.x,dz=p.z-southGate.z
  const gate=boat?0:(1-smooth(.36,2.75,hypot(dx,dz)))*(1-smooth(.36,1.25,Math.abs(turn(yaw,gateYaw))))
  const length=boat?9.7:4.08+2.04*gate
  // Centre the lintel while the player is at the entrance, not the pavement.
  const pivot=boat?2.24:level+1.23
  const tilt=boat?clamp(pitch-.11,-1.31,.29):clamp(pitch,-1.14,.155)
  const shoulder=boat?0:(.314+.166*gate)*clamp(aspect/.95,.36,1)
  const sx=-sin(yaw)*cos(tilt)+cos(yaw)*shoulder/length
  const sz=cos(yaw)*cos(tilt)+sin(yaw)*shoulder/length
  const sy=-sin(tilt)
  // Test a rounded near-plane guard. Bracket and refine the first hit so
  // creeping past a corner does not send the boom down a staircase.
  const mask=!boat&&world.passage?.near?.(p.x,p.z,length+.59)?world.passage:null
  const guard=mask?.firstScreen?.(p.x,pivot,p.z,sx,sy,sz,length)??Infinity
  const step=mask?.061:.152
  const blocked=t=>{
   const x=p.x+sx*t,z=p.z+sz*t,y=pivot+sy*t
   if(t>=guard||mask&&mask.screen(x,y,z))return true
   const building=world.building(x,z)
   if(building&&(!Number.isFinite(building.y+building.h)||building.y+building.h+1.72>y))return true
   if(world.ground(x,z)>y-.28)return true
   if(!boat&&world.floor(x,z)>y-.177)return true
   const hit=world.collision(x,z,boat,.195)
   return !!hit
  }
  let clearance=0
  for(let t=step;t<=length+step;t+=step){
   const r=Math.min(t,length)
   if(blocked(r)){
    let lo=clearance,hi=r
    for(let k=0;k<5;k++){
     const q=(lo+hi)*.5
     if(blocked(q))hi=q
     else lo=q
    }
    clearance=lo
    break
   }
   clearance=r
   if(r===length)break
  }
  const open=clearance>=length-.015
  let goal=Math.min(cap,Math.max(0,clearance-(open?0:.045)))
  // Retraction changes eye height in the last 1.29 metres. Also guard that
  // small vertical arc rather than letting it climb into a low lintel.
  function raisedBlock(t){
   return mask&&t>0&&t<1.29&&mask.screen(p.x+sx*t,pivot+sy*t+.479*(1-smooth(.03,1.29,t)),p.z+sz*t)
  }
  if(raisedBlock(goal))for(;goal>0&&raisedBlock(goal);goal=Math.max(0,goal-.031)){}
  if(!this.ready||!dt||goal<this.arm)this.arm=goal
  else this.arm=ease(this.arm,goal,5.92,dt)
  this.arm=Math.min(this.arm,goal)
  // The eased arm may not coincide with a scout sample. Revalidate the
  // exact eye point after interpolation, including the shortened arc.
  while(this.arm>0&&(raisedBlock(this.arm)||blocked(this.arm)))this.arm=Math.max(0,this.arm-.031)
  this.ready=true
  this.justBlocked=!open
  const t=this.arm
  const visible=t>(boat?.91:1.14)
  const lift=boat?0:.479*(1-smooth(.03,1.29,t))
  const close=smooth(1.03,1.84,t)*(1-smooth(1.88,4.04,t))
  const eyePitch=boat?pitch-.118:pitch+.004+.183*gate-.146*close
  return {x:p.x+sx*t,z:p.z+sz*t,y:pivot+sy*t+lift,pitch:eyePitch,
   visible,gate,clearance,arm:t,blocked:!open,extraFov:gate*10.72+(boat?0:close*9.8)}
 }
}

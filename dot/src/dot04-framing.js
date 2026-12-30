// Dot04 — an honest look-ahead along the authored trail. The route itself
// never moves. Yaw/zoom hand over to the player as soon as they orbit.
import {clamp,ease,turn,smooth,cos,sin,rad} from './math.js'

const sampleMetres=[3.5,7.5,13,19,27]
const weights=[.28,.27,.22,.15,.08]
export function routeHeading(model,d,fallback){
 const mid=model.at(d)
 const before=model.at(Math.max(0,d-1.4))
 const near=model.at(Math.min(model.length,d+3.8))
 const dx=near.x-before.x,dz=near.z-before.z
 // At the end of a tour the last real tangent persists; never aim at a
 // zero-length segment or use a point beyond a bridge.
 const length=Math.hypot(dx,dz)
 const heading=length>.075?Math.atan2(dx,-dz):fallback
 let x=0,z=0,curvature=0
 for(let i=0;i<sampleMetres.length;i++){
  const next=model.at(Math.min(model.length,d+sampleMetres[i]))
  const u=next.x-mid.x,v=next.z-mid.z,l=Math.hypot(u,v)
  if(l<.16)continue
  // A loop or hairpin can put a farther sample behind the walker. Clip
  // each signed bearing before blending; preserve side at ±π.
  const delta=turn(heading,Math.atan2(u,-v))
  const bow=clamp(delta,-.71,.71)
  const weight=weights[i]*clamp(l/sampleMetres[i],.21,1.)
  x+=Math.sin(bow)*weight;z+=Math.cos(bow)*weight
  curvature=Math.max(curvature,Math.abs(bow))
 }
 const yaw=heading+(z>.01?Math.atan2(x,z):0)
 return {yaw,heading,curvature}
}

// Style separate from Follow25's optical interpolation. Fixed near
// portraits keep their own art direction. Route preview and free orbit
// must never borrow each other's yaw, span or camera ownership.
export class TrailFrame{
 constructor(){this.reset();this.normalSpan=30.8}
 reset(){
  this.route=null;this.directed=true;this.currentYaw=null;this.manualZoom=null
  this.active=false;this.seed=false;this.curvature=0
 }
 cancel(user=true){
  if(user)this.directed=false
  this.active=false;this.seed=false;this.currentYaw=null
 }
 manualZoomed(span){this.manualZoom=span}
 point(yaw){
  this.directed=true;this.active=false;this.currentYaw=null
  this.manualZoom=null;this.seed=true
  return Number.isFinite(yaw)?yaw:0
 }
 update(f,r,body,aspect,dt,snap){
  if(r!==this.route){
   this.route=r;this.currentYaw=null;this.curvature=0
   this.active=!!r&&this.directed
   if(this.active){this.seed=true;this.manualZoom=null}
  }
  if(!r||!this.active||!this.directed)return false
  const narrow=Math.max(0,1-aspect/1.24)
  const data=routeHeading(r.model,r.d,body)
  this.curvature=snap?data.curvature:ease(this.curvature,data.curvature,4.7,dt)
  const x=this.currentYaw===null?f.orbitYaw:this.currentYaw
  // The aim can lead the feet, but cannot swing 180° as a group enters a
  // bend. User-initiated scrubs use a single exact, non-animated pose.
  const change=turn(x,data.yaw)
  const strength=Math.min(1,Math.max(dt*2.4,1-Math.exp(-dt*3.8)))
  const maxRate=.98+.22*clamp(this.curvature/.71)+.08*clamp((r.factor-1)/3)
  this.currentYaw=snap?data.yaw:x+clamp(change*strength,-dt*maxRate,dt*maxRate)
  f.orbitGoal=this.currentYaw
  f.pitchGoal=(-37.8-2.9*narrow-3.9*this.curvature)*rad
  const stop=clamp((r.model.length-r.d)/18,.44,1.)
  const base=this.normalSpan-3.2*narrow+1.*smooth(.22,.69,this.curvature)
  f.span=this.manualZoom??base
  // Keep the whole character below the horizon, but above the touch
  // timeline. The metre ratio is computed before the optical zoom.
  f.lead=clamp(f.span*.281*stop,1.22,14.1)
  this.seed=false
  return true
 }
}

// Free exploration keeps a fixed heading (camera-relative WASD) rather
// than chasing the actor's instantaneous bearing. A separate manual
// recenter lets the traveller set the direction intentionally.
export function openFrame(f,yaw,{recall=false}={}){
 f.orbitGoal=yaw
 f.pitchGoal=-(recall?40.5:42.8)*rad
 f.lead=f.span*.228
}

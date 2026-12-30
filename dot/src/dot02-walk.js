// A non-destructive window into the original Yuhu walk. Enter from the
// player's feet, not the previous route's start 200 m away, and finish on
// the bridge crown. A tested lead-in is required; there is no teleport.
import {clamp,mix,hypot} from './math.js'
export const southGate={x:-1079.15,z:1872.9}
const start=211,end=465
export const nearGate=({x,z})=>z>=1848.7&&z<1879.4&&Math.abs(x+1075.65+(z-1848.08)*.143)<2.3
export function approach(w,source,p){
 if(!nearGate(p)||!source||source.length<end)return null
 const head=source.toDistance?.(start)??start,finish=source.toDistance?.(end)??end
 const a={...p},b=source.at(head),lead=hypot(b.x-a.x,b.z-a.z)
 const length=lead+finish-head
 const at=d=>{
  const t=clamp(d,0,length)
  return t<lead?{x:mix(a.x,b.x,t/lead),z:mix(a.z,b.z,t/lead)}:source.at(head+t-lead)
 }
 // Refuse to cut across a barrier if a future hand-authored path changes.
 for(let d=0;d<=length;d+=.15){
  const q=at(d)
  if(!w.walkable(q.x,q.z))return null
 }
 const knots=[]
 for(let d=0;d<length;d+=.75)knots.push(at(d))
 knots.push(at(length))
 const phase=d=>lead+(source.toDistance?.(start+d)??(start+d))-head
 const stops=[['起点',0],['临水转角',phase(32)],['西岸',phase(153)],['穿廊',phase(194)],['霁虹桥',length-.2]]
  .map(([name,d])=>{const {x,z}=at(d);return {name,d,x,z}})
 return {...source,rawAt:null,toDistance:null,toStation:null,referenceLength:lead+end-start,segment:'gate',title:'武状元坊 · 霁虹桥',length,at,knots,stops,speed:1.66}
}

// All positions come from the length-parameterised 3D trace. It is a visual
// approximation; public distances and times are listed separately in the UI.
import {clearEye,stationBasis} from './lift-framing.js'
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
function step(a,b,x){const z=clamp((x-a)/(b-a));return z*z*(3-2*z)}
const cache=new WeakMap(),backward=new WeakMap()
export function stops(line,down=false){
 if(down){
    if(!backward.has(line))backward.set(line,[...stops(line)].reverse().map(m=>({...m,s:1-m.s})))
    return backward.get(line)
 }
 if(cache.has(line))return cache.get(line)
 const marks=[{s:0,p:line.samples[0],name:line.a,role:'下站'}]
 if(line.index===0){
   let best=Infinity,r=0,mid=null
   for(let j=0;j<line.samples.length;j++){
      const p=line.samples[j]
      if(j)r+=p.distanceTo(line.samples[j-1])
      const e=p.distanceToSquared(line.anchors[11])
      if(e<best){best=e;mid={s:r/line.length,p,name:'九天峰站',role:'转角'}}
   }
   if(best<1)marks.push(mid)
 }
 marks.push({s:1,p:line.samples.at(-1),name:line.b,role:'上站'})
 cache.set(line,marks);return marks
}
function exterior(line,m,height,sizing,down){
  const b=stationBasis(line,m.name),turn=m.role==='转角',foot=m.role==='下站'
  const f=clamp(sizing,.98,2.31)
  const pose=turn?[82,51,69]:foot?[57,31,58]:[-55,33,54]
  if(down&&!turn)pose[0]*=-1
  const at=b.point(0,turn?-.4:-1.8,foot?0:-2)
  const rel=b.relative(...pose).multiplyScalar(f)
  return {at,rel:clearEye(height,at,rel,3.1)}
}
// Blend viewing bearings rather than eye vectors: a near-frame camera
// otherwise flips rapidly when entering an exterior establishing shot.
function orbitBlend(a,b,t){
 const az=p=>Math.atan2(p.x,p.z),alt=p=>Math.atan2(p.y,Math.hypot(p.x,p.z))
 const angle=az(b)-az(a),heading=az(a)+t*Math.atan2(Math.sin(angle),Math.cos(angle))
 const pitch=alt(a)*(1-t)+alt(b)*t
 const L=a.length()*(1-t)+b.length()*t
 return a.set(Math.sin(heading)*Math.cos(pitch)*L,Math.sin(pitch)*L,Math.cos(heading)*Math.cos(pitch)*L)
}
export function cabinFrame(line,height,t,front=0,aspect=1.59,down=false){
   const progress=clamp(t),dist=line.length*progress,pose=f=>down?line.pose(1-f,-1):line.pose(f)
   const car=pose(progress)
   const sample=d=>pose(clamp((dist+d)/line.length)).p
   const dir=sample(24).sub(sample(-24))
   const slope=dir.y/Math.max(1,Math.hypot(dir.x,dir.z))
   dir.setY(0).normalize()
   const normal=dir.clone().set(dir.z,0,-dir.x)
   let at=car.p.clone(),view=dir.clone().multiplyScalar(-14.35).addScaledVector(normal,10.1)
   view.y=1.286-6.722*clamp(slope,-.31,.438)
   at.y+=.167
   let zoom=1
   // The second view is outside, just ahead of the model, not inside a
   // real passenger cabin. Also retain a little lateral interest on steep spans.
   if(front>0){
     const look=sample(42),lookAt=look.clone().addScaledVector(normal,-2.4)
     lookAt.y=Math.max(height(lookAt.x,lookAt.z)+2.724,car.p.y+clamp(look.y-car.p.y,-18.6,21.8)+.76)
     const ahead=car.p.clone().addScaledVector(dir,2.952).addScaledVector(normal,.05)
     ahead.y+=.257+3.09*slope
     ahead.y=Math.max(ahead.y,height(ahead.x,ahead.z)+1.78)
     const vector=ahead.clone().sub(lookAt)
     at.lerp(lookAt,front);view.lerp(vector,front)
     zoom=1+.295*front
   }
   const marks=stops(line,down)
   let weight=0,current=null
   for(let m of marks){
      let d=Math.abs(progress-m.s)*line.length
      let turn=m.role==='转角',start=turn?44:m.s===0?39:42,end=turn?367:319
      const q=1-step(start,end,d)
      if(q<=weight)continue
      current=m;weight=q
   }
   if(current){
      const outer=exterior(line,current,height,clamp(.785/aspect,1,2.21),down)
      at.lerp(outer.at,Math.pow(weight,4));orbitBlend(view,outer.rel,weight)
      zoom+=(1-zoom)*weight
   }
   // Prevent transient cross-cutting of a steep spur. For a forward view,
   // keep the optical centre just above the terrain without inventing a grade.
   const rel=front<.999||weight>.001?clearEye(height,at,view,1.48):view
   const eye=at.clone().add(rel)
   eye.y=Math.max(eye.y,height(eye.x,eye.z)+1.69)
   return {at,eye,car:car.p,progress,current,weight,fov:40*zoom}
}
export function lineProfile(line,height,count=240,down=false){
   const points=[],path=[],floor=[]
   let minimum=Infinity,maximum=-Infinity
   for(let k=0;k<=count;k++){
      const t=k/count
      const p=down?line.pose(1-t,-1).p:line.at(t)
      const ground=height(p.x,p.z)
      const cable=p.y+(line.index===4?0:line.index===3?5.6:3.4)
      points.push({t,ground,cable})
      minimum=Math.min(minimum,ground);maximum=Math.max(maximum,cable)
   }
   const min=minimum-.054*(maximum-minimum),span=(maximum-min)*1.04
   const project=(t,h)=>[+(1000*t).toFixed(2),+(93-86*(h-min)/span).toFixed(2)]
   points.forEach(q=>{path.push(project(q.t,q.cable));floor.push(project(q.t,q.ground))})
   const stops2=stops(line,down).map(m=>({...m,xy:project(m.s,m.p.y)}))
   return {points,path,floor,stops:stops2,project}
}
export function profileSVG(field,light=false){
 const p=a=>'M'+a.map(q=>q.join(',')).join('L')
 return '<svg class="railProfile" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">'+
    '<path d="'+p(field.floor)+'L1000 100L0 100Z" fill="currentColor" opacity="'+(light?.206:.188)+'"/>'+
    '<path d="'+p(field.floor)+'" fill="none" stroke="currentColor" opacity=".73" stroke-width="1" vector-effect="non-scaling-stroke"/>'+
    '<path d="'+p(field.path)+'" fill="none" stroke="'+(light?'#a35931':'#f6cc89')+'" stroke-width="1.85" vector-effect="non-scaling-stroke"/>'+
    field.stops.map(({xy:[x,y]})=>'<path d="M'+x+' '+y+'V100" stroke="currentColor" opacity=".62" stroke-width="1" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/>').join('')+'</svg>'
}

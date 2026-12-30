// Dot04. Short canopy sight lines in project metres. Keep every plant;
// the automatic camera may tilt up over one crown or yaw a few degrees
// into a nearby open bay. The physical route and manual steering never
// use these aesthetic proxies as obstacles.
import {clamp,cos,sin,rad,ease} from './math.js'
const variations=[
 [0,0],[0,5],[0,9],[0,14],[0,20],[0,26],
 [-9,0],[9,0],[-16,0],[16,0],[-23,0],[23,0],[-31,0],[31,0],
 [-11,8],[11,8],[-19,12],[19,12],[-25,18],[25,18],[-27,25],[27,25],
]
const shape=[
 [.763,.467,.324], // broadleaf, bark fork not treated as ground
 [.599,.500,.405], // hanging willow, a longer curtain around the trunk
 [.691,.316,.361], // cypress and pine
 [.707,.457,.323]  // pale flowering canopy
]
const metric=(x,y,z,dx,dy,dz,max)=>{
 const a=dx*dx+dy*dy+dz*dz
 if(a<1e-15)return Infinity
 const d=clamp(-(x*dx+y*dy+z*dz)/a,0,max)
 return (x+d*dx)**2+(y+d*dy)**2+(z+d*dz)**2
}
export function crownsAt(w,x,z,out=[]){
 out.length=0
 w.treeIndex?.nearby(x,z,29,t=>{
  const h=t.h
  if(t.hidden||h<2.58||(t.x-x)**2+(t.z-z)**2>(h*.54+20)**2)return
  const [center,radius,rise]=shape[t.kind]||shape[0]
  const wide=h*radius
  out.push({key:t.key,x:t.x,y:t.y+center*h,z:t.z,rx:wide*(1+.12*sin(t.key)),rz:wide*(1+.1*cos(t.key*.78)),ry:h*rise})
 })
 return out
}
function ray(yaw,pitch,dist,bias){
 const back=Math.max(.3,cos(pitch)*dist-bias),rise=-sin(pitch)*dist
 const range=Math.hypot(back,rise)
 return {x:-sin(yaw)*back/range,y:rise/range,z:cos(yaw)*back/range,range:Math.min(24,range)}
}
export function canopyCost(trees,x,y,z,ray){
 let sum=0
 for(const a of trees){
  const along=(a.x-x)*ray.x+(a.y-y)*ray.y+(a.z-z)*ray.z
  if(along<.19||along>ray.range+2)continue
  {
   const px=(x-a.x)/a.rx,py=(y-a.y)/a.ry,pz=(z-a.z)/a.rz
   const q=metric(px,py,pz,ray.x/a.rx,ray.y/a.ry,ray.z/a.rz,ray.range)
   if(q>=1.18)continue
   sum+=(1.-clamp(q/1.18))**2*(1.2-.25*clamp(along/14))
  }
 }
 return sum
}
function score(t,x,y,z,yaw,pitch,dist,bias){
 const r=ray(yaw,pitch,dist,bias)
 return .51*canopyCost(t,x,y+.98,z,r)+.26*canopyCost(t,x,y+1.46,z,r)+.23*canopyCost(t,x,y+.59,z,r)
}
export function findCanopyFrame(w,p,y,yaw,pitch,dist,bias,list,prior=null,preview=null,pitchOnly=false){
 const ahead=preview?crownsAt(w,preview.x,preview.z,[]):null
 const trees=crownsAt(w,p.x,p.z,list)
 const cost=(swing,tilt)=>{
  const now=score(trees,p.x,y,p.z,yaw+swing,pitch+tilt,dist,bias)
  if(!ahead)return now
  const future=score(ahead,preview.x,preview.floor,preview.z,preview.yaw+swing,pitch+tilt,dist,bias)
  return now*.81+future*.27
 }
 const onset=cost(0,0)
 const result={yaw:0,pitch:0,score:onset,base:onset,trees:trees.length}
 if(onset<.059)return result
 let least=onset
 for(const [dy,dp] of variations){
  if(!dy&&!dp||pitchOnly&&dy)continue
  const a=dy*rad,h=-dp*rad
  const tilt=Math.max(-69*rad,pitch+h)
  const s=cost(a,tilt-pitch)
  const motion=(Math.abs(dy)*.0069+dp*.0083)
  const memory=prior?.yaw&&Math.sign(a)!==Math.sign(prior.yaw)?.031:0
  const loss=s+motion+memory
  if(loss<least-.014){
   result.yaw=a;result.pitch=tilt-pitch;result.score=s;least=loss
  }
 }
 return result
}
export class CanopyFrame{
 constructor(){this.samples=[];this.yaw=0;this.pitch=0;this.goal={yaw:0,pitch:0};this.delay=0;this.cached=null}
 reset(){
  this.delay=0;this.cached=null
  this.goal={yaw:0,pitch:0};this.yaw=0;this.pitch=0
 }
 tick(w,p,y,yaw,pitch,dist,bias,dt,snap,mode,prepareAhead){
  if(!mode){this.reset();return this}
  const cache=this.cached
  this.delay-=dt
  if(snap||!cache||cache.mode!==mode||this.delay<0&&(Math.hypot(cache.x-p.x,cache.z-p.z)>.28||Math.abs(yaw-cache.yaw)>.035||Math.abs(pitch-cache.pitch)>.029)){
   this.cached={x:p.x,z:p.z,yaw,pitch,mode}
   this.delay=.106
   this.goal=findCanopyFrame(w,p,y,yaw,pitch,dist,bias,this.samples,this.goal,snap?null:prepareAhead?.(),mode==='free')
  }
  this.yaw=mode==='free'?0:snap?this.goal.yaw:ease(this.yaw,this.goal.yaw,3.36,dt)
  this.pitch=snap?this.goal.pitch:ease(this.pitch,this.goal.pitch,3.87,dt)
  return this
 }
}

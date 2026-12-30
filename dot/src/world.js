import {gunzipSync,strFromU8} from 'fflate'
import {cos,sin,TAU,max,min,floor,hypot,pointIn,project,edgeDist,Index,pathPoints,parallel,mix,clamp} from './math.js'
export const BANK=1.12
export const insideBounds=(x,z)=>x>=-2780&&x<=2010&&z>=-2310&&z<=2190
const metres=flat=>flat.map(v=>v*.01)
export function widthAt(p){
 return p.w/2-(p.type===3?.38:p.type===5?.24:0)
}
export function deck(p,u){
 // Camber continues smoothly from the approach, and matches the rendered surface.
 if(p.name==='霁虹桥'){
  const centre=p.segments[4]
  const v=clamp((p.len*u-centre.d)/centre.len)
  return p.rise*Math.sin(v*Math.PI)**1.35
 }
 if(p.arch){
  const d=clamp(u)*p.len
  const run=d<=p.arch.c?p.arch.c:p.len-p.arch.c
  const t=d<=p.arch.c?d/run:(p.len-d)/run
  // Tangential transitions on two unequal approaches, capped near a 27% grade.
  const shoulder=clamp(1-p.rise/(.273*run),.11,.39)
  const profile=t<shoulder?t*t/(2*shoulder):t>1-shoulder?1-shoulder-(1-t)**2/(2*shoulder):t-shoulder/2
  return p.rise*profile/(1-shoulder)
 }
 return p.rise*(.5-.5*cos(TAU*clamp(u)))
}
export function decode(buf){
 const o=JSON.parse(strFromU8(gunzipSync(buf)))
 const raw=Uint8Array.from(atob(o.height),c=>c.charCodeAt(0))
 o.height=new Uint16Array(raw.buffer)
 return new World(o)
}
export class World{
 constructor(info){
  this.contacts=new Map()
  this.info=info
  this.shore=new Index(32);this.stripes=new Map()
  this.rings=[];this.coast=[]
  this.water=info.water.map(w=>w.map(f=>{
   const a=metres(f);this.rings.push(a)
   const edges=pathPoints(a,true)
   for(const e of edges){
    this.coast.push(e)
    this.shore.put(e,e.x,e.z,e.bx,e.bz,5)
    for(let j=floor(min(e.z,e.bz)/8);j<=floor(max(e.z,e.bz)/8);j++){
     if(!this.stripes.has(j))this.stripes.set(j,[])
     this.stripes.get(j).push(e)
    }
   }
   return a
  }))
  this.wet=info.wet.map(metres)
  this.obstacles=new Index(28);this.structures=new Index(48)
  this.pathIndex=new Index(35);this.deckIndex=new Index(24)
  this.paths=[]
  for(let [type,w,rise,flat,name] of info.paths){
   this.addPath(type,w,rise,metres(flat),name)
  }
  this.jetties=(info.jetties||[]).map(metres)
  for(let f of this.jetties)this.indexPoly(this.structures,{f,jetty:true})
  this.houses=[]
  for(let [role,h,flat,name] of info.houses){
   const b=this.house(role,h,metres(flat),name)
   // At First Park, the mapped walk runs under the roof of way 109882462.
   // Use its full roof and a cut-through below, reserving the same passage for navigation.
   if(Math.abs(b.x-1292.893)<.05&&Math.abs(b.z+737)<.05&&b.f.length===64){
    b.arcade=[[...b.f.slice(2,54),1318.76,-748.29,1317.13,-747.55,1308.97,-745.92,1298.04,-755.38,1293.7,-761.36],
       [1296.71,-763.91,1300.89,-758.12,1310.01,-749.98,1316.03,-751.34,1319.58,-753.38,1315.07,-758.63,1308.43,-752.98,1298.05,-765.05]]
   }
  }
  this.treeIndex=new Index(52)
  this.trees=[]
  for(let j=0;j<info.trees.length;j+=4){
   const x=info.trees[j]*.1,z=info.trees[j+1]*.1,h=info.trees[j+2]*.1,kind=info.trees[j+3]
   this.plant(x,z,h,kind)
  }
 }
 plant(x,z,h,kind=0){
  const t={x,z,y:this.ground(x,z),h,kind,key:this.trees.length}
  this.trees.push(t);this.treeIndex.put(t,x,z)
  this.block(x,z,max(.2,h*.035),'tree')
  return t
 }
 addPath(type,w,rise,f,name=''){
  const segments=pathPoints(f)
  if(!segments.length)return
  const p={f,type,w,rise,name,segments,len:segments[0].total,id:this.paths.length}
  for(const e of segments){
   e.path=p
   this.pathIndex.put(e,e.x,e.z,e.bx,e.bz,w*.5+3)
   if(type>=3)this.deckIndex.put(e,e.x,e.z,e.bx,e.bz,w*.5+4)
  }
  this.paths.push(p)
  return p
 }
 house(role,h,f,name){
  let x=0,z=0
  for(let j=0;j<f.length;j+=2){x+=f[j];z+=f[j+1]}
  x=x*2/f.length;z=z*2/f.length
  const a={x,z,role,h,f,name,y:this.ground(x,z)}
  this.houses.push(a)
  this.indexPoly(this.structures,a)
  return a
 }
 indexPoly(index,shape){
  let x=Infinity,z=Infinity,x1=-Infinity,z1=-Infinity
  for(let j=0;j<shape.f.length;j+=2){
   x=min(x,shape.f[j]);x1=max(x1,shape.f[j])
   z=min(z,shape.f[j+1]);z1=max(z1,shape.f[j+1])
  }
  Object.assign(shape,{x0:x,z0:z,x1,z1})
  index.put(shape,x,z,x1,z1,.5)
 }
 block(x,z,r,kind='stone'){
  this.obstacles.put({x,z,r,kind},x,z,x,z,r+2)
 }
 ground(x,z){
  const {half,step,height}=this.info,n=half*2+1
  const a=clamp(x/step+half,0,n-1.0001),b=clamp(z/step+half,0,n-1.0001),i=floor(a),j=floor(b)
  const u=a-i,v=b-j,idx=j*n+i
  const h0=height[idx],h1=height[idx+1],h2=height[idx+n],h3=height[idx+n+1]
  return .01*(u+v<=1?h0+(h1-h0)*u+(h2-h0)*v:h3+(h2-h3)*(1-u)+(h1-h3)*(1-v))
 }
 lake(x,z){
  const stripe=this.stripes.get(floor(z/8))
  if(!stripe)return false
  let inside=false
  for(const e of stripe){
   if((e.z>z)!=(e.bz>z)&&x<e.x+(e.bx-e.x)*(z-e.z)/(e.bz-e.z))inside=!inside
  }
  return inside
 }
 bankDist(x,z){
  let d=1e4
  for(const e of this.shore.at(x,z))d=min(d,edgeDist(e,x,z))
  return d
 }
 path(x,z,deckOnly=false,margin=0){
  let best=null,score=-Infinity
  for(const e of (deckOnly?this.deckIndex:this.pathIndex).at(x,z)){
   const p=e.path
   const d=project(e,x,z),r=widthAt(p)-hypot(x-e.x-e.dx*d,z-e.z-e.dz*d)
   if(r>=margin){
    const u=(e.d+d)/p.len,h=deck(p,u)
    const s=(p.type>=3?100:0)+h+r*.03
    if(s>score){score=s;best={p,e,d,u,h,r}}
   }
  }
  return best
 }
 // Elevation is common to the walking controller, avatars, road surfaces and map markers.
 floor(x,z){
  if(this.contacts.size){
   let y=-Infinity
   for(const layer of this.contacts.values())y=max(y,layer.height(x,z))
   if(y!==-Infinity)return y
  }
  const a=this.path(x,z)
  return this.ground(x,z)+(a?.h||0)+(a?.p.type>=2?.085:this.courtyard?.(x,z)?.112:a?.p.type===0?.06:.04)
 }
 hardscape(x,z){
  if(this.courtyard?.(x,z))return true
  for(const a of this.structures.at(x,z)){
   if(!a.jetty&&x>=a.x0-2&&z>=a.z0-2&&x<=a.x1+2&&z<=a.z1+2)return true
  }
  return false
 }
 building(x,z,jetty=false){
  for(const a of this.structures.at(x,z)){
   if(!!a.jetty===jetty&&x>=a.x0&&z>=a.z0&&x<=a.x1&&z<=a.z1&&(a.arcade?a.arcade.some(f=>pointIn(f,x,z)):pointIn(a.f,x,z)))return a
  }
 }
 collision(x,z,boat=false,r=boat?1.35:.22){
  if(this.contacts.size)for(const layer of this.contacts.values()){
   const hit=layer.obstacle(x,z,r)
   if(hit)return hit
  }
  for(const a of this.obstacles.at(x,z)){
   if(a.removed||boat&&a.kind==='tree')continue
   if((x-a.x)**2+(z-a.z)**2<(a.r+r)**2)return a
  }
 }
 walkable(x,z,margin=.17){
  if(this.passage?.contains(x,z))return false
  if(!insideBounds(x,z))return false
  if(this.collision(x,z,false,margin)||this.building(x,z))return false
  if(this.path(x,z,true,margin*.4)||this.building(x,z,true))return true
  return !this.lake(x,z)&&this.bankDist(x,z)>.25
 }
 navigable(x,z,margin=1.65){
  if(!this.lake(x,z)||this.bankDist(x,z)<margin||this.path(x,z,true,-margin)||this.building(x,z,true)||this.collision(x,z,true,margin)||this.building(x,z))return false
  return true
 }
 nearest(x,z,boat=false,maxDistance=350,test=null){
  const valid=(a,b)=>(boat?this.navigable(a,b,3):this.walkable(a,b,.36))&&(!test||test(a,b))
  if(valid(x,z))return {x,z}
  let angle=.123
  for(let d=.8;d<=maxDistance;d+=d<18?.7:d<80?1.8:4){
   const n=min(144,10+floor(d*2.6))
   for(let j=0;j<n;j++){
    const a=angle+(j%2?-1:1)*Math.ceil(j*.5)*TAU/n
    const xx=x+sin(a)*d,zz=z-cos(a)*d
    if(valid(xx,zz))return {x:xx,z:zz}
   }
   angle+=.35
  }
 }
 // Substeps and tangent slides prevent fast movement from tunnelling through a thin embankment.
 move(p,dx,dz,boat=false){
  const n=Math.ceil(hypot(dx,dz)/(boat?.76:.22))
  if(!n)return false
  dx/=n;dz/=n
  let moved=false
  const grid=!boat&&this.passage?.near?.(p.x,p.z,n*.22+.01)?this.passage:null
  let escape=!!grid&&grid.contains(p.x,p.z)
  const ok=boat?(x,z)=>this.navigable(x,z,4.05):(x,z)=>{
   if(!this.walkable(x,z))return false
   if(!grid)return true
   // A newly fitted replacement may become active around a still player.
   // Permit the first step back out; never let them cut through a row.
   if(escape){escape=false;return true}
   return !grid.crosses(p.x,p.z,x,z)
  }
  for(let i=0;i<n;i++){
   if(ok(p.x+dx,p.z+dz)){p.x+=dx;p.z+=dz;moved=true;continue}
   if(boat)break
   let slid=false
   for(const a of [.52,-.52,1.03,-1.03,1.38,-1.38]){
    const xx=(dx*cos(a)-dz*sin(a))*cos(a),zz=(dx*sin(a)+dz*cos(a))*cos(a)
    if(ok(p.x+xx,p.z+zz)){p.x+=xx;p.z+=zz;slid=moved=true;break}
   }
   if(!slid)break
  }
  return moved
 }
}

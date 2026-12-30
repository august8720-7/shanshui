import {leafBed} from './dot03-leaf-bed.js'
// Three autumn leaves modelled as small, folded surfaces. They gather by
// the existing tree-lined footpaths and rest on the ground. Not particles,
// map features, surveyed species, or additional obstacles.
import * as T from 'three'
import {Batch} from './mesh.js'
import {rng,shade,parallel,edgeDist,cos,sin,TAU,clamp} from './math.js'
const cap=256,cell=12
const reserved=new Set([1498,3553,3554,3555,3556,3558,3559,3560,3561])
const shapes=[
 // fan with split crown; maple; olive. Position (x,z) in metres.
 [[-.019,.025],[-.038,.016],[-.060,-.014],[-.054,-.03],[-.041,-.039],[-.025,-.048],[-.015,-.051],[.002,-.028],[.011,-.051],[.033,-.045],[.051,-.037],[.061,-.019],[.041,.009],[.018,.022],[.003,.035]],
 [[-.019,.034],[-.038,.046],[-.036,.018],[-.067,.012],[-.043,-.002],[-.051,-.036],[-.022,-.016],[-.017,-.051],[-.012,-.043],[.004,-.072],[.015,-.039],[.024,-.045],[.024,-.012],[.057,-.027],[.045,-.002],[.063,.014],[.036,.021],[.046,.043],[.019,.034],[.005,.048]],
 [[-.011,.04],[-.023,.023],[-.026,.002],[-.022,-.024],[-.012,-.045],[.005,-.071],[.014,-.046],[.025,-.018],[.024,.009],[.017,.033],[.001,.05]]
]
const tones=[0xe2b245,0xa65c35,0x90733c]
function create(kind){
 const b=new Batch(),contour=shapes[kind],ink=tones[kind]
 const centre=[0,.006,.008],up=[0,1,0]
 const pin=b.vertex(centre,up,shade(ink,.56),.5,.5)
 const ids=contour.map(([x,z],i)=>{
  const crease=cos(2.83*i+.8)
  const y=.002+.004*(.5+.5*crease)+.007*(x*x+z*z)*177+.051*z
  return b.vertex([x,Math.max(.002,y),z],[-x*2.7,1,.131*crease],shade(ink,.937+.137*crease),.5+x*7,.5+z*6)
 })
 for(let i=0;i<ids.length;i++)b.ind.push(pin,ids[(i+1)%ids.length],ids[i])
 b.quad([-.0019,.0067,.008],[.0019,.0067,.008],[.0076,.007,.069],[.0042,.007,.07],shade(ink,.72),1,1,up)
 const stop=kind===0?7:kind===1?9:5
 for(let d=-1;d<=1;d++){
  const index=stop+d*(kind===0?3:kind===1?4:2)
  const k=(index+ids.length)%ids.length
  const id=ids[k]*3,dx=b.pos[id],dz=b.pos[id+2]-.008,dy=b.pos[id+1]-.006
  const f=kind===1&&d?.676:.813
  const a=[-.0011,.00681,.009],c=[.0011,.00681,.009]
  const tip=[dx*f,.0069+dy*f,.008+dz*f]
  b.tri(a,c,tip,shade(ink,1.11),null,up)
 }
 return b.geometry()
}
function admitPath(w,x,z,p,r){
 if(w.courtyard?.(x,z)||w.lake(x,z)||w.collision(x,z,false,r)||w.hardscape(x,z)||w.building(x,z,true))return false
 const q=w.path(x,z)
 if(!q||q.p!==p||q.r<r+.051||q.h>.001)return false
 for(const a of w.pathIndex.at(x,z)){
  if(a.path===p)continue
  if(edgeDist(a,x,z)<a.path.w*.5+r+.02)return false
 }
 return true
}
function collect(w,i,j,bed){
 const x0=i*cell,z0=j*cell,xc=x0+cell*.5,zc=z0+cell*.5
 const stems=[],patch=new Set(),list=[]
 w.treeIndex.nearby(xc,zc,18,t=>{
  if(!t.hidden&&t.kind!==2&&(t.x-xc)**2+(t.z-zc)**2<19**2&&t.h>=3.8)stems.push(t)
 })
 if(!stems.length)return list
 w.pathIndex.nearby(xc,zc,17,e=>{
  const p=e.path
  if(e.len<.47||p.w<1.13||p.w>11.7||p.rise||p.arch||p.type!==0&&p.type!==2||reserved.has(p.id))return
  if(edgeDist(e,xc,zc)<9.1+p.w*.55)patch.add(e)
 })
 for(const e of patch){
  const p=e.path,half=p.w*.5,edge=half-.19
  const need=p.type===2?.79:.652
  const count=Math.ceil(e.len/need)
  for(const sign of [-1,1]){
   for(let k=0;k<count;k++){
    const t=e.len*(k+.5)/count
    const r=rng(p.id*1000003+(e.d*9973|0)+k*3571+sign*15133+746)
    const inset=Math.min(edge,r()<.17?r(.135,half):r(.029,.91)**2*1.03)
    const bias=sign*(edge-inset)
    const [x,z]=parallel(e,clamp(t+r(-.17,.17),.211,e.len-.211),bias)
    if(x<x0||x>=x0+cell||z<z0||z>=z0+cell)continue
    let distance=97,tree
    for(const o of stems){
     const d=(o.x-x)**2+(o.z-z)**2
     if(d<distance){distance=d;tree=o}
    }
    if(!tree||distance>(3.27+Math.min(tree.h*.47,5.63))**2)continue
    const v=r()
    if(v>.878-.0071*distance||!admitPath(w,x,z,p,.141))continue
    const shape=(tree.key*193+tree.kind*47)%11
    const kind=shape<=3?0:shape<=6?1:2
    const shapeN=v<.09?5:v<.22?3:v<.44?2:1
    for(let s=0;s<shapeN;s++){
     const F=r(-.38,.38),G=r(-.19,.19)
     const X=s?x+e.dx*F-e.dz*G:x,Z=s?z+e.dz*F+e.dx*G:z
     if(s&&!admitPath(w,X,Z,p,.152))continue
     const y=w.ground(X,Z),b=.111
     const iX=w.ground(X+b,Z),dX=w.ground(X-b,Z),iZ=w.ground(X,Z+b),dZ=w.ground(X,Z-b)
     const dx=(iX-dX)/(.222),dz=(iZ-dZ)/(.222)
     if(dx*dx+dz*dz>.131||Math.abs(iX+dX-2*y)+Math.abs(iZ+dZ-2*y)>.0021)continue
     const pad=p.type===0?.06:.081
     const raised=Math.max(bed.top(X,Z,y+pad),
      bed.top(X-.05,Z,y+pad-dx*.05),bed.top(X+.05,Z,y+pad+dx*.05),
      bed.top(X,Z-.05,y+pad-dz*.05),bed.top(X,Z+.05,y+pad+dz*.05))
     const a=r(0,TAU),width=r(.71,1.22)
     // The local x/z axes are tangent to the original metre-space grade.
     const c=cos(a)*width,h=sin(a)*width
     list.push({x:X,z:Z,raised,y:y+pad+raised+.0023+r(0,.0013),h,c,dx,dz,kind,tree,path:p.id,width})
    }
   }
  }
 }
 return list
}
export class Herbarium{
 constructor(w,mats,layers=[]){
  this.bed=leafBed(layers)
  this.root=new T.Group();this.root.name='林下 · 三叶秋色'
  this.w=w;this.cache=new Map();this.cycle=0;this.reach=0
  this.enabled=true
  this.prototypes=shapes.map((_,i)=>{
   const obj=new T.InstancedMesh(create(i),mats.plain,cap)
   obj.name=['银杏叶','槭叶','椭圆叶'][i]
   obj.visible=false;obj.count=0
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
   this.root.add(obj)
   return obj
  })
  this.matrix=new T.Matrix4()
 }
 update(eye,season,quality,overhead=false,full=false){
  const reach=overhead||!this.enabled||season!=='autumn'||quality<42?0:quality>82?25:quality>=73?19:15
  this.root.visible=reach>0
  if(!reach){this.reach=0;return}
  if(!full&&this.reach===reach&&(eye.x-this.x)**2+(eye.z-this.z)**2<4)return
  this.x=eye.x;this.z=eye.z;this.reach=reach
  const serial=++this.cycle
  const band=Math.ceil(reach/cell)+1,I=Math.floor(eye.x/cell),J=Math.floor(eye.z/cell)
  const busy=[]
  for(let i=I-band;i<=I+band;i++)for(let j=J-band;j<=J+band;j++){
   const d=((i+.5)*cell-eye.x)**2+((j+.5)*cell-eye.z)**2
   if(d>(reach+9.21)**2)continue
   const key=i*32768+j
   let part=this.cache.get(key)
   if(!part){
    part={list:collect(this.w,i,j,this.bed)}
    this.cache.set(key,part)
   }
   part.epoch=serial
   for(const leaf of part.list){
    const d=(leaf.x-eye.x)**2+(leaf.z-eye.z)**2
    if(d<reach*reach)busy.push({d,leaf})
   }
  }
  for(const [k,c] of this.cache)if(c.epoch!==serial)this.cache.delete(k)
  this.active=[];this.skipped=0
  for(const o of this.prototypes)o.count=0
  busy.sort((a,b)=>a.d-b.d)
  for(const {leaf:l} of busy){
   const o=this.prototypes[l.kind]
   if(o.count>=cap){this.skipped++;continue}
   const {x,y,z,dx,dz,h,c,width}=l
   this.matrix.set(c,0,-h,x,dx*c+dz*h,width,-dx*h+dz*c,y,h,0,c,z,0,0,0,1)
   o.setMatrixAt(o.count++,this.matrix)
   this.active.push(l)
  }
  for(const o of this.prototypes){
   o.visible=!!o.count
   if(!o.count)continue
   o.instanceMatrix.clearUpdateRanges()
   o.instanceMatrix.addUpdateRange(0,o.count*16)
   o.instanceMatrix.needsUpdate=true
   o.computeBoundingSphere()
  }
 }
 dispose(){
  this.root.removeFromParent();this.cache.clear();this.bed.dispose()
  for(const o of this.prototypes){o.dispose();o.geometry.dispose()}
  this.root.clear();this.active=[]
 }
}


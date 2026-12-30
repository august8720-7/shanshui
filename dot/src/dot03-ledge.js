// Dot03 · expose a few angled planes of the existing land rather than
// placing arbitrary upright boulders in a navigable region. Decorative
// fissures only. No claim about the mapped distribution or geology of rock.
import * as T from 'three'
import {Batch} from './mesh.js'
import {rng,sin,cos,TAU,smooth,tint,shade,clamp} from './math.js'
import {isPaved} from './dot03-soil.js'
import {conform} from './paving.js'
const footprint=9,sub=4,grid=footprint*sub
const terraces=[[132.32,-2033.27,16],[290.6,1232.2,43],[1725.98,677.86,32],[187.6,1504.2,18],
 [-2308.37,-546.4,12],[-1168.24,-1032.08,18],[-224.5,-397.2,14],[-845,-128,6],[1376.9,-1264.5,13]]
function exposed(w,x,z,r){
 if(w.path(x,z,false,-r-.296)||w.hardscape(x,z)||w.lake(x,z)||w.bankDist(x,z)<r+.44)return false
 if(terraces.some(([a,b,c])=>(x-a)**2+(z-b)**2<(c+r+.58)**2))return false
 if(w.courtyard?.(x,z)||isPaved(w,x,z))return false
 for(let i=0;i<8;i++){
  const u=x+r*cos(i*TAU/8),v=z+r*sin(i*TAU/8)
  if(w.hardscape(u,v)||w.courtyard?.(u,v)||isPaved(w,u,v))return false
 }
 return true
}
// Each stone is a convex, slightly chipped slab in the local isocline
// frame, then cut back to every source DEM triangle that it intersects.
function shard(w,b,point,pivot,length,width,crest,ink,r,offset){
 const planes=6
 let uv0=r(),uv1=r()
 const centres=[],ring=[],face=[],uv=[]
 const phase=r(-.15,.16)
 for(let j=0;j<planes;j++){
  const a=(j+.421)*TAU/planes+phase
  const x=cos(a)*length,z=sin(a)*width
  const [u,v]=point(pivot[0]+x,pivot[1]+z)
  const [X,Z]=point(pivot[0]+x*.835+width*.047,pivot[1]+z*.799)
  centres.push([u,0,v]);ring.push([X,0,Z])
  uv.push(uv0+x*.46,uv1+z*.49)
  face.push(crest-.016*(x/length)-.017*(z/width)+.003*sin(a*3.11))
 }
 conform(w,b,ring,uv,shade(ink,r(.876,1.094)),face)
 for(let i=0;i<planes;i++){
  const j=(i+1)%planes
  const quad=[centres[i],centres[j],ring[j],ring[i]]
  const shadeFactor=shade(ink,.49+r(-.03,.086)+.229*(1.72+Math.sin(i*1.047)))
  conform(w,b,quad,[uv0,.1,uv0+.69,.1,uv0+.69,.5,uv0,.5],shadeFactor,[offset,offset,face[j],face[i]])
 }
}
export function stratum(w,i,j,audit=null){
 const x0=i*grid,z0=j*grid
 const b=new Batch(),stamps=[]
 let pieces=0
 if(Math.max(w.ground(x0,z0),w.ground(x0+grid,z0),w.ground(x0,z0+grid),w.ground(x0+grid,z0+grid),
   w.ground(x0+grid*.5,z0+grid*.5))<4.5)return {b,stamps,pieces}
 for(let k=0;k<sub;k++)for(let l=0;l<sub;l++){
  const r=rng((i*sub+k)*68971+(j*sub+l)*853237+29837)
  const x=x0+footprint*(k+r(.197,.803)),z=z0+footprint*(l+r(.197,.803))
  const h=w.ground(x,z)
  if(h<=4.7)continue
  const d=(w.ground(x+2.6,z)-w.ground(x-2.6,z))/5.2,e=(w.ground(x,z+2.6)-w.ground(x,z-2.6))/5.2
  const slope=Math.hypot(d,e)
  const pulse=.494+.201*sin(.109*x+.021*z)+.292*cos(.152*z-.083*x)+.169*cos(.39*x-.175*z)
  const coverage=Math.min(.93,smooth(.111,.539,slope)*(.427+pulse*.886))
  if(r()>coverage)continue
  const extent=r(1.36,2.78),broad=r(.43,.96)
  const buf=Math.hypot(extent*1.09,broad*1.74)
  if(!exposed(w,x,z,buf))continue
  const angle=Math.atan2(e,d)+TAU*.25+r(-.144,.143)
  const along=cos(angle),north=sin(angle)
  const point=(u,v)=>[x+u*along-v*north,z+u*north+v*along]
  const clay=smooth(31,53,h)*(.52+.39*sin(.073*x+.0162*z))
  const pigment=tint(0x86897f,0xa88e78,clamp(clay))
  const tone=shade(pigment,r(.861,1.219))
  const count=r()<.27?1:r()<.48?2:3
  // Varied bed thickness, but even the highest edge remains within 10 cm.
  for(let q=0;q<count;q++){
   const rel=q-(count-1)*.5
   const scale=1-r(.093,.29)*Math.abs(rel),o=r(.391,.627)
   const width=broad*(count===1?1:.49)
   const u=extent*(1-scale)*r(-.83,.83),v=rel*broad
   const split=r()<.581
   if(split){
    shard(w,b,point,[u-extent*scale*(1-o),v],extent*scale*(o-.011),width,.064,tone,r,-.012)
    shard(w,b,point,[u+extent*scale*o,v],extent*scale*(.984-o),width,.052,shade(tone,.898),r,-.014)
    pieces+=2
   }else{
    shard(w,b,point,[u,v],extent*scale,width,.054,tone,r,-.016);pieces++
   }
  }
  const record={x,z,h,extent,broad,r:buf,slope,count}
  stamps.push(record)
  if(audit)audit(record)
 }
 return {b,stamps,pieces}
}
export class WeatheredLedge{
 constructor(w,mats){
  this.w=w;this.surface=mats.rock
  this.root=new T.Group();this.root.name='山石 · 裸露岩层'
  this.cache=new Map()
  this.serial=0;this.bytes=0;this.reach=0
 }
 create(i,j,key){
  const {b,stamps,pieces}=stratum(this.w,i,j)
  const a={i,j,key,stamps,pieces,draw:null,at:this.serial,byteLength:0,faces:0}
  if(pieces){
   const g=b.geometry()
   a.faces=g.index.count/3
   for(const h of Object.values(g.attributes))a.byteLength+=h.array.byteLength
   a.byteLength+=g.index.array.byteLength
   this.bytes+=a.byteLength
   const m=new T.Mesh(g,this.surface)
   m.name='页层 · '+key;m.userData.key='rock';this.root.add(m)
   a.draw=m
  }
  this.cache.set(key,a);return a
 }
 update(eye,detail,far=false,full=false){
  const reach=far||detail<=40?0:detail>=95?136:detail>=74?94:62
  this.root.visible=reach>0
  if(!reach){this.reach=0;return}
  if(this.reach===reach&&!full&&(eye.x-this.x)**2+(eye.z-this.z)**2<64)return
  this.serial++;this.x=eye.x;this.z=eye.z;this.reach=reach
  const x0=Math.floor(eye.x/grid),z0=Math.floor(eye.z/grid),steps=Math.ceil(reach/grid)+1
  this.faces=0;this.pieces=0;this.draws=0
  for(let i=x0-steps;i<=x0+steps;i++)for(let j=z0-steps;j<=z0+steps;j++){
   if(((i+.5)*grid-eye.x)**2+((j+.5)*grid-eye.z)**2>(reach+17)**2)continue
   const key=i*32768+j
   const a=this.cache.get(key)||this.create(i,j,key)
   a.at=this.serial;this.pieces+=a.pieces;this.faces+=a.faces;this.draws+=Number(!!a.draw)
  }
  for(const [k,a] of this.cache){
   if(a.draw)a.draw.visible=a.at===this.serial
   if(a.at+1<this.serial||(a.at!==this.serial&&this.bytes>5*1048576)){
    this.cache.delete(k);this.bytes-=a.byteLength
    if(a.draw){a.draw.geometry.dispose();a.draw.removeFromParent()}
   }
  }
 }
 dispose(){
  for(const c of this.cache.values())c.draw?.geometry.dispose()
  this.root.clear();this.root.removeFromParent();this.cache.clear()
  this.bytes=0;this.reach=0
 }
}


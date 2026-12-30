import {crownHost,dressCrown} from './dot03-crown.js'
import {StreetStream} from './dot03-street-stream.js'
import {places} from './places.js'
import {frontPanels,streetStyle,courtyardTrim,modernTrim,roofProfile} from './dot03-streets.js'
import * as T from 'three'
import {Model,Tiles,add,lerpPt,place} from './mesh.js'
import {rng,mix,clamp,cos,sin,PI,atan2,abs,hypot,min,max,shade,tint} from './math.js'
import {conform} from './paving.js'
import {beamBetween} from './landscape.js'
// Oriented footprint fit, used only for pitched roofs. Facades keep their surveyed footprint.
export function enclosure(f){
 let best=Infinity,res
 for(let i=0;i<f.length;i+=2){
  const x=f[i],z=f[i+1],dx=f[(i+2)%f.length]-x,dz=f[(i+3)%f.length]-z,l=hypot(dx,dz)
  if(l<1.5)continue
  const u=dx/l,v=dz/l
  let a=1e9,b=-1e9,c=1e9,d=-1e9
  for(let j=0;j<f.length;j+=2){
   const q=(f[j]-x)*u+(f[j+1]-z)*v,r=-(f[j]-x)*v+(f[j+1]-z)*u
   a=min(a,q);b=max(b,q);c=min(c,r);d=max(d,r)
  }
  const area=(b-a)*(d-c)
  if(area<best){
   best=area
   const long=b-a>d-c
   res={x:x+(a+b)*.5*u-(c+d)*.5*v,z:z+(a+b)*.5*v+(c+d)*.5*u,a:atan2(v,u)+(long?0:PI*.5),w:long?b-a:d-c,d:long?d-c:b-a}
  }
 }
 return res
}
export function gable(m,x,y,z,w,d,h,a,temple=false,rich=false,color=0x566068,infill=null){
 const tiles=m.mat('tile'),s=m.solid,ca=cos(a),sa=sin(a)
 const pt=(u,v,t=0)=>[x+ca*u-sa*v,y+t,z+ca*v+sa*u]
 const topW=temple?w*.71:w*.94
 const ridgeH=temple?.46:.19
 const ends=rich?8:2,rows=rich?4:1
 function p(u,v){
  const t=Math.pow(abs(u),temple?3:5)
  return pt(u*mix(topW,w,abs(v))/2,d*v/2,h*(1-abs(v))*(1-.235*abs(v))+t*ridgeH*(temple?1+abs(v):1))
 }
 for(const side of [-1,1]){
  for(let j=0;j<ends;j++){
   const u=j/ends*2-1,v=(j+1)/ends*2-1
   for(let i=0;i<rows;i++){
    const l=i*side/rows,L=(i+1)*side/rows
    tiles.quad(p(u,l),p(v,l),p(v,L),p(u,L),color,w/ends/2,d/2/rows/2,null,j*w/ends/2,abs(l)*d/4)
   }
   const q=p(u,side),r=p(v,side)
   s.quad(q,r,add(r,[0,-.25,0]),add(q,[0,-.25,0]),0x303537)
   if(rich){
    const b=p(u,0),c=p(v,0)
    s.tube(b,c,.162,.156,0x434c4e,5,false)
    s.quad(add(q,[0,-.25,0]),add(r,[0,-.25,0]),pt(v*w*.375,side*d*.35,-.22),pt(u*w*.375,side*d*.35,-.22),0x573b2c)
    if(temple||j%2===0)s.tube(add(q,[0,-.26,0]),pt(u*w*.36,side*d*.34,-.34),.114,.118,0x703729,4)
   }
  }
  const q=p(side,0),r=p(side,1),b=p(side,-1)
  s.tri(q,r,b,infill??(temple?0x4e5357:0xddd2b8))
  if(rich){
   for(const corner of [r,b]){
    s.tube(q,corner,.127,.126,0x545e60,5)
    if(temple)s.tube(corner,add(corner,[0,.63,0]),.14,.045,0x504e46,5)
   }
  }
 }
}
// Only detailed in the visitor's immediate vicinity. Continuous eaves and shopfronts 
// make the transition from the lake shore to the modern city more legible at eye level.
function edgeTrim(m,A,B,top,base,house,local){
 const glass=house.role===3||house.role===0
 const len=hypot(A[0]-B[0],A[2]-B[2])
 if(len<3.24)return
 const a=(u,h)=>[mix(A[0],B[0],u),h,mix(A[2],B[2],u)]
 const ledge=(y,width,tall,c,batch=m.solid)=>beamBetween(batch,a(0,y),a(1,y),width,tall,c)
 if(!glass){
  ledge(top-.18,.43,.192,0x664934)
  ledge(base-.12,.32,.68,0x85857d,m.mat('wall'))
  const count=Math.ceil(len/4.5)
  for(let j=0;j<count;j++)m.solid.box(...a(j/count,(top+base)*.5),.166,top-base+.14,.171,0x66422d)
 }else{
  ledge(base-.12,.52,.43,0x868679)
  ledge(top-.29,.702,.375,0xd7d4c8)
  const rows=max(1,Math.round((top-base)/3.3)),spacing=(top-base)/rows
  if(len>=5.82&&rows>=2){
   ledge(top-spacing*(rows-1)-.34,.98,.226,0x665e51)
   if(rows>2)ledge(top-spacing,.32,.136,0xc6c5b6)
   if(rows>4&&len>14)for(let j=2;j<rows-1;j+=2)ledge(top-spacing*j,.28,.149,0x939289)
  }
  if(house.role===3&&len>7.8){
   const count=min(12,Math.round(len/3.1))
   for(let j=0;j<count;j++)m.solid.box(...a(j/count,(top+base)*.5),.266,top-base+.08,.266,0xc0bba9)
  }
 }
}
function arcadeDetail(house,m,w,h){
 const p=w.paths.find(p=>Math.abs(p.f[0]-1297.37)<.02&&p.type===0)
 if(!p)return
 for(const e of p.segments){
  const pt=(d,t)=>[e.x+e.dx*d-e.dz*t,1.12,e.z+e.dz*d+e.dx*t]
  const floor=[pt(-.42,-2.12),pt(-.42,2.12),pt(e.len+.42,2.12),pt(e.len+.42,-2.12)]
  conform(w,m.mat('marble'),floor,floor.flatMap(q=>[q[0]/2.88,q[2]/2.88]),0xbec1b7,.051)
  const count=Math.ceil(e.len/3)
  for(let j=0;j<count;j++){
   const d=e.len*j/count
   const u=add(pt(d,-2.31),[0,h-1.39,0]),v=add(pt(d,2.31),[0,h-1.39,0])
   beamBetween(m.mat('beam'),u,v,.196,.267,0x69422d)
   for(let q of [-1,1]){
    const p=pt(d,1.761*q)
    m.solid.post(p[0],p[1]-.1,p[2],.121,h-1,0x583b2c,.107,8)
    if(j%2===0){
     const b=pt(d,1.34*q)
     m.mat('lantern').orb(b[0],h-.517,b[2],.127,.21,.127,0xffcd99,9,6)
     m.solid.post(b[0],h-.344,b[2],.023,.23,0x403622)
    }
   }
  }
 }
}
function finishHouse(w,trim,spec,counts){
 const {house,st,top,y,courtRange,local}=spec
 if(spec.crown&&dressCrown(trim,spec))counts.crowns=(counts.crowns||0)+1
 if(spec.onlyCrown)return
 const {f,h}=house
 for(let i=0;i<f.length;i+=2){
  const front=[f[i],y,f[i+1]],end=[f[(i+2)%f.length],y,f[(i+3)%f.length]]
  if(hypot(front[0]-end[0],front[2]-end[2])<.03)continue
  edgeTrim(trim,front,end,top,y,house,local)
  if(!st||house.arcade)continue
  if(local){
   const t=max(y+.22,top-min(2.38,h*.65))
   if(courtRange||i===st.facing)counts.courts+=courtyardTrim(trim,w,front,end,y,t,top,st,i)
  }else counts.modern+=modernTrim(trim,front,end,y,top,st,i)
 }
}
export function city(w,mats,{streets=true,stream=false,heritage=false,crowns=true}={}){
 const counts={profiles:0,modern:0,courts:0,roofs:0,families:Array(9).fill(0)}

 const root=new T.Group();root.name='城与园林 · 建筑体量'
 root.userData.streets=counts
 if(stream)root.xhStreets=new StreetStream(w,mats,root,finishHouse)
 const urban=new Tiles(555),small=new Tiles(277),fixtures=new Tiles(160),r=rng(802)
 const swatches=[0xe8e4da,0xb7b8b1,0xd4d2c7,0xcdbba4,0x9dadb1,0xa3a7a3,0xb6a99c]
 for(const house of w.houses){
  if(house.feature)continue
  const {x,z,f,role,h}=house
  const local=role===1||role===2
  const model=(local?small:urban).tile(x,z)
  const s=model.solid
  const onTour=abs(x)<2030&&z>=-2100&&z<2000&&(abs(x)<1400||x<1660&&z<-70||z>440&&x<1870)
  const st=streets?streetStyle(house,local):null
  if(st){counts.profiles++;counts.families[st.family]++}
  const courtRange=local&&onTour&&st&&places.some(p=>(x-p.x)**2+(z-p.z)**2<236**2)
  const shape=local||h>29||st&&(onTour||st.east)&&h>9?enclosure(f):null
  const wall=role===2?0xb86939:local?shade(0xf2eddc,r(.88,1.02)):swatches[Math.floor(r(0,swatches.length))]
  let base=1e6,high=-1e6
  for(let i=0;i<f.length;i+=2){
   let y=w.ground(f[i],f[i+1]);base=min(base,y);high=max(high,y)
  }
  const top=max(high+.83,house.y+h),pitch=role===2?4.3:3.3
  const host=crowns&&st?crownHost(house):null
  if(onTour||host){
   // The authored island lattice owns this particular face. Keep the
   // city variant for users who independently disable the heritage layer.
   const reserved=heritage&&Math.abs(x+97.62)<.04&&Math.abs(z-315.5825)<.04
   const crown=reserved?null:host
   const meta={house,st:reserved?null:st,top,y:house.arcade?base+3.69:base-.32,courtRange,local,crown,onlyCrown:!onTour,shape:crown?shape||enclosure(f):null}
   if(stream)root.xhStreets.add(meta)
   else finishHouse(w,fixtures.tile(x,z),meta,counts)
  }
  if(house.arcade){
   const ceiling=base+3.69
   arcadeDetail(house,model,w,ceiling)
   s.polygon([f],ceiling,0xb89b76)
   for(let side of house.arcade)for(let i=0;i<side.length;i+=2){
    const a=side[i],b=side[i+1],c=side[(i+2)%side.length],d=side[(i+3)%side.length],len=hypot(c-a,d-b)
    model.mat('glass').quad([a,base-.33,b],[c,base-.33,d],[c,ceiling,d],[a,ceiling,b],0xd1bb99,max(1,Math.round(len/2.7)),1)
    s.box(a,base+1.8,b,.17,3.86,.17,0x60493c,0)
   }
  }
  for(let i=0;i<f.length;i+=2){
   const a=f[i],b=f[i+1],c=f[(i+2)%f.length],d=f[(i+3)%f.length]
   const len=hypot(c-a,d-b)
   if(len<.03)continue
   const y=house.arcade?base+3.69:base-.32
   const front=[a,y,b],end=[c,y,d],u=[a,top,b],v=[c,top,d]
   if(local){
    let t=max(y+.22,top-min(2.38,h*.65))
    if(st)model.mat('wall').quad(front,end,[c,t,d],[a,t,b],shade(wall,.783),len/3.81,(t-y)/3.81,null,0,0,shade(wall,1.028))
    else s.quad(front,end,[c,t,d],[a,t,b],shade(wall,.88))
    const useGlass=(i%4===0||len>5.5)&&len>2.8
    if(useGlass){
     for(const [p,q] of [[0,.15],[.85,1],[.15,.85]]){
      let b0=mix(a,c,p),b1=mix(a,c,q),d0=mix(b,d,p),d1=mix(b,d,q)
      const col=p===.15?0x6e3926:wall
      const batch=p===.15?model.mat('window'):s
      batch.quad([b0,t,d0],[b1,t,d1],[b1,top,d1],[b0,top,d0],col,max(1,Math.round(len*.37)),1)
     }
    }else s.quad([a,t,b],[c,t,d],v,u,wall)
   }else if(st){
    frontPanels(model.mat('glass'),front,end,v,u,st,i,top,y)
   }else model.mat('glass').quad(front,end,v,u,wall,max(1,Math.round(len/3.15)),max(1,Math.round((top-y)/pitch)))
  }
  if(local&&shape&&shape.d>1.65){
   let {x,z,w,d,a}=shape
   const raise=min(role===2?5.35:3.21,d*.28)
   gable(model,x,top-.106,z,w+1.51,d+1.81,raise,a,role===2,role===2,shade(0x6b7171,r(.8,1.14)))
   if(role===2&&h>7)gable(model,x,top-2.32,z,w+2.31,d+2.46,raise*.64,a,true,true)
  }else{
   s.polygon([f],top,shade(wall,.72))
   if(st&&!local&&!house.arcade)counts.roofs+=roofProfile(model,house,shape,st,top,onTour)
   if(h>29&&shape){
    s.box(shape.x,top+.94,shape.z,shape.w*.49,1.92,shape.d*.47,shade(wall,.81),shape.a)
   }
  }
 }
 // Modern skyline and the pavilion silhouette above Wushan.
 fixtures.build(mats,root,'街区近景',true,275)
 urban.build(mats,root,'城区',false,5450)
 small.build(mats,root,'江南民居与寺院',true,2850)
 return root
}

import * as T from 'three'
import {paintedStripe} from '../field/dot03-heritage/stripe.js'
import {suVault,reliefPanel} from './masonry.js'
import {pave} from './paving.js'
import {meeting,atKerb} from './dot02-crossings.js'
import {BANK,deck} from './world.js'
import {Batch,Model,Tiles,add,lerpPt,place,lathePt} from './mesh.js'
import {TAU,PI,rad,sin,cos,abs,sqrt,mix,clamp,floor,max,min,hypot,pointIn,atan2,rng,shade,tint,along,parallel,onLine} from './math.js'
export function terrain(w,mats){
 const root=new T.Group();root.name='山水地形 · Copernicus GLO-30'
 const {step,half,blocked,cut,height}=w.info, size=half*2+1
 const wet=new Set(blocked)
 const outer=half*2,chunk=32
 for(let k=0;k<outer;k+=chunk){
  for(let j=0;j<outer;j+=chunk){
   const large=max(abs(j+chunk/2-half),abs(k+chunk/2-half))>144
   const hop=large?4:1,count=chunk/hop
   const sheet=new Batch()
   for(let y=k;y<=k+chunk;y+=hop){
    for(let x=j;x<=j+chunk;x+=hop){
     const X=(x-half)*step,Z=(y-half)*step,i=y*size+x,Y=height[i]*.01
     const vx=(height[i-1]-height[i+1])*.01||0,vz=(height[i-size]-height[i+size])*.01||0
     const norm=hypot(vx,vz,2*step)
     const idx=sheet.vertex([X,Y,Z],[vx/norm,2*step/norm,vz/norm],0xffffff,X/5,Z/5)
     if(y>k&&x>j&&!wet.has((y-hop)*outer+(x-hop))){
      const a=idx-count-2
      sheet.ind.push(a,idx-1,a+1,idx,a+1,idx-1)
     }
    }
   }
   if(large){
    // Skirts connect the coarse outer elevations to the denser catchment.
    const edge=(i,l,p,q)=>{
     for(let h=0;h<chunk;h+=hop){
      const a=(i+p*h-half)*step,b=(l+q*h-half)*step,c=a+p*step*hop,d=b+q*step*hop
      const u=w.ground(a,b),v=w.ground(c,d)
      sheet.quad([a,u-47,b],[c,v-47,d],[c,v,d],[a,u,b],0xb1b2a0,11,12)
     }
    }
    edge(j,k,1,0);edge(j,k+chunk,1,0);edge(j,k,0,1);edge(j+chunk,k,0,1)
   }
   if(!sheet.ind.length)continue
   const mesh=new T.Mesh(sheet.geometry(),mats.land);mesh.name='地形 '+j+'·'+k;mesh.userData.key='land'
   root.add(mesh)
  }
 }
 const t=new Tiles(580)
 for(const poly of cut){
  const p=poly.map(a=>a.map(k=>k*.01))
  t.tile(p[0][0],p[0][1]).mat('land').polygon(p,BANK,0xffffff,5)
 }
 t.build(mats,root,'湖岸',false)
 const coast=new Tiles(415)
 for(const e of w.coast){
  const a=[e.x,-.45,e.z],b=[e.bx,-.45,e.bz],c=[e.bx,BANK,e.bz],d=[e.x,BANK,e.z]
  const model=coast.tile(e.x,e.z)
  model.mat('wall').quad(a,b,c,d,0x8b907e,e.len/3.6,.61,null,e.d/3.6,0,0xe3decf)
  const cap=model.mat('stone')
  const l=parallel(e,0,.28),r=parallel(e,e.len,.28),u=parallel(e,0,-.28),v=parallel(e,e.len,-.28)
  cap.quad([l[0],1.145,l[1]],[r[0],1.145,r[1]],[v[0],1.145,v[1]],[u[0],1.145,u[1]],0xc2c7bc,e.len/2.2,.23,[0,1,0])
 }
 coast.build(mats,root,'石砌驳岸',false,2350)
 return root
}
export function deckPoint(w,e,d,off=0,y=0){
 const [x,z]=parallel(e,d,off)
 const f=(e.d+d)/e.total
 return [x,w.ground(x,z)+deck(e.path,f)+(e.path.type>=3?.083:e.path.type===1?.043:e.path.type===2?.081:.06)+y,z]
}
export function beamBetween(batch,a,b,width,height,color,tex=2){
 const vx=b[0]-a[0],vz=b[2]-a[2],l=hypot(vx,vz)||.001
 const d=[-vz/l*width/2,0,vx/l*width/2],h=[0,height,0]
 const x=add(a,d,-1),y=add(b,d,-1),u=add(b,d),v=add(a,d),X=add(x,h),Y=add(y,h),U=add(u,h),V=add(v,h)
 batch.quad(x,y,Y,X,color,l/tex,height/tex)
 batch.quad(u,v,V,U,color,l/tex,height/tex)
 batch.quad(V,U,Y,X,color,l/tex,width/tex,[0,1,0])
 batch.quad(x,v,u,y,shade(color,.7),l/tex,width/tex,[0,-1,0])
 batch.quad(v,x,X,V,color,width/tex,height/tex)
 batch.quad(y,u,U,Y,color,width/tex,height/tex)
}
function rail(w,m,e,sign,wooden=false){
 const p=e.path,off=(p.w/2-(wooden?.11:.19))*sign,light=p.name==='双投桥',classic=p.type===3
 const step=light?2.28:classic?2.64:3.65
 const n=Math.ceil(e.len/step)
 const rail=m.mat(wooden?'beam':'marble'),plain=m.solid
 let old
 for(let j=0;j<=n;j++){
  const s=e.len*j/n,pt=deckPoint(w,e,s,off)
  const [x,y,z]=pt
  const theta=atan2(e.dz,e.dx),ht=light?.76:wooden?.78:.94,thick=light?.175:wooden?.13:.225
  const col=wooden?0x825133:light?0xbfc3ba:0xd6d2be
  if(j<n||e.d+e.len===p.len){
   rail.box(x,y+ht*.5,z,thick,ht+.044,thick,col,theta,.85)
   if(!wooden){
    rail.box(x,y+ht+.015,z,thick*1.2,.062,thick*1.2,col,theta,.78)
    rail.post(x,y+ht+.045,z,thick*.72,.084,0xe2deca,thick*.26,4,true,false,PI*.25-theta)
    rail.box(x,y+.075,z,thick*1.45,.145,thick*1.45,col,theta,1)
   }
  }
  if(j){
   const lift=(a,h)=>[a[0],a[1]+h,a[2]]
   const mid=lerpPt(old,pt,.5)
   if(classic){
    beamBetween(rail,lift(old,.14),lift(pt,.14),.155,.44,0xb7b5a3,1.4)
    beamBetween(rail,lift(old,.56),lift(pt,.56),.19,.075,col,1.3)
    if(p.arch)for(const side of [-1,1])reliefPanel(rail,old,pt,-e.dz*side,e.dx*side)
    rail.box(mid[0],mid[1]+.71,mid[2],.09,.18,.115,col,theta)
   }else if(!wooden){
    beamBetween(rail,lift(old,.192),lift(pt,.192),.115,.105,0xb6baaf,.84)
    rail.box(mid[0],mid[1]+.368,mid[2],.104,.516,.113,col,theta)
   }
   beamBetween(rail,lift(old,ht-.183),lift(pt,ht-.183),thick*.82,light?.119:.145,col,1.35)
   if(wooden)beamBetween(rail,lift(old,.26),lift(pt,.26),.077,.1,col,1.5)
  }
  old=pt
 }
}
function bridge(w,m,e){
 const p=e.path,classic=p.type===3,light=p.name==='双投桥',wood=p.type===4||p.type===5&&!light
 if(p.arch){
  suVault(w,m,e,deckPoint)
  rail(w,m,e,-1,false);rail(w,m,e,1,false)
  return
 }
 const width=p.w,half=width/2
 const sides=m.mat(wood?'beam':classic?'wall':'stone'),caps=m.mat(wood?'wood':'marble')
 const n=Math.ceil(e.len/(classic?.82:light?2.25:5.45)),rise=p.rise
 for(let j=0;j<n;j++){
  const d=j*e.len/n,D=(j+1)*e.len/n
  const a=deckPoint(w,e,d,-half),b=deckPoint(w,e,D,-half),c=deckPoint(w,e,D,half),h=deckPoint(w,e,d,half)
  const arch=u=>{
    const center=u-p.len/2,span=min(9,p.len*.29)
    if(abs(center)>span)return -.63
    return -.05+sqrt(max(0,1-(center/span)**2))*(BANK+rise-.93)
  }
  function side(a,b,di,dj){
   const y0=classic?arch(e.d+di):a[1]-.36,y1=classic?arch(e.d+dj):b[1]-.36
   const f=[a[0],y0,a[2]],g=[b[0],y1,b[2]]
   const a1=[a[0],a[1]-.21,a[2]],b1=[b[0],b[1]-.21,b[2]]
   sides.face(f,g,b1,a1,wood?0x67432a:classic?0xc7c8c6:0xbab8af,[(e.d+di)/3,y0/3,(e.d+dj)/3,y1/3,(e.d+dj)/3,b1[1]/3,(e.d+di)/3,a1[1]/3])
   caps.quad(a1,b1,b,a,0xd5d5cc,(D-d)/2,.13)
   if(classic&&(y0>-.1||y1>-.1)){
    const rimX=.026*(a[0]-e.x-e.dx*di)/half,rimZ=.026*(a[2]-e.z-e.dz*di)/half
    const R=(pt,t)=>[pt[0]+rimX,pt[1]+t,pt[2]+rimZ]
    caps.quad(R(f,0),R(g,0),R(g,.38),R(f,.38),j%2?0xb3b4ac:0xd7d0be,.5,.3)
   }
   return [f,g]
  }
  const [f,g]=side(a,b,d,D),[k,l]=side(h,c,d,D)
  sides.quad(f,g,l,k,0x71685d,(D-d)/2,half)
  if(!classic){
   for(const side of [-1,1]){
    const [x,y,z]=deckPoint(w,e,d,side*(half-.36))
    sides.post(x,-.5,z,light?.285:.166,y+.28,wood?0x6f492e:0xbebeb0,light?.265:.146,light?8:6,false)
   }
  }
 }
 if(p.type!==4&&p.name!=='霁虹桥'&&p.name!=='临水栈道'&&p.w>=1.65){
  rail(w,m,e,-1,wood);rail(w,m,e,1,wood)
 }
}
export function paths(w,mats,split=false){
 const stripe=paintedStripe(w,mats,deckPoint,typeof location==='undefined'||new URLSearchParams(location.search).get('stripe')!=='0')
 const root=new T.Group();root.name='堤桥与道路'
 const tiles=new Tiles(340),bridges=new Tiles(240),named=new Map()
 const landmarks=['映波桥','锁澜桥','望山桥','压堤桥','东浦桥','跨虹桥','白堤','苏堤','霁虹桥','断桥','锦带桥','西泠桥','集贤亭','双投桥','浴鹄湾','杨公堤']
 for(const p of w.paths){
  const span=p.w/2,kind=p.type,road=kind===1
  let dedicated
  if(split&&landmarks.includes(p.name)){
   if(!named.has(p.name))named.set(p.name,[new Model(),new Model()])
   dedicated=named.get(p.name)
  }
  for(const e of p.segments){
   const m=dedicated?.[0]||tiles.tile(e.x,e.z)
   const key=kind===4||kind===5&&p.name!=='双投桥'&&p.name!=='临水栈道'&&!(p.name==='霁虹桥'&&e===p.segments[4])?'wood':road?'road':kind===3?'marble':kind===2||kind===5?'slab':p.w<2.4?'cobble':'stone'
   const mesh=m.mat(key),uvScale=kind===4?1.95:road?4.3:kind===3||kind===2?3.1:2.4
   const col=road?0xc4d6e4:kind===5&&key==='wood'?0xe8cfac:kind===2?0xdbdcd0:0xcfd0c9
   const hill=w.ground(e.x,e.z)>1.16||w.ground(e.bx,e.bz)>1.16
   const n=Math.ceil(e.len/(p.arch?.74:kind===3||p.name==='霁虹桥'?1.5:hill?3.45:13))
   const enter=kind===0&&e===p.segments[0]&&meeting(w,e.x,e.z)
   const leave=kind===0&&e===p.segments.at(-1)&&meeting(w,e.bx,e.bz)
   let a=deckPoint(w,e,0,-span),b=deckPoint(w,e,0,span)
   for(let j=0;j<n;j++){
    const d=e.len*(j+1)/n
    let c=deckPoint(w,e,d,span),f=deckPoint(w,e,d,-span)
    if(enter){a=atKerb(enter,a,f);b=atKerb(enter,b,c)}
    if(leave){c=atKerb(leave,c,b);f=atKerb(leave,f,a)}
    if(a===f&&b===c){a=deckPoint(w,e,d,-span);b=deckPoint(w,e,d,span);continue}
    if(hill&&kind<3)pave(w,mesh,a,b,c,f,col,p.w/uvScale,e.len/n/uvScale,0,(e.d+d-e.len/n)/uvScale)
    else mesh.quad(a,b,c,f,col,p.w/uvScale,e.len/n/uvScale,null,0,(e.d+d-e.len/n)/uvScale)
    if(kind===2||kind===5&&p.name==='双投桥'||road&&p.w>=7){
     for(const side of [-1,1]){
      const u=side===1?b:a,v=side===1?c:f
      const k=deckPoint(w,e,d-e.len/n,(span-.235)*side,.016),l=deckPoint(w,e,d,(span-.235)*side,.016)
      pave(w,m.mat('stone'),u,v,l,k,0xdad8c8,e.len/n/2.1,.12)
     }
    }
    if(road&&p.w>=7.5&&!stripe?.span(e,d-e.len/n,d)){
     const q=deckPoint(w,e,d-e.len/n,-.086,.034),r=deckPoint(w,e,d,-.086,.034)
     const s=deckPoint(w,e,d,.086,.034),t=deckPoint(w,e,d-e.len/n,.086,.034)
     pave(w,m.solid,q,r,s,t,0xd6bb6a)
    }
    a=f;b=c
   }
   if(p.type>=3)bridge(w,dedicated?.[1]||bridges.tile(e.x,e.z),e)
  }
 }
 for(const f of w.jetties){
  const m=bridges.tile(f[0],f[1])
  m.mat('wood').polygon([f],BANK+.05,0xd8bc86,2.4)
  for(let j=0;j<f.length;j+=2){
   let a=f[j],b=f[j+1],x=f[(j+2)%f.length],z=f[(j+3)%f.length]
   m.mat('beam').quad([a,.63,b],[x,.63,z],[x,BANK+.05,z],[a,BANK+.05,b],0x9d6b46,hypot(a-x,b-z)/1.7,.39)
   m.mat('beam').post(a,-.5,b,.21,1.82,0x6f4935)
  }
 }
 for(const [name,[floor,deck]] of named){
  const a=floor.build(mats,name+' · 铺面'),b=deck.build(mats,name+' · 桥体与栏杆')
  a.traverse(o=>{if(o.isMesh)o.userData.range=1780})
  b.traverse(o=>{if(o.isMesh)o.userData.range=1350})
  root.add(a,b)
 }
 stripe?.install(root)
 tiles.build(mats,root,'街巷与步道',false,1780)
 bridges.build(mats,root,'桥梁与游船码头',true,1350)
 return root
}

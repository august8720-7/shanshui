// Dot03 · Small roofs that lift the skyline behind the major landmarks.
// All are render-only additions on Park01 support buildings; they are neither
// new landmarks nor a claim about rooftop equipment actually installed.
// Fingerprint the centimetre-space polygon, not just a volatile house index.
import {add,lerpPt} from './mesh.js'
import {pointIn,mix,sin,cos,shade,rng} from './math.js'
const blocks={
 bao:[0xe5e3258c,0x8287a4e6,0x17206c6d],
 lotus:[0x19ecbc05],
 yue:[0x133c7ada,0xa151aa75,0xaa33308d,0x7aff83a5],
 lei:[0x82dead70,0x3ca642fc,0xaa905c07],
 bell:[0x4838779a,0x322c90f1,0x4467e44d,0x04c85175,0x4d7a931b,0xb127f219],
 wushan:[0xa7509894,0xa39cda8a],
 fountain:[0x12811529],
 ji:[0xfec9e0a8,0xfd61b8bf],
 peaks:[0x2b990818,0x2cb15149],
 willow:[0x529fbaa6,0xe01f4e0f,0x12ec8ad7]
}
const hosts=new Map(Object.entries(blocks).flatMap(([district,set])=>set.map(k=>[k,district])))
export const countHosts=hosts.size
export function crownSignature(h){
 let q=2166136261
 for(const n of [h.role,h.h,h.y,...h.f])q=Math.imul(q^Math.round(n*100),16777619)
 return q>>>0
}
export function crownHost(h){
 if(h.feature||h.arcade)return null
 const fingerprint=crownSignature(h)
 const site=hosts.get(fingerprint)
 return site?{fingerprint,site}:null
}
function roofLattice(m,shape,h,top,site,seed){
 // Sample the very same cross sections as gable(), then lay hollow tile
 // ridges, timber rails and returned drip ends along that piecewise surface.
 const {x,a,z}=shape,w=shape.w+1.51,d=shape.d+1.81
 const u=cos(a),v=sin(a),hall=h.role===2
 const at=(s,t,y)=>[x+u*s-v*t,top-.106+y,z+v*s+u*t]
 const height=Math.min(hall?5.35:3.21,shape.d*.28)
 const topW=w*(hall?.71:.94)
 const strips=hall?8:2,rows=hall?4:1,peak=hall?.46:.19
 const ash=site==='yue'?0x4b5358:site==='lei'?0x636863:site==='bao'?0x636b69:0x55615e
 const color=shade(ash,.91+seed%13*.012),cap=shade(color,1.14)
 const oak=site==='bell'||site==='yue'?0x773b2c:site==='lotus'?0x66442d:0x654432
 const wall=m.solid
 const ridge=(i,r)=>{
  const t=i/strips*2-1,b=Math.abs(r)/rows
  const base=height*(1-b)*(1-.235*b)
  const rise=peak*Math.pow(Math.abs(t),hall?3:5)*(hall?1+b:1)
  return at(t*mix(topW,w,b)/2,r*d/(2*rows),base+rise)
 }
 for(let side of [-1,1]){
  for(let i=0;i<strips;i++){
   const e=ridge(i,side*rows),f=ridge(i+1,side*rows)
   const back=ridge(i,0),end=ridge(i+1,0)
   if(side===1&&!hall){
    wall.tube(add(back,[0,.018,0]),add(end,[0,.018,0]),.154,.154,color,7,true)
    wall.tube(add(back,[0,.135,0]),add(end,[0,.135,0]),.061,.061,cap,6)
   }
   wall.tube(add(e,[0,-.22,0]),add(f,[0,-.22,0]),.069,.069,shade(oak,.86),5,true)
   wall.tube(add(e,[0,-.113,0]),add(f,[0,-.113,0]),.045,.045,oak,5)
   const n=Math.max(2,Math.min(hall?13:40,Math.ceil(w/strips/.351)))
   for(let j=0;j<n;j++){
    const t=(j+.47)/n,s=((i+t)/strips-.5)*w
    const tint=shade(color,.91+((i*17+j*11+seed)%8)*.024)
    let prev
    for(let k=0;k<=rows;k++){
     const p=lerpPt(ridge(i,k*side),ridge(i+1,k*side),t)
     const next=add(p,[0,.012,0])
     if(prev)wall.tube(prev,next,.048,.058,tint,4)
     prev=next
    }
    const out=[-v*side*.104,-.024,u*side*.104]
    wall.tube(prev,add(prev,out),.056,.063,cap,5,true)
    if(j%4===0&&s*s<shape.w*shape.w*.199){
     const soffit=lerpPt(e,f,t)
     const y=soffit[1]-top+.106
     wall.tube(at(s*.89,side*(d*.5-.88),y-.343),at(s,side*(d*.5-.083),y-.211),.076,.065,oak,5)
    }
   }
  }
  if(!hall){
   const end=side>0?strips:0,tip=ridge(end,0)
   for(const q of [-1,1]){
    const e=ridge(end,q)
    wall.tube(tip,e,.094,.088,shade(color,.83),5,true)
    wall.tube(add(tip,[0,.081,0]),add(e,[0,.086,0]),.049,.058,cap,5,true)
   }
   wall.tube(tip,add(tip,[u*side*.19,.272,v*side*.19]),.139,.079,ash,6,true)
  }
 }
 return 'ridge'
}
function terrace(m,h,shape,top,site,k,probe){
 const {x,z,a,w,d}=shape,c=cos(a),s=sin(a),b=m.solid,r=rng(k)
 const pos=(t,y,q)=>[x+c*t-s*q,top+y,z+s*t+c*q]
 const probeRect=(t,q,width,depth)=>{
  for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){
   const p=pos(t+width*(i/6-.5),0,q+depth*(j/6-.5))
   if(!pointIn(h.f,p[0],p[2]))return false
  }
  return true
 }
 const ash=site==='wushan'?0x626f6c:0x626860,slate=0x435255,sand=0xafa995
 const square=(t,q,y,width,depth,height,col)=>{
  if(width<.02||depth<.02||!probeRect(t,q,width,depth))return false
  probe?.(t,q,y,width,depth,height)
  b.box(...pos(t,y+height*.5,q),width,height,depth,col,a,2.88,shade(col,1.053))
  return true
 }
 // Low sloped roof screens, kept on the footprint. No new walkable level.
 const wide=w>22&&d>14
 const dark=k===0xa39cda8a
 const layer=dark?0x748074:0x91928a
 const rim=dark?.418:.261
 for(const side of [-1,1]){
  for(const [span,across,run] of [[w,d,0],[d,w,1]]){
   const count=Math.max(1,Math.round(span/5.4)),l=(span-.77)/count
   for(let i=0;i<count;i++){
    const t=(i+.5-count*.5)*l,q=side*(across/2-.45)
    const xx=run?q:t,yy=run?t:q
    if(square(xx,yy,-.02,run?.25:l-.021,run?l-.021:.25,rim,ash))
     square(xx,yy,rim-.024,run?.31:l-.012,run?l-.012:.31,.065,sand)
   }
  }
 }
 if(h.h>=10){
  // Taller service housings are already furnished by roofProfile().
  // Only flank their outer terrace; never place a second core on top.
  for(const side of [-1,1])for(const along of [-.39,-.24,.24,.39]){
   const t=along*w,q=.327*d*side
   if(!square(t,q,-.026,4.43,2.13,.34,ash))continue
   for(const [i,y] of [[0,.04],[1,.69],[2,.52]])square(t+(i-1)*1.339,q,.312,1.262,1.87,.44+y,layer)
  }
  return 'setback'
 }
 const rimW=w-(wide?1.61:1.17),rimD=d-(wide?1.63:1.19)
 square(0,0,-.036,rimW,rimD,.088,dark?0x677369:0x838883)
 if(!wide){
  // Low lakefront kiosks. Horizontal battens and a timber light well.
  const n=w>24?4:2
  for(let i=0;i<n;i++){
   const t=w*(i+.5-n*.5)*.68/n,L=.553*w/n,D=Math.min(2.66,d*.42)
   if(!square(t,0,.045,L,D,.192,slate))continue
   square(t,0,.235,L*.92,D*.79,.224,0x546f70)
   for(let j=-1;j<=1;j++)square(t+L*.426*j,0,.446,.067,D*.84,.084,sand)
  }
  return 'clerestory'
 }
 // The ancillary building behind Wushan: an inset screen, paired shallow
 // lanterns and stepped roof planting. It remains below the pavilion eaves.
 square(.061*w,-.063*d,.044,w*.53,d*.448,.237,slate)
 square(.061*w,-.063*d,.26,w*.49,d*.417,.916,ash)
 square(.061*w,-.063*d,1.15,w*.511,d*.438,.11,0x9d9d87)
 for(const side of [-1,1]){
  const t=.061*w+side*w*.117
  square(t,-.063*d,1.25,w*.206,d*.369,.174,slate)
  square(t,-.063*d,1.404,w*.193,d*.347,.171,0x58706d)
  for(let j=-3;j<=3;j++)square(t,-.063*d+d*j*.053,1.559,w*.204,.093,.102,layer)
  for(let j=0;j<11;j++){
   const s=.061*w+(j-5)*w*.0467
   square(s,-.063*d+d*side*.211,.29,.114,.175,.902,0x93846a)
  }
 }
 for(let j=0;j<2;j++){
  const q=j===0?.334*d:-.365*d
  for(let i=-2;i<=2;i++){
   const t=i*w*.159
   if(!square(t,q,.047,w*.151,1.912,.495,layer))continue
   square(t,q,.523,w*.147,1.847,.074,0x64513a)
   for(let l=0;l<4;l++){
    const t1=t+(l-1.5)*(w*.034),q1=q+r(-.209,.209)
    b.orb(...pos(t1,r(.567,.741),q1),r(.44,.693),r(.286,.674),r(.432,.635),shade(0x637248,r(.75,1.1)),8,5)
   }
  }
 }
 // Integrated screened panels, no signs or invented attraction names.
 for(let j=0;j<18;j++)square(-.374*w,-.27*d+j*.03*d,.04,1.94,.376,.237+j%3*.027,ash)
 return 'planted'
}
export function dressCrown(m,spec,probe=null){
 const {crown,house,top,shape}=spec
 if(!crown||!shape||!spec.st||crownSignature(house)!==crown.fingerprint||house.feature||house.arcade)return false
 if(spec.local)return roofLattice(m,shape,house,top,crown.site,crown.fingerprint)
 return terrace(m,house,shape,top,crown.site,crown.fingerprint,probe)
}


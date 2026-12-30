// Dot03 / all sections, plants and wet footprints follow Park01's original bank.
// Units are metres. No invented dry land, walk meshes, vehicle paths or piers.
// Small water-contact data are stored next to each visible 20 m detail cell.
import {rng,parallel,along,shade,tint,TAU,cos,sin,clamp} from './math.js'
import {bedAt,ribbon,oval,limestone} from './dot03-botany.js'

function trace(touches,x,z,r,kind){
 touches.push(x,z,r,kind)
}
function safe(w,x,z){
 return w.lake(x,z)&&!w.path(x,z,true,-.64)&&!w.building(x,z,true)&&!w.collision(x,z,true,.18)
}

// A cane is a tapered, creased ribbon with its own droop and specular ridge.
// The short secondary blades, seed stems and floating shed leaves anchor the
// long blades to the small pool under the roots.
export function leafBasin(m,w,touches,x,z,h,seed,a=0,thin=false){
 const profile=bedAt(x,z),urban=profile[3]==='urban'
 const fronds=m.mat('leaves'),hue=tint(profile[5],0x89a34c,.38)
 const r=rng(seed)
 const scale=clamp(h,.57,1.45)*(urban?.82:1)
 const reach=r(.12,.19)*scale
 trace(touches,x,z,reach+.118,1)
 const n=thin?7:13
 for(let i=0;i<n;i++){
  const ang=a+2.4*i+r(-.26,.26),s=reach*r(.15,.96)
  const u=x+cos(ang)*s,v=z+sin(ang)*s
  const len=scale*r(.139,.393)
  ribbon(fronds,u,-.052,v,ang,r(.06,.38)*scale,len,r(.008,.024),.024+len*.41,shade(hue,r(.68,1.07)),3)
 }
 const heads=(thin?0:1)+(r()<.3?1:0)
 for(let i=0;i<heads;i++){
  const ang=a+r(-2,1.6),len=r(.73,1.18)*scale,d=r(.083,.42)
  const U=cos(ang),V=sin(ang),y0=-.042
  const s=[x,y0,z],t=[x+U*d,y0+len,z+V*d]
  fronds.tube(s,t,.0065,.0037,0x6d7144,4,false,true)
  const stem=0x96763d,gold=profile[6]
  for(let k=0;k<7;k++){
   const u=k/7,dir=ang+2.4*k
   const root=[t[0]-U*d*u*.113,t[1]-len*u*.113,t[2]-V*d*u*.113]
   oval(fronds,root,dir,.057*u+.024,.121*(1.-u*.51),.018-u*.004,
    shade(tint(stem,gold,r(.49,1)),r(.85,1.31)))
  }
 }
 const count=thin?3:7
 const flotsam=m.mat('lotus')
 for(let i=0;i<count;i++){
  const ang=r(0,TAU),s=r(.22,.86)
  const u=x+s*cos(ang),v=z+s*sin(ang)
  if(!safe(w,u,v))continue
  // Slim fallen leaves, never a random particle stream.
  const alpha=ang+r(-.96,.54),length=r(.059,.186)
  const col=tint(hue,profile[6],r(.13,.85))
  oval(flotsam,[u,.012+r(0,.006),v],alpha,length,r(.004,.009),length*r(.16,.34),shade(col,r(.77,1.08)))
 }
}

function coping(m,e,u,v,side,r,urban){
 const face=m.mat('stone')
 const point=(d,y,out)=>{
  const [x,z]=parallel(e,d,out*side)
  return [x,y,z]
 }
 // The new face sits 1.5–2.2 cm proud of the long, continuous backing
 // strip. A narrow gap reveals the older stone instead of a black hole.
 const base=shade(tint(0xb2b3a0,0xd1cdb5,r()),r(.88,1.03))
 const h=1.16+r(.0,.006)
 const lip=urban?.291:.254
 const W=(v-u)*.448,O=r(.023,.634),S=r(0,.9),normal=[-side*e.dz,0,side*e.dx]
 const block=(depth0,depth1,y0,y1,col,bright,normal)=>{
  face.quad(point(u,y0,depth0),point(v,y0,depth0),point(v,y1,depth1),point(u,y1,depth1),col,
   W,.44*Math.hypot(y0-y1,depth0-depth1),normal,O,S,bright)
 }
 block(-.236,lip-.024,h,h,base,shade(base,.97),[0,1,0])
 block(lip-.024,lip,h,h-.028,shade(base,1.084),base,[normal[0]*.71,.71,normal[2]*.71])
 block(lip,lip,h-.028,.981,base,shade(base,.69),normal)
 block(lip,.026,.981,.975,shade(base,.63),shade(base,.51),[0,-1,0])
 const w=m.mat('wall')
 for(let row=0;row<2;row++){
  const spl=urban?.57:.45
  const low=row?spl:-.056,high=row?.957:spl-.012
  const out=r(.025,.053)
  const stain=tint(0x8b9076,0xbfc0a2,r(.34,.83))
  w.quad(point(u,low,out),point(v,low,out),point(v,high,out-.013),point(u,high,out-.013),
    shade(stain,row?.81:.34),W*.862,(high-low)*.44,normal,O,S,shade(stain,row?.87:.82))
 }
 // The end faces make the edge a volume even at oblique angles.
 for(const d of [u,v]){
  const n=[e.dx*(d===u?-1:1),0,e.dz*(d===u?-1:1)]
  face.quad(point(d,h-.026,lip),point(d,h-.026,-.223),point(d,.978,-.223),point(d,.978,lip),
    shade(base,.65),.192,.061,n,.2,.5)
 }
}

function tidalStone(m,w,touches,r,x,z,max){
 const n=Math.floor(r(2,6)),b=m.mat('rock')
 for(let j=0;j<n;j++){
  const t=r(.0,TAU),d=r(.12,.69)*max
  const u=j?x+d*cos(t):x,v=j?z+d*sin(t):z
  if(!safe(w,u,v))continue
  const rad=(j?r(.096,.37):r(.52,.89))*max
  limestone(b,u,j?-.029:r(-.08,.027),v,rad,r)
  trace(touches,u,v,rad*.85,2)
 }
}

function hedge(m,w,r,x,z,profile,a){
 if(w.lake(x,z)||w.hardscape(x,z)||w.path(x,z,false,-.23)||w.building(x,z)||w.collision(x,z,false,.09))return
 const b=m.mat('leaves')
 const y=w.ground(x,z)
 const h=profile[3]==='urban'?.16:.34
 const shade0=tint(0x5e743d,profile[5],.62)
 for(let k=0;k<12;k++){
  const angle=a+2.399*k,sw=r(.03,.183),d=r(.08,.224)
  const X=x+sw*cos(angle),Z=z+sw*sin(angle)
  const rise=h*r(.47,1.18)
  const c=shade(tint(shade0,profile[6],r(.01,.29)),r(.64,1.14))
  ribbon(b,X,y-.027,Z,angle,d,rise,r(.012,.027),rise*.28,c,3,r(-.024,.029))
  if(k%3===1)oval(b,[X,y+.018,Z],angle,d,.037,.066,c)
 }
}

// Visiting the four corners as well as the centre is sufficient because
// w.shore is a 32 m grid with 5 m overlap. A segment belongs to its
// midpoint cell only; generated joints and plant coordinates are immutable.
export function littoral(m,w,i,j,size,touches){
 const X=i*size,Z=j*size,edges=new Set()
 for(const u of [0,.5,1])for(const v of [0,.5,1])for(const e of w.shore.at(X+size*u,Z+size*v))edges.add(e)
 for(const e of edges){
  if(e.len<.13||Math.max(e.x,e.bx)<X||Math.min(e.x,e.bx)>X+size||Math.max(e.z,e.bz)<Z||Math.min(e.z,e.bz)>Z+size)continue
  const bays=Math.max(1,Math.round(e.len/1.31))
  const length=e.len/bays
  for(let k=0;k<bays;k++){
   const d=(k+.5)*length
   const [x,z]=along(e,d,0)
   if(x<X||x>=X+size||z<Z||z>=Z+size)continue
   const left=w.lake(...along(e,d,.218)),right=w.lake(...along(e,d,-.218))
   if(left===right||w.path(x,z,true,-.35)||w.building(x,z,true)||w.collision(x,z,true,.19))continue
   const dir=left?1:-1
   const seed=(x*7838291+z*5173849)|0,r=rng(seed)
   const profile=bedAt(x,z),urban=profile[3]==='urban'
   if(length>.45)coping(m,e,k*length+.009,(k+1)*length-.009,dir,r,urban)
   const strength=urban?.43:clamp(profile[4],.52,1.21)
   const edgeBend=.5+.5*cos(x*.471+z*.339+sin(x*.96+z*.43))
   const density=(.28+.72*edgeBend)*strength
   const [u,v]=along(e,d,dir*r(.213,.64))
   const a=Math.atan2(dir*e.dx,-dir*e.dz)
   if(r()<density*.972&&safe(w,u,v))tidalStone(m,w,touches,r,u,v,urban?.55:r(.56,1.35))
   if(r()<density*.77){
    const [x1,z1]=along(e,d+r(-.41,.41),dir*r(.35,1.42))
    if(safe(w,x1,z1))leafBasin(m,w,touches,x1,z1,r(.56,.98),seed^377538,a,true)
   }
   if(r()<(urban?.76:.91)){
    const [x1,z1]=along(e,d,dir*r(-.82,-.42))
    hedge(m,w,r,x1,z1,profile,a)
   }
  }
 }
}


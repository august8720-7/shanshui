import {verge05} from './dot05-understory.js'
import {isPaved} from './dot03-soil.js'
import {MeadowRing} from './dot03-meadow-stream.js'
import {leafBasin,littoral} from './dot03-estuary.js'
import {willowCurtain} from './dot03-canopy.js'
import {pavingEdges} from './dot02-garden.js'
import {limestone as rock,microMeadow,silkSedge as sedge} from './dot03-botany.js'
import * as T from 'three'
import {Model,Tiles,add,lathePt,lerpPt} from './mesh.js'
import {TAU,PI,rng,shade,sin,cos,atan2,mix,hypot,floor,min,max,clamp,pointIn,tint,along} from './math.js'
import {bush} from './trees.js'
import {pavilion} from './architecture.js'
import {plaque,bench} from './focus.js'

function pad(m,x,y,z,r,a,rand,near){
 const b=m.mat('lotus'),n=near?19:9
 const col=shade(tint(0x267453,0x94b943,rand()),rand(.68,1))
 const slope=rand(-.34,.34),low=rand(.09,.24)
 let i0=b.vertex([x,y,z],[0,1,0],shade(col,.69),.5,.5)
 for(let j=0;j<=n;j++){
  const ang=a+TAU*j/n,A=sin(ang),B=cos(ang)
  const rr=r*rand(.92,1.063)*(j===0||j===n?.52:1)
  const u=x+A*rr,v=z+B*rr
  const h=max(.038,y+rr*(.074+low*sin(3*ang)+slope*A))
  const ii=b.vertex([u,h,v],[A*.36,1,B*.36],shade(col,rand(.94,1.26)),A*.47+.5,B*.47+.5)
  if(j)b.ind.push(i0,ii-1,ii)
 }
 if(y>.17&&near)m.solid.tube([x+.022,-.05,z],[x,y,z],.012,.009,0x66823b,4,false)
}
function bloom(m,x,y,z,r,rand){
 const b=m.mat('petals'),s=m.solid
 s.tube([x-.047,-.08,z-.035],[x,y,z],r*.052,r*.034,0x83a448,5,false)
 const pink=rand()>.15
 for(let i=0;i<20;i++){
  const a=i*2.39996,bent=i/20,w=r*(.29-.12*bent)
  const a1=sin(a),a2=cos(a)
  const f=(u,v,d)=>[x+a1*u*r+a2*d*w,y+v*r,z+a2*u*r-a1*d*w]
  const p=f(0,0,0),q=f(.56-.36*bent,.33+.31*bent,1),s1=f(.56-.36*bent,.33+.31*bent,-1),u=f(.97-.68*bent,.46+.73*bent,0),l=f(.43-.32*bent,.2+.26*bent,0)
  const base=0xffdee0,c=pink?shade(0xfb7da6,rand(.77,1.05)):0xffefe2
  const n=[a1*.64,.75,a2*.64]
  const ix=b.vertex(p,n,base,.5,0)
  b.vertex(q,n,tint(base,c,.63),1,.48);b.vertex(u,n,c,.5,1);b.vertex(s1,n,tint(base,c,.46),0,.48);b.vertex(l,n,0xffedd7,.5,.5)
  b.ind.push(ix,ix+1,ix+4,ix+1,ix+2,ix+4,ix+2,ix+3,ix+4,ix+3,ix,ix+4)
 }
 s.post(x,y,z,r*.162,r*.43,0xffcd45,r*.22,7)
}
function lotus(m,w,x,z,rx,rz,count,seed,rate=.115,far=false){
 const r=rng(seed)
 for(let i=0;i<count;i++){
  const a=r(0,TAU),d=Math.sqrt(r()),X=x+rx*cos(a)*d,Z=z+rz*sin(a)*d
  if(!w.lake(X,Z)||w.path(X,Z,true,-.5)||w.building(X,Z,true))continue
  const h=r()<.46?r(.033,.104):r(.122,.55)
  pad(m,X,h,Z,r(.205,.468),a,r,!far)
  if(r()<rate)bloom(m,X+.23,max(.49,h+.3)+r(.05,.34),Z,r(.096,.165),r)
 }
}
function willowBranch(m,x,z,y,dir,len,seed,drop=2.1){
 const bark=m.mat('bark'),spray=m.mat('spray'),leaf=m.mat('foliage'),r=rng(seed)
 const pt=(d,h,s=0)=>[x+cos(dir)*d-sin(dir)*s,y+h,z+sin(dir)*d+cos(dir)*s]
 let base=pt(0,0)
 const c=0xa79d8d
 for(let j=0;j<5;j++){
  const t=(j+1)/5,q=pt(t*len,1.8*Math.sin(t*2.52)+t*.59,.34*sin(t*4.34))
  bark.tube(base,q,.207*(1-j*.179),.207*(1-(j+1)*.179),c,8,false,true,1.67)
  if(j>=1)for(let k=0;k<6;k++){
   const t1=r(.09,1),p=lerpPt(base,q,t1)
   const a=dir+r(-1.7,1.7),l=r(.67,2.1)
   const u=add(p,[cos(a)*l,r(-.24,1.61),sin(a)*l])
   bark.tube(p,u,.06,.019,c,5)
   for(let t=0;t<7;t++){
    const a1=r(0,TAU),d=r(.24,1.32),delta=[cos(a1)*d,r(-.16,.67),sin(a1)*d]
    const root=add(u,delta),w=r(.34,.78)
    const q=add(root,[cos(a)*r(.15,.5),-r(drop*.46,drop*1.26),sin(a)*r(.11,.41)])
    let v=[sin(a1)*w,0,cos(a1)*w]
    const b=add(root,[cos(a1)*.42,r(.45,1.02),sin(a1)*.46])
    leaf.quad(add(u,v,-1),add(u,v),add(b,v),add(b,v,-1),shade(0xadd299,r(.72,1.01)),1,1,[0,.78,.32])
    willowCurtain(spray,root,q,v,a1,shade(0xb7d39c,r(.72,1.1)),.52+.21*cos(a1),4)
   }
  }
  base=q
 }
}
function ancientWillow(m,w,x,z,angle,len,h=4.74,drop=2.65){
 const y=w.ground(x,z),b=m.mat('bark')
 const a=[x,y-.34,z],q=add(a,[cos(angle)*.47,2.44,sin(angle)*.47]),u=add(q,[cos(angle)*.96,h-2.16,sin(angle)*.96])
 b.tube(a,q,.46,.275,0x967f69,10,false,true,2.3)
 b.tube(q,u,.28,.212,0xa2836e,9,false,true,2.13)
 for(let i=0;i<6;i++){
  const pp=lathePt(x,y-.07,z,.77,i*TAU/6)
  b.tube([x,y+.67,z],pp,.313,.088,0x8b7256,6)
 }
 willowBranch(m,u[0],u[2],u[1],angle,len,248,drop)
 willowBranch(m,u[0],u[2],u[1],angle+1.48,len*.74,41,drop*.88)
 willowBranch(m,u[0],u[2],u[1]+1.3,angle-1.26,len*.72,531,drop*.9)
 w.block(x,z,.42,'tree')
}
const beds=[
 [781.1,1022,5.53,2.81,274,381,.124],[786.19,1019,3.84,3.17,188,631,.114],
 [780.78,1044.4,4.34,9.67,286,260,.081],[784.3,1092.44,4.21,11.54,263,587,.116],
 [791.9,1117,4.06,6.06,203,547,.115],
 [-992.71,1858.75,4.28,2.32,73,521,.136],[-1004.41,1860,4.85,3.28,115,11,.083],
 [-1036.4,1781.65,7.1,6.62,282,711,.112],[-943.2,1741.42,9.2,6.16,262,142,.097],
 [-1440,-736,19.66,14.53,1377,65,.057],[-1452,-767,21,13,1220,76,.076],
 [-1420,-728,12.74,21.62,764,613,.046],[-1430,-761,22.54,16,1134,877,.06],
 [466.1,-1826.47,33,29,1760,36,.034],[504,-1812.9,10,14,890,48,.048],
 [-36,-1025.67,13,11.5,377,581,.045],[-175,559,6.6,4.5,123,611,.121],
 [-812.2,-163.5,9.77,9,382,369,.08],[-849,-165,8,10,354,752,.049],
 [-306,1328,7,10,272,243,.066],[855,353,9,13,243,311,.051]
]
export function gardens(w,mats){
 const root=new T.Group();root.name='园林 · 荷塘与垂柳'
 let tiles=new Tiles(80)
 const seed=rng(837)
 for(const group of beds)lotus(tiles.tile(group[0],group[1]),w,...group)
 for(const f of w.wet){
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(let i=0;i<f.length;i+=2){x0=min(x0,f[i]);x1=max(x1,f[i]);z0=min(z0,f[i+1]);z1=max(z1,f[i+1])}
  for(let x=x0;x<x1;x+=6)for(let z=z0;z<z1;z+=5){
   if(!pointIn(f,x,z)||!w.lake(x,z)||seed()<.17)continue
   lotus(tiles.tile(x,z),w,x,z,seed(1.3,4.5),seed(1.7,3.6),13,Math.floor(x*3+z*9),.01,true)
  }
 }
 const lilies=new T.Group();lilies.name='荷塘'
 tiles.build(mats,lilies,'荷花与岸景',true,304);root.add(lilies)
 tiles=new Tiles(80)
 const willow=tiles.tile(791,1020)
 ancientWillow(willow,w,791.93,1018.65,2.84,4.93,4.43,2.89)
 ancientWillow(willow,w,795.14,1024.41,1.91,4.25,4.69,2.66)
 ancientWillow(tiles.tile(-992,1869),w,-991.91,1868.67,-1.85,5.9,4.2,2.6)
 ancientWillow(tiles.tile(-1007,1860),w,-1007.87,1861.68,-1.25,4.3,4.61,2.61)
 ancientWillow(tiles.tile(-1447,-736),w,-1447.2,-735.4,-.45,4.9,4.31,2.47)
 bench(willow,798.28,1.12,1027.2,1.21)
 const park=tiles.tile(802,1013)
 plaque(park,'长桥公园',802.2,2.43,1013.85,-.85,2.16)
 for(const [x,z] of [[802.7,1013.23],[801.7,1014.47]])park.mat('beam').post(x,1.08,z,.08,1.59,0x754e32,.08,6)
 // Waterside garden beds with reeds.
 for(const [X,Z,reach] of [[-987,1745,139],[821,1065,138],[-1428,-737,112],[480,-1770,96],[-440,1228,122]]){
  for(const e of w.coast){
   if(hypot(e.x-X,e.z-Z)>reach)continue
   for(let t=seed(.21,.98);t<e.len;t+=seed(2.4,5)){
    const [x0,z0]=along(e,t,1)
    const side=w.lake(x0,z0)?-1:1
    const [x,z]=along(e,t,side*seed(.73,2.3))
    if(w.path(x,z,false,-.31)||w.lake(x,z)||w.building(x,z))continue
    bush(tiles.tile(x,z),x,w.ground(x,z)-.03,z,seed(.82,1.57),seed(.66,1.27),seed,seed()<.06?3:0,10)
   }
  }
 }
 tiles.build(mats,root,'荷花与岸景',true,304)
 return root
}
function flower(m,x,y,z,r){
 const c=[0xfbd5cc,0xf0e397,0xb997c9,0xf5f3d1,0xe79992][floor(r(0,5))]
 for(let j=0;j<5;j++){
  const u=x+r(-.16,.16),v=z+r(-.16,.16),h=y+r(.16,.49),l=r(.029,.067)
  m.solid.tube([u,y,v],[u,h,v],.006,.004,0x578139,3)
  const b=m.mat('petals')
  for(let k=0;k<5;k++){
   const a=k*TAU/5,q=a+.96
   b.tri([u,h,v],[u+l*sin(a),h+.025,v+l*cos(a)],[u+l*sin(q),h+.012,v+l*cos(q)],c)
  }
 }
}
// Keep high frequency geometry local to the visitor. Each seeded tile can be recreated on a return trip.
export class Understory{
 constructor(w,mats,art05=false){
  this.w=w;this.mats=mats;this.art05=art05;this.root=new T.Group();this.root.name='近景草木与湖石'
  this.pool=new Map();this.size=20;this.at='';this.ring=new MeadowRing(this)
 }
 update(cam,complete=true){this.ring.update(cam,complete)}
 dispose(){this.ring.dispose()}
 create(i,j){
  const touches=[]
  const m=new Model(),b=m.mat('leaves'),w=this.w,r=rng(i*18203+j*23891+19806)
  for(let k=0;k<300;k++){
   let x=(i+r())*this.size,z=(j+r())*this.size
   if(w.lake(x,z)){
    let dist=w.bankDist(x,z)
    if(dist<2.14&&!w.path(x,z,true,-.62)&&!w.building(x,z,true)){
     if(dist<1.05&&r()<.55){
      const width=r(.29,1.29)
      rock(m.mat('rock'),x,.053,z,width,r)
      touches.push(x,z,width*.85,2)
     }
     if(r()<.64){
      const h=r(.61,1.55)
      leafBasin(m,w,touches,x,z,h,(x*621397+z*492285)|0)
      for(let k=0;k<3;k++)sedge(b,x,-.021,z,h,1.025,k*TAU/3+r(-.25,.25),0xb7c07b)
     }
    }
    continue
   }
   if(w.path(x,z,false,-.18)||w.hardscape(x,z)||isPaved(w,x,z))continue
   const y=w.ground(x,z)
   let h=r(.127,.46)*(.76+.235*sin(x*.83+z*.91))
   let col=shade(0xddea98,r(.59,1.07))
   for(let k=0;k<2;k++){
    const width=r(.74,1.27),angle=k*PI*.5+r(-1,1)
    if(this.art05)verge05(b,w,x,y,z,h,width,angle,k,sedge)
    else sedge(b,x,y-.048,z,h,width,angle,col)
   }
   if(r()<.053)flower(m,x,y,z,r)
   if(r()<.047&&w.bankDist(x,z)>3)bush(m,x,y,z,r(.38,.92),r(.37,.76),r,0,7)
  }
  pavingEdges(m,w,i,j,this.size)
  microMeadow(m,w,i,j,this.size)
  littoral(m,w,i,j,this.size,touches)
  const piece=m.build(this.mats,'湖岸细部 '+i+'·'+j,false)
  piece.userData.xhWet=touches
  return piece
 }
}

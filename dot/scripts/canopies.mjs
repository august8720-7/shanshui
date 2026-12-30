import sharp from 'sharp'
import {rng,shade,TAU,tint,sin,cos,clamp,mix,abs,min,max,sqrt,PI} from '../src/math.js'
// Orthographic leaf and branch atlas. Project the same small 3D copse into sun space first
// so clusters cast shadows on each other. It replaces individual meshes only at a distance.
const S=512,N=4,pixels=Buffer.alloc(S*N*S*N*4)
const out='public/materials/canopies.webp'
for(let row=0;row<N;row++)for(let kind=0;kind<N;kind++){
 const r=rng(175+row*93+kind*36)
 const layer=new Float32Array(S*S).fill(-1000),light=new Float32Array(S*S).fill(-1000)
 const objects=[]
 const willow=kind===1,conifer=kind===2,autumn=kind===3
 const leaves=[0x789959,0x9cba5f,0x548464,0x8da55c][kind]
 const bark=0x796650
 function dot(x,y,z,s,stretch,c){
  objects.push(x,y,z,s,stretch,c)
 }
 function line(p,q,W,w,col=bark){
  const d=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])/1.1)
  const hue=shade(col,r(.7,1))
  for(let j=0;j<=d;j++){
   const t=j/d;dot(mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t),mix(W,w,t),1.08,hue)
  }
 }
 function mass(x,y,z,l,a=1){
  const local=shade(leaves,r(.84,1.14))
  for(let j=0;j<7;j++){
   const az=r(0,TAU),pitch=r(-.64,.72),k=l*r(.08,.81)
   const X=x+k*sin(az),Z=z+k*cos(az),Y=y+pitch*l*a
   const R=l*r(.31,.73)
   for(let i=0;i<R*R*.68;i++){
    const d=r(.07,1),q=r(0,TAU),u=r(-1,1),v=sqrt(1-u*u)
    const xx=X+R*sin(q)*v*d,zz=Z+R*cos(q)*v*d,yy=Y+u*d*R*a
    const col=shade(local,r(.6,1.31)*(.82-u*.25))
    dot(xx,yy,zz,r(.8,2.7),r(.53,1.15),col)
   }
  }
 }
 function tuft(p,d){
  const l=r(38,76)*d
  mass(...p,l*.77,willow?.55:.85)
  if(willow)for(let i=0;i<26;i++){
   const a=r(0,TAU),s=r(.23,1)
   const x=p[0]+cos(a)*s*l,z=p[2]+sin(a)*s*l
   let len=min(481-p[1],r(89,198)*(1.1-r(0,.29)))
   let u=p[1]-r(-9,18),q=0,tilt=r(-.18,.2)
   const c=shade(leaves,r(.72,1.26))
   while(q<len){
    const b=q/len
    const dx=tilt*q+7*sin(q*.031+a)+4*cos(q*.055+a*1.63)
    const w=(1-b)*6+1.5
    dot(x+dx+r(-w,w),u+q,z+r(-3,3),r(.7,1.78),r(1.3,3.89),shade(c,r(.7,1.2)))
    q+=r(.26,1.66)
   }
  }
 }
 const lean=r(-22,22)
 let o=[256,508,0],bas=[256+lean*.46,423,r(-6,6)],tr=[256+lean,willow?352:361,0]
 line(o,bas,12,9);line(bas,tr,9,8)
 if(conifer){
  line(tr,[248,38,0],8,1)
  for(let j=0;j<125;j++){
   const a=j*2.3999,t=j/125
   const p=[mix(248,tr[0],t),44+t*306,0],R=18+(148+row*9)*Math.pow(t,.74)*r(.47,1.04)
   const q=[p[0]+R*cos(a),p[1]+r(-18,22),R*sin(a)]
   line(p,q,2.1,.6)
   mass(q[0],q[1],q[2],14+t*32,.54)
   mass(mix(p[0],q[0],.53),mix(p[1],q[1],.53),q[2]*.54,16+t*33,.54)
  }
 }else{
  const start=r(0,TAU)
  for(let i=0;i<13;i++){
   const u=i/13,az=i*2.3999+start+r(-.39,.39)
   const reach=130*Math.sqrt(1-u)*r(.68,1.1)
   const up=mix(r(39,86),r(218,254),u)
   const elbow=[tr[0]+reach*.58*cos(az+.17),tr[1]-up*.54+r(-14,14),reach*.58*sin(az+.17)]
   const end=[tr[0]+reach*cos(az),tr[1]-up,reach*sin(az)]
   line(tr,elbow,5.4,3.8);line(elbow,end,3.8,2.3)
   for(let j=-1;j<=1;j++){
    const a=az+j*1.26+r(-.66,.64),len=r(20,43)
    const k=r(.48,1)
    const fork=[mix(elbow[0],end[0],k),mix(elbow[1],end[1],k),mix(elbow[2],end[2],k)]
    let head=[end[0]+cos(a)*len,end[1]-r(7,54),end[2]+sin(a)*len]
    head[0]=clamp(head[0],68,442)
    head[1]=max(68,head[1])
    line(fork,head,2.28,1.1)
    const span=willow?.86:r(.81,1.04)
    tuft(head,span)
    if(!willow)for(let k=0;k<3;k++){
     const q=a+k*2.4
     const b=[clamp(head[0]+cos(q)*36,48,463),max(48,head[1]+r(-11,39)),head[2]+sin(q)*31]
     line(head,b,1.3,.4)
     mass(...b,r(19,36),r(.72,1.1))
    }
   }
  }
 }
 // Rasterize the sun depth and camera depth. A few pixels of transparent padding protect mipmaps.
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<objects.length;i+=6){
   const x=objects[i],y=objects[i+1],z=objects[i+2]
   const u=.65*(x-256)-.76*z,v=.76*(x-256)+.65*z
   const lx=u*.82+256,ly=(v*.793+(y-256)*.61)*.75+256,lz=v*.61-(y-256)*.793
   const X=pass?x:lx,Y=pass?y:ly,Z=pass?z:lz
   const R=objects[i+3],H=R*objects[i+4]
   const dep=pass?layer:light
   let col=objects[i+5]
   if(pass){
    const m=(ly|0)*S+(lx|0)
    let d=0
    for(const a of [m,m-3,m+3,m-S,m+S])d+=light[a]<lz+5.4?.20:0
    col=shade(col,(.52+.61*d)*clamp(.97-(y-230)*.0016,.6,1.33))
   }
   for(let j=max(2,Math.ceil(Y-H));j<=Y+H&&j<S-2;j++){
    const hw=sqrt(max(0,1-((j-Y)/H)**2))*R
    for(let k=max(2,Math.ceil(X-hw));k<=X+hw&&k<S-2;k++){
     const id=j*S+k
     if(dep[id]>Z)continue
     dep[id]=Z
     if(pass){
      const off=4*((j+row*S)*S*N+k+kind*S)
      pixels[off]=col>>16;pixels[off+1]=(col>>8)&255;pixels[off+2]=col&255;pixels[off+3]=255
     }
    }
   }
  }
 }
 console.log(kind,row,objects.length/6)
}
await sharp(pixels,{raw:{width:S*N,height:S*N,channels:4}}).webp({quality:87,alphaQuality:95}).toFile(out)

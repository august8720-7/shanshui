import {liftHallSize,alpineHall} from './station-families.js'
// Scenic reconstruction, NOT construction or access data. Coordinates, line count and route
// sampling remain in lifts.js. Positive local Z faces the cable at either end of the line.
import {kit,finish,roof,plaque,contact,surfaces} from './models-kit.js'
const {slate,ashlar,plaster,window:glass,timber,granite,iron,paving}=finish
const ironwork=0x3a4445,steel=0x657372,ash=0x99978d,wall=0xb7ad9b,screen=0x34494a,cream=0xdcd7c6,wood=0x8b6043,teak=0xb07748,basalt=0x706f65
const sides=[-1,1]
export function stationBuilder(T,group,height){
 const K=kit(T),{local,V,box:B,panel:F,quad:Q,tri,beam,transform}=K
 return function station(p,dir,i,mid,name,upper){
  const angle=-Math.atan2(dir.x,dir.z),id='station:'+name
  const back=()=>local(p.x,p.y,p.z,angle)
  const frame=(x,y,z,a=0)=>{back();const t=transform(x,y,z);local(t.x,t.y,t.z,angle+a)}
  const [W,D]=liftHallSize(i,upper,mid),a=W/2,b=D/2,wide=i===3,train=i===4
  const floor=wide?-8.44:train?-.48:-5.48
  const col=[0x475653,0x4e624e,0x565c57,0x544d43,0x784d3f][i]
  back()
  const terrain=(x,z)=>{const c=transform(x,0,z);return height(c.x,c.z)-p.y}
  // Ground-support segments terminate below the local DEM, not at an assumed uniform terrain plane.
  function plinth(x,z,w,d,top,tint=basalt){
   let base=top-.7
   for(let s of sides)for(let t of sides)base=Math.min(base,terrain(x+w*s/2,z+d*t/2)-.94)
   // On a deep fall use a thin headstock on separate stepped footings.
   // The corner minimum is NOT an appropriate foundation height for the whole facade.
   const depth=top-base,apron=depth>7.4?Math.min(2.25,1.04+depth*.056):depth
   B(x,top-.5*apron,z,w,apron,d,tint,ashlar)
   B(x,top-.16,z,w+.13,.144,d+.15,0x9c978c,granite)
   B(x,top-apron+.11,z,w+.12,.192,d+.14,0x5a5e59,ashlar)
   if(depth<7.41){
    if(apron>3.9){
      B(x,top-2.9,z,w+.07,.135,d+.09,0x656862,ashlar)
      B(x,top-2.77,z,w+.14,.098,d+.18,0xaba490,granite)
    }
    return
   }
   const deck=top-apron+.035,nx=w<4.8?1:Math.max(2,Math.ceil(w/6.6)),nz=d<4.7?1:Math.max(2,Math.ceil(d/7.2))
   const foot=(k,n,m)=>n===1?0:(k/(n-1)-.5)*(m-2.26)
   const grid=[]
   for(let j=0;j<nz;j++){
    let row=[];grid.push(row)
    for(let i=0;i<nx;i++){
      const a=x+foot(i,nx,w),b=z+foot(j,nz,d),h=terrain(a,b),c=deck-h
      row.push({a,b,h})
      const wx=nx===1?Math.max(1.23,w*.54):1.03,wz=nz===1?Math.max(1.21,d*.52):1.02
      if(c<.45)continue
      B(a,(deck+h-.77)*.5,b,wx,c+.77,wz,0x8e8c80,ashlar)
      B(a,deck-.37,b,wx+.77,.818,wz+.78,0x938f7e,ashlar)
      B(a,deck-.91,b,wx+.45,.28,wz+.448,0x545b58,iron)
      B(a,h-.29,b,wx+.936,2.14,wz+.94,0x73756d,granite)
      B(a,h+.832,b,wx+.683,.26,wz+.71,0xa8a28f,ashlar)
      B(a,h+1.037,b,wx+.337,.161,wz+.32,0x5a615e,iron)
      if(c>7.5)for(let y=deck-5.34;y>h+1.48;y-=5.34)
        B(a,y,b,wx+.21,.345,wz+.21,0x586463,iron)
    }
   }
   function brace(u,v){
     const high=deck-.8,low=Math.max(u.h,v.h)+.982,D=high-low
     if(D<1.8)return
     let count=Math.max(1,Math.round(D/5.3))
     for(let i=0;i<count;i++){
       let t=high-i*D/count,b=t-D/count
       const bar=(y,L)=>beam(V(u.a,y,u.b),V(v.a,y,v.b),L,L,0x4b5756,iron,4,true)
       bar(t,.341);if(i===count-1)bar(b,.271)
       beam(V(u.a,t,u.b),V(v.a,b,v.b),.212,.212,0x677371,iron,4,true)
       beam(V(v.a,t,v.b),V(u.a,b,u.b),.212,.212,0x677371,iron,4,true)
     }
   }
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
     if(j>0&&(i===0||i===nx-1))brace(grid[j-1][i],grid[j][i])
     if(i>0&&(j===0||j===nz-1))brace(grid[j][i-1],grid[j][i])
   }
  }
  function railing(x,z,y,len,n=7){
   for(let j=0;j<=n;j++)B(x-len/2+len*j/n,y+.54,z,.071,1.086,.071,ironwork,iron)
   for(let j of [0,1,2])B(x,y+.28+j*.389,z,len+.08,j===2?.087:.047,.067,j===2?wood:steel,iron)
  }
  function windows(x,y,z,w,h,n,c=teak){
   const m=w/n
   B(x,y,z-.059,w+.19,h+.164,.163,ironwork,iron)
   for(let j=0;j<n;j++){
    let u=x-w/2+(j+.5)*m
    F(u,y,z+.042,m-.093,h-.098,j%3?screen:0x45616a,glass)
    B(u-m*.5,y,z+.092,.102,h+.18,.224,c,iron)
   }
   B(x+w*.5,y,z+.092,.102,h+.18,.224,c,iron)
   B(x,y+h*.24,z+.057,w+.08,.082,.093,steel,iron)
   B(x,y-h*.5-.071,z+.066,w+.277,.153,.43,ash,granite)
  }
  function sign(x,y,z,w,h,rot=0){
   frame(x,y,z,rot);B(0,0,0,w+.17,h+.17,.173,ironwork,iron)
   plaque(T,group,transform(0,0,.103),angle+rot,name,w,h,name,id)
   back()
  }
  // No slab spans the open cable vestibule: the DEM-based approach can fall steeply toward
  // the outer lip (at the upper station the pilot cable is already 4.4 m lower 14.8 m out).
  if(i!==0){
    alpineHall({K,T,p,group,angle,id,name,upper,i,W,D,floor,back,frame,terrain,plinth,windows,railing,sign})
  }else if(i===0&&upper){
   // East line, Shiba Luohan: shallow terraces descending from the ridge, staggered eaves,
   // dark masonry, recessed horizontal glazing and an open cantilever above the gorge.
   plinth(0,-10.1,27.18,11.7,-5.62,0x777468)
   B(0,-5.49,-10.69,28.64,.57,12.69,0x90897a,ashlar)
   B(0,-1.84,-10.51,27.66,6.93,11.95,0x9c9887,ashlar)
   windows(0,-2.47,-4.471,22.3,3.62,11,wood)
   B(0,1.552,-10.34,29.36,.47,13.49,ironwork,iron)
   B(0,1.793,-10.39,28.89,.107,13.14,0x807d6c,paving)
   // A low set-back ridge light, visually independent from the boarding level.
   B(-2.78,2.98,-11.4,20.6,2.34,8.4,wall,ashlar)
   windows(-2.8,3.18,-7.134,19.71,1.42,11,teak)
   B(-2.8,4.294,-11.4,21.53,.409,9.28,0x4a5050,iron)
   B(-2.8,4.527,-11.4,21.19,.099,8.94,0x8e8b7c,paving)
   for(let j=0;j<=5;j++)B(-2.8,4.58,-15.33+1.566*j,21.14,.061,.068,steel,iron)
   for(const s of sides){
    const inner=6.77,x=s*10.91
    // Deep flank abutments and stepped buttresses read as one recessed hillside structure.
    plinth(x,-3.26,7.06,13.87,-5.58,basalt)
    plinth(x-s*.63,6.44,5.843,6.38,-6.28,0x716d60)
    plinth(x-s*.87,11.408,5.24,3.92,-7.2,0x79776b)
    for(let j=0;j<4;j++){
     const z=2.91+j*3.26,h=2.93+j*.61,ax=s*(13.94-.39*j)
     beam(V(ax,-5.595,z),V(ax*.807,-5.595-h,z-.77),.57,.441,0x606b65,iron,4,true)
     B(ax,-5.73,z,1.45,.366,1.2,0xa29d8e,granite)
    }
    B(s*11.21,-5.457,.4,9.26,.75,31.318,basalt,ashlar)
    B(s*11.21,-5.05,.4,9.379,.197,31.37,0xa29a89,paving)
    B(s*10.943,-2.435,1.52,7.49,5.64,25.47,0x9f9885,ashlar)
    B(s*11.04,.502,1.515,8.94,.51,26.57,0x414b4b,iron)
    B(s*11.04,.817,1.515,8.79,.123,26.38,0xa4987e,paving)
    B(s*10.986,-2.023,14.282,7.06,4.18,.43,wood,timber)
    windows(s*10.986,-2.18,14.557,5.648,2.923,3,teak)
    for(let z=-10.68;z<14;z+=3.063)B(s*6.995,-2.27,z,.415,5.254,.37,wood,timber)
    frame(s*14.742,-2.28,1.485,-s*Math.PI/2)
    windows(0,.743,.035,23.84,1.725,13,0x72584b)
    for(let j=-6;j<=6;j++)B(j*1.893,-1.293,.077,.125,2.51,.33,0x837764,ashlar)
    B(0,1.947,.25,26.352,.229,.995,0x614538,timber)
    B(0,2.084,.254,26.32,.101,.97,0xa79673,granite)
    railing(0,1.041,-2.7,26.18,17)
    back()
    railing(s*11.13,15.76,-4.94,8.751,5)
    // Back and upper ledges.
    frame(s*15.063,.885,1.381,-s*Math.PI/2);railing(0,0,0,25.95,15);back()
   }
   // Raised glass-and-timber cross span over the two cable openings.
   B(0,1.001,4.04,14.358,.457,19.671,ironwork,iron)
   B(0,1.873,3.91,14.12,1.489,19.372,0x8b7354,timber)
   windows(0,1.885,13.701,13.517,1.196,8,teak)
   B(0,2.772,3.96,15.05,.332,20.43,0x465354,iron)
   B(0,2.949,3.96,14.741,.074,20.132,0x999382,paving)
   for(let j=-3;j<=3;j++)B(j*1.992,3.011,3.96,.062,.061,20.13,0x6c726c,iron)
   for(let j=0;j<7;j++)B(0,.743,-4.39+2.93*j,14.07,.38,.409,0x705542,timber)
   for(let s of sides)B(s*3.71,.361,4.04,.261,.237,19.54,steel,iron)
   sign(0,1.896,14.084,7.81,1.261)
   sign(-15.372,-3.135,4.26,6.213,1.02,Math.PI/2)
   // Glazing, coping and deep eaves on the mountain side. No extra path is drawn.
   frame(0,-1.95,-16.545,Math.PI)
   windows(0,0,0,24.18,3.349,12,0x635043)
   B(0,1.87,.51,25.02,.301,1.15,0x4c5853,iron)
   for(let j=-5;j<=5;j++)B(j*2.27,-1.626,.516,.171,3.77,.227,0x706558,timber)
   back()
   sign(1.59,-.91,-17.264,6.64,.967,Math.PI)
  }else if(mid){
   // Jiutian turning station: two recessed galleries and a folded, rock-like canopy.
   // The middle is a through opening; it has NO new stairs, exit, or implied alighting.
   for(let s of sides){
    for(let j=0;j<4;j++){
     const z=-17.95+12*j
     plinth(s*14.463,z,3.131,10.226,-6.78,0x747064)
     B(s*14.31,-6.691,z,5.512,.693,12.83,ash,ashlar)
    }
    B(s*14.54,-3.117,0,3.62,6.649,47.04,0xa39e8f,ashlar)
    frame(s*16.42,-2.18,0,-s*Math.PI*.5)
    windows(0,0,0,44.81,3.24,19,0x596262);back()
    for(let j=-2;j<=2;j++){
     const z=j*9.305
     beam(V(s*16.17,-6.42,z-4.04),V(s*16.583,1.661,z+3.98),.407,.361,0xb3ae9d,ashlar,4,true)
    }
    for(let j=0;j<7;j++)B(s*12.782,-3.089,-22.71+j*7.575,.344,6.981,.551,ironwork,iron)
   }
   for(let j=0;j<3;j++){
    const z=-24.1+16.11*j,h=[2.91,5.418,3.851][j],x=[-6.303,5.189,-3.584][j]
    const A=V(-17.214,1.404,z),B0=V(17.214,.867,z),C=V(17.214,1.637,z+16.28),D0=V(-17.214,.756,z+16.28)
    const E=V(x,h,z),F0=V(x+.773,h+.49,z+16.28)
    for(let [u,v] of [[A,D0],[B0,C]]){
      Q(u,v,F0,E,j%2?0x77786b:0x676c68,granite)
      beam(u,v,.28,.28,0x414a48,iron,5,true)
      beam(u,E,.38,.38,0x8d8c81,ashlar,5,true)
      beam(v,F0,.36,.36,0x8d8c81,ashlar,5,true)
      for(let k=1;k<=6;k++)beam(u.clone().lerp(v,k/7),E.clone().lerp(F0,k/7),.065,.065,0x646c65,iron,4)
    }
    tri(A,E,B0,0x9d998c,ashlar);tri(C,F0,D0,0xaaa499,ashlar)
    B(0,.59,z+.301,34.452,.587,.711,ironwork,iron)
    B(0,.59,z+16.103,34.452,.587,.711,ironwork,iron)
   }
   sign(0,1.639,24.607,6.741,1.038)
   sign(0,1.639,-24.607,6.741,1.038,Math.PI)
  }else{
   const east=true,span=6.17
   const front=b-.95,rear=-b+.952,y=4.11
   // Open portals at both tracks. East lower station references the whitewashed Hui gables.
   if(!train){
    plinth(0,rear+1.683,W-1.754,3.47,floor-.322,0x868276)
    B(0,(floor+y)*.5,rear+1.442,W-.768,y-floor,2.89,cream,plaster)
    windows(0,floor+3.069,rear+2.987,W-3.87,4.21,11,wood)
   }
   for(const s of sides){
    const x=s*(a+span)*.5,w=a-span
    for(let j=0;j<3;j++){
      const z=(-D/3+D*j/3)
      plinth(x,z,w*.764,D/3-.31,floor-.16,0x777469)
    }
    B(x,floor-.132,0,w+.846,.589,D-.134,wall,ashlar)
    B(x,(y+floor)/2,.06,w-.231,y-floor,D-1.892,east?0xe4dfcf:wall,plaster)
    B(x,floor+.58,0,w+.354,1.16,D-.86,0x7c786f,ashlar)
    frame(s*(a-.097),floor+3.696,.017,-s*Math.PI*.5)
    windows(0,0,0,D-4.53,3.109,Math.max(5,Math.round(D/2.622)),wood)
    for(let j=-3;j<=3;j++)B(j*(D-3.87)/6,1.383,.316,.193,4.96,.256,wood,timber)
    B(0,2.599,.299,D-2.455,.214,.799,0x465457,iron)
    back()
    if(east){
     windows(x,floor+4.47,front+.101,w-1.57,4.733,4,wood)
     roof(K,x,y+.587,0,w+1.447,D+.532,1.632,0x495053,.247)
     // Stepped white firewall and slate cap on each flanking block.
     for(let k=-1;k<=1;k++){
       const u=x+k*w/3,h=1.223+(k===0?1.326:.183)
       B(u,y+h*.5,front+.35,w/3+.035,h,.47,0xe9e4db,plaster)
       B(u,y+h,front+.35,w/3+.31,.23,.713,ironwork,iron)
     }
    }else if(w>3.45)windows(x,floor+3.812,front+.126,w-1.37,3.086,Math.max(2,Math.round(w/2.77)),wood)
    if(!train)for(let j=-2;j<=2;j++)B(s*span,(floor+y)/2,j*(b-.801)/2,.306,y-floor,.31,wood,timber)
   }
   if(east){
    B(0,y-.2,0,span*2+.931,.736,D+1.56,ironwork,iron)
    B(0,y+.183,0,span*2+.581,.138,D+1.19,0xb1a588,paving)
    B(0,2.499,b-.921,span*2+.184,2.256,1.11,cream,plaster)
    for(let j=-5;j<=5;j++)B(j*1.104,2.551,b-.236,.065,1.793,.071,wood,timber)
    sign(0,2.521,b+.07,6.923,1.329)
    // Lower station rear elevation is the visitor-side arrival, not a blank wall.
    frame(0,0,-b-.072,Math.PI)
    B(0,floor-.376,1.93,W-1.49,.78,4.11,0x918d7c,ashlar)
    B(0,floor+.044,1.96,W-1.28,.122,4.38,0xc6bba8,paving)
    for(let j=0;j<5;j++)B(0,floor-.055-j*.154,4.24+j*.296,11.12+j*.16,.208,.36,0xb3ac9a,granite)
    windows(0,floor+2.57,.07,W-3.85,4.421,18,0x80563f)
    B(0,floor+2.04,.532,7.78,4.123,.725,0x3c423a,iron)
    for(let n=-2;n<=2;n++){
      F(n*1.434,floor+1.978,.914,1.295,3.53,0x374c4d,glass)
      B(n*1.434,floor+3.193,1.01,1.33,.094,.094,0x6b685d,iron)
      B(n*1.434+.385,floor+1.561,1.047,.057,.79,.065,0xdbbc78,iron)
    }
    for(let s of sides){
      for(let xx of [4.44,8.771,13.21]){
       B(s*xx,floor+2.374,2.962,.284,4.659,.294,0x674637,timber)
       B(s*xx,floor+.389,2.962,.511,.872,.509,0x9d9587,granite)
       B(s*xx,floor+4.458,2.962,.562,.471,.778,0x765642,timber)
      }
      for(let j=0;j<6;j++){
       B(s*(6.21+1.497*j),floor+5.62,.346,1.32,.704,.149,0x4f5c5c,glass)
       B(s*(6.21+1.497*j),floor+6.082,.31,1.56,.103,.367,0x736456,timber)
      }
    }
    roof(K,0,floor+4.91,1.797,W-.04,4.46,1.072,0x454b4e,.289)
    B(0,floor+4.131,4.018,7.86,1.293,.222,0x4f3526,timber)
    back()
    sign(0,floor+4.138,-b-4.25,7.59,1.199,Math.PI)
   }
  }
  back()
  const mesh=K.flush(group,name,id)
  mesh.userData.role='station';mesh.userData.station=name
  const corners=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z])=>{let v=transform(x,0,z);return [v.x,v.z]})
  const shade=contact(T,group,height,corners,Math.max(5,p.y-height(p.x,p.z)),name,id,.596)
  if(shade)shade.userData.role='contact'
 }
}
// The transport-specific add-on is kept independent of the station generator.
export {cabinGeometry,cabinMaterial} from './ropeway-car.js'

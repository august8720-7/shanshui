import {atPath} from './anchors.js'
// Perimeter repairs and scored approach stones. Coordinates are keyed to the
// nine authored octagons and nearby paths in src/districts.js, not a new GIS.
// The cream field and original contrasting runners still show between inlays.
import {PI,TAU,sin,cos,min,max,abs,mix,shade,rng,parallel} from '../../src/math.js'
import {conform} from '../../src/paving.js'
import {course} from './course.js'
import {cell} from './stone.js'

const D=PI/8
// Centre, circumscribed radius, starting angle; dark and pale stone, accent,
// local carving. Only the narrow *inside* runner takes the pressed medallion.
const courts={
 fountain:[1376.9,-1264.5,11.35,D+1.021,0x697977,0xbcbba9,0x977c52,'lake'],
 lei:[290.6,1232.2,43,D,0x6e6b5e,0xada287,0xa68756,'petal'],
 bao:[132.32,-2033.27,11.74,D,0x64645b,0xadac97,0x8f7962,'steps'],
 bell:[187.6,1504.2,17.7,D,0x636358,0xc0b6a0,0x907d54,'lotus'],
 peaks:[-2308.37,-546.4,8.8,D,0x586866,0xb3b7ab,0x6b7261,'peaks'],
 yue:[-1168.24,-1032.08,17.63,.29+D,0x68685d,0xaba695,0x816447,'steps'],
 wushan:[1725.98,677.86,32.2,D+.404,0x657575,0xb9b59f,0x8e8366,'wings'],
 hu:[-224.5,-397.2,13.25,.26,0x667973,0xbac3b7,0x908777,'lake'],
 stele:[-845,-128,5.93,-.25+D,0x6a7471,0xb1b4a9,0x827962,'peaks']
}
const routes={
 // Existing path index, width, first coordinate, start/end in metres.
 // All starts near asphalt stop short of the outermost existing kerb.
 wuzhuang:[[1498,1.8,-1084.37,1878.72,4.63,67.6,'black',.382,1.06,'border']],
 lei:[[3553,6.42,349.8,1291.76,.18,48.5,'salt',.401,1.34],
      [3554,3.87,337.74,1239.23,.05,13.3,'salt',.54,1.13],
      [3555,6.12,290.1,1281.76,.21,17,'salt',.56,1.29]],
 bao:[[3556,2.16,110.21,-2001,.075,31,'fog',.359,1.3,'border']],
 peaks:[[3558,2.75,-2290.33,-543.1,6.96,15.68,'jade',.473,.94]],
 yue:[[3559,4.84,-1178.49,-1003.2,14.07,24.62,'black',.51,1.14],
      [3559,4.84,-1178.49,-1003.2,42.17,52.32,'black',.48,1.21]],
 wushan:[[3560,4.03,1758,606.47,9.21,58.3,'jade',.417,1.24]],
 hu:[[3561,3.51,-207.92,-371.08,.14,23.25,'fog',.578,1.14]]
}
function runner(w,m,spec){
 const [x,z,r,a,dark,light,accent,style]=spec
 if(!w.courtyard||!w.courtyard(x,z))return
 const stone=m.mat('heritageTrim'),s=m.solid,lift=spec===courts.stele?.0056:0
 const rand=rng((x*239+z*891)|0)
 const half=r*sin(D)
 for(let side=0;side<8;side++){
  const t=a+side*PI/4,b=t+PI/4
  // u is a true distance along the outer edge, v is a radial inset.
  const f=(u,v)=>{
   const k=u/(half*2)+.5
   return [x+(r-v)*mix(cos(t),cos(b),k),0,z+(r-v)*mix(sin(t),sin(b),k)]
  }
  const tile=(u,v,U,V,c,j,h=.121)=>{
   const poly=[f(u,v),f(U,v),f(U,V),f(u,V)]
   const [X,Y,W,H]=cell(j&15,rand()>.5,rand()>.5)
   conform(w,stone,poly,[X,Y,X+W,Y,X+W,Y+H,X,Y+H],c,h+lift)
  }
  const line=(u,v,U,V,c,h=.1214)=>{
   const poly=[f(u,v),f(U,v),f(U,V),f(u,V)]
   conform(w,s,poly,[0,0,1,0,1,1,0,1],c,h+lift)
  }
  const N=Math.max(4,Math.ceil(2*half/(r>23?1.314:.89)))
  const inner=r*.18
  for(let j=0;j<N;j++){
   const u=half*(2*j/N-1),U=half*(2*(j+1)/N-1)
   const hue=shade(light,rand(.827,1.006))
   tile(u,.026,U,.279,hue,j*5+side*7)
   tile(u,inner+.033,U,inner+.236,shade(dark,rand(1.04,1.166)),j*3+side)
  }
  for(const [v,dim,tone] of [[.308,.024,dark],[inner+.046,.012,light],[inner+.219,.009,light]]){
   line(-half,v,half,v+dim,tone,.125)
  }
  // A short motif at the middle of each side and, on the two larger
  // terraces only, a smaller version at both shoulders.
  const marks=(r>24?[-.666,0,.666]:[0])
  for(const o of marks){
   const middle=.18*r+.137
   const scale=o===0?1:.754
   const P=(u,v)=>f(o*half+u*scale/.82,middle+v*scale/cos(D))
   const cut=(pts,c,h=.1285)=>conform(w,s,pts.map(([u,v])=>P(u,v)),pts.flatMap(([u,v])=>[u,v]),c,h+lift)
   const bar=(u,v,U,V,c,width=.012,depth=.1285)=>{
    const d=Math.hypot(U-u,V-v)
    if(d<.0001)return
    const dx=width*(V-v)*.5/d,dy=-width*(U-u)*.5/d
    cut([[u+dx,v+dy],[U+dx,V+dy],[U-dx,V-dy],[u-dx,v-dy]],c,depth)
   }
   const stroke=(steps,c,wd=.011,h=.1285)=>{
    for(let i=1;i<steps.length;i++)bar(...steps[i-1],...steps[i],c,wd,h)
   }
   const rhomb=(u,v,xRadius,yRadius,c,h)=>cut([[u-xRadius,v],[u,v-yRadius],[u+xRadius,v],[u,v+yRadius]],c,h)
   for(const sign of [-1,1]){
    bar(sign*.131,0,sign*.381,0,light,.011)
    rhomb(sign*.399,0,.036,.022,accent)
    if(style==='lake'){
     stroke([[.159*sign,.026],[.225*sign,.048],[.327*sign,.044],[.38*sign,.021]],light)
     stroke([[.159*sign,-.026],[.236*sign,-.054],[.323*sign,-.032]],accent)
    }else if(style==='steps'){
     stroke([[.127*sign,-.025],[.127*sign,-.045],[.244*sign,-.045],[.244*sign,.046],[.196*sign,.046],[.196*sign,.028]],light)
    }else if(style==='wings'||style==='peaks'){
     // A shallow double peak cut in cool slate.
     stroke([[.13*sign,.036],[.191*sign,-.054],[.253*sign,.034],[.297*sign,-.024],[.342*sign,.018]],light,.014)
    }
   }
   if(style==='petal'||style==='lotus'){
    for(let j=0;j<8;j++){
     const k=j*PI/4
     const leaf=(a,b=0)=>[cos(k)*a-sin(k)*b,sin(k)*a+cos(k)*b]
     cut([leaf(.017),leaf(.054,-.016),leaf(.081),leaf(.054,.016)],j%2?light:accent)
    }
    rhomb(0,0,.013,.013,light)
   }else{
    rhomb(0,0,.108,.069,light)
    rhomb(0,0,.077,.048,dark,.1316)
    rhomb(0,0,.051,.028,accent,.1348)
   }
  }
 }
}
function run(w,m,route){
 const [ix,width,x,z,start,stop,tone,pitch,block,mode]=route
 const path=atPath(w,ix)
 if(!path||path.type!==0||abs(path.w-width)>.002||abs(path.f[0]-x)>.003||abs(path.f[1]-z)>.003)return
 const veryThin=width<2.2
 for(const e of path.segments){
  const a=max(0,start-e.d),b=min(e.len,stop-e.d)
  if(b<a+.15)continue
  const s=m.solid
  const r=width*.5
  const steep=abs(w.ground(e.bx,e.bz)-w.ground(e.x,e.z))>.14*e.len
  const border=veryThin?.148:width>5?.386:.239
  const kerf=veryThin?.047:.072
  const pitchHere=steep?pitch:pitch*1.167
  course(w,m,e,{start:a,end:b,border,kerf,tone,trim:true,course:pitchHere,block,
   height:.012,half:r-.046,edgesOnly:mode==='border'})
  if(steep){
   // A chisel score across the surface is not a raised step: never add a
   // second staircase, collider, stair wall or hover lip on a steep DEM.
   const N=Math.ceil(e.len/3.45)
   const pt=(u,v)=>{
    const [x,z]=parallel(e,v,u)
    return [x,0,z]
   }
   const cleat=(u,v,U,V,c,h)=>{
    const P=[pt(u,v),pt(U,v),pt(U,V),pt(u,V)]
    conform(w,s,P,[0,0,1,0,1,1,0,1],c,h)
   }
   const half=r-.046-border-kerf-.028
   for(let j=0;j<N;j++){
    const t=max(a,j*e.len/N),T=min(b,(j+1)*e.len/N)
    if(T<=t+.11)continue
    const count=max(1,Math.round((T-t)/pitchHere))
    for(let k=0;k<count;k++){
     const d=t+(T-t)*(k+.108)/count
     if(mode==='border'){
      for(const sign of [-1,1]){
       cleat(sign*half,d,sign*half*.677,d+.025,0x918f80,.0724)
       cleat(sign*half,d+.025,sign*half*.664,d+.036,0x696e68,.0726)
      }
     }else for(const sign of [-1,1]){
      cleat(sign*half,d,sign*half*.42,d+.016,0x999d92,.076)
      cleat(sign*half,d+.019,sign*half*.42,d+.029,0x858c82,.0763)
     }
    }
   }
  }
 }
}
export function forecourt(w,m,id){
 if(!courts[id]&&!routes[id])return
 m.section('stone:'+id,184,b=>{
  if(courts[id])runner(w,b,courts[id])
  for(const seg of routes[id]||[])run(w,b,seg)
 })
}

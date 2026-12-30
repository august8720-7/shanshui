// Distinct visual families for the four older transport systems. The OSM
// outlines are retained separately in station-shapes.js, including conflicts.
// Dimensions below describe the illustration only, never public entrances.
import {roof,finish,plaque} from './models-kit.js'
const {plaster,ashlar,iron,timber,window:glass,paving,slate,granite,lamp}=finish
const black=0x283536,silver=0x778585,fern=0x385c4c,cedar=0x865839,bronze=0x735a41,red=0x944436
const ivory=0xddd7c9,tea=0xba9677,tile=0x495255,fog=0xb1aea5,basalt=0x777369
const sides=[-1,1],pi=Math.PI
export function liftHallSize(i,upper,mid=false){
  if(i===0)return [32,mid?49:36]
  if(i===1)return upper?[17.93,30.76]:[19.12,30.32]
  if(i===2)return upper?[14.984,16.14]:[24.82,26.48]
  if(i===3)return upper?[28.44,30.10]:[25.58,16.49]
  return upper?[12.02,14.46]:[12.88,16.66]
}
export function alpineHall(opts){
 const {K,T,p,group,angle,id,name,upper,i,W,D,floor,back,frame,terrain,plinth,windows,railing,sign}=opts
 const {box:B,quad:Q,panel:F,beam,V,transform}=K
 const a=W*.5,b=D*.5,yun=i===1,yu=i===2,tp=i===3,tram=i===4
 const span=tram?2.85:tp?10.08:5.92
 const top=tram?(upper?4.93:9.28):tp?(upper?4.18:7.638):yun&&!upper?7.053:yu&&!upper?4.026:3.482
 const base=tram?0x656969:yu?0x968575:0x8e9187
 const color=tp?0xe4e0d8:yu?(upper?0xdac7a9:0xb88e66):tram?0x5f6866:ivory
 const accent=tp?red:yu?cedar:tram?silver:fern
 const A=tram?.75:tp?.34:.57
 function trim(x,y,z,w,d,c=accent){
   B(x,y,z,w+.13,.31,d+.12,c,iron)
   B(x,y+.15,z,w+.29,.104,d+.31,c,iron)
   B(x,y-.23,z,w-.06,.12,d-.03,black,iron)
 }
 // Shaded stone masonry contacts follow the terrain on each façade.
 function mass(x,z,w,d,bottom,ceiling,c=color){
   back();plinth(x,z,w-.16,d-.04,bottom-.103,base)
   const h=ceiling-bottom
   B(x,bottom+h*.5,z,w,h,d,c,tram?iron:plaster)
   let low=Math.min(2.34,h*.337)
   B(x,bottom+low*.5,z,w+.115,low,d+.123,base,ashlar)
   B(x,bottom+low+.025,z,w+.185,.137,d+.16,0xb8aa94,granite)
   trim(x,ceiling-.149,z,w,d)
 }
 function band(x,y,z,w,height,n,rotation=0,c=accent){
   frame(x,y,z,rotation);windows(0,0,0,w,height,n,c)
   // Offset perforated fly-screen on an otherwise flat curtain wall.
   const l=w/n
   for(let j=0;j<=n;j++){
      if(j%2===0)B(-w/2+j*l,.012,.297,.093,height+.149,.313,c,iron)
   }
   B(0,height*.5+.125,.256,w+.348,.132,.884,c,iron)
   back()
 }
 function coping(x,y,z,w,d,c=accent){
    trim(x,y,z,w+.35,d+.41,c)
    B(x,y+.159,z,w+.19,.236,d+.181,0x7e8079,paving)
    for(let t of sides){
      B(x,y+.484,z+t*d*.5,w,.39,.161,c,ashlar)
      B(x+t*w*.5,y+.484,z,.161,.39,d,c,ashlar)
    }
 }
 function grid(x,y,z,w,n,c=accent){
   const h=2.1
   for(let j=0;j<n;j++){
     const u=x+w*((j+.5)/n-.5)
     B(u,y,z,w/n*.588,h,.137,black,iron)
     F(u,y,z+.085,w/n*.564,h-.111,0x344951,glass)
     B(u,y+.283,z+.106,w/n*.588,.089,.099,c,iron)
     B(u,y-.36,z+.106,.067,1.29,.098,c,iron)
     B(u,y-h*.5,z+.136,w/n*.599,.139,.389,0xc9c2af,granite)
   }
 }
 function hood(x,z,h,w,form=true){
    // Rear entrance aprons belong to the building model only; no connecting
    // road is inferred through the gap to the measured footway.
    back()
    if(form)plinth(x,z-1.389,w+.421,2.842,h-.131,base)
    frame(x,h,z,pi)
    B(0,-.031,1.374,w+.517,.192,2.92,0xbfb5a0,paving)
    B(0,1.83,.061,w-.392,3.686,.236,black,iron)
    const cnt=Math.max(3,Math.floor(w/1.237)),sw=(w-.646)/cnt
    for(let k=0;k<cnt;k++){
       const xx=sw*(k-(cnt-1)/2)
       F(xx,1.784,.202,sw-.064,3.379,k%3===1?0x56605b:0x344952,glass)
       B(xx,2.787,.262,sw,.08,.097,bronze,iron)
       if(k===Math.floor(cnt/2)||k===Math.floor(cnt/2)-1)B(xx+(k<cnt/2?.37:-.37)*sw,1.265,.299,.047,.69,.104,0xd1b375,iron)
    }
    for(let side of sides){
       const x=side*(w*.5-.318)
       B(x,1.918,2.318,.296,3.867,.284,tp?base:cedar,tp?ashlar:timber)
       B(x,.295,2.318,.514,.688,.529,basalt,granite)
       B(x,3.718,2.318,.597,.328,.602,accent,iron)
       B(x,3.411,1.118,.384,.128,.391,0xf6dbad,lamp)
    }
    if(yu)roof(K,0,4.06,1.389,w+1.077,3.664,1.032,tile,.22)
    else{
       B(0,3.981,1.271,w+.914,.333,3.73,accent,iron)
       B(0,4.173,1.271,w+1.04,.104,3.796,tp?red:0x79817c,iron)
       for(let j=-2;j<=2;j++)B(j*w*.199,3.755,1.412,.16,.168,3.56,0x554d43,iron)
    }
    back()
    sign(x,h+3.992,z-3.284,Math.min(6.38,w*.76),.918,pi)
 }
 // Two glazed wings separated by an open cable gallery. No platform is
 // drawn through the swept vehicle volume, even below steep exit paths.
 back()
 const flankWidth=a-span,front=b-.571
 for(let side of sides){
   const x=side*(span+flankWidth*.5)
   mass(x,0,flankWidth,D-1.142,floor,top)
   const y=floor+Math.min(4.28,(top-floor)*.52),tall=Math.min(3.16,(top-floor)*.389)
   band(x,y,front+.092,flankWidth-.721,tall,Math.max(2,Math.ceil(flankWidth/1.34)))
   band(side*(a+.064),y,0,D-4.273,tall,Math.max(5,Math.round(D/2.63)),-side*pi*.5)
   if(top-y>5.41){
     band(side*(a+.071),top-2.091,0,D-5.482,2.24,Math.max(6,Math.round(D/2.295)),-side*pi*.5)
     band(x,top-2.061,front+.092,flankWidth-.694,2.04,Math.max(2,Math.ceil(flankWidth/1.35)))
   }
   frame(side*(a+.091),floor,0,-side*pi*.5)
   for(let j=-3;j<=3;j++){
     B(j*(D-2.179)/6,(top-floor)*.5,.154,.129,top-floor+.021,.222,accent,iron)
     B(j*(D-2.179)/6,.492,.171,.297,.986,.34,basalt,ashlar)
   }
   back()
   for(let k=0;k<=4;k++){
     const z=(D-1.257)*(.25*k-.5)
     B(side*span,.5*(floor+top),z,.235,top-floor-.2,.344,accent,iron)
     B(side*span,top-.463,z,.507,.727,.674,0x424a42,iron)
   }
   // Inset on the out-of-view rear face; useful for free rotation.
   band(x,y,-front-.121,flankWidth-.631,tall,Math.max(2,Math.ceil(flankWidth/1.36)),pi)
 }
 if(!tram){
   const rear=tp?-b-.73:-b+.391
   // A compact wall set behind the terminal protects the decorative turning cars.
   mass(0,rear,2*span+.13,1.28,floor,top-.112,ivory)
   band(0,floor+3.277,rear+.701,span*1.73,3.12,8,0,bronze)
   band(0,floor+3.188,rear-.699,span*1.807,3.278,8,pi,bronze)
   if(top-floor>10)band(0,top-2.35,rear-.704,span*1.661,2.074,8,pi,accent)
 }
 const openRoof=()=>{
   // Fine exposed trusses above the cable slot end.
   for(let j=0;j<5;j++){
      let z=(D-1.62)*(.25*j-.5)
      B(0,top-.19,z,span*2+.37,.33,.364,black,iron)
      for(let q of sides){
        const x=q*span
        beam(V(x,top-1.98,z),V(x*.873,top-.381,z),.105,.105,silver,iron,4,true)
      }
   }
   B(0,top-.115,b-.354,W+.15,.603,.584,accent,iron)
   B(0,top+.117,b-.212,W+.347,.165,.842,black,iron)
   sign(0,top-.272,b+.18,Math.min(6.484,W*.423),.99)
 }
 openRoof()
 if(yun&&upper){
    // White Goose New Station: OSM way 64621394 records two levels and a flat roof.
    coping(0,top+.256,0,W+1.114,D+.872)
    const rear=-b-2.782
    mass(0,rear,W-1.582,4.364,floor-.04,top,0xceccbc)
    band(0,floor+2.31,rear-2.26,W-2.771,2.44,9,pi,fern)
    band(0,floor+6.14,rear-2.266,W-2.719,2.887,9,pi,bronze)
    coping(0,top+.167,rear,W-.856,4.542)
    hood(0,rear-2.31,floor,8.273)
    B(-2.28,top+1.031,-3.632,6.17,1.521,5.943,0x88a09b,iron)
    for(let j=0;j<5;j++)B(-2.28,top+1.17,-.591-j*.101,5.891,.107,.146,black,iron)
    for(let s of sides)B(s*6.54,top+.87,1.58,.317,.975,22.793,silver,iron)
 }else if(yun){
    // The older, overlapping OSM envelope 214865667 suggests the western
    // concourse. It is retained as a separate source, not treated as a second station.
    const x=-19.519,z=-10.97,w=18.93,d=37.817,h=floor-3.204,high=top-1.739
    mass(x,z,w,d,h,high,0xe4e0d0)
    for(let j=0;j<3;j++){
       band(x,h+2.77+j*4.216,z-d/2-.096,w-2.278,2.729,9,pi,fern)
       band(x-w/2-.112,h+2.77+j*4.216,z,d-2.5,2.682,16,pi/2,fern)
    }
    roof(K,x,high+.256,z,w+1.281,d+1.778,2.433,tile,.321)
    B(0,top+.097,0,W,.312,D,0x6a7473,iron)
    roof(K,0,top+.53,0,W+1.623,D+2.272,2.73,tile,.264)
    const rear=-b-5.323
    mass(-1.235,rear,17.671,10.341,h,top-2.538,0xdadccf)
    band(-1.24,h+6.489,rear-5.277,15.803,3.155,9,pi)
    coping(-1.246,top-2.498,rear,18.36,10.36,fern)
    hood(-1.236,rear-5.232,h,10.694)
    hood(x,z-d*.5-.12,h,11.026)
    for(let k=0;k<3;k++){
       B(x+(k-1)*5.98,high-2.375,z+d*.5+.099,.256,4.895,.326,fern,iron)
    }
    band(x,high-2.51,z+d*.5+.085,w-3.742,3.066,9,0)
 }else if(yu&&upper){
    roof(K,0,top+.368,0,W+1.694,D+1.582,2.33,tile,.227)
    // Thin lintel at the surveyed edge; the path comes within 12m.
    const q=-b-.325
    frame(0,floor,q,pi)
    B(0,1.847,.19,6.997,3.75,.412,black,iron)
    for(let t=-2;t<=2;t++)F(t*1.258,1.852,.41,1.181,3.421,screenHue(t),glass)
    B(0,4.026,.276,8.68,.498,.95,cedar,timber);back()
    sign(0,floor+4.259,q-.832,5.06,.997,pi)
    B(0,floor+.053,q-.127,7.075,.177,1.597,0xc5b19b,paving)
    band(0,floor+6.35,q-.037,W-3.568,2.06,8,pi)
 }else if(yu){
    // Ciguang: ochre blocks, one taller volume and interlocking tile roofs
    // seen in Huangshan Tourism's ypsd/1 gallery; proportions are illustrative.
    roof(K,0,top+.25,0,W+.8,D+1.068,2.911,0x474e51,.159)
    const x=9.49,z=-5.09,w=13.31,d=19.093,upperTop=top+6.379
    B(x,top+3.099,z,w,6.687,d,tea,plaster)
    band(x,top+3.199,z-d/2-.091,w-3.04,2.644,6,pi)
    band(x+w/2+.10,top+3.159,z,d-3.27,2.607,8,-pi/2)
    trim(x,upperTop,z,w,d,0x643821)
    roof(K,x,upperTop+.414,z,w+1.42,d+1.284,2.177,tile,.22)
    mass(16.494,-5.38,8.523,19.278,floor,top,0xc29f7b)
    band(16.494,floor+3.296,-15.129,7.434,3.11,4,pi,cedar)
    band(20.844,floor+3.448,-5.39,16.383,3.133,8,-pi/2,cedar)
    roof(K,16.116,top+.298,-5.435,10.07,20.53,1.882,tile,.189)
    const R=-b-1.426
    mass(-1.097,R,19.65,3.773,floor,floor+7.698,0xc9a584)
    band(-1.099,floor+5.718,R-1.987,17.813,2.486,11,pi)
    roof(K,-1.124,floor+7.939,R,21.14,5.718,1.324,tile,.168)
    hood(1.08,R-1.961,floor,11.31)
    frame(-7.23,0,R+1.67,pi)
    B(0,floor+3.198,0,5.475,6.45,5.08,0xb88f6b,plaster)
    B(0,floor+3.031,2.628,3.197,3.041,.166,0x615c51,granite)
    roof(K,0,floor+6.692,0,6.381,6.29,1.28,tile,.126);back()
 }else if(tp){
    const ceiling=top+.365
    coping(0,ceiling,0,W+.896,D+.813,red)
    if(upper){
       const u=-19.411,z=-2.811,w=10.662,d=24.968
       mass(u,z,w,d,floor,top+.587,ivory)
       band(u,top-2.31,z+d/2+.09,w-1.55,2.653,5,0,bronze)
       band(u,floor+3.46,z-d/2-.11,w-1.612,3.142,5,pi)
       band(u-w/2-.096,floor+3.888,z,d-2.931,3.392,11,pi/2)
       roof(K,u,top+.773,z,w+1.21,d+1.36,1.855,0x7e4c41,.145)
       hood(2.55,-b-1.46,floor+.184,9.185)
       B(0,top+1.83,-3.575,14.68,2.556,12.675,ivory,plaster)
       band(0,top+1.954,2.793,12.89,1.693,7,0)
       coping(0,top+3.156,-3.575,15.474,12.986,red)
    }else{
       // HSTD tpsd 2/3: the visible inscription identifies the Songgu
       // side. Recessed vertical windows and vermilion bands distinguish it.
       const u=-2.973,z=-2.881,w=15.979,d=10.561,H=top+11.182
       B(u,top+5.807,z,w,11.072,d,0xe7e4d9,plaster)
       for(let side of sides){
          frame(u,top+5.74,z+side*(d/2+.115),side<0?pi:0)
          for(let j=0;j<2;j++)grid(0,-3.766+j*3.394,0,w-4.019,3,bronze)
          back()
          band(u,H-1.719,z+side*(d/2+.141),w-2.147,1.62,8,side<0?pi:0,0x9a7564)
          frame(u+side*(w/2+.112),top+5.64,z,-side*pi/2)
          for(let j=-1;j<=1;j++)grid(0,j*3.378,0,d-2.25,2,bronze)
          back()
       }
       coping(u,H,z,w+.711,d+.817,red)
       const rear=-b-6.89,lo=floor-6.951
       mass(0,rear,24.7,11.171,lo,floor+3.314,0xe5e2d8)
       band(0,lo+6.922,rear-5.69,22.615,2.726,13,pi,bronze)
       coping(0,floor+3.51,rear,25.245,11.578,red)
       band(0,floor+6.673,-b-1.427,19.36,2.319,10,pi,0xab9177)
       band(0,floor+11.784,-b-1.426,19.551,2.235,10,pi,0xab9177)
       hood(0,rear-5.735,lo,9.368)
       frame(u+w/2-.916,top+5.86,z-d/2-.133,pi)
       plaque(T,group,transform(0,0,.035),angle+pi,'太平索道',.759,5.869,name,id,true)
       back()
       for(let t of [-1,1])B(u+5.81*t,H+1.772,z,.106,3.062,.106,silver,iron)
    }
 }else{
    // Short winter-closed ground railway: a tall upslope portal at only
    // one end. Inclined service canopy and stepped viewing windows.
    const high=upper?5.98:9.597,low=upper?5.366:5.297
    const front=upper?low:high,rear=upper?high:low
    function at(x,z,y=0){return V(x,rear+(z+b)/D*(front-rear)+y,z)}
    for(let j=0;j<6;j++){
       const x=(j/6-.5)*(W+1.045),q=((j+1)/6-.5)*(W+1.045)
       Q(at(x,-b-.521),at(x,b+.521),at(q,b+.521),at(q,-b-.521),j===2||j===3?0x425659:0x4c5156,j===2||j===3?glass:iron)
       beam(at(x,-b-.522),at(x,b+.524),.097,.097,0x313b3e,iron,5)
    }
    // Narrow fenced platform, recessed side portal, slats at the landing.
    for(let s of sides){
       const x=s*(a-.104)
       frame(x,2.137,0,-s*pi/2)
       for(let j=-3;j<=3;j++)B(j*1.87,.153,.497,.157,4.732,.169,0x474333,iron)
       B(0,.177,.398,4.66,4.195,.519,0x354445,iron)
       for(let t of [-1,1])F(t*.991,.143,.681,1.9,3.786,0x395461,glass)
       B(0,2.382,.991,5.484,.248,1.833,0x65574d,iron)
       back();beam(at(x,-b),at(x,b),.202,.204,black,iron,5)
    }
    sign(-.087,rear-.421,-b-.68,5.472,.984,pi)
 }
 back()
}
function screenHue(j){return j%2?0x374b53:0x475352}


import {frontage} from './hotel-terrace.js'
import {courtGarden,brush} from './alpine-garden.js'
// OSM building rings are invariant. Heights/roof partitions are architectural studies, not surveys.
import {buildings} from './models-geometry.js'
import {kit,finish,roof,contact,plaque,rng} from './models-kit.js'
const {slate,ashlar,plaster,room:glass,timber,granite,iron,leaf,paving}=finish
const ink=0x343c3f,wood=0x664537,edge=0x82786a,stone=0xaaa28d,ivory=0xe6dbc2,pi=Math.PI
import {hotelSpecs as specs} from './hotel-schema.js'
import {hotelBounds} from './hotel-bounds.js'
// Chamfered grounds, stone guardians, terraced planter and recessed two-storey portico.
function forecourt(K,name,id,hotels,T,angle,register,height){
 const {V,world,box:B,panel:F,post:C,beam,oval:O,lathe:L,quad}=K,seed=rng(33913)
 // Local DEM remains available for the garden stones; the arcades do not add paths.
 const alt=(x,z)=>{let p=K.transform(x,0,z);return height(p.x,p.z)-p.y}
 const title=name+' · 窗框与门廊'
 function lion(x,z,s){
  const grey=0x999b92,dark=0x6b6a60,light=0xb0aca0
  B(x,.231,z,.83,.183,.89,dark,granite)
  B(x,.415,z,.733,.27,.782,grey,granite)
  B(x,.55,z,.84,.109,.87,light,granite)
  B(x,.641,z,.74,.08,.79,dark,granite)
  O(x,.972,z-.061,.302,.374,.314,grey,granite,10)
  O(x,1.18,z+.05,.281,.353,.273,grey,granite)
  O(x,1.412,z+.14,.269,.269,.238,light,granite,10)
  for(let t of [-1,1]){
   O(x+t*.184,.839,z-.174,.178,.199,.184,dark,granite)
   O(x+t*.143,.884,z+.174,.091,.257,.117,grey,granite)
   O(x+t*.16,.743,z+.225,.116,.076,.147,light,granite)
   O(x+t*.11,1.469,z+.351,.055,.047,.032,dark,granite)
   O(x+t*.11,1.46,z+.374,.019,.019,.019,0x41423a)
   O(x+t*.218,1.61,z+.075,.078,.11,.081,grey,granite)
   for(let k=-1;k<=1;k++)O(x+t*.16+k*.049,.737,z+.351,.034,.042,.047,grey,granite,6,3)
  }
  for(let n=0;n<14;n++){
   let a=n*pi/7
   O(x+Math.sin(a)*.275,1.432+Math.cos(a)*.263,z+.062,.084,.099,.097,n%2?dark:grey,granite,7,4)
  }
  O(x,1.37,z+.383,.148,.089,.082,grey,granite)
  O(x,1.411,z+.443,.079,.051,.037,dark,granite)
  O(x,1.317,z+.401,.112,.017,.031,dark,granite)
  O(x,1.281,z+.36,.118,.051,.061,light,granite)
  O(x+s*.201,.81,z+.32,.103,.103,.103,dark,granite,10)
 }
 const garden=brush(K,71894)
 function hedge(x,z,r){
    garden.shrub(x,x>2.3&&x<3.25?1.024:.611,z,r*1.18,.42+seed()*.203,seed()>.7)
 }
 // Porch within the existing 7.8m facade. The mapped approach ends at local (+.70,+4.60).
 // No structure crosses the path's centreline past that point. The platform is not a new nav link.
 B(0,-1.45,2.355,7.79,3.08,4.70,0x857b6c,ashlar)
 B(-2.142,-1.51,5.4,3.38,3.2,1.68,0x7f796a,ashlar)
 B(2.97,-1.51,5.32,1.73,3.2,1.68,0x7f796a,ashlar)
 B(0,.093,2.35,7.77,.124,4.70,0xb7ac99,paving)
 B(-2.142,.099,5.414,3.4,.116,1.654,0xb7ac99,paving)
 B(2.97,.099,5.31,1.73,.116,1.65,0xb7ac99,paving)
 for(let j=0;j<3;j++){
   const w=6.49+j*.24
   B(0,.466-j*.125,1.457+j*.186,w,.167,2.28+j*.35,0xbab3a4,granite)
   B(0,.503-j*.125,2.59+j*.36,w+.03,.071,.112,0xd6cfbd,granite)
 }
 courtGarden(K,alt)
 // Full-height framing behind the canopy, darker ashlar to either side of the lobby.
 B(0,2.043,.2,7.67,3.34,.24,0x7e7769,ashlar,.75)
 B(0,1.89,.345,4.27,2.98,.11,ink,iron)
 for(let s of [-1,1]){
  const t=s*.81
  F(t,1.922,.408,1.513,2.72,0x1b2928,finish.lobby,.84)
  B(s*1.62,1.938,.447,.103,2.757,.149,0x463a34,timber)
  B(s*.034,1.938,.447,.056,2.757,.136,0x302d2a,timber)
  B(s*.111,1.773,.571,.042,.82,.046,0xe5b775,iron)
  for(let a of [-1,1])B(s*.111,1.773+a*.39,.51,.051,.049,.173,0x98816c,iron)
  B(s*2.855,1.86,.424,1.68,2.88,.201,0xb9a98f,plaster,.67)
  for(let k=-4;k<=4;k++)B(s*2.96+k*.17,1.895,.534,.064,2.42,.07,0x665347,timber,.7)
  for(let x of [1.92,3.44]){
   C(s*x,1.929,1.622,.154,3.05,ink,timber,12)
   C(s*x,.652,1.622,.261,.339,stone,granite,10)
   C(s*x,.832,1.622,.215,.088,0x8d897d,granite,10)
   B(s*x,3.26,1.622,.43,.298,.462,ink,timber)
   B(s*x,3.428,1.622,.747,.101,.59,0x936c43,timber)
  }
  B(s*1.914,1.989,1.793,.242,2.51,.063,0x303531,timber)
  for(let j=-1;j<=1;j++)B(s*1.914,j*1.06+1.989,1.833,.15,.018,.019,0xb39b71,iron)
  lion(s*2.52,3.74,s)
  B(s*3.414,.332,4.878,.733,.4,2.57,0x686758,ashlar)
  B(s*3.414,.562,4.878,.809,.116,2.65,stone,granite)
  for(let k=0;k<4;k++)hedge(s*3.414,3.96+.63*k,.31)
  if(s>0){
   B(3.628,1.10,3.363,.494,1.32,5.69,0x877f70,ashlar)
   B(3.628,1.833,3.363,.549,.15,5.69,0xbaaf96,granite)
   for(let k=0;k<13;k++)garden.shrub(3.63,1.902,.69+k*.425,.266,.284+seed()*.196,k===7)
  }
  // Low, warm wall lights in the visual study only.
  B(s*2.862,2.469,.726,.23,.39,.209,ink,iron)
  B(s*2.862,2.487,.844,.146,.263,.056,0xf3dba0,finish.lamp)
 }
 B(0,3.464,3.126,4.34,.263,.381,ink,timber)
 // Uphill stone coping covers the exposed DEM edge; narrow axial gap is left for the mapped end point.
 B(2.724,.42,5.006,1.36,.66,2.09,0x8c846f,ashlar)
 B(2.724,.756,5.006,1.436,.119,2.151,0xc7b99c,granite)
 B(2.867,.66,5.873,1.12,.51,.54,0x847f75,ashlar)
 B(2.867,.965,5.873,1.16,.117,.56,0xc1b799,granite)
 for(let i=0;i<5;i++)hedge(2.43+i*.178,5.921,.21)
 for(let i=0;i<3;i++){
  B(-.84,.408,4.721+.591*i,.124,.579,.124,0x4b4840,timber)
  B(-.84,.173,4.721+.591*i,.21,.171,.217,edge,granite)
 }
 B(-.84,.674,5.321,.154,.084,1.354,0x76533b,timber)
 B(-.84,.393,5.321,.061,.039,1.31,ink,iron)
 B(0,3.52,1.51,7.53,.29,2.83,ink,timber)
 B(0,3.267,3.317,3.97,.693,.177,0x35251f,timber)
 register(plaque(T,hotels,world(V(0,3.267,3.42)),angle,'排云型旅',3.826,.611,title,id),205)
 roof(K,0,3.966,1.57,8.23,3.52,.59,0x475454,.426,true)
 // Overhanging top eave with a continuous soffit, open central sightline and slim slatted backing.
 B(0,7.095,2.288,7.689,.32,4.99,0x423834,timber)
 for(let i=-8;i<=8;i++)B(.438*i,6.879,2.413,.119,.14,4.75,0x715442,timber)
 B(0,7.187,4.805,7.763,.456,.218,ink,iron)
 for(let i=-3;i<=3;i++)B(i*1.047,6.78,4.49,.136,.152,.469,0x5e4837,timber)
}
// Each lower curtain bay is a textured, inset opening; close-up bars are their own LOD.
export function hotelLayer({T,height},hotels,register){
 const K=kit(T),{V,local,tri,box:B,panel:F,beam,post}=K
 const glassTones=[0x2a4346,0x37565c,0x3b545c,0x3f5257,0x294243,0x50696d,0x395762]
 for(const [id,name,floors,wall,tile,front,wings] of specs){
  let seed=rng(id),points=buildings[id],hero=id===133585163,section=name.startsWith('排云'),poly=points.map(p=>new T.Vector2(...p))
  const angleSign=T.ShapeUtils.area(poly)>0?pi:0,[x,z]=wings[0]
  const entry=hotelBounds[id],y=hero?height(-195,-298):entry?.level??height(x,z),H=floors*3.52+.36
  const title=name+' · 窗框与门廊',roofBase=y+H
  const frame=section?ink:id===133585081?0x694c3c:id===133585083?0x52483b:0x57483e
  local();const top=points.map(([x,z])=>V(x,roofBase,z))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(poly,[]))tri(top[a],top[b],top[c],tile,slate)
  for(const [xx,zz,w,d,r] of wings){
   const rear=hero&&zz===-313
   local(xx,y+(rear?7.04:0),zz,r)
   roof(K,0,H+.35,0,w+1.47,d+1.56,Math.min(d*.185,4.2),tile,section?.49:.34,hero)
  }
  // Keep the conflicting west hotel footprint intact: section-lens.js cuts a temporary window
  // only in walk mode, without changing the building survey or implying a surveyed gate.
  function walls(cb){
   for(let k=0;k<points.length;k++){
    const [a,b]=points[k],[c,d]=points[(k+1)%points.length],w=Math.hypot(c-a,d-b),r=Math.atan2(d-b,c-a)+angleSign
    local((a+c)/2,y,(b+d)/2,r);cb(w,k,r,Math.min(-.3,height(a,b)-y,height(c,d)-y,height((a+c)/2,(b+d)/2)-y)-1.3)
   }
  }
  // Two wings pinch a bend. Do not narrow the actual graph or offset its centreline.
  // Walls and mullions remain on the inside of the measured footprint at these bays.
  const againstWalk=k=>(id===705333635 && (k===0||k===1))||(id===705333634&&(k===0||k===4||k===5))
  walls((w,k,r,depth)=>{
   if(againstWalk(k)){
     B(0,depth*.5,-.17,w,-depth,.316,0x827c6e,ashlar)
     B(0,H*.5,-.17,w,H,.314,wall,plaster)
     for(let f=0;f<floors;f++){
       const dh=3.52*f,cols=Math.max(1,Math.round(w/3.45)),cell=w/cols
       F(0,dh+3.365,-.003,w,.296,frame,timber)
       for(let i=0;i<cols;i++){
         const u=(i+.5)*cell-w*.5,p=K.transform(u,dh+1.09,0)
         if(height(p.x,p.z)>p.y){F(u,dh+1.594,-.01,cell,3.2,0x958977,ashlar,.84);continue}
         F(u,dh+1.887,-.009,cell*.819,2.131,ink,timber)
         F(u,dh+1.887,-.005,cell*.725,1.991,glassTones[i%glassTones.length],glass)
         F(u,dh+1.887,-.002,.069,2.02,ink,iron)
         F(u,dh+2.521,-.002,cell*.734,.059,ink,iron)
       }
     }
     return
   }
   const lower=0
   if(!lower){
     B(0,depth/2,0,w+.035,-depth,.389,0x827c6e,ashlar)
     if(depth< -2.7){
       const thick=id===1320213401?.039:.154
       for(let band=-2.341;band>depth+.21;band-=2.732){
         B(0,band-.044,.137,w+.07,.211,.129+thick,0x706e63,ashlar)
         B(0,band+.071,.155,w+.084,.078,.153+thick,0xaa9c82,granite)
       }
       if(w>4.5){
         let n=Math.ceil(w/4.67)
         for(let i=0;i<n;i++){
           let u=w*((i+.5)/n-.5),foot=K.transform(u,0,.31),bottom=height(foot.x,foot.z)-foot.y-.33
           if(bottom> -1.04)continue
           B(u,bottom*.5,.196,.367,-bottom,thick,0x807961,ashlar)
           B(u,-.274,.197,.471,.578,.052+thick,0xaaa18c,granite)
           B(u,-.59,.211,.436,.073,.067+thick,0x675e4d,iron)
         }
       }
     }
   }
   B(0,(H+lower)/2,0,w+.016,H-lower,.31,wall,plaster)
   B(0,H-.063,0,w+.42,.44,.832,frame,timber)
   B(0,H-.324,.27,w+.121,.119,.289,edge,iron)
   if(!lower){
    B(0,.255,.035,w,.51,.4,0x918a79,ashlar)
    B(0,.524,.139,w,.078,.25,0xb9ad95,granite)
   }
   for(let f=lower?2:0;f<floors;f++){
    // Soft ambient occlusion under the string course.
    const y1=3.52*f
    F(0,y1+3.026,.164,w,.808,wall,plaster,[.99,.99,.36,.36])
    B(0,y1+3.486,.126,w+.104,.229,.376,section?frame:edge,timber)
    if(w>2.43&&!(k===front&&(f===0||entry&&Math.abs((y1+1.79)-(entry.y+1.67))<3.03)))F(0,y1+1.92,.17,w-.61,section?2.07:1.58,0x485c60,glass,.76)
   }
  })
  // Paiyun: retain the stepped rear mass from V12 but finish both sides, not a floating slab.
  function rear(cb){
   if(!hero)return
   for(let s of [-1,1]){
    for(let side of [false,true]){
     const a=-.15,u=side?s*18.2:0,v=side?0:s*12.15
     local(-209+u*Math.cos(a)-v*Math.sin(a),y+H,-313+u*Math.sin(a)+v*Math.cos(a),a+(side?-s*pi*.5:s<0?pi:0))
     cb(side?24.3:36.4)
    }
   }
  }
  rear(w=>{
   B(0,3.342,0,w+.15,7.471,.35,wall,plaster)
   B(0,6.903,.04,w+.51,.41,.68,ink,timber)
   B(0,3.369,.145,w,.197,.377,ink,timber)
   for(let f=0;f<2;f++)F(0,1.73+f*3.52,.18,w-.6,2.16,0x45565b,glass)
  })
  for(const [xx,zz,w,d,r] of wings){
   if(w<21||d<12)continue
   const rear=hero&&zz===-313,topH=H+.35+Math.min(d*.185,4.2)
   local(xx,y+(rear?7.04:0),zz,r)
   for(let s of [-1,1])for(const side of [-1,1]){
    const fit=Math.max(.25*w,w-d*.69)/2
    const ux=side*(fit-.79)
    B(ux,topH+.08,s*.487,.203,.23,.49,0x566266,iron)
    B(ux,topH+.18,s*.477,.242,.053,.53,0x83908c,iron)
   }
  }
  const shell=K.flush(hotels,name,id);shell.userData.footprint=points;shell.userData.role='mass'
  register(contact(T,hotels,height,points,H+(hero?4:1.3),name,id),810)
  function bay(w,f,k,high=false){
   if(w<2.43)return
   const count=Math.max(1,Math.round(w/(section?3.8:3.65))),step=w/count
   const h=f*3.52-(high?.172:0),wx=step*(section?.776:id===133585081?.684:.62),wy=section?2.04:1.62
   for(let j=0;j<count;j++){
    const u=(j+.5)*step-w*.5,base=h+1.91,clr=glassTones[Math.floor(seed()*glassTones.length)]
    if(!high&&k===front&&Math.abs(u)<(hero?4.35:2.824)){
       if(hero&&!f||entry&&Math.abs((h+1.79)-(entry.y+1.67))<3.03)continue
    }
    // Limit protrusions on ground-level buffers specifically next to the mapped trails.
    const flat=!f&&(id===705333634||id===705333635||id===214338195||id===137552729)
    const foot=K.transform(u,base-wy*.5,.321)
    if(height(foot.x,foot.z)>foot.y+.124){
     B(u,base-.02,.205,step+.012,wy+.42,.088,0x99927f,ashlar);continue
    }
    F(u,base,.191,step+.006,wy+.18,wall,plaster)
    F(u,base,.208,wx+.2,wy+.15,0x544a40,timber,.62)
    F(u,base,.22,wx,wy,clr,glass,[.69,.69,1,.84])
    if(flat)continue
    if(j%5===3||j%7===1)F(u+wx*.337,base,.225,wx*.185,wy*.985,0x9f947d,timber,.57)
    if(section&&j%4===1)F(u-wx*.357,base,.225,wx*.168,wy*.984,0xab9a81,timber,.58)
    F(u,base+wy*.32,.229,wx+.085,.063,ink,iron)
    F(u,base,.237,.057,wy,ink,iron)
    B(u,base-wy*.5-.036,.263,wx+.256,.093,.252,stone,granite,.97)
    if(section||k===front){
     B(u,base+wy*.5+.015,.242,wx+.184,.079,.18,frame,timber)
     for(let s of [-1,1]){
       F(u+s*wx*.344,base,.229,.059,wy,ink,iron)
       B(u+s*(wx+.09)*.5,base,.253,.092,wy+.123,.16,frame,timber)
     }
     B(u-step*.5+.044,h+1.761,.252,.238,3.47,.301,frame,timber)
     F(u-step*.5+.044,h+1.764,.407,.058,3.42,0x736458,timber,.72)
     if(j===count-1)B(w*.5-.064,h+1.761,.243,.215,3.457,.281,frame,timber)
    }
   }
  }
  walls((w,k,r)=>{
   if(againstWalk(k))return
   for(let f=0;f<floors;f++)bay(w,f,k)
   if(k!==front||w<3.31)return
   if(hero)forecourt(K,name,id,hotels,T,r,register,height)
   else if(entry)frontage(K,{T,id,hotels,entry,register,name,title,r,frame,tile,wall,height})
  })
  rear(w=>{bay(w,0,-2,true);bay(w,1,-2,true)})
  let detail=K.flush(hotels,title,id)
  detail.userData.role='trim';register(detail,hero?640:445)
 }
}

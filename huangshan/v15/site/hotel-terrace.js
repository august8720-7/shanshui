// Graded frontages are illustrations on the source ring, not path or gate coordinates.
// A stepped facade never adds a walkable connection to the navigation graph.
import {finish,roof,plaque,rng} from './models-kit.js'
const {ashlar,plaster,lobby:glass,timber,granite,iron,leaf,paving}=finish
export function frontage(K,{T,id,hotels,entry,register,name,title,r,frame,tile,wall,height}){
 const {box:B,panel:F,post:C,oval:O,beam,V}=K
 const {y:Y,reach,low,level}=entry, compact=reach<1.45
 const stone=0xb2ab98,dark=0x353a36,bronze=0xb79355
 const Z=compact?.289:.513,dist=compact?.35:reach-.185,w=compact?3.42:4.14
 const ink=frame,metal=id===133585081||id===133585083?0x82412e:0x51483d
 const random=rng(id+315)
 // Architrave reproportioned to its grade, below the first-floor window band.
 B(0,Y+1.66,Z-.089,w+.55,3.474,.202,ink,timber)
 F(0,Y+1.568,Z+.025,w+.21,2.997,0x292728,timber)
 for(const s of [-1,1]){
   F(s*w*.201,Y+1.425,Z+.038,w*.381,2.622,0x294044,glass)
   F(s*w*.43,Y+1.416,Z+.039,.24,2.641,0x405554,glass)
   F(s*w*.382,Y+1.412,Z+.046,.073,2.741,metal,timber)
   F(s*w*.186,Y+2.315,Z+.046,w*.4,.039,dark,iron)
   B(s*.094,Y+1.433,Z+.058,.044,.74,.041,bronze,iron)
   B(s*(w*.5+.086),Y+1.586,Z+.027,.194,3.179,.069,frame,timber)
   if(!compact){
     B(s*2.49,Y+1.752,.519,.39,3.894,.307,0x716b61,ashlar)
     B(s*2.49,Y+1.994,.71,.236,.433,.178,dark,iron)
     B(s*2.49,Y+1.977,.819,.164,.334,.05,0xf8d391)
   }
 }
 const sign=compact?Z+.019:2.845
 B(0,Y+3.139,sign,w+.179,.648,.143,0x352a25,timber)
 register(plaque(T,hotels,K.transform(0,Y+3.139,sign+.08),r,name,w,.569,title,id),184)
 // At a narrow facade the walking surface is the only approach: no guessed ramp.
 const depth=Math.max(.45,Y+level-low+.36)
 if(compact){
   B(0,Y-.5*depth,.174,w+.55,depth+.019,.343,0x71695a,ashlar)
   B(0,Y+.04,.169,w+.62,.097,.351,stone,granite)
   return
 }
 const bottom=K.transform(0,0,dist-.11),drop=Math.max(.28,Y+.03-(height(bottom.x,bottom.z)-level))
 const stepCount=Math.min(13,Math.max(3,Math.ceil(drop/.166))),stepHeight=drop/stepCount
 const porch=Math.max(1.16,dist-Math.max(1.22,stepCount*.275)),band=(dist-porch)/stepCount
 B(0,Y-depth*.5,porch*.5,6.044,depth,porch+.12,0x847d6e,ashlar)
 B(0,Y+.017,porch*.5,6.139,.15,porch+.104,stone,paving)
 for(let i=0;i<stepCount;i++){
    const z=porch+band*(i+.5),h=stepHeight*(i+1)
    B(0,Y-depth*.5-h*.5,z,w+.318,Math.max(.08,depth-h+.045),band+.017,0x867b6c,ashlar)
    B(0,Y+.038-h,z,w+.357,.109,band+.032,0xc3b8a4,granite)
 }
 for(const s of [-1,1]){
    B(s*2.646,Y+.26-depth*.5,dist*.5,.746,depth+.433,dist+.163,0x786e5f,ashlar)
    B(s*2.646,Y+.517,dist*.5,.799,.114,dist+.184,0xb5ad99,granite)
    C(s*2.46,Y+1.989,1.857,.119,3.01,metal,timber,12)
    B(s*2.46,Y+.727,1.857,.392,.287,.392,stone,granite)
    B(s*2.46,Y+3.428,1.857,.357,.27,.416,ink,timber)
    for(let j=0;j<9;j++){
      let z=.444+j*(dist-.57)/8
      if(Math.abs(z-1.85)<.34)continue
      for(let i=0;i<6;i++){
        const u=2.66+(random()-.5)*.392,
         v=.606+random()*.174
        O(s*u,Y+v,z+(random()-.5)*.33,.168+random()*.13,.142+random()*.163,.199,
         [0x31483b,0x40533a,0x566433,0x56683e][i%4],leaf,6,4)
      }
    }
 }
 B(0,Y+3.563,1.485,5.776,.216,2.398,ink,timber)
 if(id===137554299||id===133585083||id===133585081)
   roof(K,0,Y+3.745,1.386,6.383,2.856,.79,tile,.294,true)
 else {
   B(0,Y+3.74,1.55,6.201,.179,2.858,0x4d534f,iron)
   for(let k=-7;k<=7;k++)B(.421*k,Y+3.863,1.55,.033,.098,2.784,0x76673e,iron)
 }
}


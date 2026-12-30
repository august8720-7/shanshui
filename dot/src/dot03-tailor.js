import {shoulder,wrist} from './dot03-sleeves.js'
import {wearable} from './dot04-wearable.js'
// 西湖旅人 | independently replaceable, metre-scale wardrobe.
// This is a new, non-destructive alternative to the original visitor.
// No character likeness, downloaded textures or authored model names are involved.
import {Batch} from './mesh.js'
import {cos,sin,TAU,PI,shade,clamp} from './math.js'
const sides=[-1,1]
export const cloth={
 summer:{shell:0xe0cb9e,hem:0xb99c6f,inside:0xf3eed7},
 autumn:{shell:0xc78347,hem:0x8c5935,inside:0xd7d5b6},
 spring:{shell:0x7c9e8b,hem:0x446e62,inside:0xc8dcc3},
 winter:{shell:0x455a63,hem:0x2c424e,inside:0xf1dcb9}
}
const skin=0xe9af84,ear=0xc58969,hair=0x282621,denim=0x384c53,leather=0x805033,brass=0xddb775
const wax=0x345653,zip=0xbaa178
// Rings: position, half widths, centre offset, local colour. Profile
// lightness is baked in vertex colours so collars keep a fine contact line.
function rings(b,profile,c,n=14,offset=0,flute=0){
 for(let i=0;i<profile.length;i++){
  const [y,rx,rz,x=0,z=0,dye=1]=profile[i],before=profile[Math.max(i-1,0)],after=profile[Math.min(i+1,profile.length-1)]
  const delta=after[0]-before[0]
  const slope=(before[1]-after[1])/Math.max(.0003,delta),depth=(before[2]-after[2])/Math.max(.0003,delta)
  for(let j=0;j<=n;j++){
   const a=j*TAU/n+offset,u=sin(a),v=cos(a),s=1+flute*(.65*sin(5*a+y*9.4)+.35*cos(3*a+y*12.3))
   const rise=clamp(slope*u*u+depth*v*v,-4.9,4.9)
   const norm=1/Math.hypot(u,rise,v)
   const col=shade(c,dye*clamp(1+(s-1)*.98,.88,1.12))
   const k=b.vertex([x+u*rx*s,y,z+v*rz*s],[u*norm,rise*norm,v*norm],col,j/n,y)
   if(i&&j)b.ind.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
  }
 }
}
function piping(s,points,r,c,n=5){
 for(let i=1;i<points.length;i++)s.tube(points[i-1],points[i],r,r,c,n)
}
function buckle(s,x,y,z,r=.019,c=brass){
 s.box(x,y,z,r*1.45,r*1.86,.008,c)
 s.box(x,y,z+Math.sign(z)*.0049,r*.88,r*1.19,.003,0x49392c)
 s.box(x,y,z+Math.sign(z)*.008,.005,.018,.004,c)
}
function brim(b,x,y,z,base,band){
 // Change the crown and brim continuously; a creased edge catches the sun.
 const tints=[.77,.98,1,.99,1,.81,.97]
 const p=[[.105,.011],[.15,.005],[.171,-.001],[.175,-.006],[.172,-.011],[.149,-.007],[.102,.005]]
 const steps=44
 const point=(j,i)=>{
  const a=j*TAU/steps,[r,h]=p[i],u=sin(a),v=cos(a)
  const bend=smoothBend(i)*(.007*sin(2*a-.25)+.012*u*u-.006*Math.max(0,-v))
  return [x+r*u,y+h+bend,z+r*1.065*v]
 }
 function smoothBend(i){return Math.min(1,Math.min(i,p.length-1-i)*.74)}
 for(let i=1;i<p.length;i++)for(let j=1;j<=steps;j++){
  const tint=i===4?band:shade(base,tints[i]*(.961+.039*cos(3.44*j)))
  b.quad(point(j-1,i-1),point(j-1,i),point(j,i),point(j,i-1),tint)
 }
 rings(b,[[y,.105,.112,0,z,.74],[y+.023,.112,.114,0,z],[y+.088,.103,.106,0,z],[y+.104,.089,.087,0,z,1.04],[y+.111,.073,.073,0,z],[y+.116,.011,.01,0,z,.91],[y+.117,0,0,0,z,.8]],base,24,0,.029)
 rings(b,[[y+.015,.115,.118,0,z],[y+.035,.113,.116,0,z],[y+.041,.111,.115,0,z,.73]],band,32,0,.013)
 rings(b,[[y+.016,.116,.12,0,z],[y+.019,.116,.119,0,z]],0x99714e,32)
 for(const side of sides){
  for(let i=0;i<2;i++){
   const u=side*.1058,w=z-.022+i*.041
   b.orb(u,y+.061,w,.004,.008,.008,brass,8,4);b.orb(u*1.025,y+.061,w,.004,.0045,.0045,0x463628,6,4)
  }
  for(let i=0;i<3;i++){
   const a=i*PI/3+.16
   const u=side*sin(a),v=side*cos(a)
   piping(b,[[u*.112,y+.042,z+v*.115],[u*.103,y+.089,z+v*.109],[u*.085,y+.107,z+v*.088],[u*.033,y+.113,z+v*.034]],.0017,shade(base,.88),4)
  }
 }
 b.box(-.05,y+.026,z+.108,.027,.015,.008,0xba713b,.36)
}
// Coordinates local to the neck. A small shadow below the hat and
// ear cartilage keep the head legible when the player turns to camera.
function face(s){
 // A continuous forehead, eye socket and nose bridge, with vertex wash.
 const shape=[[.001,.027,.043,-.043,.76],[.013,.046,.056,-.036,.89],[.025,.061,.065,-.029,.98],[.044,.073,.08,-.023,1],[.061,.077,.086,-.021,.997],[.073,.081,.091,-.019,.968],[.08,.083,.092,-.018,1],[.088,.086,.095,-.017,1.04],[.098,.086,.096,-.017,1],[.107,.087,.096,-.016,.93],[.119,.086,.095,-.015,.92],[.132,.087,.097,-.013,.89],[.143,.087,.099,-.011,.83],[.166,.086,.096,-.008,.754],[.191,.074,.091,-.006,.68]]
 const n=48
 for(let i=0;i<shape.length;i++){
  const [y,rx,rz,z0,k]=shape[i]
  for(let j=0;j<=n;j++){
   const a=j*TAU/n,x=rx*sin(a),v=cos(a)
   const nose=(Math.exp(-((x/.014)**2)-(((y-.084)/.018)**2))*.018+Math.exp(-((x/.009)**2)-(((y-.106)/.028)**2))*.009)*Math.max(0,-v)
   const cheek=Math.exp(-(((Math.abs(x)-.037)/.022)**2)-(((y-.086)/.016)**2))
   const socket=Math.exp(-(((Math.abs(x)-.032)/.021)**2)-(((y-.104)/.011)**2))
   const z=z0+rz*v+(Math.min(0,v)*(.005*cheek-.003*socket))-nose
   const color=shade(skin,k*(1.-.047*socket+.016*cheek))
   const id=s.vertex([x,y,z],[sin(a)+x*nose*1400,(y-.08)*nose*1290+Math.min(0,(y-.04)*22),v],color,j/n,y)
   if(i&&j)s.ind.push(id-n-2,id-n-1,id,id-n-2,id,id-1)
  }
 }
 s.orb(0,.139,.019,.1,.111,.097,hair,18,10)
 s.orb(0,.078,.071,.079,.074,.039,hair,14,7)
 for(const d of sides){
  s.orb(.085*d,.087,-.007,.017,.029,.018,skin,10,6)
  s.orb(.094*d,.087,-.012,.009,.02,.012,ear,7,5)
  s.orb(.084*d,.135,-.022,.011,.047,.041,hair,10,6)
  s.orb(.033*d,.105,-.104,.016,.0057,.0059,0xc49576,10,5,.27*d)
  s.orb(.032*d,.104,-.105,.0137,.0053,.0051,0xe8d4ae,10,5,.27*d)
  s.orb(.031*d,.104,-.109,.0061,.0065,.0039,0x38291f,10,6,.23*d)
  s.orb(.031*d,.104,-.111,.0042,.0049,.0024,0x251e1b,8,4,.23*d)
  s.orb(.028*d,.106,-.1138,.00147,.0014,.0012,0xffebc5,7,4)
  piping(s,[[.018*d,.103,-.11],[.027*d,.109,-.112],[.038*d,.11,-.107],[.049*d,.107,-.099]],.0018,hair,5)
  s.tube([.014*d,.124,-.11],[.037*d,.128,-.104],.0035,.004,hair,7,true)
  s.tube([.037*d,.128,-.104],[.057*d,.124,-.091],.004,.0013,hair,7,true)
  s.orb(.008*d,.075,-.122,.0034,.0019,.003,0xa86242,7,4)
  for(let j=0;j<8;j++){
   const a=j*.199-.05
   const tint=[0x2d2925,0x36312b,0x242425][j%3]
   s.tube([d*.096*sin(a),.14,.019+.095*cos(a)],[d*.095*sin(a+.085),.015+.013*sin(17*a)+.035*a,.019+.09*cos(a+.085)],.012,.006,tint,6,true)
  }
 }
 piping(s,[[-.019,.052,-.103],[-.009,.049,-.107],[0,.049,-.108],[.009,.049,-.107],[.019,.052,-.103]],.0023,0x894838,6)
 s.orb(0,.046,-.104,.012,.0034,.003,0xb66d53,10,4)
 brim(s,0,.167,-.007,0xeaddb8,0x305451)
}
export function archiveBackpack(s){
 // Waxed canvas rucksack. Pleated side pockets, double stitched flap,
 // cinches, loops and a small bottle. All hardware is modelled in 3D.
 const pale=0x557670
 rings(s,[[.937,.071,.049,0,.18,.65],[.956,.154,.097,0,.172,.84],[1.034,.162,.099,0,.174],[1.228,.152,.098,0,.168],[1.308,.137,.085,0,.163],[1.372,.128,.069,0,.158,.9],[1.401,.1,.042,0,.151,.8]],wax,18,0,.021)
 rings(s,[[.942,.107,.071,0,.18],[.961,.156,.098,0,.173],[1.011,.163,.104,0,.173,.82],[1.019,.162,.103,0,.172]],leather,18)
 s.orb(0,1.126,.231,.139,.107,.067,pale,16,8)
 s.box(0,1.129,.285,.19,.112,.025,pale)
 s.box(0,1.146,.301,.19,.006,.009,0x284240)
 s.box(-.065,1.132,.309,.009,.025,.008,zip)
 s.box(0,1.092,.303,.064,.027,.012,0xc4945a)
 s.box(0,1.096,.31,.049,.003,.003,0xd9c4a1)
 s.orb(0,1.317,.185,.163,.09,.105,shade(pale,.94),16,7)
 s.box(0,1.296,.269,.242,.081,.026,pale)
 piping(s,[[-.127,1.328,.261],[-.129,1.275,.268],[-.109,1.254,.284],[.109,1.254,.284],[.129,1.275,.268],[.127,1.328,.261]],.004,0x98a384)
 piping(s,[[-.052,1.39,.154],[-.04,1.435,.151],[.035,1.435,.151],[.052,1.39,.154]],.011,leather,7)
 for(const d of sides){
  const x=d*.081
  s.box(x,1.31,.29,.025,.117,.014,leather)
  s.tube([x,1.387,.242],[x,1.361,.288],.013,.013,leather,7)
  s.box(x,1.235,.281,.025,.073,.018,0x905934)
  buckle(s,x,1.255,.299)
  s.orb(x,1.216,.292,.0055,.0055,.003,brass,6,4)
  // Shoulder straps wrap around the ribcage.
  piping(s,[[.119*d,1.345,.166],[.127*d,1.432,.058],[.115*d,1.443,-.058],[.114*d,1.378,-.117],[.137*d,1.205,-.115],[.153*d,1.105,-.067],[.144*d,1.061,.149]],.024,0x3d4b3e,8)
  piping(s,[[.12*d,1.416,-.083],[.133*d,1.36,-.13],[.147*d,1.209,-.127]],.005,0xb69564)
  buckle(s,.14*d,1.24,-.14,.016)
  s.orb(.153*d,1.086,.167,.038,.083,.063,shade(pale,.8),9,6)
  s.post(.15*d,1.13,.171,.036,.012,0x827656,.039,12,true,true)
 }
 s.post(.151,1.087,.174,.035,.123,0x89a3a1,.037,12,true,true)
 s.post(.151,1.21,.174,.039,.016,brass,.032,12)
 s.post(.151,1.227,.174,.032,.022,0x573f2f,.032,12)
 s.tube([-.154,1.108,.174],[-.165,1.225,.193],.029,.029,0xd8cfb1,9,true)
}
export function archiveTravellerLens(s){
 // A small travel camera; a warm accent is confined to the leather.
 for(const d of sides)piping(s,[[.081*d,1.433,-.098],[.101*d,1.339,-.133],[.112*d,1.267,-.15],[.07*d,1.148,-.183]],.006,leather,5)
 s.box(0,1.117,-.171,.173,.101,.061,0x273236)
 s.box(0,1.158,-.173,.175,.017,.059,0x9ea39b)
 s.box(.018,1.171,-.17,.071,.026,.055,0x474d4a)
 s.box(.018,1.175,-.202,.032,.012,.006,0x14232b)
 for(const [a,b,r,h,c] of [[.201,.221,.045,.043,0x787c72],[.221,.248,.041,.04,0x252b2a],[.248,.254,.04,.04,0x959389],[.254,.256,.034,.031,0x192b30]])
  s.tube([.006,1.115,-a],[.006,1.115,-b],r,h,c,18,true)
 s.orb(.014,1.128,-.256,.012,.006,.002,0x527274,8,4)
}
function bodice(s,palette,season){
 const {shell:c,hem,inside}=palette,winter=season==='winter',w=winter?1.055:1
 rings(s,[[.850,.016,.012,0,0,.38],[.854,.174,.135,0,.001,.61],[.866,.188,.141,0,.001],[.89,.182,.134,0,.003,.84],[.904,.171,.123,0,.001],[.984,.169,.112,0,.004,.88],[1.013,.166,.12],[1.118,.166,.118],[1.234,.178*w,.133*w,0,-.01],[1.332,.197,.134,0,-.008,.97],[1.405,.198,.111,0,-.003,.9],[1.439,.136,.088,0,.001,.78],[1.454,.07,.059,0,0,.67]],c,18,0,.029)
 rings(s,[[.858,.186,.14],[.867,.19,.143],[.881,.188,.141]],hem,18,0,.02)
 s.post(0,1.409,0,.063,.114,shade(skin,.85),.056,14,true,true)
 s.post(0,1.418,0,.096,.052,hem,.081,16,true,true)
 piping(s,[[0,.859,-.145],[0,.987,-.119],[0,1.178,-.144],[0,1.335,-.147],[0,1.44,-.082]],.008,hem,5)
 for(const d of sides){
  s.quad([.015*d,1.332,-.154],[.076*d,1.397,-.136],[.095*d,1.438,-.096],[.028*d,1.465,-.098],inside)
  s.tri([.028*d,1.465,-.098],[.008*d,1.377,-.146],[.015*d,1.332,-.154],shade(inside,.89))
  s.tube([.015*d,1.332,-.154],[.075*d,1.398,-.137],.003,.002,hem,5)
  s.tube([.068*d,.906,-.123],[.143*d,1.009,-.084],.012,.009,hem,6)
  s.tube([.073*d,.918,-.124],[.147*d,1.019,-.079],.004,.006,brass,5)
  s.box(.073*d,1.276,-.138,.078,.041,.012,shade(c,.93))
  s.box(.073*d,1.294,-.145,.082,.012,.008,shade(c,1.09))
  s.orb(.073*d,1.277,-.152,.0055,.0055,.004,brass,6,4)
 }
 if(winter){
  s.post(0,1.398,-.009,.141,.089,0xa45638,.117,18,true,true)
  s.post(0,1.435,-.021,.139,.036,0xbd684b,.134,16,true,true)
  s.tube([-.096,1.437,-.094],[-.046,1.242,-.155],.05,.046,0xb55d43,9,true)
 }
 wearable(s,rings)
}
function cuff(s,{shell,hem},season,d){
 const winter=season==='winter',short=season==='summer',hand=winter?0x493b32:skin
 if(short)rings(s,[[-.256,.034,.034],[-.201,.035,.038],[-.143,.043,.045],[-.091,.048,.048],[-.05,.048,.046],[.006,.048,.049]],skin,13)
 else{
  // Eliminate the old concealed tube, retaining only the exposed wrist.
  rings(s,[[-.275,.028,.027],[-.253,.034,.034],[-.218,.035,.038],[-.185,.038,.039]],hand,10)
  wrist(s,{shell,hem},season,d)
 }
 if(d<0&&!winter){
  s.post(0,-.231,0,.04,.018,0x4b3226,.04,12)
  s.tube([-.031,-.222,0],[-.042,-.222,0],.021,.021,brass,12,true)
  s.tube([-.042,-.222,0],[-.044,-.222,0],.017,.017,0x344546,12,true)
 }
 s.orb(0,-.263,-.001,.033,.051,.043,hand,10,6)
 s.tube([-.008*d,-.251,-.026],[-.027*d,-.297,-.048],.018,.012,shade(hand,.94),8,true)
 for(let j=0;j<4;j++){
  const z=-.034+j*.02,y=[-.331,-.338,-.332,-.319][j]
  s.tube([.003*d,-.281,z],[0,y+.013,z-.004],.011,.009,hand,6,true)
  s.tube([0,y+.013,z-.004],[-.014*d,y,z-.004],.009,.007,shade(hand,.94),6,true)
 }
}
function leg(s,d){
 rings(s,[[-.456,.055,.054,0,0,.8],[-.421,.069,.066],[-.353,.072,.079,0,0,.95],[-.308,.07,.072,0,.002,.83],[-.286,.076,.078],[-.209,.084,.085],[-.117,.092,.103],[-.075,.091,.095,-.007*d,0,.96],[-.021,.086,.083,-.022*d,0,.85],[.068,.075,.077,-.025*d,0,.67]],denim,13,.11,.027)
 s.orb(0,-.418,-.006,.068,.068,.073,denim,10,6)
 piping(s,[[.061*d,-.035,.002],[.087*d,-.183,.003],[.073*d,-.317,.005],[.069*d,-.412,.006]],.003,shade(denim,1.27))
 s.box(.087*d,-.179,.008,.009,.102,.107,shade(denim,1.14))
 s.box(.092*d,-.151,.008,.012,.026,.107,denim)
}
function shin(s){
 rings(s,[[-.374,.056,.06,0,0,.77],[-.34,.062,.064],[-.309,.06,.056,0,0,.82],[-.288,.062,.065],[-.25,.056,.06,0,.003,.84],[-.182,.064,.079,0,.009],[-.095,.071,.076],[-.024,.067,.073],[.011,.065,.065]],denim,12,.2,.046)
 rings(s,[[-.377,.06,.062],[-.353,.061,.064]],shade(denim,.79))
 s.post(0,-.408,0,.052,.072,0x514a36,.054,12,true,true)
}
function shoes(s,d){
 const upper=0x79513d
 rings(s,[[-.061,.052,.104,0,-.051],[-.056,.064,.13,0,-.051],[-.041,.066,.133,0,-.051]],0x3a3731,16)
 rings(s,[[-.042,.065,.134,0,-.05],[-.031,.066,.134,0,-.05],[-.022,.064,.131,0,-.049]],0xd5c6a6,16)
 rings(s,[[-.024,.065,.128,0,-.047],[.002,.064,.121,0,-.045],[.023,.063,.111,0,-.035],[.05,.056,.072,0,-.007],[.073,.053,.057]],upper,16)
 s.orb(0,.001,-.133,.05,.021,.044,shade(upper,.78),14,5)
 s.post(0,.047,.001,.061,.024,shade(upper,.71),.06,14,true,true)
 for(let k=0;k<4;k++){
  const y=.058-.009*k,z=-.063-k*.018
  s.tube([-.039*d,y,z],[.039*d,y-.002,z-.014],.004,.004,0xe2d6b5,6)
  s.tube([.037*d,y,z],[-.037*d,y-.002,z-.014],.003,.003,0xb19876,6)
 }
 for(let k=0;k<5;k++)s.box(0,-.059,-.135+k*.043,.097,.004,.024,0x36322c)
 s.box(0,.026,.061,.029,.071,.012,0xa57945)
}
export function garment(code,season='summer',side=1){
 const s=new Batch(),palette=cloth[season]||cloth.autumn
 switch(code){
  case 'face':face(s);break
  case 'chest':bodice(s,palette,season);break
  case 'arm':shoulder(s,palette,season,side);break
  case 'hand':cuff(s,palette,season,side);break
  case 'leg':leg(s,side);break
  case 'shin':shin(s);break
  case 'shoe':shoes(s,side);break
  default:throw Error('Unrecognised wardrobe asset '+code)
 }
 const g=s.geometry()
 if(code==='chest')g.translate(0,-.895,0)
 return g
}


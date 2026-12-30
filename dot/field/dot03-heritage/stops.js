// Small brass and timber fittings for Park01. See field/kit/demo.py and
// field/kit/waiting.py for the matching local coordinates. Replacing a
// source GLB disables its trim automatically; the original sign stays intact.
import {PI,sin,cos,shade,max,min} from '../../src/math.js'
import {local} from '../../src/craft.js'
import {add,lerpPt} from '../../src/mesh.js'
import {pair,connect,chain,rosette,dial,ring,up,hues} from './craft.js'
import {rect,bevel,panel,ruyi} from './ornament.js'
import {smudge} from './contact.js'
const aged={beam:0x273732,wood:0x47524a,low:0x5d6053,coffer:0x293d37,tip:0xac8a54,leaf:0xc7a772}
const brass=0xbf9a65,copper=0x795c34,iron=0x263732
function stud(s,p,r,tone=brass){
 const base=p(0,0,0),top=p(0,0,r*.386)
 connect(s,base,top,r,tone,7,r*.921,true)
 const f=(u,v,h=0)=>p(u,v,r*.384+h)
 rect(s,f,0,0,r*1.166,r*.222,.0007,shade(tone,.48))
}
function bench(w,m,id){
 const upper=id==='field-gate'
 const [x,y,z,angle]=upper?
  [-1063.398875,1.242178953,1873.0836785,-2.7*PI/180]:
  [-1077.855625,1.904611481,1881.8190525,177.3*PI/180]
 const s=m.solid,beam=m.mat('beam'),p=local(x,y,z,angle)
 // North is positive in the master model (opposite the web Z axis).
 const high=upper?.145:.151,slope=upper?-.023:.029
 const floor=(u,v,d=.004)=>p(u,-v,high+slope*v+d)
 const x0=-1.93,n0=upper?.445:.74,h0=high+slope*n0
 const pt=(u,v,h)=>p(x0+u,-n0+v,h0+h)
 const ledge=(u,v,t,w,d,h,col,b=s)=>b.box(...pt(u,v,t),w,h,d,col,angle,1.15)
 // Old bronze screws, rail brackets and a low, downward-curved side brace.
 for(const i of pair){
  const u=i*.824
  for(const k of pair){
   const v=-.171*k
   const f=(a,b)=>floor(x0+u+a,n0-v-b,.0050)
   smudge(m,f,.473,.394,.48);smudge(m,f,.204,.21,.61)
   ledge(u,v,.082,.068,.08,.018,0x586456)
   ledge(u,v,.118,.067,.077,.009,brass)
   ledge(u,v,.302,.077,.087,.059,iron)
   for(const j of pair){
    const b=(f,h,d)=>pt(u+f,v+j*(.042+d),h)
    stud(s,(a,h,d)=>b(a,h+.294,d),.012)
   }
  }
  for(const step of [0,1,2]){
   const v=-.191-step*.014
   const h=.621+step*.102
   const end=(a,h0,d)=>pt(u+a,v+.023+d,h+h0)
   ring(s,(r,t)=>end(r*cos(t),r*sin(t),.0023),.0169,.0102,copper,12)
   for(const j of pair){
    const x=1.011*i+(.037-j*.009)*-i
    connect(s,pt(x,v+.013,h-.041),pt(x,v+.024,h+.039),.0028,j>0?0x856347:0xb98f64)
   }
  }
  // The forearm rest is at the original ergonomic height.
  const trim=(t,k,d=0)=>pt(u+t,.196-k*.393,.688+d)
  s.quad(trim(-.025,.02),trim(.025,.02),trim(.025,.986),trim(-.025,.986),0x604729)
  for(const j of pair){
   // Seat the rounded top on a folded skirt instead of a floating sheet.
   s.quad(trim(j*.025,.02),trim(j*.025,.986),trim(j*.021,.986,-.011),trim(j*.021,.02,-.011),0x513823)
   connect(s,trim(j*.026,.02),trim(j*.026,.986),.0045,brass,5)
   stud(s,(a,b,d)=>pt(u+a,.132*j+b,.690+d),.009,copper)
  }
  const arc=[[.165,.482],[.112,.536],[.101,.585],[.059,.614],[-.078,.614],[-.148,.559],[-.18,.489]]
  chain(s,arc.map(([v,h])=>pt(u,v,h)),.0124,0x3c5044,6)
  for(let j=0;j<4;j++){
   const v=.135-j*.087
   s.post(...pt(u,v,.424),.013,.039,brass,.009,6,false)
  }
  ledge(u,.191,.623,.073,.027,.022,copper)
 }
 // A thin front apron protects the exposed end grain; the seat slats, back,
 // top surfaces, and existing rivets are not retextured or moved.
 ledge(0,.239,.3655,1.976,.033,.069,0x74442a,beam)
 ledge(0,.257,.347,1.954,.007,.006,0xbc9255)
 for(let i=-4;i<=4;i++)stud(s,(u,v,d)=>pt(u+.221*i,.258+d,.382+v),.0085)
 smudge(m,(u,v)=>floor(u+x0,v+n0,.0054),2.831,1.15,.318)
 // Narrow drainage grilles in the return margins, never on the amber band.
 const edge=upper?-1.28:-.76
 for(const i of pair){
  const L=edge+1.586,u=-1.14+i*2.897
  const f=(a,b,d=.004)=>floor(u+a,L+b,d)
  const box=(width,depth,lift,c)=>s.quad(f(-width,-depth,lift),f(width,-depth,lift),f(width,depth,lift),f(-width,depth,lift),c)
  box(.061,.636,.0045,0x77756b);box(.048,.622,.0056,0x3d433d)
  for(let k=0;k<26;k++){
   const v=-.61+k*.0485
   s.quad(f(-.051,v,.008),f(.051,v,.008),f(.051,v+.014,.008),f(-.051,v+.014,.008),k%5?0x969789:0x726b59)
  }
 }
 // Thin stone nosing uses the existing ten slab joints and transverse
 // fall. It does not cover the tactile band or the station's walk surface.
 const lip=(u,h,d=.008)=>floor(u,edge-d,h)
 for(let n=0;n<10;n++){
  const a=-4.14+n*.6+.004,b=a+.592
  const c=[0x837e70,0x8f8b7d,0x837f74,0x838270,0x898671][n%5]
  const face=(y,d,Y,D,t)=>s.quad(lip(a,y,d),lip(b,y,d),lip(b,Y,D),lip(a,Y,D),t)
  face(-.009,.009,.0006,-.004,shade(c,1.24))
  face(-.029,.009,-.009,.009,c)
  face(-.037,.006,-.029,.009,shade(c,.845))
  face(-.045,.014,-.037,.006,shade(c,.673))
  face(-.096,.018,-.045,.014,shade(c,.94))
  face(-.104,.004,-.096,.018,shade(c,.75))
  // A pair of single silver-headed anchors at the two end returns and
  // by the centre slab, not a continuous row of invented reflector lights.
  if(n===0||n===5||n===9){
   for(const j of pair){
    const u=(a+b)*.5+j*.212
    stud(s,(x,y,d)=>lip(u+x,-.068+y,.017+d),.0116,0x989e8b)
   }
  }
 }
 const v=(a,h,d=0)=>p(a,.098+d,h)
 // Irons, small ventilation slots and a subtle oxide stripe. Keep every
 // point outside the central lettering rectangle and behind the pictogram.
 for(const i of pair){
  const u=.399*i
  rect(s,v,u,1.533,.028,1.977,.001,0x265044)
  rect(s,v,u+i*.0075,1.546,.005,1.872,.003,0x9e8c65)
  for(const h of [.574,1.505,2.487]){
   stud(s,(x,y,d)=>v(u+x,y+h,.006+d),.009,0xb39964)
  }
  const face=(a,h,d)=>p(u+i*(.023+d),a,h)
  for(let j=0;j<6;j++){
   const z0=.642+.034*j
   rect(s,face,0,z0,.106,.014,.002,0x111d1b)
   rect(s,face,0,z0+.006,.106,.003,.004,0x4f5d52)
  }
  const cap=(h,d)=>p(.421*i,.104+d,h)
  connect(s,cap(2.566,.012),cap(2.604,.015),.012,0x6f6140,6,.011)
 }
 for(const j of [2.594,2.61]){
  s.box(...p(0,.115,j),.89,.005,.008,j>2.6?0x927344:0x29362f,angle)
 }
 const tip=(x,y,d)=>p(x,.1+d,.401+y)
 panel(s,tip,.339,.072,.012,.011,aged,1)
 smudge(m,(u,v)=>floor(u,v,.0051),1.171,.897,.49)
 for(const sign of pair){
  const h=(i,l,d)=>p(i,sign*(.221+d),l)
  s.box(...p(0,.207*sign,.235),.641,.019,.039,0x91836b,angle)
  for(let k=-1;k<=1;k++)stud(s,(u,l,d)=>h(u+k*.243,l+.183,.004+d),.011,copper)
 }
}
export function station(w,m){
 for(const id of ['field-gate','field-opposite'])m.section(id,61,b=>bench(w,b,id))
}

export function chart(w,m){
 const x=-1036.679875,z=-825.670211,angle=-104.5*PI/180
 const p=local(x,1.16,z,angle),s=m.solid,C=hues[1]
 const rail=(u,v,h,d,t,q,c,b=s)=>b.box(...p(u,v,h),d,t,q,c,angle,1.18)
 for(const sign of pair){
  const U=1.202*sign
  // 13 cm of relief on a 16.8 cm post. No trim reaches the 2.08 m display.
  const f=(u,y,d=0)=>p(U+u,.094+d,1.343+y)
  panel(s,f,.136,1.472,0,.015,{...C,beam:0x412c1e,wood:0x754526,coffer:0x533624,tip:0x976e3c},1)
  for(const j of pair){
   for(let k=0;k<2;k++){
    const d=j*(.548+.036*k)
    const points=[[0,0],[.028,.032],[0,.067],[-.028,.032],[0,0]]
    chain(s,points.map(([a,y])=>f(a,d+j*y,.009)),.004,k?copper:0xa98347,5)
   }
  }
  const mark=(u,y,d)=>f(u,y+.008,d+.009)
  rosette(s,mark,.045,0xc39c5d,6,.223)
  for(const k of [-1,1])rect(s,f,0,.256*k,.0039,.396,.006,0xac8c58)
  const cap=(u,h,d=0)=>p(U+u,.211+d,h)
  panel(s,(u,v,d)=>cap(u,.175+v,d),.25,.121,.003,.012,{beam:0x7b7362,wood:0x8b806d,coffer:0xb4ab99,low:0x9d8e7b,tip:0xc6bca7},1)
  rail(U,0,.351,.191,.029,.207,0x41473d)
  rail(U,0,.358,.199,.008,.214,brass)
  smudge(m,(u,v)=>{
   const q=p(u+U,v,0);q[1]=w.ground(q[0],q[2])+.019;return q
  },.714,.84,.456)
 }
 // Acorn fasteners stay on the original end caps. Individually visible
 // below eye level and from the miniature overhead camera.
 for(let k=-13;k<=13;k++){
  const a=.1094*k
  const pt=(u,v,d=0)=>p(u+a,.309+d,2.398+v)
  dial(s,pt,.0165,0x525b52,.002,9)
  rosette(s,(u,v,d)=>pt(u,v,.003+d),.0137,0x98825a,5,.247)
 }
 rail(0,.196,2.315,2.718,.017,.025,0x987349)
 rail(0,.102,.769,2.26,.011,.017,0x9d7f53)
 // Fine open fret along the shelf, well below the map itself.
 for(let i=0;i<12;i++){
  const u=-1.013+i*.1842
  const points=[[-.094,0],[-.058,-.021],[-.058,-.053],[0,-.071],[.059,-.053],[.059,-.021],[.094,0]]
  chain(s,points.map(([x,y])=>p(u+x,.013,.758+y)),.0084,0x735138,6)
  if(i%2===1)connect(s,p(u,.013,.758),p(u,.013,.689),.0075,0xa57d48,6)
 }
}
// The three small interpretive panels are not additional POIs. Their face,
// printed copy and base remain exactly the Park01 master. Only the board's
// outer 18 mm and the reverse clinches carry the new metalwork.
const plaques=[
 ['field-record',-307.23,1.18,1351.233766,109.7,0x8f8054],
 ['field-dawn',-840.82075,1.232,-124.0134885,-61.4,0x947644],
 ['field-lotus',-982.991625,1.16,-606.354679,-17.6,0x677762]
]
function trimNote(w,m,def){
 const [id,x,y,z,degrees,patina]=def
 const a=degrees*PI/180
 const p=local(x,y,z,a),s=m.solid
 const box=(u,v,h,width,depth,tall,color)=>s.box(...p(u,v,h),width,tall,depth,color,a)
 const face=(u,h,d=0)=>p(u,.068+d,h)
 const back=(u,h,d=0)=>p(u,-.068-d,h)
 for(const sign of pair){
  const x0=sign*.578,edge=sign*.741
  const foot=(u,v,h)=>p(x0+u,v,h)
  smudge(m,(u,v)=>{
   const P=foot(u,v,0)
   P[1]=max(w.ground(P[0],P[2])+.009,min(w.floor(P[0],P[2])+.004,y+.008))
   return P
  },.63,.591,.38)
  box(x0,0,.195,.155,.166,.017,0x605643)
  box(x0,0,.215,.128,.134,.032,0x34433b)
  box(x0,0,.235,.118,.125,.009,patina)
  // Countersunk bolts, seated on the pre-existing concrete plinth.
  for(const sx of pair)for(const sz of pair){
   const q=(u,v,d)=>foot(.085*sx+u,.097*sz+v,.197+d)
   s.post(...q(0,0,-.008),.014,.010,0x494c42,.013,7)
   s.post(...q(0,0,.002),.009,.007,0xa39474,.008,6)
  }
  for(const side of pair){
   const u=x0+side*.035
   box(u,.047,.52,.006,.011,.301,patina)
   box(x0,.043*side,.714,.115,.036,.093,iron)
   stud(s,(d,v,l)=>p(x0+d,side*(.059+l),.72+v),.0115,patina)
  }
  // The front rebates do not enter the signed rectangle |u| <= 0.723.
  rect(s,face,edge,1.176,.011,.769,.0014,0x355348)
  rect(s,face,edge+.006*sign,1.181,.003,.734,.0022,patina)
  for(const h of [.803,1.55]){
   const q=(u,v,d)=>face(u+edge,h+v,d+.004)
   stud(s,q,.0074,0xbcaa81)
  }
  box(x0,-.073,1.154,.061,.028,.718,iron)
  box(x0+.021*sign,-.089,1.154,.005,.005,.668,patina)
  for(const h of [.824,1.465]){
   box(x0,-.093,h,.094,.024,.091,0x395047)
   for(const sgn of pair){
    const P=(u,v,d)=>back(u+x0+sgn*.024,h+v,.036+d)
    stud(s,P,.0091,0x92856a)
   }
  }
  // Bronze end bands wrap the pre-existing cap, without a second roof.
  box(.757*sign,.0,1.674,.024,.229,.016,patina)
  box(.757*sign,-.102,1.646,.024,.028,.072,patina)
  box(.757*sign,.102,1.656,.024,.028,.041,patina)
 }
 box(0,-.072,.969,1.067,.028,.026,0x293b30)
 box(0,-.072,1.368,1.067,.028,.026,0x2c4135)
 // No inscription is invented on the reverse. Recessed little shadow
 // moulding and a single hammered rosette are enough at hand distance.
 const cc=(u,v,d)=>back(u,1.176+v,d+.005)
 for(const sgn of pair){
  rect(s,cc,0,sgn*.162,.923,.008,.003,0x364b41)
  rect(s,cc,sgn*.457,0,.008,.327,.003,0x364b41)
  rect(s,cc,sgn*.232,0,.303,.004,.004,0x435946)
 }
 rosette(s,cc,.047,patina,id==='field-record'?6:8,.28)
 box(0,-.097,1.624,1.498,.011,.009,0x958459)
}
export function boards(w,m,id){
 if(id!=='su')return
 for(const row of plaques)m.section(row[0],51,b=>trimNote(w,b,row))
}

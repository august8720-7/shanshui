// Dot04 wardrobe: a clean waxed canvas bag and two sewn, wide flat straps.
// Fit on the original chest. No wind-tossed strap ends or separate lens
// assembly to draw around the neck. Source ring data remain replaceable.
import {shade} from './math.js'
const dyes={wax:0x3f6966,base:0x284b4a,trim:0x2e4541,seam:0x99a591,leather:0x785031,metal:0xb09e73}
export const strap=[
 [.126,1.365,.167],[.132,1.433,.057],[.125,1.452,-.043],
 [.127,1.410,-.086],[.140,1.319,-.133],[.149,1.198,-.133],
 [.154,1.086,-.081],[.174,1.047,.003],[.156,1.013,.084],[.130,1.007,.158]
]
function band(s,d,rows,width,c,layer=0,thickness=.0017){
 // An outward normal shared by adjoining sewn segments. The underside
 // is a different physical surface—not a duplicate with a second alpha.
 const slices=rows.map((a,i)=>{
  const prev=rows[Math.max(0,i-1)],next=rows[Math.min(rows.length-1,i+1)]
  const dy=next[1]-prev[1],dz=next[2]-prev[2],length=Math.hypot(dy,dz)
  const ny=dz/length,nz=-dy/length
  const edge=(x,z)=>[a[0]*d+x,a[1]+ny*z,a[2]+nz*z]
  return [edge(-width,layer),edge(width,layer),edge(-width,layer-thickness),edge(width,layer-thickness)]
 })
 for(let i=1;i<slices.length;i++){
  const [A,B,C,D]=slices[i-1],[E,F,G,H]=slices[i]
  s.quad(E,F,B,A,c);s.quad(C,D,H,G,shade(c,.79))
  s.quad(G,E,A,C,shade(c,.87));s.quad(B,F,H,D,shade(c,.9))
  if(i===1)s.quad(D,C,A,B,shade(c,.89))
  if(i===slices.length-1)s.quad(F,E,G,H,shade(c,.91))
 }
}
export function wearable(s,rings){
 const {wax,base,trim,seam,leather,metal}=dyes
 rings(s,[[.972,0,0,0,.162,.67],[.981,.112,.074,0,.16,.76],[1.004,.144,.093,0,.156,.93],[1.061,.153,.102,0,.149],[1.218,.148,.101,0,.149,1.06],[1.316,.138,.089,0,.149,1.02],[1.354,.119,.072,0,.151,.98],[1.377,.064,.048,0,.151,.9],[1.381,0,0,0,.152,.8]],wax,24,0,.013)
 rings(s,[[.984,.116,.078,0,.161,.78],[1.01,.146,.096,0,.157,.92],[1.031,.152,.099,0,.153,.98]],base,22)
 // An unbroken top flap leaves one rectangular, softly rounded field.
 s.orb(0,1.331,.213,.136,.061,.042,shade(wax,1.11),24,11)
 s.box(0,1.301,.245,.211,.071,.022,shade(wax,1.034),0)
 s.box(0,1.273,.256,.194,.009,.008,trim)
 s.orb(0,1.101,.242,.132,.083,.024,shade(wax,1.04),19,7)
 s.box(0,1.117,.263,.188,.013,.005,trim)
 s.box(0,1.111,.266,.175,.003,.002,seam)
 s.box(.066,1.115,.267,.011,.017,.007,metal)
 s.box(0,1.191,.252,.049,.023,.009,leather)
 s.box(0,1.191,.258,.035,.003,.003,metal)
 for(const d of [-1,1]){
  band(s,d,strap,.0145,trim,.002)
  const interior=strap.map(([x,y,z])=>[x+.005,y,z])
  band(s,d,interior,.0021,seam,.0032)
  s.box(d*.135,1.293,-.134,.026,.026,.006,leather)
  s.box(d*.136,1.292,-.139,.015,.004,.003,metal)
 }
 // One restrained loop, sewn into the top and resting against the bag.
 const ys=[1.365,1.391,1.396,1.391,1.365],xs=[-.043,-.036,0,.036,.043]
 for(let i=1;i<xs.length;i++)s.tube([xs[i-1],ys[i-1],.169],[xs[i],ys[i],.169],.005,.005,trim,7)
 // A flat chest pouch below the collar, not a dangling front camera.
 s.orb(-.038,1.119,-.124,.069,.049,.026,shade(trim,.91),16,9)
 s.box(-.038,1.128,-.149,.093,.009,.006,trim)
 s.box(-.051,1.128,-.152,.018,.004,.004,metal)
}

// Render-only groupings on the existing soil. These codes describe silhouettes
// inspired by a lowland green margin and woodland understory, not a local
// plant survey or species-presence claim. No point registers a collider.
import {ribbon,oval} from './dot03-botany.js'
import {rng,shade,tint,cos,sin,clamp} from './math.js'
const strength=(x,z)=>clamp(.51+.32*sin(.139*x+.081*z+cos(.052*x-.147*z))+.187*cos(.284*z-.32*x),.0,1.)
export function verge05(b,w,x,y,z,h,oldSize,oldAngle,index,original){
 const field=strength(x,z)
 // Taper height and lateral spread within one leaf length of safety margins.
 // Stay much lower than the avatar's knees even on the outer shore path.
 if(w.path(x,z,false,-.63)||field<.18){
  if(index===0&&field>.06)original(b,x,y-.048,z,h*.66,.66,oldAngle,0x97a873)
  return
 }
 const s=rng((x*1793143+z*1711789+index*9792)|0)
 const h0=h*(.58+field*.55)
 if(field>.67||s()<.34){
  const brush=clamp((y-1.03)*.28),bank=w.bankDist(x,z)<2.61
  const rise=bank?h0*.86:h0*.64
  const colour=tint(0x507857,0x909f70,s(.21,.78)*(.77-.39*brush))
  const count=3+Math.floor(field*3)
  for(let i=0;i<count;i++){
   const az=oldAngle+2.39996*i+s(-.49,.19),gap=s(.01,.067)*oldSize
   const height=rise*s(.51,1.041),length=oldSize*s(.102,.279)
   const x0=x+cos(az)*gap,z0=z+sin(az)*gap
   const ku=bank?.95:1.0
   ribbon(b,x0,y-.027,z0,az,length*ku,height,s(.008,.024),s(.027,.079),shade(colour,s(.744,1.107)),3,s(-.026,.026))
   if(index===0&&i<2&&brush>.28&&field>.78){
    oval(b,[x0+cos(az)*length*.6,y+.066+height*.42,z0+sin(az)*length*.6],
     az+.67,length*.31,.037,length*.171,shade(colour,.91))
   }
  }
 }else if(index===0||field>.45){
  original(b,x,y-.047,z,h0,oldSize*(.8+field*.27),oldAngle,0x98a66d)
 }
}

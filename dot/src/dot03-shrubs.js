// Dot03 · cup-shaped tea/camellia sprays. Bent in two directions, so a
// low camera sees an interior and a crown, never an aligned wall of cards.
// Does not consume the placement RNG; the caller owns all site positions.
import {cos,sin,shade} from './math.js'
import {oval,ribbon} from './dot03-botany.js'
const clamp01=x=>Math.max(0,Math.min(1,x))
export function broadShoot(sheet,base,width,height,a,tilt,ink,index,leaves){
 const u=cos(a),v=sin(a),bend=clamp01(tilt*.71)
 const phase=base[0]*.1743+base[2]*.4927+index*4.381
 const arc=.58+.222*cos(phase)
 const h=height*(.624+.194*sin(phase))
 const drift=.093*sin(phase)*width
 const length=height*(.152+.274*bend)
 const n=3,across=2,stem=[]
 let first
 for(let j=0;j<=n;j++){
  const t=j/n,crown=sin(t*1.97)
  const r=width*(.175+.213*sin(t*2.73))
  const out=length*(.084+.919*t*t)
  const back=Math.pow(t,1.7)*h*.124*bend
  const rise=h*(.102+.884*crown)-back-(.033+.162*bend)*t*t*h
  for(let i=0;i<=across;i++){
   const q=i-1,turn=q*.31+.119*sin(phase+t*2.9)
   const x=u*cos(turn)+v*sin(turn),z=v*cos(turn)-u*sin(turn)
   // Fold broad leaves into and out of the body of the shrub.
   const reach=out-q*q*r*(.294+.287*t*arc)
   const sway=q*r+drift*t
   const P=[base[0]+x*sway-v*reach,base[1]+rise-r*q*q*arc*.56+q*drift*.36,base[2]+z*sway+u*reach]
   const value=.48+.604*t+.135*sin(2.6*t+phase*.29)-.043*q*q
   const N=[-v*(.74-.45*t)+x*q*.491,.43+.58*t,u*(.74-.45*t)+z*q*.491]
   const k=sheet.vertex(P,N,shade(ink,value),i*.5,t)
   if(i===1)stem.push(P)
   if(!i&&!j)first=k
   if(i&&j){
    // Match the historic winding; normals vary across each arc.
    sheet.ind.push(k-4,k-3,k,k-4,k,k-1)
   }
  }
 }
 if(!leaves||index%2===0)return first
 const x0=base[0],z0=base[2],y0=base[1]
 ribbon(leaves,x0,y0,z0,a+Math.PI*.5,length*.941,h*.876,.008,h*.056,0x495032,3)
 for(let i=0;i<3;i++){
  const p=stem[i+1],yaw=a+1.57+(i%2?1:-1)*(.758+.207*sin(phase))
  const l=Math.min(.18,width*.12)
  oval(leaves,p,yaw,l,.076*sin(phase+i),l*.264,shade(0x698247,.86+i*.113))
 }
 return first
}


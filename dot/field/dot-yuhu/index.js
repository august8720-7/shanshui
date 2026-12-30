// Additive estimates, not measured restoration. World axes follow src/focus.js.
// Independent groups: disable individual layers or supply replacements via options.
import {Group} from 'three'
import {Model,lerpPt,add} from '../../src/mesh.js'
import {deckPoint} from '../../src/landscape.js'
import {rng} from '../../src/math.js'

const both=[-1,1]
const {cos,sin,PI}=Math

// Follow the original gable's 8x4 faceted grid, not a continuous curve:
// otherwise the rolls sink into the roof between the outermost two ribs.
export function arch(w,m){
 const x=-1078.72,z=1870.03,y=w.ground(x,z),a=.183,k=1.19
 const pt=(u,v,h)=>[x+cos(a)*u-sin(a)*v,y+h,z+sin(a)*u+cos(a)*v]
 const s=m.solid
 const node=(u,v)=>pt(u*3.58*k*(.71+.29*v),1.585*k*v,
   4.14*k+1.2*k*(1-v)*(1-.235*v)+Math.abs(u)**3*.46*(1+v))
 for(const side of both){
  const rib=(i,t)=>{
   const l=Math.floor(i/5)*.25-1
   const q=lerpPt(node(l,t),node(l+.25,t),i%5/5)
   return [q[0]+sin(a)*1.585*k*t*(1-side),q[1]+.019,q[2]-cos(a)*1.585*k*t*(1-side)]
  }
  for(let i=1;i<40;i++){
   const color=[0x414a4b,0x475153,0x51595a,0x465155][i%4]
   for(let j=0;j<4;j++)s.tube(rib(i,j/4),rib(i,(j+1)/4),.047,.055,color,6)
   const [u,h,v]=rib(i,1),end=d=>[u-sin(a)*d*side,h-.036,v+cos(a)*d*side]
   s.tube(end(-.06),end(.065),.061,.084,0x384246,8,true)
   s.tube(end(.064),end(.077),.048,.041,0x788080,7,true)
  }
  const [cx,,cz]=pt(2.36*k*side,0,0)
  // Dark bronze shoes beneath the painted posts; paired fine fillets.
  for(const [h,r,dh,col] of [[.59,.324,.108,0x373931],[.694,.301,.04,0xbd945e],[.795,.284,.026,0x997342],[3.1,.288,.089,0x544032],[3.19,.284,.021,0xc4934b]]){
   s.post(cx,y+h,cz,r,dh,col,r,16,true,true)
  }
  for(const face of both){
   const P=(u,h)=>pt(side*(2.36*k-u),face*.24,h)
   // Pierced stepped spandrel set back from the two faces of the sign.
   const frame=[[.08,2.83],[.32,2.83],[.32,3.11],[.62,3.11],[.62,3.36],[1,3.36],[1,3.66]]
   for(let i=1;i<frame.length;i++){
    const p=P(...frame[i-1]),q=P(...frame[i])
    s.tube(p,q,.057,.057,0x723e2d,6,true)
   }
   for(const [u,h] of frame.slice(1,-1)){
    const p=P(u,h)
    s.tube(p,add(p,[-sin(a)*face,0,cos(a)*face],.069),.039,.03,0xc09a5d,7,true)
   }
   s.box(...pt(side*2.29,face*.181,3.69),1.04,.044,.061,0xc0995c,a)
  }
 }
}

// Use only the uncovered span. Stone02 already owns all gallery roofs and collars.
export function bridge(w,m){
 const e=w.ji.segments[4],s=m.solid
 for(const side of both){
  const post=i=>deckPoint(w,e,e.len*i/32,side*(w.ji.w/2-.125))
  for(let i=0;i<=32;i++){
   const [x,y,z]=post(i)
   s.post(x,y+.986,z,.151,.048,0x979789,.168,8,true,false)
   if(i===32)continue
   const p=post(i),q=post(i+1)
   const pt=(t,h)=>add(lerpPt(p,q,t),[0,h,0])
   const ring=[[.5,.282],[.69,.516],[.5,.76],[.31,.516],[.5,.282]]
   for(let j=1;j<ring.length;j++){
    s.tube(pt(...ring[j-1]),pt(...ring[j]),.042,.042,0xc5c4b5,5,true,false)
   }
   for(const t of [.16,.84]){
    const [a,b,c]=pt(t,.635)
    s.post(a,b,c,.023,.135,0xc3c0af,.088,6,true)
   }
  }
 }
}

// Curved folded leaves and russet seed heads, rooted against the surveyed bank.
export function bank(w,m){
 const random=rng(81926),s=m.solid
 let count=0
 for(const e of w.coast){
  if(e.x< -1090||e.x> -1017||e.z<1755||e.z>1867)continue
  const extent=Math.min(e.len,14)
  for(let d=.7;d<extent;d+=random(2,4)){
   const x=e.x+e.dx*d,z=e.z+e.dz*d
   const sign=w.lake(x-e.dz*.65,z+e.dx*.65)?1:-1
   for(let i=0;i<2;i++){
    const r=random(.26,.95)*sign,t=random(-.65,.65)
    const u=x-e.dz*r+e.dx*t,v=z+e.dx*r+e.dz*t
    if(!w.lake(u,v)||w.bankDist(u,v)>1||w.path(u,v,false,-.9))continue
    if(count++>=40)return
    const size=random(.75,1.43)
    for(let j=0;j<10;j++){
     const angle=2*PI*j/10+random(-.14,.14),height=size*random(.57,1.19)
     const span=random(.19,.59),a=cos(angle),b=sin(angle)
     const p=(t,off=0)=>[u+span*a*t*t-b*off,height*t*(1.48-.59*t)-.06,v+span*b*t*t+a*off]
     const color=[0x768456,0x657949,0x9b985b,0x667b54][j%4]
     for(let k=0;k<3;k++){
      const lo=k/3,hi=lo+1/3,l=[.012,.031,.023][k],h=[.031,.023,.002][k]
      const A=p(lo,l),B=p(lo,-l),C=p(hi,-h),D=p(hi,h)
      // Renderer uses DoubleSide. Keep only one skin and fold it at the midrib.
      const L=add(p(lo),[0,l*.49,0]),H=add(p(hi),[0,h*.49,0])
      s.quad(A,L,H,D,color);s.quad(L,B,C,H,color)
     }
    }
    if(i%2===0){
     const p=[u,size*1.02,v]
     s.post(u,-.08,v,.017,p[1]+.08,0x8b894d,.009,5,false)
     s.tube(p,add(p,[0,.19,0]),.031,.027,0x815333,6,true)
    }
   }
  }
 }
}

export function yuhuDetails(w,mats,options={}){
 const root=new Group()
 root.name='浴鹄湾 · Dot01'
 for(const [id,build,range] of [['arch',arch,90],['bridge',bridge,80],['bank',bank,64]]){
  if(options[id]===false)continue
  const m=new Model()
  ;(options[id]??build)(w,m)
  const part=m.build(mats,'Dot01 · '+id,id!=='bank')
  part.userData.detailId=id
  for(const obj of part.children)obj.userData.range=range
  root.add(part)
 }
 return root
}


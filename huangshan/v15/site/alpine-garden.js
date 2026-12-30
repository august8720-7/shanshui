import {nursery} from './native-plants.js'
// Hand-constructed hardy plant forms. The plants, entrance trim and stones
// are a visual study, neither a botanical survey nor additional walkable roads.
import {finish,rng} from './models-kit.js'
const {timber,granite,leaf,ashlar,iron}=finish
const TAU=2*Math.PI
const evergreen=[0x304c38,0x566438,0x415836,0x667748,0x4e6245,0x687338,0x345844]
const dry=[0x716344,0x857146,0x9e8b60,0xa68b53,0x907b51]
export function brush(K,seed=6170512){
 const {V,oval:O,box:B,beam,post,quad,tri}=K,r=rng(seed)
 function fern(x,z,size,a,n=6){
   const u=V(Math.cos(a),0,Math.sin(a)),v=V(-u.z,0,u.x),col=evergreen[(r()*evergreen.length)|0]
   const at=t=>V(x,size*(-.019+.967*t-.63*t*t),z).addScaledVector(u,t*size*.787)
   let p=at(-.084)
   for(let j=0;j<=n;j++){
     let f=.15+.85*j/n,q=at(f),w=size*(.017-.011*f)
     quad(p,p.clone().addScaledVector(v,w),q.clone().addScaledVector(v,w),q,0x9b9b52,leaf)
     for(const s of [-1,1]){
       const len=(.043+.144*Math.sin(Math.PI*(f-.042)))*size
       const C=q.clone().addScaledVector(v,len*s).addScaledVector(u,.087*size)
       C.y+=size*(.047-.02*f)
       const A=q.clone().addScaledVector(u,-.055*size)
       const B=q.clone().lerp(C,.48).addScaledVector(u,-.091*size)
       const D=q.clone().lerp(C,.65).addScaledVector(u,.045*size)
       quad(A,B,C,D,col,leaf,null,[.58,.89,1.23,1.02])
     }
     p=q
   }
 }
 function wisps(x,z,s,dryness,n=8){
   // Each leaf springs from a single crown. An asymmetric bend with a
   // drooping tip keeps it recognisable in both top-down and eye-level views.
   const shades=dryness?dry:evergreen,pivot=r()*TAU
   for(let i=0;i<n;i++){
      const a=pivot+i*2.39996+r()*.327,l=(.41+r()*.59)*s
      const w=Math.min(.011,(.016+.015*r())*s)
      const u=V(Math.cos(a),0,Math.sin(a)),v=V(-u.z,0,u.x)
      const lean=.226+.683*r(),fall=lean*lean*(.511+.416*r()),gust=.147*(r()-.5)
      const base=V(x,-.035,z).addScaledVector(u,s*(.013+r()*.074))
      const arch=t=>{
        let p=base.clone().addScaledVector(u,l*lean*t*(.68+.47*t)).addScaledVector(v,gust*l*t*t)
        p.y+=l*(t*(1.08+.12*(1.-lean))-(.12+fall)*t*t*t)
        return p
      }
      const tone=shades[i%shades.length]
      let P=base.clone().addScaledVector(v,-w),Q=base.clone().addScaledVector(v,w),last=.238
      for(const t of [.44,.767]){
         let p=arch(t),spread=w*(1.-t*t*.777)
         let L=p.clone().addScaledVector(v,-spread),R=p.clone().addScaledVector(v,spread)
         let shade=.26+1.26*t
         quad(P,L,R,Q,tone,leaf,null,[last,shade,shade*.92,last*.948])
         last=shade;P=L;Q=R
      }
      let tip=arch(1)
      tri(P,tip,Q,tone,leaf,1.27)
      if(i===0&&dryness&&s>.24){
        const h=s*(1.16+r()*.32),stem=V(x,-.037,z)
        const t=stem.clone().addScaledVector(u,h*.266);t.y+=h
        quad(stem,stem.clone().addScaledVector(v,.006),t.clone().addScaledVector(v,.004),t,0xa98f5c,leaf)
        for(let k=0;k<6;k++){
           const bud=stem.clone().lerp(t,.756+k*.048)
           let d=bud.clone().addScaledVector(v,(k%2===0?1:-1)*.031).addScaledVector(u,.013)
           d.y+=.016+.017*r()
           let top=d.clone().lerp(t,.133);top.y+=.013
           tri(bud,d,top,k%2?0xc7ae76:0xb49b68,leaf,.936+.266*r())
        }
      }
   }
 }
 function meadow(x,z,size,variant=0){
    // Low bent sprigs grow irregularly along cut banks. In winter many
    // flatten to straw or curl over the neighbouring grass, not bright green.
    const straw=[0xa79163,0xc4b175,0x837146,0x978455,0xb19768,0x867849]
    const fresh=[0x707043,0x565836,0x6c7a47,0x656337,0x777943]
    for(let b=0;b<4;b++){
       const angle=b*2.39996+r()*.669,radius=b===0?0:(.16+r()*.22)*size
       const cx=x+Math.cos(angle)*radius,cz=z+Math.sin(angle)*radius
       const h=size*(b===0?.59:.34+r()*.18),colors=(b===1||b===2&&variant===0||variant===2)?straw:fresh
       for(let i=0;i<(b===0?11:6);i++){
          const a=angle+2.39996*i+r()*.407,l=h*(.41+r()*.593)
          const u=V(Math.cos(a),0,Math.sin(a)),v=V(-u.z,0,u.x)
          let c=colors[(r()*colors.length)|0]
          let p=V(cx,-.027,cz).addScaledVector(u,l*.11)
          const vert=r(),w=h*(.023+.041*r())
          let q=p.clone().addScaledVector(u,l*(.167+.374*vert))
          q.y+=l*(.56+.24*(1-vert))
          let tip=q.clone().addScaledVector(u,l*(.358+.263*vert));tip.y+=l*(.264-.602*vert)
          const A=p.clone().addScaledVector(v,-w),B=p.clone().addScaledVector(v,w)
          const C=q.clone().addScaledVector(v,-w*.62),D=q.clone().addScaledVector(v,w*.62)
          quad(A,C,D,B,c,leaf,null,[.13,1.04,.89,.204]);tri(C,tip,D,c,leaf,1.263)
       }
    }
 }

 const {shrub,pine,boulder}=nursery(K,seed)
 return {fern,wisps,boulder,shrub,pine,meadow}
}
export function courtGarden(K,alt){
 const {V,oval:O,box:B,beam,post}=K,{shrub,pine,boulder}=brush(K)
 function stones(x,y,z,w,d,depth=.38,cap=.098){
   B(x,y-depth*.5,z,w,depth,d,0x837b6a,ashlar)
   B(x,y-.165,z,w+.074,.051,d+.07,0x4f4c42,granite)
   B(x,y-cap*.5+.01,z,w+.087,cap,d+.106,0xafa791,granite)
 }
 function lantern(x,y,z,h){
  const metal=0x303d3b
  B(x,y+.04,z,.31,.113,.317,0x808472,granite)
  post(x,y+.21*h,z,.083,h*.414,metal,iron,6)
  B(x,y+.435*h,z,.24,.082,.224,metal,iron)
  B(x,y+.684*h,z,.175,.42*h,.167,0xffdb9c,finish.lamp)
  for(let s of [-1,1])for(let d of [-1,1])B(x+s*.088,y+.677*h,z+d*.088,.023,.49*h,.021,metal,iron)
  B(x,y+.922*h,z,.257,.06,.253,metal,iron)
  B(x,y+.973*h,z,.131,.041,.133,metal,iron)
 }
 // Shoulder beneath the raised planters, aligned to the existing ramp.
 for(let j=0;j<9;j++){
    const y=.155+j*.079
    stones(1.971,y,4.951+j*.85,1.294,.903,1.07,.058)
 }
 stones(2.839,.93,5.474,1.636,1.573,1.48)
 for(let j=0;j<4;j++){
    const z=7.101+j*1.688,y=1.31+j*.207
    stones(2.882,y,z,1.614,1.681,1.73)
    B(2.88,y+.022,z,1.316,.076,1.512,0x493b2d,granite)
    shrub(2.83,y+.06,z-.352,.478,.569,j===1)
    shrub(3.125,y+.06,z+.366,.458,.712,j===3)
    shrub(2.483,y+.064,z+.247,.324,.41,j===0)
    if(j===0||j===3)lantern(2.262,y+.039,z-.519,.55)
 }
 for(let j=0;j<5;j++){
    const z=7.05+j*1.582,y=.188+j*.095
    stones(-1.577,y,z,2.261,1.58,2.33)
    B(-1.72,y+.031,z,1.65,.092,1.454,0x493e2c,granite)
    shrub(-2.027,y+.061,z-.227,.479,.703,j===2)
    shrub(-1.45,y+.05,z+.219,.445,.502)
    B(-.766,y+.31,z-.775,.113,.712,.119,0x4b453d,timber)
    B(-.766,y+.136,z-.775,.263,.26,.219,0x898370,granite)
    if(j!==4){
      let b=V(-.766,y+.635,z-.773)
      beam(b,b.clone().add(V(0,.095,1.59)),.088,.088,0x775542,timber,6)
      b.y-=.279;beam(b,b.clone().add(V(0,.095,1.59)),.043,.043,0x44493f,iron,4)
    }
    if(j===1||j===4)lantern(-.772,y+.71,z-.775,.41)
 }
 for(let [x,z,s,a] of [[-6.44,7.28,1.27,-.55],[-10.97,9.01,1.58,.37],[-11,16.74,1.71,2.25],[7.074,17.012,1.12,2.52]]){
   pine(x,alt(x,z)-.19,z,s,a)
   for(let i=0;i<6;i++){
      let u=x+1.98*Math.sin(i*2.4+a),v=z+1.73*Math.cos(i*2.4+a)
      if(Math.abs(u)<3.91)continue
      let h=alt(u,v)
      boulder(u,v,.59,.596,i,h-.05)
      if(i%2===0)shrub(u,h+.168,v,.498,.736,i===0)
   }
 }
}


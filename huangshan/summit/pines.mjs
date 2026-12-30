// 【推断】Leeward Huangshan pine. Crowns grow in uneven tiers at the ends
// of long, crooked limbs. This mesh never turns to face the camera.
import {T,vec,tau,fabric,rng,shade} from './craft.mjs'
import {mix} from './routes.mjs'
export function needles(mats,wind){
 const r=rng(47103)
 const atlas=fabric(512,512,(c,w,h)=>{
   c.translate(w*.5,h*.88)
   c.lineCap='round'
   function tip(x,y,dir,len,n){
     const a=x+Math.sin(dir)*len,b=y-Math.cos(dir)*len
     c.strokeStyle=n>1?'#957f62':'#887857';c.lineWidth=n>0?2.7:1.34
     c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
     if(n>0){
       for(let j=0;j<(n===2?8:5);j++){
         const s=n===2?.17+.097*j:.33+.13*j
         tip(mix(x,a,s),mix(y,b,s),dir+r(.29,1.07)*(j%2===0?-1:1),r(.33,.7)*len,n-1)
       }
     }else{
       for(let side=0;side<2;side++){
         const u=side?1:.663,X=mix(x,a,u),Y=mix(y,b,u)
         const l=r(17,33)
         for(let j=0;j<26;j++){
           const alpha=dir+r(-1.31,1.39),size=l*r(.63,1.36),ink=Math.round(r(135,254))
           c.lineWidth=r(1.09,2.71)
           c.strokeStyle='rgb('+ink+','+ink+','+ink+')'
           c.beginPath();c.moveTo(X,Y)
           c.quadraticCurveTo(X+Math.sin(alpha)*size*.62,Y-Math.cos(alpha)*size*.66,X+Math.sin(alpha)*size,Y-Math.cos(alpha)*size)
           c.stroke()
         }
       }
     }
   }
   for(let i=0;i<5;i++)tip(r(-18,18),0,(i-2)*.31+r(-.13,.1),r(119,208),2)
 })
 const m=mats.needle=mats.sprig.clone()
 m.onBeforeCompile=mats.sprig.onBeforeCompile
 m.map=atlas;m.alphaTest=.282;m.alphaToCoverage=true
}
function fan(batch,r,point,span,azimuth,tint,metal){
 // Fold each terminal spray in two, rooted to the branch tip. Lower
 // projections lean out into air, short upper ones catch the light.
 const [x,y,z]=point
 const n=metal?6:8
 for(let i=0;i<n;i++){
   const a=azimuth+2.39996*i+r(-.193,.24),length=span*r(.72,1.29)
   const w=length*r(.78,1.43),c=Math.cos(a),s=Math.sin(a)
   const dir=.235+.611*i/n+r(-.12,.124)
   const jog=r(-.12,.1)*length
   const tip=length*Math.cos(dir),raise=length*Math.sin(dir)
   const pen=shade(tint,(.76+.51*i/n)*r(.95,1.17))
   function get(u,v){
     const edge=w*u*(.58+.51*v)
     const t=(v-.087)*tip
     return [x+t*c-edge*s,y+v*raise+jog*u-(.06+.29*v)*Math.abs(u)*length,z+t*s+edge*c]
   }
   for(let j=-1;j<1;j++){
     const a=j*.5,b=(j+1)*.5
     batch.face(get(a,0),get(b,0),get(b,1),get(a,1),pen,[a+.5,0,b+.5,0,b+.5,1,a+.5,1])
   }
 }
}
const lichens=[0x4f733c,0x3a602d,0x314e30,0x566f2c,0x475834,0x476438,0x456136]
export function pine(m,x,y,z,h,seed,az=0,metal=false,old=false){
 const r=rng(seed+89),b=m.mat(metal?'bronze':'timber'),sprays=m.mat('needle')
 const base=metal?0x9e967e:shade(0x514132,r(.86,1.19))
 const color=metal?0xc5c1a9:lichens[~~r(0,lichens.length)]
 const a=az+r(-.57,.57),tilt=old?.213:r(.037,.131),diameter=(old?.049:.032)*h
 const p=(u,d,l,f)=>[u[0]+Math.cos(d)*l,u[1]+f,u[2]+Math.sin(d)*l]
 let origin=[x,y-.098*h,z],start=p(origin,a,.013*h,.189*h)
 function twig(A,B,w,q,dye=base,seg=6){
   b.tube(A,B,w,q,dye,seg,false,false,.795)
 }
 twig(origin,start,diameter*1.49,diameter*1.04,base,9)
 for(let j=0;j<7;j++){
   const d=j*.897+a
   const joint=p(origin,d,r(.028,.076)*h,.111*h),end=p(origin,d+.222,r(.11,.185)*h,.076*h)
   twig(start,joint,diameter*.39,diameter*.307)
   twig(joint,end,diameter*.34,.002)
 }
 const high=r(.96,1.063)
 const length=old?9:7
 for(let level=0;level<length;level++){
   const u=level/length
   const left=.96-u*.92
   const delta=level===0?.23:.595/(length-1)
   const bearing=a+Math.sin(u*9.81)*1.433+r(-.15,.45)
   const width=diameter*left
   const end=p(start,bearing,(.018+tilt*delta)*h,delta*high*h)
   twig(start,end,width*1.14,width*.88,shade(base,r(.82,1.14)),8)
   if(level===1||level===4){
     const spur=p(end,bearing+1,.049*h,.06*h)
     twig(end,spur,width*.55,.019)
     twig(spur,p(spur,bearing+1.412,.037*h,.026*h),.011*h,.004)
   }
   const n=level===0?1:level>length-3?3:2
   for(let i=0;i<n;i++){
     const phi=level===0?az:az+(level*2.396+Math.PI*i)+r(-.62,.61)
     const glow=level===0&&old
     const size=h*(glow?.669:r(.229,.447)*(1-.611*u))
     const rel=.055+u*.064
     const a0=p(end,phi,size*.31,h*r(-.025,rel))
     const a1=p(a0,phi+r(-.43,.44),size*.4,h*r(-.029,.047))
     const a2=p(a1,phi+r(-.61,.38),size*.29,h*r(.034,.099))
     const thick=h*(glow?.028:.016)*(1.-u*.68)
     twig(end,a0,thick,thick*.741)
     twig(a0,a1,thick*.815,thick*.61)
     twig(a1,a2,thick*.697,thick*.283)
     const bunch=glow?7:old?5:3
     for(let j=0;j<bunch;j++){
       const take=j===0?a0:j<Math.floor(bunch*.72)?a1:a2
       const angle=phi+((j%2)===1?1:-1)*r(.461,1.914)
       const tip=p(take,angle,r(.021,.39)*size,h*r(.012,.079))
       twig(take,tip,thick*r(.29,.51),.003,base,5)
       const green=shade(color,r(.773,1.217)*(.8+u*.359))
       fan(sprays,r,tip,r(.079,.134)*h,angle,green,metal)
     }
   }
   start=end
 }
}

// The metal welcome display has a hand drawn silhouette, independent of
// the hillside conifers. It does not introduce a new geographic point.
export function welcomeRelief(m,x,y,z){
 const r=rng(319027),bronze=m.mat('bronze'),sprig=m.mat('needle')
 const at=(u,h,d)=>vec(x+d,y+h,z-u)
 const start=at(-.64,-.143,.09),wood=0x96826b
 // Catmull-Rom along the centre of cast fluted limbs. Ring coordinates
 // share a parallel transported axis, including across vertical tangents.
 function limb(pts,r0,r1,tone=wood,sides=8){
   const line=new T.CatmullRomCurve3(pts)
   const steps=Math.max(5,pts.length*3),frames=line.computeFrenetFrames(steps,false)
   let prior=null
   for(let i=0;i<=steps;i++){
     const t=i/steps,p=line.getPointAt(t),radius=mix(r0,r1,t)*(.968+.071*Math.cos(15*t))
     const ring=[]
     for(let j=0;j<sides;j++){
       const a=j*tau/sides+.5*t,R=radius*(.958+.082*Math.cos(9*a+3*t))
       ring.push(p.clone().addScaledVector(frames.normals[i],Math.sin(a)*R)
         .addScaledVector(frames.binormals[i],Math.cos(a)*R).toArray())
     }
     if(prior)for(let j=0;j<sides;j++){
       const k=(j+1)%sides
       bronze.quad(prior[j],prior[k],ring[k],ring[j],shade(tone,.943+.145*Math.sin(1.78*j+.87*t)),.13,.32)
     }
     prior=ring
   }
   return line
 }
 function spray(a,size,phi){
   const t=shade(0xc9ba97,r(.761,1.244))
   for(let j=0;j<6;j++){
     const angle=phi+2.3997*j
     const b=a.clone().add(vec(r(-.21,.19)*size,r(.12,.38)*size,Math.sin(angle)*.46*size))
     const bend=a.clone().lerp(b,.53)
     bend.y-=.054*size;bend.z+=size*.074*Math.cos(angle)
     bronze.tube(a.toArray(),bend.toArray(),size*.029,size*.02,0x7a6650,6)
     bronze.tube(bend.toArray(),b.toArray(),size*.021,size*.014,0xb3a27b,6)
     fan(sprig,r,b.toArray(),r(.49,.809)*size,angle,t,true)
   }
 }
 for(let j=0;j<12;j++){
   const a=j*2.39
   const b=at(-.691+Math.cos(a)*.356,.211,Math.sin(a)*.227)
   limb([at(-.6,.692,.013),b,at(-.62+Math.cos(a)*r(.71,1.381),-.19,Math.sin(a)*r(.42,.77))],.128,.023,0x8a6c49,7)
 }
 const trunk=limb([start,at(-.757,.74,.08),at(-.622,1.16,.043),at(-.671,1.574,.108),
   at(-.367,2.249,.061),at(-.226,2.642,-.013),at(-.309,3.113,-.079),
   at(.011,3.714,.05),at(.366,4.14,.138),at(.728,4.24,.251)],.259,.056,0x947d5e,12)
 // Explicit asymmetric silhouette: a descending outer sweep over the
 // plinth, a thinner counterweight and several short tiered crowns.
 const gestures=[
  [.347,[[.212,1.627,.13],[.727,1.429,.179],[1.466,1.252,.344],[2.277,1.41,.19],[2.94,1.682,.142]],.148,8],
  [.46,[[-1.15,1.88,-.12],[-1.94,1.805,-.21],[-2.51,2.047,-.179]],.112,5],
  [.555,[[.68,2.127,-.14],[1.346,2.121,-.248],[1.83,2.294,.104],[2.36,2.536,.096]],.101,7],
  [.666,[[-.894,2.762,.032],[-1.431,2.88,.156],[-2.054,3.19,.21]],.103,6],
  [.713,[[.263,3.083,.278],[.973,3.016,.327],[1.418,3.358,.184]],.096,6],
  [.834,[[-.294,3.622,-.077],[-.868,3.751,-.087],[-1.287,3.941,.011]],.087,5],
  [.904,[[.733,3.847,.259],[1.174,3.902,.222],[1.707,4.163,.079]],.071,4],
  [.963,[[.333,4.111,.033],[-.08,4.304,.022],[-.376,4.346,.089]],.055,4]
 ]
 for(const [k,points,radius,n] of gestures){
   const base=trunk.getPointAt(k)
   const axis=limb([base,...points.map(v=>at(...v))],radius,.019,0x937c61)
   const outward=axis.getPointAt(1).z>base.z?1:-1
   for(let i=0;i<n;i++){
     const p=axis.getPointAt(.22+.77*(i+.4)/n)
     const a=p.clone().add(vec(r(-.17,.122),r(.05,.221),outward*r(.065,.25)))
     const b=a.clone().add(vec(r(-.233,.171),r(.093,.297),outward*r(.081,.273)))
     limb([p,a,b],radius*r(.247,.472),.009,0xa58a63,6)
     spray(b,r(.42,.748),r(0,tau))
   }
   spray(axis.getPointAt(1),.512,k)
 }
 spray(trunk.getPointAt(1),.71,1.03)
}

// Two existing gates, with their original dimensions from src/focus.js.
// The main gate already has a handmade tiled crown in Dot01 / Dot02.
import {PI,TAU,cos,sin,shade,min,max,mix} from '../../src/math.js'
import {local} from '../../src/craft.js'
import {lathePt,add,lerpPt} from '../../src/mesh.js'
import {pair,connect,chain,rosette,frieze,spandrel,up,ring,lip,hues,bindLantern} from './craft.js'
import {hanging,panel,rect,lattice,ruyi} from './ornament.js'
import {gableTrim} from './roof.js'
import {eave} from './pavilions.js'
import {smudge} from './contact.js'
import {porch} from './porch.js'
function silk(s,q,k,a){
 // Two silk cords, a turned pendant and an uneven skirt of fine silk
 // strands enclosing the existing simplified tassel, not a second lamp.
 const r=.226*k,H=.31*k,o=local(...q,a)
 const cylinder=(rad,y,t)=>o(rad*cos(t),rad*sin(t),y)
 for(const i of pair){
  for(const [lift,radius,color] of [[.629,.783,0x9b512c],[.689,.738,0xb47941]]){
   const chainPts=Array.from({length:19},(_,ix)=>cylinder(r*radius,lift*i*H,ix*TAU/18))
   chain(s,chainPts,.0042*k,color,5)
  }
 }
 for(const [h,R,dr,tone] of [[-.338,.094,.015,0x53341f],[-.359,.069,.024,0x967340],[-.442,.053,.021,0x9d3921],[-.452,.055,.012,0xd18e42]]){
  s.post(...o(0,0,h*k),R*k,dr*k,tone,R*k*.98,9,true)
 }
 for(let i=0;i<13;i++){
  const t=i*TAU/13
  const start=cylinder(.05*k,-.446*k,t)
  const mid=cylinder((.05+.005*sin(t))*k,-.51*k,t-.042)
  const end=cylinder((.066+.01*cos(t))*k,-(.638+.006*cos(3*t)+.011*sin(i*7))*k,t-.1)
  end[0]+=.011*k
  const color=[0x9f3821,0xb2572d,0x9e4123,0xc36a34][i%4]
  connect(s,start,mid,.009*k,color,5,.012*k)
  connect(s,mid,end,.012*k,color,5,.008*k,true)
 }
 s.orb(...o(0,0,-.392*k),.054*k,.049*k,.054*k,0xad6232,8,5)
}
function gateway(w,m,main){
 const [x,z,a,k]=main?[-1078.72,1870.03,.183,1.19]:[-1077.39,1759.9,.764,.85]
 const y=w.ground(x,z),s=m.solid,p=local(x,y,z,a),c=main?hues[1]:hues[3]
 const F=(u,v,h)=>p(k*u,k*v,k*h)
 const stone=m.mat('marble')
 for(const side of pair){
  const U=side*2.36
  const pt=(u,v,h)=>F(U+u,v,h)
  const T=F(U,0,0)
  // Scalloped petal relief on the original octagonal plinth.
  for(let j=0;j<8;j++){
   const phi=TAU*(j+.5)/8
   const face=local(...T,-phi)
   const f=(u,h,d=0)=>face(k*u,k*((.45-h*.1/.52)*cos(PI/8)+d),k*h)
   const B=(u,v,d=0)=>f(u,.269+v,d+.007)
   panel(s,B,.235,.237,.003,.012,{beam:0x837a69,wood:0x908a7a,coffer:0x9f9d91,tip:0xbebcab,low:0xb8b39e,leaf:0xc3bfac},2)
  }
  if(!main){
   for(const [h,r,ht,col] of [[.495,.363,.048,0x989987],[.561,.296,.077,0x4b3f2e],[.631,.299,.027,c.tip],[.728,.248,.021,c.leaf],[2.65,.252,.109,c.beam],[2.681,.259,.027,c.tip]]){
    s.post(...pt(0,0,h),r*k,ht*k,col,r*k*.978,10,true)
   }
   smudge(m,(i,j)=>{
    const q=p(U*k+i,j,0);q[1]=w.ground(q[0],q[2])+.064;return q
   },1.186,.858,.517)
  }
  const q=p(2.72*k*side,.56,3.39*k)
  bindLantern(s,q,.226*k,.31*k,a)
  silk(s,q,k,a)
  connect(s,up(q,.284*k),p(2.72*k*side,.571,3.952*k),.017,c.bronze,6)
  for(const j of pair){
   const arm=(u,v,h)=>F(U+u,j*v,h)
   // Angled hollow scrolls on the under-eave corner brackets.
   const shapes=[[-.597,.239,3.649],[-.335,.277,3.572],[-.175,.421,3.584],[0,.638,3.672],[.146,.646,3.76],[.312,.723,3.811]]
   const nodes=shapes.map(([u,v,h])=>arm(side*u,v,h))
   chain(s,nodes,.055*k,c.wood,6)
   chain(s,nodes.map(v=>up(v,.069*k)),.015*k,c.tip,4)
   for(const [dx,d,h,w,ht,depth,col] of [[.156,.304,3.768,.572,.109,.59,c.beam],[.17,.494,3.828,.361,.094,.621,c.low],[.173,.663,3.904,.66,.078,.2,c.wood],[.192,.703,3.953,.697,.041,.233,c.tip]]){
    s.box(...arm(side*dx,d,h),w*k,ht*k,depth*k,col,a)
   }
   const bottom=(u,v,d=0)=>F(u,j*(.188+d),3.077+v)
   if(!main){
    const P=(u,v,d=0)=>F(side*(2.32-u),j*(.107+d),2.159+v)
    spandrel(s,P,.968,.896,.037,c.wood,c.tip,c.low)
    const pane=(u,v,h)=>p(k*(u+side*1.873),j*v,k*h)
    frieze(s,pane,1.032*k,.151,3.337,.391*k,c,true)
   }else{
    // Match the seven made-to-measure bends of the actual exposed
    // Dot02 bracket. These dimensions already include the main gate scale.
    const bend=(u,h,d=0)=>p(side*u,j*(.313+d),h)
    const knots=[[2.78,2.86],[2.62,2.97],[2.58,3.17],[2.36,3.22],[2.2,3.415],[2.02,3.456],[1.87,3.632]]
    chain(s,knots.map(([u,v])=>bend(u,v)),.0093,0xb6995f,5)
    for(const [x,h] of knots.slice(1,-1)){
     connect(s,bend(x,h,-.04),bend(x,h,.015),.021,0x674b2e,7,.019,true)
     connect(s,bend(x,h,.014),bend(x,h,.02),.012,0xc7a965,7,.009,true)
    }
    const P=(u,v,d=0)=>p(side*(2.235+u),j*(.354+d),4.075+v)
    for(let v=-1;v<=1;v++){
     const l=(u,h,d)=>P(v*.289+u,h,d)
     connect(s,l(0,0,-.017),l(0,0,0),.049,0x4a2e1e,8,.048,true)
     rosette(s,l,.061,0xb79856,6)
    }
   }
  }
 }
 for(const sign of pair){
  const g=(u,v,d=0)=>F(u,sign*(.069+d),2.923+v)
  hanging(s,g,3.46,.167,c,15)
 }
 if(!main)gableTrim(m,x,y+4.14*k,z,7.16*k,3.17*k,1.2*k,a,true,true,{scale:.71})
 else{
  // Fan rafters lie under the current eight-by-four host canopy, not above
  // its ceramic rolls. The pivot of each end is read from the same grid.
  const lip=(u,v)=>p(u*k*3.58,v*k*1.585,k*4.14+Math.abs(u)**3*.92)
  for(const face of pair){
   for(let i=0;i<8;i++){
    const u0=i*.25-1,u1=u0+.25,A=lip(u0,face),B=lip(u1,face)
    const q=(u,d,h)=>{
     const pt=lerpPt(A,B,u)
     return [pt[0]-sin(a)*face*d,pt[1]+h,pt[2]+cos(a)*face*d]
    }
    s.quad(q(0,.008,-.178),q(1,.008,-.178),q(1,.008,-.21),q(0,.008,-.21),0x596865)
    for(let j=0;j<4;j++){
     const u=(j+.5)/4,P=q(u,0,-.281),Q=p(k*7.16*.375*(u0+u*.25),face*k*3.17*.349,4.14*k-.273)
     connect(s,P,Q,.059,c.wood,4,.071,true)
     connect(s,P,q(u,.043,-.281),.063,j%2?c.tip:0x897147,4,.06,true)
    }
   }
  }
  // Underside of the lintel: a restrained ribbed cypress soffit.
  for(let i=-7;i<=7;i++){
   const a0=i*.372
   s.box(...p(a0,0,4.731),.049,.078,1.87,c.beam,a)
  }
 }
}
export function wuzhuang(w,m){
 gateway(w,m,true)
 m.section('wuzhuang-eave',89,b=>porch(w,b))
}
export function court(w,m){
 gateway(w,m,false)
 eave(m,w,[-1079.17,1732,4.81,4,.76,false,1],{y:w.ground(-1079.17,1732),tint:1})
 const s=m.solid,C=hues[3]
 for(let i=0;i<9;i++){
  const a=1.411,x=-1087.58-.44*i,z=1742.67-2.71*i,y=w.ground(x,z)
  const p=local(x,y,z,a)
  for(const sign of pair){
   s.box(...p(0,.271*sign,.432),2.723,.038,.025,0xb3b2a7,a)
   s.box(...p(0,.266*sign,2.275),2.73,.134,.086,0x596055,a)
   s.box(...p(0,.291*sign,2.209),2.724,.045,.064,0x414949,a)
   for(let j=-6;j<=6;j++){
    const edge=p(j*.207,sign*.605,2.56+.188*Math.abs(j*.207/1.57))
    connect(s,edge,p(j*.201,0,2.9+.184*Math.abs(j*.207/1.57)),.033,j%2?0x56605d:0x465250,4)
   }
  }
 }
}

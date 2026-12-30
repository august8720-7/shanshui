import {atPath,atHouse} from './anchors.js'
// Close-range timber construction on existing lake walks. No centreline,
// stair, post or queued gallery contact is moved by the following geometry.
import {PI,TAU,sin,cos,max,min,mix,atan2,hypot,rng,shade,abs,parallel} from '../../src/math.js'
import {add,lerpPt} from '../../src/mesh.js'
import {deckPoint,beamBetween} from '../../src/landscape.js'
import {local} from '../../src/craft.js'
import {enclosure} from '../../src/city.js'
import {hues,pair,connect,chain,band,rosette,up,spandrel,lip,ring,frieze} from './craft.js'
import {eave} from './pavilions.js'
import {lattice,bevel,rect,panel,ruyi} from './ornament.js'
import {gableTrim} from './roof.js'
import {course,deckFace} from './course.js'
import {copies} from './rail.js'

const iron=0x343c36,copper=0x957245,old=0x635244,wood=0x74442f,dark=0x492d21
function metal(m,p,a,style){
 const s=m.solid
 const vol=(h,r,de,tone)=>s.box(...p(0,h,0),r,de,r,tone,a)
 vol(.068,.161,.132,iron)
 vol(.151,.152,.029,old)
 vol(.128,.164,.017,0xb0905b)
 vol(.718,.149,.028,0x3d483f)
 vol(.753,.151,.071,0x463126)
 vol(.786,.158,.014,copper)
 vol(.816,.168,.033,iron)
 const q=(u,v,d=0)=>p(u,v,.064+d)
 for(const sign of pair){
  const f=(u,v,d=0)=>p(u,.481+v,sign*(.067+d))
  const plate={beam:0x4a4232,wood:0x523b29,low:0x54301f,leaf:0xb2945f,tip:0xa8804e,coffer:0x573621}
  panel(s,f,.093,.181,.001,.009,plate,1)
  rosette(s,(u,v,d)=>f(u,v,d+.0048),.033,0xac935a,6)
 }
 s.post(...p(0,.827,0),.111,.074,0x4b5a50,.031,4,true,false,PI*.25-a)
 s.post(...p(0,.895,0),.036,.031,style==='isle'?0xa48854:0x827458,.026,8,true)
 // Shallow flush-headed pins on the dark heel and upper strap.
 for(const y of [.077,.757])connect(s,p(0,y,.074),p(0,y,.083),.014,0x91815d,6,.01,true)
}
function glazingBar(s,q,L,height,style){
 const half=min(.265,L*.178),c=style==='isle'?0x714631:0x65452f
 // Short paired tie-downs. The immobile handrail still defines the whole
 // playable envelope, including at the inside of the sharpest turn.
 for(const sign of pair){
  const a=.5*L-.072,x=min(L*.264,.577)
  const P=(u,h,z=0)=>q(sign*(a-u),h,z)
  connect(s,P(.061,.371),P(x,.611),.026,c,4,.032)
  const r=x*.54
  connect(s,P(r,.369),P(r,.602),.018,dark,4)
  connect(s,P(.041,.584),P(x,.584),.014,copper,4)
 }
 if(L>2.142){
  const g=(u,h,z=0)=>q(u,.478+h,z)
  const d=min(.169,L*.075)
  const motif=[[0,-.124],[-d,0],[0,.123],[d,0],[0,-.124]]
  chain(s,motif.map(([x,h])=>g(x,h)),.018,0x613424)
  connect(s,g(-d,0),g(d,0),.011,copper)
 }
 for(const j of pair){
  const a=-L/2+.061,b=L/2-.061
  s.quad(q(a,height+.004,j*.044),q(b,height+.004,j*.044),q(b,height-.003,j*.057),q(a,height-.003,j*.057),0x865735)
  s.quad(q(a,height-.041,j*.055),q(b,height-.041,j*.055),q(b,height-.051,j*.055),q(a,height-.051,j*.055),0x503323)
 }
}
function footings(w,m,e,kind){
 const p=e.path,s=m.solid,n=Math.ceil(e.len/5.45)
 // Dot01's bearing posts are exactly at (d, half-.36) and extend to
 // deck-0.22 m. Their well below-deck ties are visible only from shore.
 for(let j=0;j<n;j++){
  const d=e.len*j/n
  const A=deckPoint(w,e,d,p.w/2-.36),B=deckPoint(w,e,d,-p.w/2+.36)
  const center=deckPoint(w,e,d)
  if(!w.lake(center[0],center[2]))continue
  for(const P of [A,B]){
   s.post(P[0],.086,P[2],.194,.122,0x493832,.181,6,false)
   s.post(P[0],.183,P[2],.188,.026,0x485148,.19,6,false)
  }
  if(kind==='isle'){
   beamBetween(m.mat('beam'),up(A,-.498),up(B,-.498),.155,.126,0x67391f)
   for(const k of pair){
    const start=k===1?A:B
    const end=lerpPt(start,center,.781)
    connect(s,[start[0],.288,start[2]],up(end,-.403),.054,0x643724,5,.068)
   }
  }
 }
}
function slats(w,m,e,thin=false){
 const p=e.path,s=m.solid,a=atan2(e.dz,e.dx),r=rng((e.x*33461+e.z*.61)|0)
 const width=p.w-2*(thin?.617:.201),half=width/2
 const {at,n,step}=deckFace(w,e)
 // When a mitre folds back on itself, retain the host geometry at that
 // shared corner. Do not insert a second strip across a neighbouring bay.
 for(const j of pair){
  const A=at(0,j*half),B=at(e.len,j*half)
  if((B[0]-A[0])*e.dx+(B[2]-A[2])*e.dz<.341)return
 }
 // Retain the central boards of the original gallery; introduce an edge
 // runner and nailheads only along the old seat line.
 if(thin){
  const t=m.mat('beam')
  for(const sign of pair){
   const x=half*sign
   for(let i=0;i<n;i++){
    const d=step*i,D=d+step
    const p=(k,u,h=0)=>at(k,x+sign*u,h+.008)
    t.quad(p(d,-.144),p(D,-.144),p(D,.093),p(d,.093),0x805034,step*.43,.226)
    s.quad(p(d,-.142,.002),p(D,-.142,.002),p(D,-.125,.002),p(d,-.125,.002),0x362e23)
    if(d+.26<e.len){
     for(const u of [.044,-.092]){
      s.post(...p(d+.266,u,.002),.016,.004,0x755942,.011,6,true)
     }
    }
   }
  }
  return
 }
 const t=m.mat('beam')
 for(let i=0;i<n;i++){
  const rows=Math.ceil(step/.231),stride=step/rows
  for(let j=0;j<rows;j++){
   const d=i*step+j*stride,D=d+stride
   const hue=shade(j%3===0?0xad714a:0xa66945,r(.921,1.081))
   t.quad(at(d,-half,.01),at(d,half,.01),at(D,half,.01),at(D,-half,.01),hue,width*.413,.113,null,r(0,.94),r(0,.79))
   s.quad(at(d,-half,.012),at(d,half,.012),at(d+.0092,half,.012),at(d+.0092,-half,.012),0x452c22)
   if(j%2)for(const q of pair){
    const f=at(d+stride*.45,q*(half-.062),.012)
    s.post(...f,.014,.004,0x6d5333,.011,5,true)
   }
  }
 }
}
function timberWalk(w,m,p,style){
 const posts=[]
 for(const e of p.segments){
  const n=Math.ceil(e.len/3.65),a=atan2(e.dz,e.dx)
  for(const side of pair){
   let prev
   for(let i=0;i<=n;i++){
    const d=e.len*i/n
    const A=deckPoint(w,e,d,(p.w/2-.11)*side)
    if(i<n||e===p.segments.at(-1))posts.push([A,a+(side>0?PI:0)])
    if(prev){
     const B=prev,L=hypot(A[0]-B[0],A[2]-B[2])
     if(L>.691){
      const N=[(A[2]-B[2])*side/L,0,-(A[0]-B[0])*side/L]
      const q=(u,h,z=0)=>add(up(lerpPt(B,A,.5+u/L),h),N,z)
      glazingBar(m.solid,q,L,.742,style)
     }
    }
    prev=A
   }
  }
  footings(w,m,e,style)
  if(style==='isle')slats(w,m,e)
  else course(w,m,e,{tone:'black',border:.16,block:.975})
 }
 copies(m,posts,(b,p,a)=>metal(b,p,a,style))
}
export function jixian(w,m){
 eave(m,w,'集贤亭')
 const p=atPath(w,3570)
 if(p)timberWalk(w,m,p,'lake')
}
function house(w,m,b){
 if(!b||b.role!==1||b.f.length!==8||hypot(b.x+97.62,b.z-315.58)>1)return
 const s=m.solid,shape=enclosure(b.f),{x,z,w:span,d,a}=shape
 const main=m.mat('beam')
 let top=b.y+b.h
 for(let i=0;i<b.f.length;i+=2)top=max(top,w.ground(b.f[i],b.f[i+1])+.83)
 gableTrim(m,x,top-.106,z,span+1.51,d+1.81,min(3.21,d*.28),a,false,false,{style:1,pitch:.217})
 const C={...hues[1],leaf:0x9c8154,wood:0x76442e,beam:0x523729}
 for(let i=0;i<8;i+=2){
  const u=b.f[i],v=b.f[i+1],U=b.f[(i+2)%8],V=b.f[(i+3)%8]
  const len=hypot(U-u,V-v)
  const theta=atan2(V-v,U-u),frame=local((u+U)/2,top,(v+V)/2,theta)
  const sign=(x-u)*(-sin(theta))+(z-v)*cos(theta)>0?-1:1
  const p=(h,y,o=0)=>frame(h,sign*o,y)
  const bar=(q,h,d,l,t,z,c,mat=main)=>mat.box(...p(q,h,d),l,t,z,c,theta)
  const half=len*.35,S=top-min(2.38,b.h*.65)-top
  bar(0,S+.01,.075,len*.731,.132,.16,0x77452f)
  bar(0,S+.061,.143,len*.747,.044,.071,0xae9773)
  bar(0,-.302,.085,len*.73,.184,.164,0x5f3826)
  bar(0,-.399,.174,len*.74,.025,.048,0x544133,s)
  // Keep the dark glass visible through the lattice. The new frames
  // sit within the previous 70% middle opening on every facade.
  const n=Math.round(len*.37)
  for(let j=0;j<n;j++){
   const L=2*half/n,x0=-half+L*(j+.5)
   const f=(u,h,o=0)=>p(x0+u,h,.088+o)
   for(let sign of pair){
    bar(x0+sign*(L/2-.038),-.5*(-S+.262),.061,.071,-S-.3,.089,0x613928)
    bar(x0+sign*(L/2-.132),-.5*(-S+.27),.101,.025,-S-.36,.028,0x6e4834,s)
   }
   const screen=(x,y,d=0)=>f(x,y-.654,d+.016)
   lattice(s,screen,L*.779,.368,.001,C,'key')
   bar(x0,-.892,.099,L-.027,.047,.074,0x805338,s)
   bar(x0,-1.369,.067,.045,1.62,.077,0x70422a)
   for(let sign of pair){
    bar(x0+sign*.223*L,-1.52,.089,.03,1.28,.036,0x68432c,s)
    bar(x0+sign*.437*L,-1.78,.09,.024,.756,.025,0x5b392c,s)
   }
   for(let k=0;k<2;k++){
    const x=x0+L*(k===1?.213:-.213)
    const f=(u,v,o=0)=>p(x+u,-1.962+v,.095+o)
    panel(s,f,.375*L,.321,.01,.02,C,0)
   }
  }
  // Small stepped ears to either side of the white gable. Follow the old
  // end triangle rather than introducing roof volume beyond the building.
  if(len<9){
   const ax=cos(a)*(u+U-2*x)+sin(a)*(v+V-2*z)>0?1:-1
   const roof=local(x,top-.106,z,a)
   for(const q of pair){
    connect(s,roof(ax*(span+1.51)*.47,0,min(3.21,d*.28)+.19),roof(ax*(span+1.51)*.5,q*(d+1.81)*.5,.19),.079,0x5d5a49,5)
    bar(q*len*.405,-.306,.201,.127,.43,.093,0x5f3929)
   }
  }
 }
}
export function island(w,m){
 eave(m,w,'开网亭',{lite:true})
 const p=atPath(w,239),body=atHouse(w,258)
 if(p)timberWalk(w,m,p,'isle')
 if(body)house(w,m,body)
}

// The transverse moon beam is above head level and between (not on top
// of) the original longitudinal fret and transverse plaque. Every profile
// is computed against the measured positions from the engineering deck.
function moonBeam(m,A,B,slim=false){
 const L=hypot(B[0]-A[0],B[2]-A[2]),x=(B[0]-A[0])/L,z=(B[2]-A[2])/L
 const side=[-z,0,x],s=m.solid
 const f=(u,h,v=0)=>add(up(lerpPt(A,B,.5+u/L),h),side,v)
 const base=v=>2.901-.173*abs(v)**2.64
 const top=v=>3.094-.051*abs(v)**2.3
 const H=L/2-.076
 for(let i=0;i<12;i++){
  const a=i/6-1,b=(i+1)/6-1
  for(const sign of pair){
   const q=(t,y,v=0)=>f(H*t,y,sign*(.089+v))
   const low=t=>q(t,base(t))
   s.quad(low(a),low(b),q(b,top(b)),q(a,top(a)),0x663b28)
   s.quad(q(a,base(a)+.041,.002),q(b,base(b)+.041,.002),q(b,base(b)+.023,.002),q(a,base(a)+.023,.002),0xa3834b)
   s.quad(q(a,base(a)+.023,.003),q(b,base(b)+.023,.003),q(b,base(b)+.011,.003),q(a,base(a)+.011,.003),0x463122)
  }
  s.quad(f(a*H,base(a),.09),f(b*H,base(b),.09),f(b*H,base(b),-.09),f(a*H,base(a),-.09),0x402b20)
 }
 if(slim)return
 for(const sign of pair){
  const seat=(u,v,h)=>f(u,h,v*sign)
  const palette={...hues[1],leaf:0xb39661,beam:0x493427,wood:0x623b29,tip:0x9f8153,coffer:0x283931}
  frieze(s,seat,min(1.58,H*1.132),.082,3.008,.154,palette,true)
  for(const j of pair){
   const q=(u,v,h=0)=>f(j*(H-.047-u),2.487+v,sign*(.091+h))
   // Concave ridge on the knee. The transverse post carries the lower end.
   const path=[[0,0],[.072,.056],[.121,.141],[.192,.163],[.232,.261],[.336,.293],[.392,.318]]
   chain(s,path.map(([u,h])=>q(u,h)),.044,0x61402d,5)
   chain(s,path.map(([u,h])=>q(u,h+.031,.032)),.008,0xb18b56,4)
   for(const r of [.18,.341]){
    const y=r*.58+.068
    connect(s,q(r,y,-.027),q(r,y,.041),.021,0x473629,6,.018,true)
    connect(s,q(r,y,.041),q(r,y,.046),.012,0xb7965a,6,.009,true)
   }
  }
 }
 connect(s,f(-.081,3.083),f(-.081,3.295),.061,wood,4)
 connect(s,f(.081,3.083),f(.081,3.295),.061,wood,4)
}
function capital(model,p,a){
 const s=model.solid
 // Keep the two bronze bands of Stone02 entirely exposed.
 for(const [y,r,R,h,tone] of [[.023,.239,.231,.044,0xa9a797],[.082,.226,.209,.032,0x93998d],[.184,.19,.174,.032,0x838578],[.282,.15,.151,.023,0x695438],[2.514,.143,.15,.038,0x714229],[2.641,.154,.15,.041,0x5f3825]]){
  s.post(...p(0,y,0),r,h,tone,R,8,true,false,.041-a)
 }
 for(const [y,U,w,h,z,c] of [[2.876,.029,.318,.172,.209,dark],[2.934,.093,.271,.076,.323,wood],[3.015,.162,.414,.103,.212,0x704d2c],[3.064,.177,.439,.023,.284,0xa48a53]]){
  s.box(...p(0,y,U),w,h,z,c,a)
 }
 const f=(x,y,d=0)=>p(x,y+2.918,.257+d)
 // Old brocade motifs are kept on the post cap, not stamped on the floor.
 const u=(x,v,d)=>f(x,v+.017,d)
 rosette(s,u,.053,0xbaa16a,6)
}
function seat(m,A,B,sign){
 const L=hypot(B[0]-A[0],B[2]-A[2]),s=m.solid
 if(L<1.045)return
 const n=sign,inside=[(B[2]-A[2])*n/L,0,-(B[0]-A[0])*n/L]
 const q=(k,h,u=0)=>add(up(lerpPt(A,B,k),h),inside,u)
 // Slender back slats tuck into the original 11 cm seat and 9 cm rail.
 // Neither the original armrest nor its Dot02 brass line is replaced.
 for(let i=1;i<5;i++){
  const v=i/5
  const arc=[[.114,.506],[.107,.585],[.075,.616],[.042,.683],[.058,.778],[.047,.836]]
  const bend=arc.map(([u,h])=>q(v,h,u))
  chain(s,bend,.026,0x6d432a,4)
  if(i===1||i===4){
   connect(s,q(v,.574,.083),q(v,.574,.141),.016,0x3f2d20,6,.015,true)
   connect(s,q(v,.574,.14),q(v,.574,.149),.011,0xb49150,6,.008,true)
  }
 }
 const pad=min(.11,.154/L)
 const strip=(u,v,y,b,col)=>s.quad(q(pad,y,u),q(1-pad,y,u),q(1-pad,b,v),q(pad,b,v),col)
 strip(.154,.168,.511,.511,0xad7748)
 strip(.168,.173,.511,.511,0x523724)
 strip(.211,.220,.488,.491,0x59402c)
 strip(.220,.220,.491,.501,0xa27243)
 strip(.220,.211,.501,.503,0xba8c5c)
 strip(.071,.079,.893,.891,0x735433)
 strip(.079,.079,.891,.875,0x4f2d20)
 strip(.079,.071,.875,.872,0x492e21)
 strip(.047,.056,.902,.902,0xa67b49)
 for(const k of [pad+.031,1-pad-.031]){
  connect(s,q(k,.466,.205),q(k,.466,.219),.016,0x433222,7,.015,true)
  connect(s,q(k,.466,.22),q(k,.466,.225),.011,0x957747,7,.01,true)
 }
}
export function gallery(w,m){
 if(!w.ji||w.ji!==atPath(w,308))return
 const centers=[]
 for(const [j,e] of w.ji.segments.entries()){
  if(j===4)continue
  const n=max(2,Math.round(e.len/3.31)),angle=atan2(e.dz,e.dx)
  const sample=(k,side)=>deckPoint(w,e,e.len*k/n,side*1.52)
  slats(w,m,e,true)
  for(let i=0;i<=n;i++){
   const A=sample(i,-1),B=sample(i,1)
   const delta=(i/n-.51)*e.len
   if(i>0&&i<n&&(!(j===0||j===5)||abs(delta)>1.21)){
    moonBeam(m,A,B,abs(delta)<1.94)
   }
   for(const side of pair){
    const T=side>0?B:A
    // A turn shares one endpoint between segments. Register collars once.
    if(i<n||j===3||j===5)centers.push([T,angle+(side>0?PI:0)])
    if(!i)continue
    // The last bay shares the eastern landing. Keep new wooden inlays
    // back from that junction; the underlying bridge is not altered.
    if(!(j===5&&(i===n||side===1&&i%2)))seat(m,sample(i-1,side),T,side)
   }
  }
 }
 copies(m,centers,capital)
}
function cleat(m,p,a){
 const s=m.solid,beam=m.mat('beam')
 const box=(u,h,d,w,t,depth,c,b=s)=>b.box(...p(u,h,d),w,t,depth,c,a)
 box(0,-.06,0,.45,.34,.282,0x693e27,beam)
 box(0,.117,0,.414,.058,.226,0x384038)
 for(const i of pair){
  connect(s,p(i*.109,.134,0),p(i*.124,.198,0),.038,iron,8,.046,true)
  connect(s,p(0,.223,0),p(.252*i,.242,0),.045,0x405147,8,.031,true)
  for(const j of pair)s.post(...p(.177*i,.145,.076*j),.018,.013,0x8d7651,.014,6)
 }
 // End grain, brass through bolts and two turns of worn mooring line.
 for(const j of pair){
  for(const i of pair)connect(s,p(i*.147,-.054,j*.121),p(i*.147,-.054,j*.148),.021,copper,7,.017,true)
 }
 for(let i=0;i<2;i++){
  const line=[]
  for(let k=0;k<=20;k++){
   const t=TAU*k/20
   line.push(p(.176*cos(t),.156+i*.023+.009*sin(t),.06*sin(t)))
  }
  chain(s,line,.011,0xae8c5a,5)
 }
}
function pier(w,m,e){
 const s=m.solid,deck=m.mat('beam'),half=e.path.w/2
 const a=atan2(e.dz,e.dx)
 const pt=(d,o,t=0)=>deckPoint(w,e,d,o,t)
 const base=e.len-.309
 for(const j of pair){
  const p=pt(base,j*(half+.061))
  const f=local(...p,a+(j>0?PI:0))
  cleat(m,(u,v,d)=>f(u,d,v),a+(j>0?PI:0))
  const [x,y,z]=p
  deck.post(x,-.46,z,.139,y+.334,0x754a32,.115,9,false)
  s.post(x,.143,z,.154,.201,0x434438,.147,10,true)
  const end=pt(e.len,j*(half-.051),-.257)
  beamBetween(deck,pt(0,j*(half-.046),-.204),end,.146,.204,0x87532d)
 }
 // Do not obstruct the sight to the central barrel of Jihong Bridge.
 for(let i=0;i<12;i++){
  const a=-half+2*half*i/12,b=a+2*half/12
  const q=(x,h,d=0)=>pt(e.len,x,h).map((v,i)=>i===0?v+e.dx*d:i===2?v+e.dz*d:v)
  deck.quad(q(a,-.184,.013),q(b,-.184,.013),q(b,.013,.013),q(a,.013,.013),i%2?0x78462c:0x865234,.241,.119)
  s.quad(q(a,.014,-.166),q(b-.004,.014,-.166),q(b-.004,.014,.014),q(a,.014,.014),i%2?0x7f512d:0x825739)
  for(const x of [a+.046,b-.046])s.post(...q(x,.014,-.087),.016,.007,0x4a5142,.012,7,true)
 }
}
export function inlet(w,m){
 const p=atPath(w,3563)
 if(p)pier(w,m,p.segments[0])
 // The twin landing pavilions are separate from the Stone02 gallery slot.
 eave(m,w,[-1031.94,1771.97,5.28,6,.46,true,0],{y:1.15,tint:1,floor:false,seats:false})
 eave(m,w,[-943.85,1737.42,4.79,6,.36,false,1],{y:1.13,tint:0,floor:false,seats:false,collars:false})
}

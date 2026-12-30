// Registered to the original octagonal and square plans. All decoration is
// an architectural interpretation, not a reconstruction from a laser scan.
import {PI,TAU,sin,cos,min,max,abs,mix,shade} from '../../src/math.js'
import {local} from '../../src/craft.js'
import {enclosure} from '../../src/city.js'
import {lathePt,lerpPt} from '../../src/mesh.js'
import {hues,pair,up,shift,connect,chain,rosette,frieze,spandrel,lip,chord,rimAt,bindLantern} from './craft.js'
import {octagon,columns} from './ashlar.js'
import {crown,gableTrim} from './roof.js'
import {rect,panel,bevel,knocker,lattice,coursing,hanging,ruyi} from './ornament.js'

// Three projecting tenons and their supporting bearing blocks.
function corbel(s,p,scale,c,rich=false){
 const angle=Math.atan2(p(1,0,0)[2]-p(0,0,0)[2],p(1,0,0)[0]-p(0,0,0)[0])
 const add=(u,v,h,w,l,t,col)=>s.box(...p(u*scale,v*scale,h*scale),scale*w,scale*t,scale*l,col,angle)
 add(0,.02,0,.373,.36,.12,c.beam)
 add(0,.12,.11,.478,.662,.102,c.wood)
 add(0,.05,.195,1.01,.255,.108,c.tip)
 for(const u of [-.425,0,.425]){
  add(u,.034,.286,.177,.326,.116,c.beam)
  add(u,.024,.35,.215,.374,.051,c.wood)
 }
 if(rich){
  add(0,.352,.236,.196,.602,.109,c.low)
  add(0,.521,.335,.217,.376,.096,c.wood)
  add(0,.512,.426,.625,.187,.118,c.beam)
  add(0,.574,.485,.838,.239,.04,c.tip)
  add(0,.563,.541,.352,.513,.096,c.wood)
 }
}
const faceAt=(x,y,z,a,n,rad)=>{
 const p=local(x,y,z,-(a+PI/n)),side=rad*cos(PI/n)
 return (u,v,h)=>p(u,side+v,h)
}
const frame=p=>(u,v,d=0)=>p(u,d,v)
const move=(p,U,V,H)=>(u,v,h)=>p(u+U,v+V,h+H)
const bronze={...hues[2],wood:0x803d26,beam:0x542a20,low:0x604232,coffer:0x4a3228,tip:0xb77e40,leaf:0xdba055}
const tileStone={beam:0x6a584a,wood:0x9c8370,low:0x786a5c,coffer:0x68584f,tip:0xb6a48f,leaf:0xc5b298}
const cinder={beam:0x686a65,wood:0x868b83,low:0x898b83,coffer:0x7b8078,tip:0xbdbbb1,leaf:0xbbb9af}

export function leifeng(w,m){
 const x=290.6,z=1232.2,y=w.ground(x,z),a=PI/8,n=8
 octagon(m,x,y,z)
 const b=m.rotary?.(x,z,n)??m,N=b===m?n:1,s=b.solid,C=bronze
 const fine=d=>b.within?b.within(d).solid:s
 const dark=0x62422b,sn=sin(PI/8),ga=0xb48140
 const rib={color:0x685744,tier:204,pitch:.341,width:.229,tooth:false,compact:true,sectors:N,bells:'full'}
 crown(b,x,y+6.34,z,29,20.45,3.34,1.18,n,a,2,6,rib)
 for(let i=0;i<N;i++){
  const angle=a+TAU*i/n,p=faceAt(x,y,z,angle,n,27),yaw=-angle-PI/n
  const wide=2*sn*27,span=wide/6,cap=(u,v,h,w,d,t,c)=>s.box(...p(u,v,h),w,t,d,c,yaw)
  // The cornice follows the octagon; all added gates are inside the old
  // blocked footprint. No doorway advertises a playable interior.
  cap(0,.235,1.26,wide,.235,.31,dark)
  cap(0,.235,1.438,wide,.179,.056,C.leaf)
  cap(0,.532,5.702,wide,.206,.29,C.beam)
  cap(0,.543,5.963,wide,.152,.163,C.tip)
  cap(0,.31,4.443,wide,.132,.074,ga)
  for(let j=0;j<6;j++){
   const u=(j-2.5)*span
   const f=(a,h,d=0)=>p(u+a,d+.105,2.895+h)
   panel(fine(173),(a,h,d)=>f(a,h-1.075,d),span-.495,.741,.013,.074,C,1)
   for(const side of pair){
    const off=u+side*(span-.485)*.49
    cap(off,.112,3.812,.076,.134,3.824,0x714228)
    cap(off,.181,3.662,.022,.033,3.756,C.tip)
   }
   const p0=rimAt(x,y+.43,z,28,a,i,n,j/6)
   const top=rimAt(x,y+6.47,z,26.6,a,i,n,j/6)
   const line=(h,H,r,r2,c)=>connect(fine(161),lerpPt(p0,top,h),lerpPt(p0,top,H),r,c,9,r2,true)
   line(.102,.152,.431,.413,0x69432c);line(.14,.152,.431,.423,C.tip)
   line(.182,.194,.386,.385,C.tip)
   line(.681,.7,.356,.368,C.tip);line(.829,.921,.367,.431,0x673a21)
   line(.841,.86,.391,.394,C.tip)
   const lintel=move(p,u,.029,5.283)
   frieze(fine(176),lintel,span-.35,.17,0,.377,C,false)
   corbel(fine(229),move(p,(j-3)*span,.212,5.522),1.01,C,true)
   if(j===2||j===3){
    for(const dir of pair){
     const D=(u0,h,d=0)=>p(u+dir*span*.192+u0,.178+d,3.33+h)
     rect(s,D,0,0,span*.36,2.165,.005,0x2a2e29)
     lattice(fine(147),D,span*.349,2.16,.04,C,'key')
     knocker(fine(81),(u,h,d)=>D(u-dir*.397,h-.68,d+.089),.119,C)
    }
   }else for(let k=0;k<4;k++){
    const t=u+(k-1.5)*.645
    cap(t,.059,3.34,.044,.057,2.347,0x85522c)
   }
  }
 }
 for(let level=0;level<5;level++){
  const h=y+9.7+level*8.75,R=19.63-level*1.62,Q=R-3.15,core=R-5.5,top=level===4
  crown(b,x,h+5.68,z,R+1.79,top?1.36:core,top?5.199:2.86,1.15,n,a,2,7,
   {...rib,tier:197-level*7,pitch:level<2?.41:.447,soffit:level<2,short:!top,tips:false,bells:level<3?'full':true})
  for(let i=0;i<N;i++){
   const angle=a+TAU*i/n,p=faceAt(x,h,z,angle,n,Q),yaw=-angle-PI/n
   const width=2*sn*Q,bay=width/4
   // Secondary collar, bracket sets, and bright eave bells; the solid spans,
   // structural posts, and original lantern emitters remain unmodified.
   const cap=(u,v,ht,w,d,t,c)=>s.box(...p(u,v,ht),w,t,d,c,yaw)
   cap(0,.59,5.39,width+.52,.52,.162,C.beam);cap(0,.68,5.437,width+.628,.426,.058,C.leaf)
   cap(0,.25,4.518,width,.193,.164,0x69351d)
   for(let j=0;j<4;j++){
    const U=-width*.5+bay*j
    const mid=U+bay*.5,post=move(p,U,0,0)
    corbel(fine(218-level*6),move(p,U,.24,4.614),1.38,C,level<3)
    fine(156).post(...post(0,0,.253),.371,.237,0x756146,.326,8)
    fine(119).post(...post(0,0,.483),.331,.078,C.tip,.323,8,false)
    fine(119).post(...post(0,0,4.359),.308,.052,C.leaf,.308,8,false)
    const f=move(p,mid,.382,4.988)
    frieze(fine(182),f,bay-.22,.46,0,.47,C,false)
    if(level<2){
     for(const dir of pair){
      const a0=p(mid+dir*.46*bay,.162,4.032),a1=p(mid+dir*.185*bay,.24,4.631)
      connect(fine(149),a0,a1,.08,C.wood,4)
      connect(fine(149),up(a0,.085),up(a1,.065),.021,C.tip)
     }
    }
   }
   const outer=faceAt(x,h,z,angle,n,R-.32),l=2*sn*(R-.32)
   const w0=l/10
   for(let j=0;j<10;j++){
    const U=-l*.5+w0*j,r=.469
    const pt=(f,H,d=0)=>outer(U+w0*f,d,H)
    const baluster=fine(107-level*7)
    connect(baluster,pt(.11,1.226),pt(.5,.691),.031,0xab6131)
    connect(baluster,pt(.5,.691),pt(.89,1.226),.031,0xab6131)
    baluster.post(...pt(0,1.278),.127,.12,C.tip,.133,6,false)
    if(j%2===0){
     baluster.post(...pt(0,1.38),.126,.106,C.wood,.059,6)
     baluster.post(...pt(0,1.48),.082,.058,ga,.034,5)
    }
   }
   const B=lathePt(x,h+5.8,z,R+.8,angle)
   bindLantern(fine(96),B,.285,.37,angle)
  }
 }
 // Wound copper collar at the top; the original spire's total height stays fixed.
 const tip=m.solid
 for(let i=0;i<9;i++){
  const r=1.632-i*.118
  tip.post(x,y+58.74+i*.99,z,r*.951,.052,0x976436,r*.945,12,false)
 }
}
export function baochu(w,m){
 const x=132.32,z=-2033.27,y=w.ground(x,z),N=8
 const b=m.rotary?.(x,z,N)??m,sectors=b===m?N:1,s=b.solid,stone=b.mat('wall')
 const c=tileStone,k=cos(PI/8)
 for(let i=0;i<sectors;i++){
  const a=i*PI/4
  // Running bond courses scaled separately on each slightly tapering face.
  for(let j=0;j<7;j++){
   const h=y+.92+j*5.43,r=4.05-j*.362,side=2*r*sin(PI/8)
   const p=local(x,h,z,-a-PI/8),rad=d=>r-d*.302/5.45
   const Q=(u,v,d=0)=>p(u,rad(v)*k+d,v)
   const centre=2.332,wid=min(side*.514,1.33),ht=j===0?2.119:1.97-j*.045
   const brick=(u,v,d)=>Q(u*rad(v+2.137)/r,v+2.137,d)
   coursing(stone,brick,side-.063,3.86,max(4,Math.ceil(side/.451)),19,0xb5a18d,.079,j+i*11,.022)
   for(const [elev,depth,width,c0] of [[.238,.053,.163,0x847664],[.379,.094,.112,0xb6a58a],[3.972,.061,.111,0x8b7964],[4.168,.082,.19,0xae9a81],[4.357,.122,.071,0xc1af93]]){
    const t=side*(rad(elev)/r)*.5
    s.quad(Q(-t,elev,depth),Q(t,elev,depth),Q(t,elev+width,depth),Q(-t,elev+width,depth),c0)
    s.quad(Q(-t,elev+width,depth),Q(t,elev+width,depth),Q(t,elev+width,.022),Q(-t,elev+width,.022),shade(c0,.7))
   }
   // The existing box approximations sit at the corners. A round brick
   // corner shaft tidies the silhouette; the blind cruciform windows are
   // aligned with the actual octagon faces, not the vertices.
   const pillar=(v,d)=>lathePt(x,h+v,z,rad(v)+d,a)
   connect(s,pillar(.23,0),pillar(4.21,.02),.134,c.wood,8,.119)
   connect(s,pillar(.38,0),pillar(.51,.009),.168,c.tip,8,.141)
   connect(s,pillar(3.921,.02),pillar(4.122,.033),.144,c.wood,8,.169)
   const win=(u,v,d)=>Q(u,centre+v,d+.038)
   rect(s,win,0,0,wid,ht,.001,0x594e40)
   bevel(s,win,0,0,wid+.239,ht+.238,.11,.034,.011,0xae9a81)
   bevel(s,win,0,0,wid+.103,ht+.071,.071,.047,.017,0x79644b)
   rect(s,win,0,0,wid-.075,ht-.124,.012,0x766956)
   for(const sign of pair){
    rect(s,win,wid*.19*sign,0,.061,ht,.052,c.tip)
    rect(s,win,0,ht*.181*sign,wid,.087,.061,c.tip)
   }
   for(const v of [-.47,.47]){
    const F=centre+ht*v
    s.quad(Q(-wid*.607,F,.133),Q(wid*.607,F,.133),Q(wid*.607,F+.082,.142),Q(-wid*.607,F+.082,.142),0xac977b)
   }
   const bar=min(.827,r*.229)
   for(let j=0;j<2;j++){
    const offset=side*.46*j
    corbel(s,(u,v,y0)=>Q(u+offset,4.314+y0,.113+v),bar,c)
   }
   // Three distinct corbelled ledges cast slim articulated shadows.
   for(let k=0;k<3;k++){
    const low=4.712+k*.183,radial=r-.176+.273*k
    const u0=2*(radial+.183)*sin(PI/8)*.5
    const edge=(u,v,d)=>p(u,radial*cos(PI/8)+d,v)
    const color=k===2?0x877662:k===1?0x9e8971:0xb5a18a
    s.quad(edge(-u0,low,.172),edge(u0,low,.172),edge(u0,low+.122,.193),edge(-u0,low+.122,.193),color)
    s.quad(edge(-u0,low,.173),edge(u0,low,.173),edge(u0-.196,low-.008,-.107),edge(-u0+.196,low-.008,-.107),shade(color,.79))
   }
   const r2=r+.619,count=Math.round((r2*2*sin(PI/8))/.248)
   const q=(off,v,r)=>rimAt(x,h+v,z,r,a,0,8,off)
   for(let j=0;j<count;j++){
    const f=(j+.5)/count
    connect(s,q(f,5.315,r2+.041),q(f,5.58,r-.135),.053,0x7c6c59,4,.047)
   }
  }
  const base=faceAt(x,y,z,a,N,5.42)
  for(let j=0;j<5;j++){
   const offset=(j-2)*.802
   const pp=(u,v,d)=>base(u+offset,d+.072-v*.418,.674+v)
   panel(s,pp,.749,.396,.011,.054,{...c,wood:0xa5957e},1)
  }
  connect(s,base(-2.02,.024,.97),base(2.02,.024,.97),.068,0xab9782,5)
 }
}

// Slender relief of the landscape on the plinth, cut in the same stone as
// the sill. It is an original ornament, not an attributed historical carving.
function relief(s,f,w,h,seed){
 const c=cinder
 panel(s,f,w,h,.011,.092,c,0)
 const p=(u,v,d)=>f((u-.5)*w,v*h,d+.031)
 const hills=(n,phase,mean,height,col,light,depth)=>{
  const q=(t,d=0)=>{
   const v=t/n
   const y=mean+height*(.29*sin(13*v+phase+seed)+.38*cos(5.9*v+seed*.27)+.14*sin(26*v+seed*.36)+.11*cos(42*v+seed))
   return p(.055+.89*v,y+d,depth+.014*cos(v*6))
  }
  for(let i=0;i<n;i++){
   const low=t=>p(.055+.89*t/n,-.28,depth)
   s.quad(low(i),low(i+1),q(i+1),q(i),shade(col,.95+.05*cos(i+phase)))
   s.quad(q(i),q(i+1),q(i+1,.018),q(i,.018),light)
  }
 }
 hills(28,.78,.088,.238,0x81877e,0xb2b3a9,.013)
 hills(25,1.91,-.097,.152,0x8e9188,0xc3c2b9,.052)
 for(let i=0;i<6;i++){
  const y=-.226+.013*i
  const u=.18+((i*5413+seed*7)%37)/67
  const v=.117+.037*(i%3)
  s.quad(p(u,y,.089),p(u+v,y,.089),p(u+.8*v,y+.007,.089),p(u+.042,y+.012,.089),0xb5b7ad)
 }
 // Tiny angular stepped roofs, alternating with a sail silhouette.
 if(seed%2===0){
  for(let j=0;j<4;j++){
   const y=.012+j*.059,v=.079-j*.01
   const l=p(.277-v,y,.081),r=p(.277+v,y,.081)
   s.tri(l,r,p(.277,y+.073,.105),0xb3b3a7)
   s.quad(p(.263,y-.034,.082),p(.292,y-.034,.082),p(.292,y+.072,.082),p(.263,y+.072,.082),0xa6aaa3)
  }
 }else{
  s.tri(p(.666,-.2,.093),p(.661,-.075,.093),p(.713,-.191,.093),0xbbbcb0)
  s.quad(p(.635,-.2,.093),p(.746,-.2,.093),p(.726,-.224,.093),p(.657,-.224,.093),0x6e746e)
 }
}

export function pavilionHill(w,m){
 const host=w.houses.find(b=>b.feature==='城隍阁')
 if(!host)return
 const {x,z}=host,y=w.ground(x,z)+1.44,a=.403
 const C=hues[3]
 const b=m.rotary?.(x,z,2)??m,N=b===m?4:2,s=b.solid
 const fine=d=>b.within?b.within(d).solid:s
 const stoneCut=m.within?m.within(138).solid:m.solid
 const roofKit=m.rotary?.(x,z,4)??m,seg=roofKit===m?4:1
 for(let floor=0;floor<4;floor++){
  const y0=y+.25+floor*7.14,span=16.98-floor*2.7,deep=span+1.58
  const scale=1.414*(span+3.28),rot=PI/4-a,top=floor===3
  crown(roofKit,x,y0+5.46,z,scale,top?.38:scale*.59,top?6.16:3.42 ,top?2.1:1.75,4,rot,1,9,
   {tier:196-floor*8,sectors:seg,short:!top,compact:true,pitch:.368,width:.226,soffit:floor===0,tooth:false,tips:false,bells:floor===0?'full':true,color:0x405753})
  for(let j=0;j<N;j++){
   const ang=a+j*PI*.5,W=j%2?deep:span,D=j%2?span:deep
   const p=local(x,y0,z,ang),cols=9-floor*2,width=(W-.86)*2/cols
   const r=(u,v,h,w,d,t,c)=>s.box(...p(u,v,h),w,t,d,c,ang)
   r(0,D-.114,5.166,2*W-.078,.238,.229,C.beam)
   r(0,D-.019,5.281,2*W-.119,.078,.041,C.leaf)
   r(0,D-.072,4.856,2*W-.165,.089,.093,C.low)
   for(let i=0;i<cols;i++){
    const U=(2*i/cols-1)*(W-.86)
    const centre=U+width*.5
    const p1=move(p,U,D-.365,4.34)
    corbel(fine(203-floor*6),p1,1.24,C,floor===0)
    fine(163).post(...p(U,D-.86,.47),.338,.19,0xb8ac94,.313,8)
    fine(126).post(...p(U,D-.86,.637),.302,.058,0x896344,.284,8)
    fine(126).post(...p(U,D-.86,.705),.287,.028,C.leaf,.289,8,false)
    if(i%2===1&&floor<3){
     bindLantern(fine(112),p(U+.86,D+.18,4.89),.276,.429,ang)
     connect(fine(112),p(U+.86,D+.18,5.31),p(U+.86,D-.71,5.441),.031,C.tip)
    }
    frieze(fine(181),move(p,centre,D+.018,4.82),width-.137,.1,0,.312,C,false)
    if(floor===0){
     for(const sign of pair){
      const Base=(u,v,d=0)=>p(centre+sign*(width*.496-u),D-.617+d,3.703+v)
      spandrel(fine(158),Base,.861,.877,.037,C.wood,C.bronze,C.low)
     }
     hanging(fine(132),(u,v,d)=>p(centre+u,D-.097+d,4.317+v),width-.265,.372,C,7)
    }
   }
   const count=cols*4,wide=(2*W-.46)/count
   r(0,D-.185,1.529,2*W-.228,.139,.045,C.tip)
   for(let i=0;i<count;i++){
    const u=(-1+2*i/count)*(W-.23)
    if(!floor&&abs(u)<3.5)continue
    const a=p(u,D-.17,.606),b=p(u+.49*wide,D-.17,1.424),c=p(u+wide,D-.17,.606)
    connect(fine(98-floor*5),a,b,.022,C.wood);connect(fine(98-floor*5),b,c,.022,C.wood)
    if(i%4===0){
     r(u,D-.161,1.56,.184,.189,.121,C.tip)
     r(u,D-.158,1.655,.133,.126,.07,C.beam)
    }
   }
  }
 }
 // The existing panoramic mesh only gives the outer skirt a marble face.
 // Key each panel to the visible ground on that side, not the uphill datum.
 const stone=m.mat('marble')
 for(let j=0;j<4;j++){
  const ang=a+PI*.5*j,p=local(x,y,z,ang)
  const half=j%2?19.76:17.66,D=j%2?17.7:19.8
  const width=half*2,columns=j%2?11:9,span=width/columns
  const box=(u,d,h,w,t,b,c)=>stone.box(...p(u,D+d,h),w,t,b,c,ang,2.18)
  box(0,.034,-.14,width,.22,.154,0xbabaae)
  box(0,.013,-.346,width,.172,.139,0x8f948b)
  for(let i=0;i<columns;i++){
   const u=(i-(columns-1)*.5)*span
   const pt=p(u,D+.13,0),visible=y-w.ground(pt[0],pt[2])-.09
   const ht=visible>2.8?1.976:visible>1.767?.917:.378
   const d=-.551-.5*ht
   const f=(x,y,d0=0)=>p(u+x,D+.008+d0,d+y)
   if(visible>2.8)relief(stoneCut,f,span-.342,ht,i)
   else if(visible>1.337)panel(stoneCut,f,span-.36,ht,.013,.075,cinder,1)
   const h=max(.33,visible+.33)
   box(u-.5*span,.017,-h*.5,.167,h,.12,0xb8b7ab)
   box(u-.5*span,.042,-.469,.237,.185,.139,0xaaa999)
   if(visible>1.37){
    box(u,.037,d-ht*.5-.141,span-.105,.122,.113,0x93978e)
    box(u,.013,d-ht*.5-.241,span-.109,.07,.147,0xc2c2b9)
   }
  }
 }
}

function temple(w,m,x,y,z,width,depth,height,a,gate=false){
 columns(m,x,y,z,width,depth,a,gate)
 const b=m.rotary?.(x,z,2)??m,N=b===m?2:1,s=b.solid,stone=b.mat('marble')
 const top=height-.23,bays=width>18?7:5,d=depth*.5,pitch=(width-.84)/bays,C=hues[1],foot=gate?0:.562
 const lift=top+.13,heightRoof=min(4.74,depth*.39+.78)
 gableTrim(m,x,y+lift,z,width+3.46,depth+3.98,heightRoof,a,true,true,{style:1,pitch:gate?.197:.294,flat:!gate,compact:!gate})
 for(let j=0;j<N;j++){
  const ang=a+j*PI,p=local(x,y,z,ang)
  const box=(u,v,h,w,t,b,c)=>s.box(...p(u,v,h),w,t,b,c,ang)
  box(0,d+.713,top-.117,width+.518,.174,.112,0x522d1e)
  box(0,d+.76,top-.214,width+.579,.053,.061,C.leaf)
  for(let i=0;i<=bays;i++){
   const U=(i-bays*.5)*pitch
   const post=(h,r,H,c,R=r)=>s.post(...p(U,d+.262,h+foot),r,H,c,R,12,true)
   post(.237,.337,.103,0xad9c82,.312)
   post(.339,.311,.057,0x594331,.27)
   post(.4,.269,.031,C.tip)
   post(.503,.259,.023,C.leaf)
   post(top-foot-.848,.249,.239,0x66321f,.262)
   post(top-foot-.706,.273,.037,C.leaf)
   const cp=move(p,U,d+.832,top-.729)
   if(abs(U)>2.83)corbel(s,cp,1.17,C,gate)
   if(i===bays)continue
   const u=U+pitch*.5
   if(i===1||i===bays-2)bindLantern(s,p(u,d+.876,top-.91),.356,.458,ang)
   if(gate&&abs(u)<pitch*1.25)continue
   const q=move(p,u,d+.727,top-.347)
   frieze(s,q,pitch-.256,.055,0,.381,C,true)
   const lower=(t,l,h0=0)=>p(u+t,d+.242+h0,foot+.457+l)
   panel(s,lower,pitch-.486,.61,.016,.078,{...C,coffer:0x683423},2)
   const h0=top-.944
   panel(s,(t,l,h)=>p(u+t,d+.231+h,h0+l),pitch-.391,.526,.013,.077,C,1)
   for(let k=0;k<4;k++){
    const off=(k-1.5)*pitch*.25
    const tile=(q,h,v=0)=>p(u+off+q,d+.316+v,h)
    if(gate){
     const low=foot+.846,high=top-1.311
     const F=(t,V,v)=>tile(t,V+high-.398,v)
     lattice(s,F,pitch*.211,.761,.041,C,'key')
     for(const i of pair)connect(s,tile(i*pitch*.109,low),tile(i*pitch*.109,high),.015,C.wood)
     connect(s,tile(-pitch*.106,low+.349),tile(pitch*.106,low+.349),.021,C.bronze)
    }
   }
  }
  if(gate){
   for(let j of pair){
    const f=(u,v,d0=0)=>p(j*(1.3*pitch-u),d+.558+d0,top-1.956+v)
    spandrel(s,f,.845,1.264,.052,C.wood,C.bronze,C.low)
    const f2=(u,v,d0=0)=>p(j*(width*.5+1.536)+u,.333+d0,1.367+v)
    const light={...cinder,beam:0x9f947b,wood:0xbdb6a7,coffer:0xe1d8bf,low:0xc5c1b3,tip:0x9c8d72}
    panel(s,f2,2.711,1.777,.021,.095,light,1)
    const outer=j*(width*.5+1.51)
    box(outer,.319,.259,3.1,.33,.166,0x716e62)
    box(outer,.357,.435,3.14,.084,.131,0xaca89c)
   }
  }
 }
}
export function yue(w,m){
 const x=-1168.24,z=-1032.08,y=w.ground(x,z)+.1
 temple(w,m,x,y,z,18.3,6.4,5.84,.295,true)
 const h=w.houses.find(x=>x.feature==='岳庙 · 殿堂')
 if(h){
  const shape=enclosure(h.f)
  temple(w,m,h.x,h.y,h.z,shape.w,shape.d,h.h,shape.a,false)
 }
}
export function jingci(w,m){
 const h=w.houses.find(x=>x.feature==='净慈禅寺')
 if(h){
  const shape=enclosure(h.f)
  temple(w,m,h.x,h.y,h.z,shape.w,shape.d,h.h,shape.a,false)
 }
}

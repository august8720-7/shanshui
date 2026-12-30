import * as T from 'three'
import {Model,Tiles,lerpPt,add,lathePt,place} from './mesh.js'
import {beamBetween,deckPoint} from './landscape.js'
import {BANK} from './world.js'
import {PI,TAU,cos,sin,rad,hypot,min,max,abs,shade,tint,mix,rng,clamp,atan2,onLine} from './math.js'
const red=0x92452f, redDark=0x582a20, jade=0x426256, gilt=0xe3b465
function edge(x,y,z,r,a,n,t){
 const b=a+TAU/n
 return [x+r*mix(sin(a),sin(b),t),y,z+r*mix(cos(a),cos(b),t)]
}
function ring(m,x,y,z,r,n,thick,color,height=.16,turn=PI/8,key='plain'){
 const batch=m.mat(key)
 for(let i=0;i<n;i++){
  const a=turn+i*TAU/n
  beamBetween(batch,lathePt(x,y,z,r,a),lathePt(x,y,z,r,a+TAU/n),thick,height,color,1.4)
 }
}
function wallRing(m,x,y,z,r,height,n,col,turn,key='window',bays=3){
 for(let i=0;i<n;i++){
  let a=turn+i*TAU/n
  m.mat(key).quad(edge(x,y,z,r,a,n,0),edge(x,y,z,r,a,n,1),edge(x,y+height,z,r,a,n,1),edge(x,y+height,z,r,a,n,0),col,bays,1)
 }
}
// Traditional raised tips are formed by a two-dimensional eave surface, with a separate soffit and ridge.
export function roof(m,x,y,z,R,r,h,lift,n=8,rot=PI/8,style=0,detail=5){
 const tile=m.mat('tile'),plain=m.solid,trace=m.mat('gold')
 const color=style===1?0x4e6158:style===2?0x8a7d64:0x4f5861
 const luster=style===2?0xb7884a:style===1?0x53604e:0x586268
 const N=detail,M=max(4,detail+1),thick=max(.1,R*.019)
 for(let i=0;i<n;i++){
  const a=rot+TAU*i/n
  function sample(s,t,dy=0){
   const dist=mix(R,r,s)
   const elevation=y+h*(.48*s+.52*s*s)+lift*Math.pow(abs(t*2-1),3.1)*(1-s)**2+dy
   return edge(x,elevation,z,dist,a,n,t)
  }
  for(let k=0;k<M;k++){
   let t=k/M,T1=(k+1)/M
   for(let j=0;j<N;j++){
    const u=j/N,v=(j+1)/N
    const a=sample(u,t),b=sample(u,T1),c=sample(v,T1),d=sample(v,t)
    const wid=2*R*sin(PI/n)/M/(style===2?2.9:1.85)
    tile.quad(a,b,c,d,shade(color,1.22),wid,(R-r)/N/2,null,k*wid,j*(R-r)/N/2)
    if(k===0){
     plain.tube(a,d,thick*.72,thick*.61,shade(luster,1.1),5,false)
     if(j===0){
      const tip=sample(-.075,0,.035*R)
      trace.tube(a,tip,thick*.8,.035,luster,5,true)
      if(style===2)trace.orb(tip[0],tip[1],tip[2],.126,.19,.126,gilt,6,3)
     }
    }
   }
   const a=sample(0,t),b=sample(0,T1),a1=sample(0,t,-thick),b1=sample(0,T1,-thick)
   const u=sample(.67,t,-thick-.26),v=sample(.67,T1,-thick-.26)
   trace.quad(a1,b1,b,a,luster)
   plain.quad(a1,b1,v,u,style===2?0x6d3822:0x543226)
   if(detail>=4)plain.tube(a1,u,thick*.36,thick*.36,style===2?0xd19c4e:0x834734,4,false,false)
  }
 }
 if(r<.45&&r>0)plain.post(x,y+h-.02,z,r+.01,.06,color,r,8)
}
export function pavilion(m,x,y,z,r=4,n=6,rot=PI/4,double=false,style=0){
 const solid=m.solid,stone=m.mat('stone'),beam=m.mat('beam')
 const h=min(6,r*.42+2.22),radius=r*.704
 // Read-only runtime metadata follows the exact platform if the construction
 // module is edited or replaced; it is never written to the original assets.
 const drum={x,y:y+.12,z,radius:r*.91,n,angle:rot-PI/2}
 ;(m.xhCaps??=[]).push(drum)
 stone.post(x,y-.41,z,drum.radius,.53,0xc7c6be,drum.radius,n,true,false,drum.angle)
 for(let i=0;i<n;i++){
  let a=rot+i*TAU/n,b=rot+(i+1)*TAU/n
  const u=lathePt(x,y,z,radius,a),v=lathePt(x,y,z,radius,b)
  const color=style===1?0x543722:red
  stone.post(u[0],y+.06,u[2],.22,.23,0xd4d1bf,.18)
  solid.post(u[0],y+.24,u[2],.152,h-.17,color,.138,10,false,true)
  solid.post(u[0],y+h-.44,u[2],.168,.1,0xb68244,.17)
  for(const f of [.15,.32]){
   solid.box(u[0],y+h-f,u[2],.82,.16,.32,redDark,a)
   solid.box(u[0],y+h-f+.082,u[2],.36,.13,.84,jade,a)
  }
  if(i%2===0&&n>4){
   beamBetween(beam,add(u,[0,.51,0]),add(v,[0,.51,0]),.4,.113,0xb87543)
   beamBetween(beam,add(u,[0,.89,0]),add(v,[0,.89,0]),.085,.097,0xab6841)
   for(let k=1;k<5;k++){
    const p=lerpPt(u,v,k/5)
    solid.post(p[0],y+.22,p[2],.052,.72,redDark,.052,5,false)
   }
  }
  const p=lathePt(x,y+h-.37,z,r*.858,a)
  solid.tube(p,add(v,[0,h-.12,0]),.088,.1,redDark,6)
  if(double){
   m.mat('lantern').orb(p[0],p[1]-.246,p[2],.186,.26,.186,0xe38f44,7,5)
   solid.post(p[0],p[1]-.68,p[2],.023,.23,0xad4c22)
  }
 }
 ring(m,x,y+h-.28,z,radius,n,.27,redDark,.25,rot)
 ring(m,x,y+h-.058,z,radius*1.05,n,.42,0xa97939,.08,rot)
 solid.post(x,y+h-.05,z,r*.65,.2,redDark,r*.65,n)
 let cap=y+h+r*.53
 if(double){
  roof(m,x,y+h,z,r,r*.49,r*.29,r*.145,n,rot,style)
  wallRing(m,x,y+h+r*.2,z,r*.52,r*.27,n,red,rot)
  ring(m,x,y+h+r*.34,z,r*.53,n,.216,gilt,.11,rot)
  roof(m,x,y+h+r*.42,z,r*.77,.12,r*.47,r*.152,n,rot,style)
  cap=y+h+r*.89
 }else roof(m,x,y+h,z,r,.14,r*.53,r*.149,n,rot,style)
 solid.post(x,cap-.08,z,r*.088,.29,0x414343,.153)
 solid.orb(x,cap+.29,z,.2,.19,.2,0x46514b,8,5)
 m.mat('gold').post(x,cap+.37,z,.125,.46,0xb88345,.017)
}
// Reconstruction of the current 71.679 m octagonal tower, including the protective base and bronze finial.
export function leifeng(){
 const m=new Model(),s=m.solid,light=m.mat('gold'),stone=m.mat('marble'),rot=PI/8,n=8
 for(let i=0;i<4;i++)stone.post(0,-.9+i*.31,0,31.5-i*.66,.33,0xcac9c4,31.5-i*.66,8,true,false,rot)
 stone.post(0,.27,0,27.2,5.5,0xa2a299,25.6,8,true,false,rot)
 wallRing(m,0,1.25,0,27,4.46,8,0x623d2f,rot,'window',8)
 for(let k=0;k<8;k++){
  let a=rot+k*TAU/8
  for(let j=0;j<6;j++){
   const p=edge(0,.43,0,28,a,8,j/6),q=edge(0,6.47,0,26.6,a,8,j/6)
   s.tube(p,q,.37,.32,red,8)
   stone.post(p[0],.3,p[2],.57,.65,0xe1dcca,.47,8)
  }
 }
 ring(m,0,5.74,0,26.8,8,.91,0x904529,.56)
 roof(m,0,6.34,0,29,20.45,3.34,1.18,8,rot,2,6)
 s.post(0,6.28,0,22.9,3.39,redDark,20.5,8,true,false,rot)
 for(let floor=0;floor<5;floor++){
  const y=9.7+floor*8.75,R=19.63-floor*1.62,Q=R-3.15,core=R-5.5
  s.post(0,y-.38,0,R,.69,redDark,R,n,true,false,rot)
  ring(m,0,y+.02,0,R-.13,n,.26,0xc28843,.27,rot,'gold')
  s.post(0,y+.29,0,core,7.86,redDark,core*.99,n,true,false,rot)
  wallRing(m,0,y+.68,0,core+.17,4.23,n,0xa4522a,rot,'window',5)
  for(let i=0;i<n;i++){
   let a=rot+i*TAU/n
   for(let j=0;j<4;j++){
    const p=edge(0,y+.25,0,Q,a,n,j/4)
    s.post(p[0],p[1],p[2],.31,5.55,0xa54624,.276,8,false,true)
    light.post(p[0],p[1]+4.3,p[2],.34,.21,0xe4b769,.34,8,false)
    const offset=edge(0,y+5.76,0,R+.3,a,n,j/4)
    s.tube(add(p,[0,4.69,0]),offset,.21,.17,0x7c3c22,5)
    s.box(p[0],p[1]+4.91,p[2],1.21,.45,.92,redDark,a)
    light.box(p[0],p[1]+5.24,p[2],1.52,.24,.91,0xc5873c,a+PI/2)
   }
   for(let j=0;j<10;j++){
    const p=edge(0,y+.25,0,R-.32,a,n,j/10)
    s.post(p[0],p[1],p[2],.111,1.16,0xbf673a,.112,5,false)
   }
   const p=lathePt(0,y+5.8,0,R+.8,a)
   m.mat('lantern').orb(p[0],p[1],p[2],.285,.37,.285,0xffbb50,7,4)
   s.post(p[0],p[1]-.62,p[2],.043,1.75,0x9b5024)
  }
  ring(m,0,y+1.31,0,R-.31,n,.212,0xc17b45,.14,rot,'gold')
  ring(m,0,y+.62,0,R-.32,n,.136,0xb35524,.112)
  ring(m,0,y+4.84,0,Q,n,.56,0x642e21,.33)
  ring(m,0,y+5.21,0,Q+.4,n,.89,0xa75e28,.42)
  const last=floor===4
  roof(m,0,y+5.68,0,R+1.79,last?1.36:core, last?5.199:2.86,1.15,n,rot,2,7)
 }
 // Chakyas and copper jewel.
 s.post(0,55.29,0,1.97,2.54,0x866344,.86,12)
 light.post(0,56,0,.91,14.4,0xdba249,.146,12)
 for(let i=0;i<9;i++){
  const r=1.632-i*.118
  light.post(0,58.56+i*.99,0,r,.43,0xd79942,r*.86,12)
  s.post(0,58.51+i*.99,0,r,.13,0x6d4326,r,12)
 }
 light.orb(0,68.93,0,.77,1.02,.77,0xe5aa46,12,8)
 light.post(0,69.79,0,.35,1.889,0xf9c458,.016,9)
 return m
}
export function baochu(){
 const m=new Model(),wall=m.mat('wall'),s=m.solid
 wall.post(0,-.38,0,5.91,1.43,0xb9a28b,5.26,8)
 for(let j=0;j<7;j++){
  const y=.92+j*5.43,r=4.05-j*.362,n=8
  wall.post(0,y,0,r,5.45,0xb9a895,r-.302,n)
  wall.post(0,y+4.68,0,r-.31,.64,0xa19077,r+.58,n)
  s.post(0,y+5.27,0,r+.62,.29,0x625748,r-.12,n)
  ring(m,0,y+4.32,0,r-.16,n,.15,0x87745a,.17)
  for(let i=0;i<n;i++){
   const a=i*PI/4+PI/8,q=lathePt(0,y+2.46,0,(r-.08)*cos(PI/8),a+PI/8)
   s.box(q[0],q[1],q[2],r*.24,1.67,.162,0x443b32,-a-PI/8)
  }
 }
 wall.post(0,39.1,0,2.32,1.31,0x78614c,.83,8)
 s.post(0,40.15,0,.49,5.12,0x534b3a,.05)
 for(let i=0;i<5;i++)s.post(0,40.72+i*.68,0,.78-i*.1,.28,0x625844,.62-i*.1)
 return m
}
export function moontower(m,x,z){
 const stone=m.mat('marble'),dark=m.solid
 stone.post(x,-.35,z,1.285,.57,0xbcb8a1,1.18,18)
 stone.post(x,.16,z,1.21,.22,0xcac6b5,1.21,18)
 stone.post(x,.38,z,.94,.32,0xe7e6d9,.605,16)
 stone.orb(x,1.14,z,.72,.78,.72,0xdee2d7,22,12)
 for(let i=0;i<5;i++){
  const a=i*TAU/5,pt=lathePt(x,1.12,z,.655,a),q=lathePt(x,1.12,z,.733,a)
  dark.tube(pt,q,.181,.172,0x393933,14,true)
  m.mat('lantern').tube(q,lathePt(x,1.12,z,.738,a),.137,.134,0x60381b,14,true)
 }
 stone.post(x,1.67,z,.646,.192,0xd6d9cb,.85,18)
 stone.post(x,1.85,z,.92,.17,0xe0e1d1,.923,18)
 stone.post(x,2.02,z,.91,.238,0xbbc0b1,.385,18)
 stone.orb(x,2.43,z,.269,.284,.269,0xd8d7c5,12,7)
 stone.orb(x,2.787,z,.179,.21,.179,0xe8e9df,12,7)
 stone.post(x,2.939,z,.113,.18,0xd8d6c3,.023)
}
export const moonPositions=[[-180.71,609.15],[-235.85,580.75],[-231.1,646.39]]
export const pavilions=[
 ['湖心亭',-224.5,-397.2,10,8,.26,true,1],['集贤亭',1437.29,-895.19,5.65,8,PI/8,true,1],
 ['风雨亭',-1001,-958,5.65,6,.22,true,0],['圣塘闸亭',945,-1955,4.2,6,.5,false,0],
 ['慕才亭',-797.6,-1018.6,3.2,6,0,false,0],['观乐楼',-661,-919,5.8,6,.26,true,1],
 ['南屏晚钟',187.6,1504.2,7.25,4,.81,true,0],
 ['四望亭',156,1096,6.5,6,0,true,0],['藏山阁',-508,1213,4.25,6,0,false,0],
 ['三台阁',-2003,1497,5,6,0,true,1],['我心相印亭',-174.71,548.55,4.5,6,.1,false,0],
 ['开网亭',-112.68,321.71,4,4,.92,false,1],['南舒亭',-117.5,432.05,3.2,6,.33,false,0],
 ['月波亭',-60.99,-1037,3.36,6,0,false,0],['御碑亭',-51.47,-1044.97,3.2,4,PI/4,false,0],
 ['曲院风荷水榭',-1402,-808,6.3,6,.41,true,1],['花港观鱼亭',-568,1325,4.7,6,0,false,0]
]
export function monuments(w,mats){
 const root=new T.Group();root.name='地标建筑'
 root.add(place(leifeng().build(mats,'雷峰塔'),290.6,w.ground(290.6,1232.2),1232.2))
 root.add(place(baochu().build(mats,'保俶塔'),132.32,w.ground(132.32,-2033.27),-2033.27))
 w.block(290.6,1232.2,28.3);w.block(132.32,-2033.27,5.4)
 const moons=new Model()
 for(const [x,z] of moonPositions){moontower(moons,x,z);w.block(x,z,1.36)}
 root.add(moons.build(mats,'三潭印月 · 石塔'))
 for(const [name,x,z,r,n,rot,double,style] of pavilions){
  const m=new Model(),y=w.ground(x,z)+.015
  pavilion(m,0,0,0,r,n,rot,double,style)
  if(name==='南屏晚钟'){
   const bronze=0x645132
   m.solid.post(0,.92,0,1.43,.44,bronze,1.14,18)
   m.solid.post(0,1.36,0,1.14,1.92,bronze,.939,18)
   m.solid.orb(0,3.25,0,.92,.41,.92,bronze,14,9)
   for(let y of [1.12,1.42,2.99])m.mat('gold').post(0,y,0,y>2?1.02:1.27,.089,0xcca76a,y>2?1.02:1.27,18)
   m.solid.post(0,3.54,0,.094,1.69,0x68452b)
   m.mat('beam').tube([1.1,1.9,0],[4.5,1.9,0],.241,.265,0x996a45,12,true)
   w.block(x,z,1.49)
  }
  if(w.lake(x,z)){
   const f=[]
   for(let i=0;i<n;i++){
    const a=rot+i*TAU/n;f.push(x+sin(a)*r*.89,z+cos(a)*r*.89)
    m.mat('stone').post(sin(a)*r*.7,-.36-y,cos(a)*r*.7,.32,y+.45,0xbab2a1,.32)
   }
   w.indexPoly(w.structures,{f,jetty:true})
  }
  for(let i=0;i<n;i++){
   let a=rot+i*TAU/n
   w.block(x+sin(a)*r*.704,z+cos(a)*r*.704,.151)
  }
  const obj=place(m.build(mats,name),x,y,z)
  if(r<5.94)obj.traverse(o=>{if(o.geometry)o.userData.range=1020})
  root.add(obj)
 }
 return root
}

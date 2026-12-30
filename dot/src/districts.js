// Courtyard paving follows the same triangulated terrain as the pedestrian controller.
import {Model,add,lerpPt} from './mesh.js'
import {PI,TAU,abs,cos,sin,hypot,clamp,min,max,mix,shade,rng} from './math.js'
import {conform} from './paving.js'
import {beamBetween} from './landscape.js'
import {enclosure,gable} from './city.js'
import {pavilion,roof,monuments as core} from './architecture.js'
import {local,stele} from './craft.js'
import {plaque,bench,gardenLamp} from './fixtures.js'

const grounds=[
 // name, east, south, radius, number of sides, orientation
 ['湖滨 · 三公园观景坪',1376.9,-1264.5,11.35,8,PI/8+1.021],
 ['夕照山 · 塔前平台',290.6,1232.2,43,8,PI/8],
 ['宝石山 · 塔基',132.32,-2033.27,11.74,8,PI/8],
 ['净慈寺 · 钟亭庭院',187.6,1504.2,17.7,8,PI/8],
 ['洪春桥 · 双峰插云',-2308.37,-546.4,8.8,8,PI/8],
 ['岳庙 · 门庭',-1168.24,-1032.08,17.63,8,.29+PI/8],
 ['吴山 · 城隍阁前',1725.98,677.86,32.2,8,PI/8+.404],
 ['湖心亭 · 石坪',-224.5,-397.2,13.25,8,.26],
 ['苏堤 · 碑亭坪',-845,-128,5.93,8,-.25+PI/8]
]
export function prepareDistricts(w){
 const cuts=grounds.map(([,x,z,r])=>[x,z,r+.49])
 for(const a of w.houses){
  // Retain mapped outlines for collision testing. Replace these few generic volumes.
  if(hypot(a.x-1725.96,a.z-677.86)<1)a.feature='城隍阁'
  if(hypot(a.x-192.4,a.z-1484.6)<1)a.feature='净慈禅寺'
  if(hypot(a.x-218.3,a.z-1485.9)<1)a.feature='净慈寺 · 配殿'
  if(hypot(a.x+1174.6,a.z+1123.4)<1.2)a.feature='岳庙 · 殿堂'
 }
 const paths=[
  [6.42,[349.8,1291.76,330.2,1271.76,314.55,1255.42]],
  [3.87,[337.74,1239.23,321.79,1234.54]],
  [6.12,[290.1,1281.76,290.1,1261.2]],
  [2.16,[110.21,-2001,117.81,-2013.24,120.35,-2022.81,127.93,-2027]],
  [4.36,[177.4,1524.26,184.65,1510.42,188.12,1503.31]],
  [2.75,[-2290.33,-543.1,-2309,-546.4]],
  [4.84,[-1178.49,-1003.2,-1166.71,-1043.4,-1159.48,-1051.48]],
  [4.03,[1758,606.47,1753.05,620.36,1734.39,638.1,1731.21,657.34]],
  [3.51,[-207.92,-371.08,-215.23,-384,-224.5,-397.2]]
 ]
 for(let [width,f] of paths){
  const path=w.addPath(0,width,0,f)
  for(const e of path.segments)for(let i=0;i<=e.len;i+=1.5){
   cuts.push([e.x+i*e.dx,e.z+i*e.dz,width*.51+.46])
  }
 }
 w.courtyard=(x,z)=>grounds.some(([,a,b,r])=>abs(x-a)<r&&(x-a)**2+(z-b)**2<r*r)
 cuts.push([1368,-1257,9.41],[349,1291,7],[329,1265,7],[110,-2001.2,5.1],[-1152,-1067,7],[1750,621,6.5],[-1173.1,-1015,4.35],[-797,-1018,3.56])
 return cuts
}
function plaza(m,w,x,z,r,n,a){
 const marble=m.mat('slab'),rim=m.mat('marble')
 const sample=(i,reach,t,off=.102)=>{
  const theta=a+i*TAU/n
  const u=x+reach*mix(cos(theta),cos(theta+TAU/n),t),v=z+reach*mix(sin(theta),sin(theta+TAU/n),t)
  return [u,w.ground(u,v)+off,v]
 }
 const width=r>25?1.79:1
 for(let i=0;i<n;i++){
  const N=Math.ceil(2*r*sin(PI/n)/width)
  const outer=r-.38
  for(let j=0;j<N;j++){
   const one=j/N,two=(j+1)/N
   const radii=[r,outer,r*.82,r*.82-.27]
   let d=r*.82-.27
   while(d>0){d=max(0,d-width);radii.push(d)}
   for(let k=0;k<radii.length-1;k++){
    const wide=radii[k],short=radii[k+1]
    const A=sample(i,wide,one),B=sample(i,wide,two),C=sample(i,short,two),D=sample(i,short,one)
    const strip=k===0||k===2
    const col=strip?0x8d8d88:k===1?0xe8e5dd:0xd3d1c1
    const uv=v=>[v[0]/3.12,v[2]/3.12]
    const batch=strip?rim:marble
    const polygon=short===0?[A,B,D]:[A,B,C,D]
    conform(w,batch,polygon,polygon.flatMap(uv),col,.112)
   }
   const A=sample(i,r,one),B=sample(i,r,two)
   rim.quad(add(A,[0,-.38,0]),add(B,[0,-.38,0]),B,A,0xb7ae98)
  }
 }
}
function parapet(m,w,x,z,r,a,count=10){
 const stone=m.mat('marble'),q=t=>{
  const u=x+r*mix(cos(a),cos(a+PI/4),t),v=z+r*mix(sin(a),sin(a+PI/4),t)
  return [u,w.ground(u,v)+.1,v]
 }
 let before
 for(let j=0;j<=count;j++){
  const p=q(j/count),v=h=>add(p,[0,h,0])
  if(j<3||j>count-3){
   stone.box(...v(.514),.206,1.081,.206,0xe5dfce,a+PI/8)
   stone.box(...v(1.08),.291,.105,.291,0xd8d6cc,a+PI/8)
   stone.orb(...v(1.237),.107,.143,.107,0xd5d2c8,9,4)
   w.block(p[0],p[2],.151)
   if(before){
    for(let h of [.156,.69,.87])beamBetween(stone,add(before,[0,h,0]),v(h),.143,h===.156?.42:.116,0xddd8c5)
    const mid=lerpPt(p,before,.5)
    w.block(mid[0],mid[2],.53)
   }
   before=p
  }else before=null
 }
}
// Wooden bays with recessed lattice doors and corbelled eaves.
function hall(m,x,y,z,width,depth,height,a,name,gate=false){
 const stone=m.mat('marble'),beam=m.mat('beam'),s=m.solid
 const pt=local(x,y,z,a),red=gate?0x96432b:0x883e28
 const w=width/2,d=depth/2
 const bays=width>18?7:5
 const pitch=(width-.84)/bays
 const foot=gate?0:.562,top=height-.23
 const cc=(u,v,h,b,l,t,c,batch=s)=>batch.box(...pt(u,v,h),b,t,l,c,a,1.92)
 if(!gate){
  cc(0,0,-.576,width+1.39,depth+1.32,2.13,0xa19b8b,stone)
  cc(0,0,.46,width+1.53,depth+1.46,.215,0xded9c9,stone)
  cc(0,0,top*.5,width,depth,top,0xb35c36,m.mat('wall'))
 }
 for(const side of [-1,1]){
  for(let i=0;i<=bays;i++){
   let u=(i-bays*.5)*pitch
   const v=d*side
   if(gate){
    const p=pt(u,v,0)
    if(i===0||i===bays||i===2||i===3)cc(u,v,-.67,.51,.51,1.66,0xbbb6a5,stone)
   }
   const cp=pt(u,v+side*.262,foot)
   stone.post(...cp,.37,.36,0xdedbd1,.31,10)
   s.post(...pt(u,v+side*.262,foot+.33),.253,top-foot-.24,red,.228,12,false,true)
   for(let k=0;k<3;k++){
    cc(u,v+side*.32,top-.41+k*.238,.89+k*.35,.54,.18,k===1?0xbb9751:0x613424)
    cc(u,v+side*.55,top-.32+k*.238,.37,1.35+k*.45,.201,k===1?0x476050:0x623322)
   }
   if(i===bays)continue
   const center=u+pitch/2
   if(!gate||i!==Math.floor(bays/2)&&i!==Math.floor(bays/2)-1&&i!==Math.floor(bays/2)+1){
    cc(center,v,foot+.474,pitch,.4,.84,0x9d492c,beam)
    cc(center,v,top-.95,pitch,.4,1.05,0x804426,beam)
    const lo=foot+.74,hi=top-1.26
    m.mat('window').quad(pt(u,v+side*.221,lo),pt(u+pitch,v+side*.221,lo),pt(u+pitch,v+side*.221,hi),pt(u,v+side*.221,hi),0xa7572c,3,2)
    for(let j=1;j<4;j++)cc(u+j*.25*pitch,v+side*.252,(lo+hi)/2,.085,.11,hi-lo+.18,0x7c3822)
    cc(center,v+side*.211,hi,pitch,.134,.083,0xca9953)
    if(!gate)for(let k=0;k<3;k++)cc(center,v+side*(.92-k*.28),foot*(k+.5)/3,pitch+.058,.412,.185,0xd8d5c8,stone)
   }
   if(i===1||i===bays-2){
    const p=pt(center,v+side*.876,top-.91)
    m.mat('lantern').orb(...p,.356,.458,.356,0xe85629,12,7)
    s.post(p[0],p[1]+.421,p[2],.033,.62,0x564337)
    s.post(p[0],p[1]-.84,p[2],.042,.41,0xb14e2a)
    m.mat('gold').post(p[0],p[1]-.471,p[2],.179,.085,0xc98738,.156,10)
   }
  }
  cc(0,(d+.42)*side,top-.226,width+.59,.52,.49,0x603321,beam)
  cc(0,(d+.52)*side,top-.51,width+.72,.48,.093,0xbd9044)
  if(name)plaque(m,name,...pt(0,(d+.861)*side,top-.832),a,min(4.59,width*.247))
 }
 if(gate)cc(0,0,top-.27,width,depth+.52,.48,0x6d3f2d,beam)
 gable(m,x,y+top+.13,z,width+3.46,depth+3.98,min(4.74,depth*.39+.78),a,true,true,0x4f595c)
 if(gate){
  const b=min(3.2,width*.23)
  for(let k of [-1,1]){
   const v=pt((w+b/2)*k,0,1.24)
   s.box(...v,b,3.1,.659,0xdfd2aa,a)
   gable(m,v[0],v[1]+1.5,v[2],b+.24,1.62,.38,a,false,true)
  }
 }
}
function wushan(m,b,w){
 const {x,z}=b,y=w.ground(x,z)+1.44,a=.403,p=local(x,y,z,a)
 const stone=m.mat('marble'),beam=m.mat('beam'),s=m.solid,gold=m.mat('gold')
 const floor=(u,ht,depth,dy,col,mat=s)=>mat.box(...p(0,0,ht),u,dy,depth,col,a,2.68)
 floor(35.4,-2.48,39.6,5.08,0xa0a09b,stone)
 floor(35.91,.19,40.19,.28,0xd7d4c6,stone)
 for(let i=0;i<4;i++){
  const y0=.25+i*7.14,span=16.98-i*2.7,deep=span+1.58
  floor(2*span,y0+.17,deep*2,.5,0x82422c)
  floor(2*span-5,y0+3.67,deep*2-5.7,6.78,0x7d3422)
  for(let j=0;j<4;j++){
   const ang=a+j*PI*.5
   const pt=local(x,y+y0,z,ang),W=j%2?deep:span,D=j%2?span:deep
   const n=9-i*2
   const wall=D-2.35
   m.mat('window').quad(pt(-W+1.89,wall,.64),pt(W-1.89,wall,.64),pt(W-1.89,wall,5.6),pt(-W+1.89,wall,5.6),0x9f4329,n*2,2)
   const box=(u,v,h,wide,low,axis,col,mat=s)=>mat.box(...pt(u,v,h),wide,low,axis,col,ang)
   for(let k=0;k<n;k++){
    let u=(-1+k*2/n)*(W-.86)
    s.post(...pt(u,D-.86,.37),.275,5.05,0xa23823,.24,10,false,true)
    gold.post(...pt(u,D-.86,4.44),.279,.14,0xca9d48,.287,8)
    box(u,D-.72,4.73,1.37,.31,.69,0x743b22)
    box(u,D-.73,5.07,.51,.35,2.32,0x834123)
    box(u,D-.71,5.37,1.75,.25,.81,0xbc8746)
    if(k%2===1&&i<3)m.mat('lantern').orb(...pt(u+.86,D+.18,4.89),.276,.429,.276,0xea723a,8,5)
   }
   for(let k=0;k<n*4;k++){
    const u=(-1+k*2/(n*4))*(W-.23)
    if(!i&&abs(u)<3.5)continue
    box(u,D-.23,.914,.127,1.243,.127,0xba552f)
   }
   for(let h of [.58,1.43])box(0,D-.2,h,2*W-.28,.132,.144,0xad5e2b)
   box(0,D-.5,5.08,W*2+.23,.55,.86,0x704230,beam)
   if(i===2)plaque(m,'城隍阁',...pt(0,D+.12,3.55),ang,5.61)
  }
  const scale=1.414*(span+3.28)
  const rot=PI/4-a
  roof(m,x,y+y0+5.46,z,scale,i===3?.38:scale*.59,i===3?6.16:3.42,i===3?2.1:1.75,4,rot,1,9)
  if(i===2)for(let u of [-1,1])for(let v of [-1,1]){
   const [X,Y,Z]=p(u*10.49,v*10.49,y0+6.185)
   s.post(X,Y,Z,2.35,4.06,0x793f2b,2.18,4,true,false,rot)
   roof(m,X,Y+3.39,Z,4.75,.17,2.96,.89,4,rot,1,7)
   gold.orb(X,Y+6.58,Z,.224,.37,.224,0xbe8740,8,6)
  }
 }
 s.post(x,y+33.1,z,.704,1.42,0x34483d,.432,8)
 for(let i=0;i<3;i++)gold.orb(x,y+34.52+i*.648,z,.45-i*.071,.51,.45-i*.071,0xeaad45,9,5)
 gold.post(x,y+36.03,z,.277,2.34,0xd49944,.023,8)
}
export function monuments(w,mats){
 const root=core(w,mats)
 for(const [name,x,z,r,n,a] of grounds){
  const m=new Model()
  plaza(m,w,x,z,r,n,a)
  const h=w.ground(x,z)+.1
  if(name.startsWith('湖滨')){
   const pt=local(x,h,z,1.021)
   for(let i of [-1,1]){
    const q=pt(i*10.45,-.5,0)
    gardenLamp(m,...q,3.67);w.block(q[0],q[2],.16)
    const b=pt(i*6.3,-4.41,0)
    bench(m,...b,1.021)
   }
  }else if(name.startsWith('夕照山')){
   for(let i=0;i<8;i++)parapet(m,w,x,z,r-.48,a+i*PI/4,14)
   for(let q of [-1,1]){
    const X=x+q*4.76,Z=z+36.25,y=w.ground(X,Z)
    gardenLamp(m,X,y+.12,Z,3.48);w.block(X,Z,.19)
    const U=317.91+q*3.16,V=1259.3-q*3.16
    gardenLamp(m,U,w.ground(U,V)+.1,V,3.58);w.block(U,V,.25)
   }
   plaque(m,'雷峰塔',x,h+4.87,z+25.868,0,5.87)
   for(let q of [-1,1])bench(m,x+q*15.6,h,z+30.83,q*.15)
  }else if(name.startsWith('洪春桥')){
   pavilion(m,x,h,z,5.21,4,.814,true,0)
   stele(m,x,h+.11,z,-1.453,1,.963)
   w.block(x,z,1.23)
   for(let q of [-1,1])gardenLamp(m,x+q*4.2,h,z+2.29,2.76)
  }else if(name.startsWith('净慈寺')){
   for(let q of [-1,1]){
    const X=x+q*8.56,Z=z+6.09
    gardenLamp(m,X,w.ground(X,Z)+.1,Z,3.43);w.block(X,Z,.21)
   }
   plaque(m,'南屏晚钟',x,h+4.62,z+3.89,.022,3.36)
  }else if(name.startsWith('岳庙')){
   hall(m,x,h,z,18.3,6.4,5.84,.295,'岳王庙',true)
   const pt=local(x,h,z,.295)
   for(let q of [-1,1])for(let j=0;j<=5;j++){
    const [u,,v]=pt((j-2.5)*(18.3-.84)/5,q*3.47,0)
    w.block(u,v,.33)
   }
  }
  const obj=m.build(mats,name)
  obj.traverse(o=>{if(o.geometry)o.userData.range=680})
  root.add(obj)
 }
 for(const b of w.houses.filter(o=>o.feature)){
  const model=new Model()
  if(b.feature==='城隍阁')wushan(model,b,w)
  else{
   let {a,w:width,d}=enclosure(b.f)
   hall(model,b.x,b.y,b.z,width,d,b.h,a,b.feature.includes('·')?null:b.feature)
  }
  root.add(model.build(mats,b.feature))
 }
 return root
}

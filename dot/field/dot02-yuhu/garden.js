// Color and planting density are garden art direction, not a planting survey.
// All point sets are in world metres. No tree trunks or collision edits.
import {TAU,PI,rng,sin,cos,shade,tint,clamp} from '../../src/math.js'
import {add,lerpPt} from '../../src/mesh.js'
import {touch} from './surface.js'

const up=[0,1,0]

// Angular fracture bands, each split face has its own weathered value.
// Buried bases and muted lichen at the crown soften the hard shoreline seam.
export function rock(m,x,y,z,r,ht,angle,random,wet=false){
 const b=m.mat('rock')
 const count=7,aspect=random(.58,.91),ca=cos(angle),sa=sin(angle)
 const c=shade(wet?0x788da5:0x97aab2,random(.75,1.05))
 const rim=[]
 const point=(u,v,h)=>[x+ca*u-sa*v,y+h,z+sa*u+ca*v]
 for(let i=0;i<count;i++){
  const a=TAU*(i+random(-.21,.21))/count,R=r*random(.79,1.09)
  const u=cos(a)*R,v=sin(a)*aspect*R,d=random(.46,.82)
  const H=ht*random(.76,1.02),s=random(.86,1.08)
  rim.push([point(u*.77,v*.77,-.16),point(u*s,v*s,H*random(.15,.42)),point(u*d+r*.07,v*d,H)])
 }
 const centre=point(r*.13,0,ht*1.02)
 for(let i=0;i<count;i++){
  const [a,b1,c1]=rim[i],[d,e,f]=rim[(i+1)%count]
  const base=shade(c,random(.79,.97))
  b.quad(a,d,e,b1,shade(base,wet?.41:.68),r*.68,ht*.42,null,0,0,base)
  b.quad(b1,e,f,c1,base,r*.68,ht*.61,null,0,ht*.41,shade(c,.99))
  const crown=tint(shade(c,random(.96,1.13)),0x829954,random(.07,.39))
  b.tri(c1,f,centre,crown,[0,0,r*.59,0,r*.27,r*.71])
 }
 touch(m,[x,y+.014,z],r*1.73,r*aspect*1.94,.61,angle)
}

// Wide lanceolate tips and curved shoots give each sedge an actual top view.
export function sedge(m,x,y,z,scale,random,water=false){
 const b=m.mat('leaves')
 const base=shade(water?0x708854:0x708b48,random(.69,1.16))
 const count=water?12:9
 for(let i=0;i<count;i++){
  const a=i*2.399963+random(-.29,.29),ca=cos(a),sa=sin(a)
  const reach=scale*random(.19,.67),height=scale*random(.46,1.14)
  const k=scale*random(.015,.059),offset=scale*random(.018,.11)
  const t=scale*random(-.24,.24)
  const p=(u,v)=>[x+ca*(offset+reach*u*u)-sa*(v+t*u),
   y-.042+height*u*(1.93-u*(.84+reach/scale*.75)),
   z+sa*(offset+reach*u*u)+ca*(v+t*u)]
  const n=[ca*.53,.85,sa*.53],c=shade(base,random(.82,1.25))
  const u=p(.64,-k),v=p(.64,k)
  b.quad(p(0,-k*.29),p(0,k*.29),v,u,shade(c,.4),1,1,n,0,0,c)
  b.tri(u,v,p(1,0),tint(c,0xc2bc74,.21),null,n)
 }
 if(!water)touch(m,[x,y+.009,z],scale*.68,scale*.64,.52)
}

function spray(m,x,y,z,r,h,random,col){
 // Flattened, bent branches fan out in layers instead of upright X cards.
 const leaves=m.mat('foliage'),tips=m.mat('leaves')
 const n=13
 const light=rng(Math.floor(30511*x+7507*z))
 for(let i=0;i<n;i++){
  const angle=2.39996*i+random(-.21,.21)
  const ca=cos(angle),sa=sin(angle),t=(i+.5)/n
  const width=r*random(.41,.77)
  const span=r*(.24+t*.69)*random(.88,1.16)
  const rise=h*random(.83,1.17)*(1-.47*t*t)
  const dir=[ca*.56,.81,sa*.56]
  const a=[x+ca*r*.035,y+rise*.08,z+sa*r*.035]
  const b=[x+ca*span*.52,y+rise*.78,z+sa*span*.52]
  const c=[x+ca*span,y+rise,z+sa*span]
  const side=[-sa*width,random(-.29,.34)*width,ca*width]
  const mid=shade(col,random(.73,1.10)*(1-t*.2))
  leaves.quad(add(a,side,-.43),add(a,side,.43),add(b,side),add(b,side,-1),shade(mid,.46),1,.52,dir,0,0,mid)
  leaves.quad(add(b,side,-1),add(b,side),add(c,side,.84),add(c,side,-.84),mid,1,.48,dir,0,.52,shade(mid,1.16))
  // A broken upper layer of overlapping, tilted sprays. In plan view this
  // closes the star-shaped holes between conventional vertical leaf cards.
  const ac=light(0,TAU),hdir=[cos(ac),0,sin(ac)],jdir=[-sin(ac),0,cos(ac)]
  const pivot=[x+ca*span*.65,y+rise*.83,z+sa*span*.65]
  const W=r*light(.34,.59),L=r*light(.29,.57)
  const pt=(u,v,dy)=>add(add(add(pivot,hdir,W*u),jdir,L*v),up,h*dy)
  leaves.quad(pt(-1,-1,-.12),pt(1,-1,-.23),pt(1,1,.12),pt(-1,1,.029),shade(mid,.79),1,1,dir,0,0,shade(mid,1.04))
  const tone=tint(0x355837,0x94aa47,light(.22,.76))
  for(let k=0;k<3;k++){
   const t=ac+k*2.18,a=[cos(t),light(.02,.43),sin(t)],b=[-sin(t),light(-.17,.31),cos(t)]
   const width=light(.03,.068)*r,length=light(.089,.203)*r
   const root=add(add(c,hdir,r*light(-.19,.17)),up,h*light(-.14,.05))
   const center=add(root,a,length*.54),tip=add(root,a,length)
   tips.quad(root,add(center,b,-width),tip,add(center,b,width),shade(tone,.77),1,1,dir,0,0,shade(tone,1.04))
  }
 }
 touch(m,[x,y+.008,z],r*1.62,r*1.59,.38)
}

function bud(m,p,rad,color,random){
 const b=m.mat('petals'),theta=random(0,TAU)
 for(let k=0;k<5;k++){
  const a=theta+k*TAU/5,dir=[cos(a),0,sin(a)],side=[-sin(a),0,cos(a)]
  const v=add(add(p,dir,rad*.72),up,rad*.32)
  const q=add(add(p,dir,rad),up,rad*random(.4,.79))
  const col=tint(color,0xfff3ce,random(.2,.57))
  b.quad(p,add(v,side,-rad*.44),q,add(v,side,rad*.44),col,1,1,[dir[0]*.42,.93,dir[2]*.42])
 }
}
function bloomCluster(m,x,y,z,s,random,c){
 const stems=m.mat('leaves')
 const from=[x,y-.035,z]
 for(let i=0;i<4;i++){
  const top=add(from,[s*random(-.36,.32),s*random(.56,1.02),s*random(-.28,.32)])
  const l=lerpPt(from,top,.78)
  stems.tri(add(from,[.013,0,0]),add(from,[-.013,0,0]),top,0x708749,null,up)
  stems.tri(l,add(l,[.076,.044,.011]),top,0x84a04f,null,up)
  bud(m,top,s*random(.068,.113),c,random)
 }
}

// Compact low clusters. Selective gaps at the arch bases, crossing and bench.
const islands=[
 // Main entry: offset mixed beds and a pair of low temple-garden compositions.
 [-1085.10,1869.25,3.6,2.15,.19,12,1],[-1072.26,1870.84,3.25,1.87,.03,11,1],
 [-1086.62,1864.54,3.10,1.53,-.82,8,0],[-1070.84,1865.03,2.98,2.44,.32,9,2],
 [-1082.50,1861.25,1.42,3.58,.21,7,2],[-1073.36,1861.43,1.21,2.77,-.06,6,0],
 [-1066.33,1860.98,4.49,2.54,-.83,12,0],
 // Northward to the junction. Preserve both exits from the T.
 [-1080.98,1853.22,1.82,2.87,.53,8,1],[-1072.23,1854.19,1.77,3.32,-.64,9,2],
 [-1084.55,1850.76,3.52,1.62,.32,10,0],[-1067.05,1855.31,3.51,1.53,.24,10,1],
 [-1089.54,1856.29,3.89,2.49,-.59,13,2],[-1088.26,1848.81,2.84,1.35,.10,8,2],
 // Turn toward the gallery and western walk; low courts are interspersed with lawn.
 [-1104.94,1833.52,3.58,1.82,.74,12,0],[-1109.57,1829.79,1.47,2.46,.11,6,1],
 [-1113.93,1837.24,3.44,1.48,.67,10,1],[-1107.42,1842.14,3.85,1.86,.41,11,2],
 [-1116.95,1832.69,1.77,3.28,-.46,9,0],[-1099.78,1835.23,3.57,1.89,-.16,9,2],
 [-1115.77,1825.56,1.28,3.16,.04,7,2],[-1108.42,1821.54,1.53,3.51,-.42,8,1],
 [-1118.41,1819.61,2.08,1.31,.82,6,0],[-1113.78,1814.23,1.71,3.18,-.25,8,2],
 [-1121.24,1812.93,1.26,2.95,-.31,7,0],[-1113.67,1808.95,2.34,1.02,-.51,7,1],
 [-1108.52,1804.18,2.41,1.47,-.62,7,1],[-1109.68,1796.31,1.56,2.46,.88,6,0],
 [-1101.35,1793.86,1.77,3.31,.32,8,2],[-1104.96,1782.13,1.36,2.76,.39,6,0],
 [-1097.14,1782.16,1.22,2.93,.18,6,1],[-1091.14,1772.53,3,1.49,-.39,7,0],
 // Shore trees, southern path and small garden under the western pavilion.
 [-1086.65,1840.56,2.91,1.33,.45,7,0],[-1079.95,1843.56,2.55,.91,.28,6,1],
 [-1072.13,1846.22,1.76,.89,.41,5,0],[-1094.33,1846.19,2.3,1.37,.3,8,1],
 [-1101.33,1843.94,2.62,1.19,.32,6,2],[-1064.82,1848.95,2.38,.85,.24,6,1],
 [-1029.35,1777.54,3.11,.91,-.37,9,0],[-1026.37,1776.35,1.67,1.0,-.56,6,1],
 [-1034.01,1779.58,2.88,1.21,.21,8,2],[-1032.32,1767.96,2.33,.89,.1,6,0]
]
const tints=[0x8db699,0xabc689,0xb8be74,0xb6d08d]
const blossoms=[0xd5dbd0,0xe79f83,0xac9ace]
const valid=(w,x,z,margin)=>!w.lake(x,z)&&w.bankDist(x,z)>.31&&!w.path(x,z,false,-margin)&&!w.hardscape(x,z)&&!w.collision(x,z,false,.13)

export function planting(w,model,tile=()=>model){
 const r=rng(373377)
 for(const [X,Z,A,B,ang,n,kind] of islands){
  const m=tile(X,Z)
  const ca=cos(ang),sa=sin(ang),Y=w.ground(X,Z)
  // Soil underlay is below all footpaths, never a new hard walking surface.
  touch(m,[X,Y+.005,Z],A*1.55,B*1.81,.41,ang,'soil')
  for(let i=0;i<n;i++){
   const q=i*2.39996+r(-.36,.41),d=Math.sqrt((i+.2)/n)
   const u=cos(q)*d*A,v=sin(q)*d*B
   const x=X+u*ca-v*sa,z=Z+u*sa+v*ca
   if(!valid(w,x,z,.42))continue
   const y=w.ground(x,z),s=r(.59,1.27)*(1.18-.5*d)
   if(i===0||i===3&&kind===1){
    // Low landscape stones, not new meter-high blockers on the lawn.
    const width=clamp(s,.4,1.03)
    rock(m,x,y,z,width,width*r(.34,.55),ang+.28,r)
    rock(m,x+.32,y,z+.47,width*.58,width*.22,ang-.12,r)
   }else{
    spray(m,x,y,z,s*r(.82,1.49),s*r(.47,.96),r,tints[(i+kind)%4])
   }
   for(let j=0;j<2;j++){
    const a=r(0,TAU),dx=x+cos(a)*s*.67,dz=z+sin(a)*s*.67
    if(!valid(w,dx,dz,.25))continue
    const h=w.ground(dx,dz)
    sedge(m,dx,h,dz,r(.37,.76),r)
    if((i+j+kind)%4===0)bloomCluster(m,dx,h,dz,r(.59,.92),r,blossoms[kind])
   }
  }
 }
 // Feathery path skirts and a few fallen leaves to break the ruler edge.
 for(const path of w.paths){
  if(path.type!==0)continue
  for(const e of path.segments){
   if(e.x< -1120||e.x> -1050||e.z<1770||e.z>1878||e.len>26)continue
   const m=tile(e.x,e.z),b=m.mat('blades'),s=m.mat('leaves')
   for(const side of [-1,1]){
    for(let d=.12;d<e.len;d+=r(.15,.39)){
     if(r()<.24)continue
     const u=side*(path.w*.5+r(.15,.83))
     const x=e.x+e.dx*d-e.dz*u,z=e.z+e.dz*d+e.dx*u
     if(!valid(w,x,z,.09))continue
     const y=w.ground(x,z),h=r(.18,.51),a=r(0,PI)
     const base=[x,y-.034,z]
     for(let k=0;k<3;k++){
      const q=a+2.094*k,v=[cos(q)*.29,0,sin(q)*.29]
      const tip=add(base,[-sin(q)*h*.62,h,cos(q)*h*.62])
      b.quad(add(base,v,-1),add(base,v),add(tip,v),add(tip,v,-1),shade(0xb6cc91,r(.63,1.09)),1,1,up)
     }
     if(r()<.36){
      const off=-side*r(.38,1.16)
      const a=[x-e.dz*off,y+.079,z+e.dx*off]
      if(!w.path(a[0],a[2]))continue
      const k=r(.023,.068),t=r(0,TAU),u=[cos(t)*k,0,sin(t)*k],v=[-sin(t)*k*.45,.003,cos(t)*k*.45]
      s.quad(add(a,u,-1),add(a,v),add(a,u),add(a,v,-1),shade(0xb19856,r(.65,1.19)),1,1,up)
     }
    }
   }
  }
 }
}


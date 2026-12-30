// Dot03 • hand-shaped branch grammars in Park01 model space.
// tree.kind, map transform, artist heights and collisions stay untouched.
// treeAt(kind,index) -> { body, close }; both values are ordinary Model
// batches and can be replaced by the owner's own growth generator.
import {Model,add,lerpPt} from './mesh.js'
import {rng,mix,sin,cos,shade,tint,TAU} from './math.js'
import {willowCurtain} from './dot03-canopy.js'
import {splitWillow05} from './dot05-silhouette.js'

const plus=(p,a,d,h)=>[p[0]+cos(a)*d,p[1]+h,p[2]+sin(a)*d]
const unit=([x,y,z])=>{
 const d=Math.hypot(x,y,z)||1
 return [x/d,y/d,z/d]
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function sweep(b,curve,radii,n,c,seed){
 let right=Math.abs(curve[1][0]-curve[0][0])<Math.abs(curve[1][2]-curve[0][2])?[1,0,0]:[0,0,1]
 let v=0,last
 for(let i=0;i<curve.length;i++){
  const P=curve[i]
  const tangent=unit(add(curve[Math.min(curve.length-1,i+1)],curve[Math.max(0,i-1)],-1))
  let f=unit(cross(tangent,right))
  if(Math.hypot(...f)<.01)f=unit(cross(tangent,[0,1,0]))
  right=unit(cross(f,tangent))
  const at=b.pos.length/3
  const tone=shade(c,i?.89+.119*i/(curve.length-1):.64)
  if(i)v+=Math.hypot(...add(P,curve[i-1],-1))*.61
  const r=radii[i]
  for(let j=0;j<=n;j++){
   const t=TAU*j/n
   const direction=add(add([0,0,0],right,cos(t)),f,sin(t))
   const wave=.078*sin(t*4+seed+i*.19)+.063*cos(t*3+seed*4-i*.4)
   const pt=add(P,direction,r*(1.+wave))
   const N=unit(add(direction,tangent,Math.min(.33,.062+r*.18)))
   b.vertex(pt,N,shade(tone,1.+wave),j/n*(radii[0]>.267?1.31:.52),v)
   if(i&&j<n)b.ind.push(last+j,last+j+1,at+j+1,last+j,at+j+1,at+j)
  }
  last=at
 }
}

function leafBough(batch,p,angle,lift,reach,width,col,wind,tilt){
 // A drooping centre vein with two asymmetrically rolled halves.
 // Top and bottom edges are free, not circular opaque billboards.
 const U=cos(angle),V=sin(angle)
 const start=batch.pos.length/3
 for(let j=0;j<=2;j++){
  const t=j*.5,arch=4*t*(1-t)
  const w=width*(.87+.064*t+.065*arch)
  const X=p[0]+U*reach*t+V*wind*arch
  const Y=p[1]+lift*t+Math.abs(reach)*.253*arch
  const Z=p[2]+V*reach*t-U*wind*arch
  for(let a=-1;a<=1;a++){
   const s=a*w*.5
   const d=arch*Math.abs(a)*.11*width
   const normal=unit([U*(.3+.57*t)-V*a*.36,.97-.43*t,V*(.3+.57*t)+U*a*.36])
   const color=shade(col,.67+.39*t+arch*.055-.069*a)
   batch.vertex([X-s*V-U*d,Y+tilt*s-d,Z+s*U-V*d],normal,color,(a+1)*.5,t)
   if(j&&a!==1){
    const q=start+j*3+a+1
    batch.ind.push(q-3,q-2,q+1,q-3,q+1,q)
   }
  }
 }
}
function wing(b,p,a,d,h,w,col,lean){
 const U=cos(a),V=sin(a)
 const base=b.pos.length/3
 const x=p[0]+d*.46*U,z=p[2]+d*.46*V,y=p[1]+h*.49
 const v=unit([.351*U,.79,.351*V])
 b.vertex(p,v,shade(col,.61),.5,0)
 b.vertex([x-w*V,y-w*lean,z+w*U],unit([v[0]-.373*V,.72,v[2]+.373*U]),shade(col,.88),0,.49)
 b.vertex([x,y+w*.43,z],v,shade(col,1.05),.5,.49)
 b.vertex([x+w*V,y+w*lean,z-w*U],unit([v[0]+.378*V,.79,v[2]-.378*U]),col,1,.49)
 b.vertex(plus(p,a,d,h),v,shade(col,1.17),.5,1)
 b.ind.push(base,base+1,base+2,base,base+2,base+3,base+1,base+4,base+2,base+2,base+4,base+3)
}
function corymb(m,p,a,c,random,pine){
 const stem=m.mat('bark'),leaf=m.mat('leaves')
 const d=random(.61,1.16),h=random(-.63,.31),q=plus(p,a,d*.44,h*.52+.13),u=plus(p,a,d,h)
 sweep(stem,[p,q,u],[.021,.012,.005],4,0x968f68,a)
 const n=pine?15:10
 for(let i=0;i<n;i++){
  const t=.157+.81*i/(n-1)
  const point=t<.5?lerpPt(p,q,t*2):lerpPt(q,u,t*2-1)
  const side=(i%2?1:-1)
  const h=random(.025,.183)
  const angle=a+side*random(.59,1.45)
  const col=shade(c,random(.69,1.22))
  wing(leaf,point,angle,random(.13,.33),h,pine?.024:random(.043,.091),col,random(-.34,.34))
  if(!pine)wing(leaf,point,angle+.58*side,random(.093,.227),.111-h*.72,.039,shade(col,.89),-.24)
 }
}

function tassel(m,p,q,a,shade0,r){
 const d=r(-.18,.24),R=plus(q,a,r(.11,.26),-r(.119,.583))
 const stem=m.mat('bark'),leaf=m.mat('leaves')
 const h=plus(lerpPt(p,R,.67),a,.146,d)
 sweep(stem,[p,h,R],[.011,.007,.003],3,0x9d9d59,a)
 const n=14
 for(let j=0;j<n;j++){
  const s=.15+.83*j/n
  const root=s<.67?lerpPt(p,h,s/.67):lerpPt(h,R,(s-.67)/.33)
  wing(leaf,root,a+(j%2?1:-1)*r(.68,1.32),r(.056,.192),r(-.279,-.118),r(.014,.03),shade(shade0,r(.69,1.12)),r(-.26,.53))
 }
}
function buttress(body,close,trunk,r,detail,trunkCol){
 const thick=trunk[0].radius
 const b=body.mat('bark'),tiny=close.mat('bark')
 const angle0=r(0,TAU)
 for(let i=0;i<7;i++){
  const a=i*TAU/7+angle0+r(-.174,.174),radius=r(.59,1.1)
  const s=plus(trunk[2].p,a,thick*.24,r(.026,.284))
  const k=plus(trunk[1].p,a,thick*.86,.12)
  const t=plus([0,-.106,0],a,radius,0)
  const form=[s,k,plus(k,a+.246,.175,-.12),t]
  sweep(b,form,[.133,.14,.083,.054],5,trunkCol,i)
  for(let j=0;j<2;j++){
   const A=a+detail(-.53,.43),l=detail(.62,1.36)
   const tip=plus([0,-.112,0],A,l,0)
   sweep(tiny,[k,plus(k,A,l*.36,-.104),tip],[.066,.045,.018],4,shade(trunkCol,detail(.71,.99)),A)
  }
 }
}
export function treeAt(kind,variant,art05=false){
 const body=new Model(),close=new Model()
 const pine=kind===2,willow=kind===1,cherry=kind===3
 const r=rng(7529+kind*198349+variant*1757)
 const detail=rng(274725+kind*62471+variant*42)
 const trunkCol=shade(willow?0xbcac91:pine?0xb69676:0xb9aa8f,r(.913,1.136))
 const wood=body.mat('bark'),cloth=body.mat(pine?'needles':'foliage')
 const leafTint=willow?0xd4dfa7:pine?0xb5d3ac:cherry?0xfac58f:0xc4d6a2
 const packet=willow?0x7d984a:pine?0x527157:cherry?0xaa8854:0x5d7c43
 const trunk=[],angle=r(0,TAU),lean=willow?r(.66,1.49):pine?.282:r(.46,.99)
 const crown=pine?9.7:willow?7.1:7.51
 const ws=pine?.204:r(.231,.322)
 const heights=[-.19,.096,.485,1.24,2.19,2.82,3.72,4.5,5.52,6.33,crown]
 if(pine)heights.splice(-1,0,7.19,8.2)
 for(let i=0;i<heights.length;i++){
  const y=heights[i],t=Math.max(0,y/crown)
  const L=lean*t+.16*sin(t*4.26)
  const point=plus([0,y,0],angle,L,0)
  point[0]+=r(-.096,.098)*Math.min(1,t*3.2)
  point[2]-=r(-.106,.128)*Math.min(1,t*3.8)
  const radius=ws*(1.-.842*t)*(i===0?1.64:i===1?1.25:i===2?1.084:1)
  trunk.push({p:point,radius})
 }
 sweep(wood,trunk.map(k=>k.p),trunk.map(k=>k.radius),11,trunkCol,angle)
 buttress(body,close,trunk,r,detail,trunkCol)

 const n=pine?19:willow?7:8
 for(let j=0;j<n;j++){
  const u=j/(n-1)
  const a=angle+j*2.399963+r(-.273,.269)
  const P=trunk[4+Math.floor(u*(trunk.length-5.01))].p
  const length=pine?r(1.9,3.33)*(1.-u*.86):r(2.8,4.19)*(1.-u*.693)
  const H=pine?P[1]+r(-.11,.67):r(5.24,6.32)+2.57*u
  const h=H-P[1]
  const E=plus(P,a+r(-.31,.27),length*.28,h*r(.16,.47))
  const D=plus(P,a+r(-.21,.19),length*.719,h*r(.47,.91))
  const U=plus(P,a,length,h)
  const width=(pine?.072:.169)*(1.-.522*u)
  sweep(wood,[P,E,D,U],[width,width*.797,width*.565,width*.27],pine?5:7,trunkCol,a)
  const col=shade(leafTint,.79+.24*u+r(-.05,.09))
  const f=pine?2:3
  for(let k=0;k<f;k++){
   const b=a+(k-(f-1)*.5)*.929+r(-.37,.419)
   const base=k===0?lerpPt(D,U,.69):k===1?lerpPt(E,D,.62):U
   const q=plus(base,b,pine?r(.38,.93):r(.81,1.48),pine?r(.04,.47):r(.21,1.11))
   const V=plus(lerpPt(base,q,.46),b+1.41,r(-.21,.22),r(-.08,.22))
   sweep(wood,[base,V,q],[width*.46,.034,.017],4,shade(trunkCol,.94),b)
   const count=pine?4:willow?4:7
   for(let i=0;i<count;i++){
    const A=b+i*2.39996+r(-.42,.39)
    const origin=i%2?lerpPt(V,q,r(.11,1)):q
    const reach=pine?r(.51,1.06):r(.72,1.796)
    const rise=pine?r(.37,1.19):i%3===1?r(-.38,.39):r(.46,1.44)
    const hand=pine?r(.98,1.71):r(1.17,2.28)
    leafBough(cloth,origin,A,rise,reach,hand,shade(col,r(.749,1.18)),r(-.22,.19),r(-.43,.44))
   }
   if(!willow){
    corymb(close,q,b,packet,detail,pine)
    if(!pine)corymb(close,V,b-1.76,packet,detail,false)
   }else{
    for(let j=0;j<4;j++){
     const a1=b+j*1.463+r(-.21,.23)
     const root=plus(q,a1,r(.23,.94),r(-.24,.36))
     const hook=plus(root,b,r(.206,.59),r(-.41,.021))
     const L=Math.min(hook[1]-r(.87,1.81),r(2.36,5.98)*(1.-.31*u))
     const end=plus(hook,b,r(.12,.63),-L)
     const w=r(.74,1.24),roll=a1+r(-1.1,1.1)
     const side=[cos(roll)*w*.5,0,sin(roll)*w*.5]
     sweep(wood,[q,root,hook],[.026,.017,.011],3,shade(trunkCol,1.04),a1)
     const spray=body.mat('spray'),color=shade(0xc7d499,r(.72,.984)),curl=r(.55,1.28)
     if(art05)splitWillow05(willowCurtain,spray,hook,end,side,b,color,curl,3)
     else willowCurtain(spray,hook,end,side,b,color,curl,3)
     if(j%2===0)tassel(close,hook,end,a1,packet,detail)
    }
   }
  }
  if(!pine){
   const a1=a+(j%2?1:-1)*r(.81,1.41)
   const base=lerpPt(E,D,r(.34,.72))
   const fork=plus(base,a1,r(.46,.87),r(.33,.93))
   sweep(wood,[base,fork],[.048,.019],4,trunkCol,a1)
   for(let p=0;p<3;p++){
    const bearing=a1+p*2.13
    const tip=plus(fork,bearing,r(.38,.58),r(.07,.56))
    sweep(wood,[fork,tip],[.019,.009],3,trunkCol,a1)
    leafBough(cloth,tip,bearing,r(.21,.73),r(.51,1.11),r(.79,1.19),shade(col,.931),r(-.21,.21),r(-.47,.39))
    if(!willow)corymb(close,tip,bearing,packet,detail,false)
   }
  }
 }
 const top=trunk.at(-1).p
 for(let i=0;i<9;i++)leafBough(cloth,top,i*2.39996,pine?r(.31,.72):r(1.16,1.87),
   r(.31,1.48),pine?.91:1.86,leafTint,r(-.18,.14),r(-.47,.39))
 return {body,close}
}


import {isPaved} from './dot03-soil.js'
// Dot03 / the bank is a miniature landscape: curved iris leaves, a dark
// rhizome, reeds that bow over the water, mossy stone, and layered low shrubs.
// All dimensions in metres. Drawn in the existing tile batches, with their
// original material keys and the staged author's WALK/BLOCK filtering intact.
import {add,lerpPt} from './mesh.js'
import {rng,shade,tint,cos,sin,TAU,PI,clamp,mix} from './math.js'

export function ribbon(b,x,y,z,a,dx,dy,midWidth,arch,c,segments=3,kink=0){
 const U=cos(a),V=sin(a)
 let previous
 for(let i=0;i<=segments;i++){
  const t=i/segments,s=t*t,h=t*(2-t),bend=4*t*(1-t)
  const roll=.191*sin(t*3.05+a),n=[-.35*U+.31*V*roll,.49+.42*t,-.35*V-.31*U*roll]
  const amount=.76*s+.24*t,d=amount*dx
  const p=[x+d*U-kink*V*bend,y+dy*h+arch*bend,z+d*V+kink*U*bend]
  const col=shade(c,.35+.78*t+.117*bend)
  if(i===segments){
   const e=b.vertex(p,n,col,.5,1)
   b.ind.push(previous,previous+1,e)
  }else{
   const w=midWidth*(.39+.66*sin(.19+PI*t))
   const u=b.vertex([p[0]-w*V,p[1]+w*roll,p[2]+w*U],n,shade(col,.9),0,t)
   b.vertex([p[0]+w*V,p[1]-w*roll,p[2]-w*U],n,col,1,t)
   if(i)b.ind.push(previous,previous+1,u+1,u+1,u,previous)
   previous=u
  }
 }
}

// A small folded lamina with a grain along its vein. Its two sides do not
// share the same normal, so that a walking observer sees a real edge.
export function oval(b,p,a,reach,h,w,col){
 const x=cos(a),z=sin(a)
 const tip=add(p,[x*reach,h,z*reach])
 const center=add(p,[x*reach*.46,h*.49+w*.27,z*reach*.46])
 const n=[-x*h,.74,-z*h]
 const i=b.vertex(p,n,shade(col,.47),.5,0)
 b.vertex(center,n,shade(col,1.17),.5,.52)
 b.vertex(tip,n,col,.5,1)
 b.vertex(add(center,[-z*w,-w*.38,x*w]),[n[0]+z*.43,.73,n[2]-x*.43],shade(col,.77),0,.45)
 b.vertex(add(center,[z*w,-w*.38,-x*w]),[n[0]-z*.43,.78,n[2]+x*.43],shade(col,.86),1,.45)
 b.ind.push(i,i+3,i+1,i+3,i+2,i+1,i+1,i+2,i+4,i+1,i+4,i)
}

export function gardenSprigs(m,x,y,z,radius,height,kind){
 const R=rng((x*71663+z*41509+9513)|0)
 const col=kind===3?0xad724f:kind===1?0xb2b658:0x64813e
 const b=m.mat('leaves')
 // Six loose sprays instead of a closed low-poly cone. These short
 // supporting stems open a natural gap through to the contact shadows.
 for(let i=0;i<6;i++){
  const a=i*2.39996+R(-.27,.27),c=cos(a),s=sin(a)
  const reach=R(.24,.83)*radius,h=height*R(.64,1.14)
  const x0=x+c*radius*.101,z0=z+s*radius*.101
  ribbon(b,x0,y-.02,z0,a,reach,h,radius*.012,h*.028,0x647044,2)
  for(let k=0;k<6;k++){
   const t=.22+.143*k
   const P=[x0+c*reach*t*(.24+.76*t),y+h*(2.-t)*t,z0+s*reach*t*(.24+.76*t)]
   const size=R(.12,.245)*radius
   const yaw=a+(k%2?1:-1)*R(.41,1.7)
   oval(b,P,yaw,size,size*R(-.13,.53),size*R(.21,.36),shade(col,R(.7,1.14)*(.72+t*.55)))
  }
 }
}
export function archedSpray(batch,base,width,height,a,tilt,col){
 const u=cos(a),v=sin(a)
 let prev
 for(let j=0;j<=3;j++){
  const t=j/3,curve=sin(t*PI)
  const w=width*.5*(.83+.16*curve+.17*t)
  const lean=sin(tilt)*height*(t-.136*curve)
  const q=add(base,[-v*lean,height*(cos(tilt)*t+curve*.183),u*lean])
  const normal=[-v*(.31+.43*t),.76-.18*t,u*(.31+.43*t)]
  const c=shade(col,.58+.63*t)
  const i=batch.vertex(add(q,[u*w,0,v*w],-1),normal,c,0,t)
  batch.vertex(add(q,[u*w,0,v*w]),normal,c,1,t)
  if(j)batch.ind.push(prev,prev+1,i+1,i+1,i,prev)
  prev=i
 }
}

export function silkSedge(b,x,y,z,height,width,a,c){
 const r=rng((x*217327+z*913731+a*771797)|0),reed=y<0
 const n=reed?9:5
 const col=tint(reed?0x91a760:0x758945,c,.095)
 for(let j=0;j<n;j++){
  const az=a+j*2.39996+r(-.26,.25)
  const reach=width*r(.14,reed?.68:.49)
  const s=width*r(.016,.14)
  const h=height*r(.49,1.18)
  ribbon(b,x+cos(az)*s,y,z+sin(az)*s,az,reach,h,reed?r(.011,.028):r(.009,.019),h*r(.012,.16),shade(col,r(.69,1.21)),reed?4:2,r(-.033,.033))
 }
 if(reed&&r()<.24){
  const u=x+cos(a)*.18,v=z+sin(a)*.18,h=y+height*1.27
  ribbon(b,x,y,z,a,.18,h-y,.008,.004,0x85894f,3)
  const count=7
  for(let i=0;i<count;i++){
   const b1=i*2.39996
   oval(b,[u,h-.061+.018*i,v],b1,r(.03,.071),r(.061,.124),.015,shade(0xa88b62,r(.76,1.23)))
  }
 }
}

// Split, wave-worn grey stones. The first four random calls are the exact
// old radius, rise, orientation and value; consume the remaining old draws so
// modifying one pebble cannot shift the next tree, flower or paving block.
export function limestone(b,x,y,z,r,rand){
 const k=rand(.52,.98),h=rand(.51,.99),da=rand(0,TAU),value=rand(.67,1.12)
 for(let i=0;i<18;i++)rand()
 const rr=rng((x*1793143+z*1711789)|0),count=r>.81?12:9
 const phases=[],shape=[],lift=[]
 const mineral=tint(0x8a9a9a,0xb2a48c,rr())
 const c=shade(mineral,value)
 for(let i=0;i<count;i++){
  phases.push(i*TAU/count+da+rr(-.11,.11))
  shape.push(rr(.83,1.16))
  lift.push(rr(-.069,.086))
 }
 const bands=[[-.71,.78,.42,-.21],[.019,1,.69,.066],[.41,.9,.92,.33],[.69,.701,1.06,.69],[.814,.321,1.17,.92]]
 let start
 const side=rr(-.27,.27),run=rr(-.16,.17)
 for(let n=0;n<bands.length;n++){
  const [up,reach,level,ny]=bands[n]
  const base=b.pos.length/3
  for(let a=0;a<=count;a++){
   const j=a%count,angle=phases[j],u=sin(angle),v=cos(angle)
   const width=r*reach*shape[j]*(1+.051*sin(j*6.3+n*1.41))
   const p=[x+u*width+side*up*r,y+(up+lift[j]+u*.074+v*.058)*h*r,z+v*width*k+run*up*r]
   const normal=[u*(1-.58*ny),ny,v*(1-.58*ny)]
   const edge=level*(.96+.104*sin(j*4.23+n*.29))
   const color=n===2&&lift[j]<-.003?tint(c,0x5f744a,.28):c
   b.vertex(p,normal,shade(color,edge),p[0]*.68+p[2]*.053,p[2]*.682+p[1]*.71)
  }
  if(n>0)for(let i=0;i<count;i++){
   let a=start+i,j=base+i
   b.ind.push(a,a+1,j,j,a+1,j+1)
  }
  start=base
 }
 const p=[x+side*r*.78,y+h*r*.847,z+run*r*.82]
 const ti=b.vertex(p,[side*.28,1,run*.28],shade(c,1.09),p[0]*.68+p[2]*.053,p[2]*.682+p[1]*.71)
 for(let j=0;j<count;j++)b.ind.push(start+j,start+j+1,ti)
}

// Per-location plant and stone palettes. They are art direction, not an
// inventory of actual botanical specimens. Anchors use Park01 map metres.
// [id, x, z, type, density, natural element, ground accent, patch radius]
export const regions=[
 ['wuzhuang',-1077.35,1853.73,'tea',.75,0x627b47,0xc69a5d,34],
 ['field-gate',-1064.2,1877.84,'urban',.42,0x748853,0xcaa366,29],
 ['yuhu',-998.68,1860.24,'iris',1.09,0x728a46,0xc2a968,91],
 ['court',-1085.19,1764.27,'fern',1.01,0x446749,0x946447,36],
 ['lang',-1025.88,1772.9,'rush',.89,0x708756,0xc1b38f,39],
 ['baybridge',-1009.23,1746.8,'rush',.67,0x658557,0xbdad75,58],
 ['su',-824.95,-125.8,'iris',.91,0x648240,0xc1a870,120],
 ['stele',-835.77,-130.59,'tea',.67,0x607b4f,0x9c8246,24],
 ['renfeng',-1007.47,-755.74,'grass',.84,0x778f4a,0xd7b667,53],
 ['field-map',-1033.83,-826.41,'urban',.45,0x647343,0xc9a559,26],
 ['lotus',-1441.44,-743.3,'iris',1.21,0x527b4e,0xcbae87,119],
 ['west',-1360,152,'rush',1.16,0x7e934c,0xbfad75,170],
 ['fish',-602.65,1298.15,'tea',.79,0x708763,0xcd9554,94],
 ['duan',516.42,-1805.58,'grass',.68,0x85905a,0xd7ad69,114],
 ['bai',110.37,-1266.82,'iris',.77,0x748651,0xcd855b,181],
 ['ping',-48.3,-1030.92,'tea',.81,0x66805a,0xbf9856,101],
 ['bao',110.31,-2001.32,'fern',.93,0x53704b,0xb68851,208],
 ['yue',-1174.67,-1011.52,'tea',.59,0x63784c,0x995f49,83],
 ['xiling',-798,-1027,'grass',.87,0x697d4e,0xb29a68,103],
 ['moon',-168.31,597.52,'rush',.58,0x86976c,0xc6b377,97],
 ['hu',-211,-376,'tea',.8,0x58765a,0xb68451,91],
 ['island',-84.42,363.2,'rush',1.24,0x718849,0xc29a56,155],
 ['ruan',-501,-422,'fern',1.15,0x557651,0xc19d64,110],
 ['chang',792.35,1020.83,'iris',.94,0x69834d,0xc19b6f,162],
 ['lei',336,1277.2,'tea',.78,0x5a7147,0xaa6940,126],
 ['bell',180.09,1518.9,'fern',1.09,0x516b46,0xa36f40,139],
 ['peaks',-2295.63,-544.54,'fern',1.12,0x466146,0x9e8a58,277],
 ['willow',746.68,326.59,'rush',.82,0x7b915e,0xd5af61,190],
 ['ji',1447,-874,'urban',.44,0x77844e,0xd2aa76,119],
 ['wushan',1753.27,617.74,'fern',.96,0x52684a,0xb87951,185],
 ['fountain',1374.1,-1263.4,'urban',.37,0x687c4b,0xba9855,131]
]
const fallback=['garden',0,0,'grass',.64,0x748849,0xc59c61,222]
export function bedAt(x,z){
 let best=fallback,d=1
 for(const row of regions){
  const s=((x-row[1])**2+(z-row[2])**2)/row[7]**2
  if(s<d){d=s;best=row}
 }
 return best
}
function fern(b,x,y,z,a,length,c){
 const u=cos(a),v=sin(a)
 ribbon(b,x,y,z,a,length,length*.35,.008,length*.25,shade(c,.78),4)
 for(let k=0;k<7;k++){
  const t=.16+.128*k
  const q=(.24+.76*t)*t,h=(2-t)*t*.35+t*(1-t)
  const p=[x+u*length*q,y+h*length,z+v*length*q]
  for(let side of [-1,1])oval(b,p,a+side*(1.21-.36*t),length*(.23-.16*t),.035,.019*(1.15-.75*t),shade(c,.69+.44*t))
 }
}
function matGrass(m,x,y,z,a,r,h,c){
 const b=m.mat('leaves')
 // A compass of slender bent blades, not two dark upright X quads.
 // Their cut ends and tips remain separate when viewed straight down.
 for(let j=0;j<5;j++){
  const t=a+j*2.39996,q=.083+r*(.089+.081*cos(t*4.08))
  const tint=.81+.27*sin(4.22*t)
  const d=r*(.18+.085*cos(t*2.991))
  const height=h*(.62+.31*sin(2.18*t))
  ribbon(b,x+cos(t)*q,y,z+sin(t)*q,t+.21,d,height,.009+.003*cos(7.47*t),
    h*.162,shade(c,tint),2,.011)
 }
}
function trail(m,w,x,z,y,kind,c,ochre,r){
 const density=kind==='urban'?.5:1
 const b=m.mat('leaves')
 const n=2+Math.floor(r()*4)
 for(let i=0;i<n;i++){
  const a=r(0,TAU),d=r(.03,.42)
  const xx=x+cos(a)*d,zz=z+sin(a)*d
  if(w.lake(xx,zz)||w.collision(xx,zz,false,.03))continue
  const yy=w.ground(xx,zz)
  const path=w.path(xx,zz)
  if(path&&path.p.type!==0)continue
  const level=path?.06:.009
  if(!path&&Math.abs(yy-y)>.072)continue
  const v=shade(tint(c,ochre,r(.37,.91)),r(.75,1.11))
  oval(b,[xx,yy+level+.005,zz],a,r(.067,.162)*density,r(.008,.014),r(.016,.044),v)
 }
}
export function microMeadow(m,w,i,j,size){
 const x0=i*size,z0=j*size,r=rng(i*9215987+j*1367151+8479)
 const plot=bedAt(x0+size*.5,z0+size*.5)
 const [, , ,kind,density,c,ochre]=plot,b=m.mat('leaves')
 const count=98*density
 for(let k=0;k<count;k++){
  const x=x0+r()*size,z=z0+r()*size
  if(w.lake(x,z)||w.hardscape(x,z)||isPaved(w,x,z)||w.path(x,z,false,-.096)||w.collision(x,z,false,.14))continue
  const y=w.ground(x,z),gap=w.bankDist(x,z)
  const rich=clamp(.87+.31*sin(x*.638+z*.49)*cos(z*.88-x*.51),.49,1.31)
  const base=shade(c,rich),a=r(0,TAU)
  const cut=kind==='urban'?.52:kind==='grass'?.79:1
  const repeat=3+Math.floor(r(0,4))
  for(let t=0;t<repeat;t++){
   const d=r(.1,.61),b=a+t*2.39996
   const X=x+cos(b)*d,Z=z+sin(b)*d
   if(isPaved(w,X,Z)||w.path(X,Z,false,-.09)||w.lake(X,Z)||w.collision(X,Z,false,.11))continue
   const h=r(.12,.33)*cut
   matGrass(m,X,w.ground(X,Z)-.021,Z,b,r(.37,.98),h,shade(tint(base,0x97aa67,.51),r(1.05,1.45)))
  }
  if(kind==='fern'&&r()<.077){
   const m=r(.39,.72)
   for(let t=0;t<4;t++)fern(b,x,y-.021,z,a+t*2.39996,m*r(.72,1.1),shade(base,r(.86,1.22)))
  }
  if((kind==='iris'||kind==='rush')&&gap<5.1&&r()<.45){
   const reeds=kind==='rush'
   for(let t=0;t<12;t++){
    const axis=a+t*2.39996,h=r(.24,.63)
    ribbon(b,x,y-.026,z,axis,r(.18,.43),h,reeds?.013:.021,h*.12,shade(c,r(.79,1.38)),4,r(-.053,.053))
   }
  }
  if(kind==='tea'&&r()<.073){
   gardenSprigs(m,x,y,z,r(.22,.45),r(.29,.46),0)
  }
  if(r()<.39&&gap>1.11)trail(m,w,x,z,y,kind,c,ochre,r)
 }
}


import {TAU,cos,sin,rng,shade,tint,atan2} from '../../src/math.js'
import {add} from '../../src/mesh.js'
import {touch} from './surface.js'
import {rock,sedge} from './garden.js'

function pad(m,x,z,r,random,bud){
 const theta=random(0,TAU)
 const h=random(.042,.14),l=m.mat('leaves')
 const green=tint(0x47745e,0x94ab55,random(.06,.94))
 const width=random(.69,.99)
 const center=[x,h,z]
 const n=11,slope=random(.11,.42)
 let prev
 for(let i=0;i<=n;i++){
  const a=theta+.32+i/n*(TAU-.42)
  const rad=r*random(.8,1.04)
  const dx=cos(a)*rad,dz=sin(a)*rad*width
  const p=[x+dx,h+r*(.14+slope*.4+.051*cos(i*2.75))+slope*dx*.65,z+dz]
  if(i){
   const norm=[-cos(a)*.24-slope*.6,.96,-sin(a)*.24]
   const j=l.vertex(center,norm,shade(green,.58),0,0)
   l.vertex(prev,norm,shade(green,.94),1,0)
   l.vertex(p,norm,shade(green,random(.92,1.14)),1,1)
   l.ind.push(j,j+1,j+2)
  }
  prev=p
 }
 if(h>.08)l.post(x,-.026,z,.009,h+.03,0x596738,.008,4,false)
 touch(m,[x,.009,z],r*1.36,r*width*1.36,.51,0)
 if(!bud)return
 const c=m.mat('petals'),top=add(center,[.12,random(.22,.57),.08])
 l.tube([x,-.038,z],top,.012,.009,0x6d8c43,4,false)
 c.orb(...add(top,[0,.055,0]),.052,.036,.048,0xd79e47,6,3)
 for(let i=0;i<13;i++){
  const q=i*2.3999,ca=cos(q),sa=sin(q),R=i<8?.148:.097
  const a=x=>add(top,[ca*R*x,.04+R*x*.08,sa*R*x])
  const L=add(a(.71),[-sa*.051,.008,ca*.051]),R1=add(a(.71),[sa*.051,.008,-ca*.051])
  const tip=add(a(1),[0,i<8?.08:.149,0])
  c.quad(top,L,tip,R1,0xffead9,1,1,[ca*.73,.57,sa*.73],0,0,i<8?0xe38e9b:0xf5b2b8)
 }
}

// Pads stay close to the shore and the pier; never line a navigable channel
// with hard objects. These are ambient additions, not a new walkable surface.
const rafts=[
 [-1024.42,1779.80,3.82,1.87,-.48,48],
 [-1020.32,1775.68,2.96,1.72,-.55,30],
 [-1027.68,1764.52,3.83,1.59,.15,40],
 [-1034.09,1763.83,3.47,1.39,.09,33],
 [-1023.32,1767.34,2.84,1.26,-.98,24],
 [-1016.92,1760.99,1.32,1.83,-.37,12],
 [-1017.51,1754.08,2.86,1.30,-.26,22],
 [-1010.40,1745.14,3.81,1.62,-.52,34],
 [-1006.69,1748.51,3.22,1.74,-.44,29],
 [-1083.38,1835.46,4.26,1.45,.36,35],
 [-1074.05,1840.32,4.06,1.45,.34,33],
 [-1064.79,1844.18,2.65,1.34,.36,21],
 [-1091.32,1824.80,1.61,3.3,-.24,29]
]
export function littoral(w,model,tile=()=>model){
 const rnd=rng(433920)
 for(const [X,Z,A,B,ang,n] of rafts){
  const m=tile(X,Z,'summer')
  const ca=cos(ang),sa=sin(ang)
  for(let i=0;i<n;i++){
   const a=i*2.39996+rnd(-.38,.38),d=Math.sqrt((i+.2)/n)
   const u=cos(a)*d*A,v=sin(a)*d*B
   const x=X+u*ca-v*sa,z=Z+u*sa+v*ca
   if(!w.lake(x,z)||w.path(x,z,true,-.72)||w.navigable(x,z,4.05))continue
   const r=rnd(.176,.51)*(1.05-.20*d)
   pad(m,x,z,r,rnd,rnd()<.087)
  }
 }
 for(const e of w.coast){
  if(e.x< -1100||e.x> -1013||e.z<1757||e.z>1855)continue
  const angle=atan2(e.dz,e.dx)
  for(let d=.41;d<e.len-.28;d+=rnd(.56,1.59)){
   const x=e.x+e.dx*d,z=e.z+e.dz*d
   if(x< -1098||x> -1018||z<1759||z>1849)continue
   const side=w.lake(x-e.dz*.43,z+e.dx*.43)?1:-1
   const m=tile(x,z)
   if(rnd()>.79)continue
   for(let k=0;k<3;k++){
    const off=side*rnd(.41,1.19),delta=rnd(-.68,.68)
    const a=x+e.dx*delta-e.dz*off,b=z+e.dz*delta+e.dx*off
    if(!w.lake(a,b)||w.bankDist(a,b)>1.26||w.path(a,b,true,-.95)||w.building(a,b,true))continue
    if(k===0){
     const r=rnd(.26,.74)
     rock(m,a,.0,b,r,r*rnd(.42,1.08),angle+rnd(-.53,.49),rnd,true)
    }else sedge(m,a,0,b,rnd(.71,1.58),rnd,true)
   }
   // Dark wet mineral line. Landing cap and original retaining wall remain visible.
   touch(m,[x,.006,z],2.26,.91,.40,angle)
  }
 }
}


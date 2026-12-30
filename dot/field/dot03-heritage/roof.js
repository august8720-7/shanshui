// Eave and ridge detail registered to the original sampled roof grids.
// No solid roof is duplicated. Only the cap and exposed outer edges are added.
import {PI,TAU,sin,cos,abs,mix,shade,min,max} from '../../src/math.js'
import {lerpPt,lathePt} from '../../src/mesh.js'
import {local} from '../../src/craft.js'
import {pair,connect,chain,shift,up,bell,rimAt,hues} from './craft.js'

// An open tile rib with a broken-glaze highlight. Two opposing dark faces,
// a small sky-facing facet, and an individually sealed circular drip end.
function rib(s,nodes,a,w,col,drip,compact=false){
 const r=w*.5
 for(let i=1;i<nodes.length;i++){
  const A=nodes[i-1],B=nodes[i]
  const Q=(p,u,v)=>shift(p,a+PI*.5,u*r,v*r)
  if(compact){
   s.quad(Q(A,-1,-.09),Q(B,-1,-.09),Q(B,.06,.66),Q(A,.06,.66),shade(col,.92))
   s.quad(Q(A,.06,.66),Q(B,.06,.66),Q(B,1,-.09),Q(A,1,-.09),shade(col,1.2))
   continue
  }
  s.quad(Q(A,-1,-.18),Q(B,-1,-.18),Q(B,-.37,.88),Q(A,-.37,.88),shade(col,.81))
  s.quad(Q(A,.37,.88),Q(B,.37,.88),Q(B,1,-.18),Q(A,1,-.18),shade(col,.93))
  s.quad(Q(A,-.37,.88),Q(B,-.37,.88),Q(B,.37,.88),Q(A,.37,.88),shade(col,1.18))
 }
 if(drip){
  const p=up(nodes[0],-.016),q=shift(p,a,.069,-.02)
  if(compact){
   const Q=(h,l)=>shift(q,a+PI*.5,h*r,l*r)
   s.quad(Q(-1,-.64),Q(1,-.64),Q(.84,.58),Q(-.84,.58),shade(col,1.02))
   s.tri(Q(-.84,.58),Q(.84,.58),Q(0,1.06),shade(col,1.24));return
  }
  connect(s,p,q,r*1.02,shade(col,.82),6,r*1.34,true)
  if(w>.129)connect(s,q,shift(q,a,.012),r*.83,shade(col,1.27),5,r*.70,true)
 }
}
// s=0 at the eave, s=1 at the ridge. For small curves, sample t on the
// exact host triangle edges and s on the host rows; no continuous guesses.
export function crown(m,x,y,z,R,r,height,flare,n,a,style=0,detail=5,spec={}){
 const s=m.solid,c=hues[style],N=detail,M=Math.max(4,N+1),thick=max(.1,R*.019)
 const span=2*R*sin(PI/n),color=spec.color??c.tile
 const count=Math.max(3,Math.round(span/(spec.pitch||.225)))
 const width=min(spec.width||.148,span/count*.69)
 const micro=spec.tier&&m.within?m.within(spec.tier).solid:s
 const underside=spec.tier&&m.within?m.within(Math.round(spec.tier*.65)).solid:s
 const q=(edge,t,k)=>{
  const g=1.0-k
  const v=t*M,j=min(M-1,Math.floor(v)),f=v-j
  const peak=h=>Math.pow(abs(2*h/M-1),3.1)
  const dy=height*(.48*k+.52*k*k)+flare*mix(peak(j),peak(j+1),f)*g*g
  return rimAt(x,y+dy,z,R*g+r*k,a,edge,n,t)
 }
 for(let i=0;i<(spec.sectors??n);i++){
  const theta=a+i*TAU/n,face=theta+PI/n
  const forward=t=>lathePt(x,y,z,R,t)
  for(let k=0;k<M;k++){
   const A=q(i,k/M,0),B=q(i,(k+1)/M,0)
   const line=(p,f)=>shift(p,face,.019,-thick*f)
   s.quad(line(A,.18),line(B,.18),line(B,.43),line(A,.43),style===2?c.leaf:0x818584)
   s.quad(line(A,.49),line(B,.49),line(B,1.05),line(A,1.05),style===2?c.bronze:c.coffer)
   if(spec.soffit!==false){
    const edge=t=>up(q(i,t,0),-thick-.019)
    const hub=t=>up(q(i,t,Math.ceil(.65*N)/N),-thick-.277)
    const U=edge(k/M),V=edge((k+1)/M),H=hub(k/M),J=hub((k+1)/M)
    const at=(t,v)=>lerpPt(lerpPt(U,V,t),lerpPt(H,J,t),v)
    // Gilt soffit spar and painted rafter ends.
    const count=Math.max(1,Math.round(span/M/(spec.compact?.68:.39)))
    for(let k=0;k<count;k++){
     const z=(k+.5)/count
     const A=at(z,.0),B=at(z,.649)
     connect(underside,A,B,min(.061,.011*R),k%2?c.wood:c.beam,4,.035)
     if(spec.tooth!==false)connect(underside,shift(A,face,-.009),shift(A,face,.056),.052,c.tip,4,.061,true)
    }
    const f=.22
    connect(underside,at(0,f),at(1,f),.034,c.leaf)
   }
  }
  for(let j=1;j<count;j++){
   const t=j/count,points=[]
   const last=spec.short?Math.ceil(N*.53):r<.48?N-1:N
   for(let k=0;k<=last;k++){
    const pt=q(i,t,k/N)
    points.push(up(pt,width*.054))
   }
   rib(micro,points,face,width,shade(color,.89+.17*((j*13+3*i)%11)/10),spec.drip!==false,spec.compact)
  }
  const P=q(i,0,0),outer=shift(P,theta,(R-r)*.075,R*.032-height*.028)
  const tip=shift(outer,theta,.074+R*.012,.14+R*.017)
  const crest=shift(tip,theta,-.082,.085+R*.013)
  connect(s,up(P,.057),outer,thick*.64,c.tile,6,thick*.53)
  connect(s,outer,tip,thick*.54,shade(c.tile,1.2),6,thick*.28)
  connect(s,tip,crest,thick*.33,c.bronze,5,.012)
  if(spec.bells)bell(micro,up(P,-thick),min(1.53,max(.65,R*.166)),spec.bells==='full')
  for(let k=0;k<N;k++){
   const A=up(q(i,0,k/N),thick*.708),B=up(q(i,0,(k+1)/N),thick*.67)
   connect(s,A,B,thick*.23,style===2?c.leaf:shade(c.tile,1.3),5,thick*.21)
  }
  if(spec.tips!==false){
   const A=up(q(i,0,1/N),thick*.74)
   s.post(A[0],A[1],A[2],thick*.62,thick*.94,c.tile,thick*.58,7)
   s.orb(A[0],A[1]+thick*.95,A[2],thick*.72,thick*.98,thick*.61,c.tip,6,3)
  }
 }
}
export function gableTrim(m,x,y,z,w,d,h,a,temple=true,rich=true,spec={}){
 const s=m.solid,p=local(x,y,z,a),style=spec.style??1,c=hues[style]
 const ridgeH=temple?.46:.19,ends=rich?8:2,rows=rich?4:1,span=w*(temple?.71:.94)
 const p0=(u,v)=>p(u*mix(span,w,Math.abs(v))/2,d*v/2,h*(1-abs(v))*(1-.235*abs(v))+Math.pow(abs(u),temple?3:5)*ridgeH*(temple?1+abs(v):1))
 const seam=(u,v)=>{
  const t=(u+1)*ends/2,k=min(ends-1,Math.floor(t)),f=t-k
  return lerpPt(p0(2*k/ends-1,v),p0(2*(k+1)/ends-1,v),f)
 }
 const L=Math.round(w/(spec.pitch||.202))
 for(let k=0;k<ends;k++){
  const P=p0(2*k/ends-1,0),Q=p0(2*(k+1)/ends-1,0)
  connect(s,up(P,.116),up(Q,.116),.086,shade(c.tile,1.25),6)
  for(const sign of pair){
   const A=p0(2*k/ends-1,sign),B=p0(2*(k+1)/ends-1,sign)
   const line=(t,h)=>shift(t,-a,sign*.011,h)
   s.quad(line(A,-.086),line(B,-.086),line(B,-.182),line(A,-.182),c.low)
   s.quad(line(A,-.182),line(B,-.182),line(B,-.203),line(A,-.203),c.leaf)
   if(!spec.flat){
    const P=up(p((2*k/ends-1)*w*.375,sign*d*.35,0),-.22)
    const Q=up(p((2*(k+1)/ends-1)*w*.375,sign*d*.35,0),-.22)
    const n=Math.max(1,Math.round(w/ends/.298))
    for(let j=0;j<n;j++){
     const t=(j+.5)/n,b=line(lerpPt(A,B,t),-.23),v=lerpPt(P,Q,t)
     connect(s,b,v,.059,j%2?c.beam:c.wood,4,.067)
     connect(s,b,shift(b,-a,sign*.029),.059,c.tip,4,.065,true)
    }
   }
  }
 }
 for(const sign of pair){
  const apex=seam(sign,0),dir=PI/2-a
  const base=up(apex,.095),shoulder=shift(base,dir,.152*sign,.132),tip=shift(shoulder,dir,.085*sign,.144)
  chain(s,[base,shoulder,tip],.117,c.tile,7)
  connect(s,tip,shift(tip,dir,-.077*sign,.146),.086,c.bronze,6,.018)
  if(!spec.flat){
   const a0=seam(sign,1),b0=seam(sign,-1)
   for(let j=-7;j<=7;j++){
    const bottom=lerpPt(a0,b0,.5+j/16),root=lerpPt(apex,bottom,.235)
    connect(s,root,bottom,.023,shade(c.tile,1+j*.013),5,.05)
    connect(s,bottom,shift(bottom,dir,.043*sign,-.013),.048,c.tile,6,.064,true)
   }
  }
  if(spec.tile!==false){
   for(let i=1;i<L;i++){
    const points=[]
    for(let j=rows;j>=0;j--)points.push(up(seam(i*2/L-1,j/rows*sign),.013))
    rib(s,points,-a+(sign<0?PI:0),Math.min(.151,w/L*.62),shade(c.tile,.883+.21*(i%13)/12),true,spec.compact)
   }
  }
  if(temple&&spec.bells!==false)for(const face of pair)bell(s,up(p0(face,sign),-.24),spec.scale||.97,true)
 }
}

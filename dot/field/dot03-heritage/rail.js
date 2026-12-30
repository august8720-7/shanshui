// Local stonework registered to the original railing posts. The two
// counter-running carriageways on Yang Causeway share part of their width;
// only their outer parapets are dressed, never the crossing centre seam.
import {Matrix4} from 'three'
import {PI,TAU,abs,sin,cos,atan2,min,max,hypot,mix,rng,shade,clamp} from '../../src/math.js'
import {local} from '../../src/craft.js'
import {add,lerpPt} from '../../src/mesh.js'
import {deckPoint} from '../../src/landscape.js'
import {pair,connect,band,chain,rosette,dial,ring,up} from './craft.js'
import {cell} from './stone.js'
import {panel,bevel,rect} from './ornament.js'
const colors={beam:0x888d82,wood:0xbbb9ab,tip:0xd6d1bc,leaf:0xcac8b3,low:0x929382,coffer:0xa9aa9e}
// Frame: X along the rail, Y up, Z towards the pedestrian. All placements
// are rotations/translations; no skewed or negative passage scales.
export function copies(m,poses,draw){
 if(!poses.length)return
 if(m.repeat&&poses.length>1){
  const worlds=poses.map(([P,a])=>new Matrix4().makeRotationY(-a).setPosition(...P))
  const model=m.repeat(worlds)
  draw(model,(u,v,d)=>[u,v,d],0)
 }else{
  for(const [P,a] of poses){
   const frame=local(...P,a)
   draw(m,(u,v,d=0)=>frame(u,d,v),a)
  }
 }
}
function block(s,p,a,u,v,d,w,h,t,col){
 s.box(...p(u,v,d),w,h,t,col,a)
}
function post(m,p,a,kind){
 const s=m.solid
 const lamp=kind==='pond'||kind==='west'
 const low=kind==='double',length=low?.175:.225,ht=low?.76:.94,base=length/2
 const foot=(y,w,h,col)=>block(s,p,a,0,y,0,length*w,h,length*w,col)
 foot(.151,1.39,.024,0xa6a99a)
 foot(.176,1.223,.039,0xb8bcad)
 foot(.194,1.268,.008,0xc9cabc)
 foot(ht-.055,1.084,.048,0x888b7d)
 foot(ht-.042,1.137,.021,0xc5c2ae)
 foot(ht-.022,1.174,.02,0xbab6a6)
 // Bevels on both water- and road-facing sides. No side grows by more
 // than 20 mm at rail height.
 for(const sign of pair){
  const f=(u,v,d=0)=>p(u,.5*ht+.05+v,sign*(base+.003+d))
  const width=length*.74,height=ht-.374
  panel(s,f,width,height,0,.014,colors,0)
  if(sign<0)continue
  const l=(u,v,d)=>f(u,height*.262+v,.004+d)
  const r=low?.037:.048
  rosette(s,l,r,lamp?0xcec3a0:0xc7c6b6,kind==='duan'?5:6,.23)
  for(const i of pair){
   const d=.134*height
   const t=(u,v,h=0)=>f(i*(width*.23+u),v,.005+h)
   s.quad(t(-.003,-2.55*d),t(.003,-2.55*d),t(.004,.34*d),t(-.004,.47*d),0x878b7d)
  }
 }
 // Behind these shallow fillets the original four-sided roof cap stays
 // visible. The pin is a small worn disc, not an invented stone lion.
 const fit=ht+.129
 s.post(...p(0,fit-.003,0),length*.179,.011,0x96998d,length*.146,8,true,false,-a)
 s.post(...p(0,fit+.008,0),length*.148,.013,0xbcbcae,length*.093,8,true,false,-a)
}
function bayPost(m,p,a){
 const s=m.solid
 // Stone02 owns the upper octagonal ring. Stay below 0.98 m, then trace
 // six worn flutes on the existing 11.5 cm finial.
 for(const [h,r,y,c] of [[.055,.141,.132,0xa6a79a],[.133,.149,.035,0xbcbbaf],[.164,.126,.034,0xb5afa2],[.914,.123,.027,0xb7b6a8],[.954,.126,.016,0x909284]]){
  block(s,p,a,0,h,0,2*r,y,2*r,c)
 }
 for(const j of pair){
  const q=(u,v,d=0)=>p(u,.57+v,j*(.111+d))
  panel(s,q,.161,.603,0,.014,colors)
  rosette(s,(u,v,d)=>q(u,v+.186,d+.005),.049,0xc9c9b8,6,.226)
  for(const i of pair){
   const path=[[0,-.225],[i*.027,-.189],[i*.015,-.102],[i*.012,.026],[0,.085]]
   for(let k=1;k<path.length;k++){
    const [x,y]=path[k-1],[u,v]=path[k]
    s.tri(q(x,y,.005),q(u,v,.005),q(0,(y+v)*.5,.011),i>0?0xabae9e:0xc8c5b4)
   }
  }
 }
 const bud=(r,t,h)=>p(r*cos(t),h,r*sin(t))
 for(let i=0;i<6;i++){
  // Finial is faceted in global axes, unlike the square rail post.
  const t=i*PI/3
  const bottom=bud(.089,t,1.113),tip=bud(.041,t,1.302)
  const middle=bud(.123,t,1.193)
  const left=bud(.119,t-.129,1.188),right=bud(.119,t+.129,1.188)
  for(const [u,v] of [[left,tip],[tip,right],[right,bottom],[bottom,left]]){
   s.tri(middle,u,v,u===left||v===left?0xb5b8aa:0xd1cfbf)
  }
 }
}
function ribbon(s,q,pts,width,col){
 // Shallow incised band, cut along a polyline rather than a screen texture.
 let last
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i],A=pts[max(0,i-1)],B=pts[min(pts.length-1,i+1)]
  const u=B[0]-A[0],v=B[1]-A[1],inv=width/(hypot(u,v)||1)
  const now=[q(x-v*inv,y+u*inv,.002),q(x,y,.009),q(x+v*inv,y-u*inv,.002)]
  if(last){
   s.quad(last[0],now[0],now[1],last[1],shade(col,1.108))
   s.quad(last[1],now[1],now[2],last[2],shade(col,.79))
  }
  last=now
 }
}
// A rounded lotus seed and paired wave shoulders.
function lotus(s,q,size){
 for(let j=-2;j<=2;j++){
  const t=j*.613
  const l=(x,y,d=0)=>q(size*(x*cos(t)-y*sin(t)),size*(x*sin(t)+y*cos(t)-.336),d)
  const top=l(0,1.093),left=l(-.2,.649),right=l(.2,.649),bot=l(0,.102),b=l(0,.647,.018)
  s.tri(bot,left,b,0x929789);s.tri(left,top,b,0xb6baa9)
  s.tri(top,right,b,0xceceb7);s.tri(right,bot,b,0xabaf9f)
 }
 for(const j of pair){
  ribbon(s,(x,y,d)=>q(x*size*j,size*y,d),[[.019,-.365],[.506,-.395],[1.139,-.22],[1.486,.036],[1.663,.042],[2.22,-.164]],.048,0xc2c4b3)
 }
}
function koi(s,q,size){
 // A carved fish. Profiles share vertices at the waist and caudal fork;
 // the glancing highlight falls across the flank instead of a flat decal.
 const f=(x,y,d=0)=>q(x*size,y*size,d)
 const curves=[
  [-1.516,-.06,.151,.008],[-1.293,-.021,.342,.015],
  [-.979,.04,.483,.021],[-.683,.106,.512,.024],
  [-.299,.144,.451,.023],[.12,.117,.342,.02],
  [.466,.073,.223,.018],[.791,.101,.129,.013],[.951,.142,.119,.011]
 ]
 const surface=(row,t)=>{
  const [x,y,r,k]=row
  return f(x,y+t*r,.001+(1-t*t)*k)
 }
 const pal=[0x798171,0x919582,0x9c9d84,0xabab92]
 for(let i=1;i<curves.length;i++){
  const a=curves[i-1],b=curves[i]
  for(let j=0;j<4;j++){
   const lo=-1+.5*j,hi=lo+.5
   s.quad(surface(a,lo),surface(b,lo),surface(b,hi),surface(a,hi),pal[j])
  }
 }
 const rim=(pts,middle,c)=>{
  for(let i=1;i<pts.length;i++)s.tri(f(...pts[i-1]),f(...pts[i]),f(...middle),shade(c,i%3===1?1.07:.93))
 }
 rim([[-1.516,.091],[-1.606,-.047,.006],[-1.516,-.211]],[-1.516,-.06,.009],0x8d8e75)
 rim([[.81,.009,.002],[1.28,-.224],[1.827,-.268],[1.671,-.03,.004],[1.447,.144,.006],[1.669,.37],[1.746,.681],[1.239,.476],[.855,.241,.002],[.81,.009,.002]],[1.125,.149,.013],0x92957a)
 rim([[-.748,.498,.004],[-.497,.736,.002],[-.252,.653],[.367,.266,.002],[-.748,.498,.004]],[-.366,.537,.009],0x95957c)
 rim([[-.808,-.121,.025],[-.699,-.427,.013],[-.229,-.659,.001],[-.312,-.297,.013],[-.808,-.121,.025]],[-.54,-.329,.023],0x83866d)
 const crest=(x,y,d=0)=>f(x/size-1.226,y/size+.091,d+.017)
 dial(s,crest,size*.12,0xb5ae88,.001,10)
 dial(s,crest,size*.073,0x555b49,.0023,9)
 // Thin slightly raised incisions, never detached triangles.
 const trace=(pts,width,col)=>{
  for(let i=1;i<pts.length;i++){
   const [a,b,d]=pts[i-1],[x,y,h]=pts[i]
   const u=y-b,v=a-x,m=width/(hypot(u,v)||1)
   const U=m*u,V=m*v
   s.quad(f(a-U,b-V,d),f(a+U,b+V,d),f(x+U,y+V,h),f(x-U,y-V,h),col)
  }
 }
 trace([[-.804,.421,.014],[-.667,.284,.023],[-.641,.121,.027],[-.747,-.101,.023],[-.899,-.217,.018]],.022,0x626853)
 for(let k=0;k<4;k++){
  const x=-.456+k*.245,y=.117-.009*k,d=.026-.0016*k
  trace([[x,y-.146,d-.004],[x+.082,y,d],[x,y+.153,d-.004]],.016,0x7f836d)
 }
 for(const j of pair)trace([[1.03,.158,.014],[1.238,.152+j*.081,.012],[1.546,.175+j*.265,.008]],.02,0x757863)
}
function relief(s,P,L,kind,idx){
 const margin=.178,width=L-2*margin
 if(width<.46)return
 const f=(u,v,d=0)=>P(u,.358+v,.082+d)
 const motif=kind==='west'||kind==='pond'||kind==='bai'
 // Taper the stonework to match existing bay lengths; do not bridge gaps,
 // hand-carved Su Causeway panels, or the low Jihong diamond opening.
 const palette={...colors,coffer:idx%3?0xacafa4:0xb4b3a6}
 panel(s,f,width,.311,.001,.022,palette,0)
 const center=(u,v,d=0)=>f(u,v,.006+d)
 if(kind==='pond')koi(s,center,min(.138,width*.2))
 else if(kind==='west')lotus(s,center,min(.134,width*.165))
 else if(idx%3===0||kind==='xiling')rosette(s,center,.097,0xbebfb0,kind==='duan'?5:8,.187)
 else if(kind==='bai'){
  const p=(x,y,d=0)=>center(x*.121,y*.108,d)
  for(const j of pair)ribbon(s,p,[[0,0],[j,.989],[j*2,0],[j,-.989],[0,0]],.068,0xc9c9b9)
 }
 for(const j of pair){
  const x0=motif?.324:.161,x1=width*.5-.092
  if(x1<=x0+.017)continue
  const q=(x,y,d)=>center(j*mix(x0,x1,x),y,d)
  if(motif){
   const wave=[[0,0],[.065,.024],[.157,.035],[.242,.017],[.316,-.007],[.48,-.049],[.595,-.046],[.727,-.006],[.827,.027],[.913,.055],[.959,.045],[1,.007]]
   ribbon(s,(x,y,d)=>q(x,y,d),wave,.009,0xc3c3b7)
  }else{
   s.quad(q(.07,-.004,.001),q(.93,-.004,.001),q(.963,.004,.001),q(.031,.004,.001),0x999d90)
  }
 }
}
function coping(m,P,L,kind,idx){
 const s=m.solid,jh=kind==='jihong',light=kind==='double'
 const ht=jh?.89:light?.696:.902
 const w=jh?.082:light?.073:.093
 const end=jh?.13:light?.096:.119
 const W=.5*L-end
 if(W<.106)return
 // Continuous rounded handrail in tangent coordinates. At the bow the
 // original sloping beam is not horizontal; every point includes its grade.
 const f=(x,z,h=0)=>P(x,ht+h,z)
 const slab=m.mat('heritageTrim')
 const [u,v,du,dv]=cell((idx*7+1)%16)
 slab.quad(f(-W,-w+.01,.012),f(W,-w+.01,.012),f(W,w-.01,.012),f(-W,w-.01,.012),0xd3d0bf,du,dv*.43,null,u,v+dv*.276)
 for(const j of pair){
  const h=(x,r,y)=>f(x,j*r,y)
  s.quad(h(-W,w-.01,.012),h(W,w-.01,.012),h(W,w+.003,-.006),h(-W,w+.003,-.006),0xc9c8b7)
  s.quad(h(-W,w+.003,-.006),h(W,w+.003,-.006),h(W,w+.003,-.023),h(-W,w+.003,-.023),0xadafa0)
  if(!light){
   const r=jh?.089:.101
   // Fold the inlay back to meet the sill. Its exposed face is not
   // coplanar with the original sloping stone beam.
   s.quad(h(-W,r-.010,-.086),h(W,r-.010,-.086),h(W,r,-.089),h(-W,r,-.089),0xb9b8aa)
   s.quad(h(-W,r,-.116),h(W,r,-.116),h(W,r-.010,-.12),h(-W,r-.010,-.12),0x85887c)
   s.quad(h(-W,r,-.089),h(W,r,-.089),h(W,r,-.103),h(-W,r,-.103),0x929785)
   s.quad(h(-W,r,-.103),h(W,r,-.103),h(W,r,-.116),h(-W,r,-.116),0xbcbbae)
  }
 }
 if(kind==='pond'&&W>.43){
  if(W<.68)koi(s,(x,y,d=0)=>f(x,y,.015+d*.32),.084)
  else for(const j of pair){
   koi(s,(x,y,d=0)=>f(j*(W*.679-x),j*y,.015+d*.34),.076)
   ribbon(s,(x,y,d)=>f(j*x,y,.015+d*.23),[[.026,0],[.072,.02],[.146,.019],[.238,.004],[.291,-.011]],.006,0x9fa38e)
  }
 }
}
function plaqueEnd(w,m,p,side,kind){
 const e=p.segments[0],a=atan2(e.dz,e.dx)
 const [x,,z]=deckPoint(w,e,side>0?2.01:p.len-2.01,(p.w/2-.32)*side)
 const y=w.floor(x,z),s=m.solid
 const q=local(x,y,z,a)
 const f=(u,h,d=0)=>q(u,-side*(.161+d),h)
 const box=(u,h,d,w,high,deep,c)=>s.box(...f(u,h,d),w,high,deep,c,a)
 for(const j of pair){
  const q=(u,v,d)=>f(j*.716+u,.927+v,d)
  panel(s,q,.102,.482,0,.013,colors,0)
  rosette(s,(u,v,d)=>q(u,v,.005+d),.035,0xc7c5b8,6,.239)
 }
 const center=(u,v,d=0)=>f(u,.458+v,d)
 panel(s,center,1.521,.281,0,.021,colors,0)
 if(kind==='su'||kind==='xiling')lotus(s,(u,v,d=0)=>center(u,v,.005+d),.124)
 else rosette(s,(u,v,d=0)=>center(u,v,.005+d),.105,0xc4c5b6,5,.221)
 for(const sign of pair){
  box(sign*.442,.454,.007,.451,.009,.009,0x94988a)
  box(sign*.442,.482,.007,.374,.006,.009,0xcdc9ba)
 }
 box(0,.238,.006,1.617,.062,.03,0xb4b4a6)
 box(0,1.244,.013,1.601,.026,.027,0x939788)
 box(0,1.251,.017,1.617,.014,.025,0xb2b0a2)
 box(0,1.414,-.156,1.726,.041,.377,0xbbbaaa)
 box(0,1.439,-.157,1.686,.014,.316,0xd0ccbf)
}
// Leave authored inside returns bare where the original visitor spline
// rounds a narrow corner. Segment numbers are meaningful only after the
// exact atPath() fingerprint check. The underlying parapet is never cut,
// moved or wrapped by our geometry; both its collision and stone remain.
// leg:side:index lists are measured against the source P118 and P3325
// mitres. For a bay, index means the leading post, not its trailing one.
const returns={
 xiling:{
  posts:new Set(['0:1:0']),bays:new Set(['0:1:0'])
 },
 double:{
  posts:new Set(['1:-1:0','1:-1:1','1:-1:2','3:-1:0','5:1:0','6:-1:0','10:-1:0']),
  bays:new Set(['0:-1:5','1:-1:0','1:-1:1','1:-1:2','2:-1:3','3:-1:0','4:1:1','5:1:0','9:-1:6','10:-1:0'])
 }
}
export function rail(w,m,p,kind,settings={}){
 const jh=kind==='jihong',light=kind==='double'
 const poses=[],hold=returns[kind]
 const hasTitle=['su','duan','bai','xiling'].includes(kind)
 const seed=kind==='west'?6:kind==='pond'?3:kind==='bai'?2:0
 let counter=seed
 for(const e of (jh?[p.segments[4]]:p.segments)){
  const leg=p.segments.indexOf(e)
  const n=jh?32:Math.ceil(e.len/(light?2.28:2.64))
  const a=atan2(e.dz,e.dx)
  for(const side of settings.sides||pair){
   let prev
   const title=hasTitle?(side>0?2.01:p.len-2.01):-10
   // Match the original 1.64 m body and 1.77 m cap in src/focus.js.
   // Leave the title stone and lettering clear even through an arch.
   const safePosts=t=>Math.abs(e.d+t-title)>1.064
   const spans=(lo,hi)=>{
    const t=title-e.d
    if(!hasTitle||hi<=t-.939||lo>=t+.939)return [[lo,hi]]
    return [[lo,Math.min(hi,t-.939)],[Math.max(t+.939,lo),hi]].filter(([a,b])=>b>a+.368)
   }
   const at=d=>deckPoint(w,e,d,side*(p.w/2-(jh?.125:.19)))
   for(let i=0;i<=n;i++){
    const position=at(e.len*i/n)
    if(safePosts(e.len*i/n)&&!hold?.posts.has(leg+':'+side+':'+i)&&(jh||i<n||e===p.segments.at(-1)))poses.push([position,a+(side>0?PI:0)])
    if(prev)for(const [lo,hi] of spans(e.len*(i-1)/n,e.len*i/n)){
     const A=hasTitle?at(lo):prev,B=hasTitle?at(hi):position,L=hypot(B[0]-A[0],B[2]-A[2])
     if(L>.37&&hold?.bays.has(leg+':'+side+':'+(i-1)))counter++
     else if(L>.37){
      const N=[(B[2]-A[2])*side/L,0,-(B[0]-A[0])*side/L]
      const C=(u,v,d=0)=>add(up(lerpPt(A,B,u/L+.5),v),N,d)
      coping(m,C,L,kind,counter)
      if(!p.arch&&!jh&&!light)relief(m.solid,C,L,kind,counter)
      if(light&&L>1.048){
       // The paired diagonal intermediate ties leave the historic water
       // opening clear and lie strictly in the existing railing envelope.
       const set=L*.5-.104
       for(const j of pair){
        const f=(x,v,d=0)=>C(j*x,v,d)
        const t=set*.493
        const u=min(.196,t*.79)
        const points=[[t-u,.366],[t,.306],[t+u,.366],[t,.57],[t-u,.366]]
        chain(m.solid,points.map(([x,v])=>f(x,v)),.021,0xb9b8aa,4)
        connect(m.solid,f(t,.568),f(t,.592),.054,0xb2b6a2,4,.073)
       }
      }
      counter++
     }
    }
    prev=position
   }
  }
 }
 copies(m,poses,(part,f,a)=>jh?bayPost(part,f,a):post(part,f,a,kind))
 if(p.arch||['duan','bai','xiling'].includes(kind))for(const sign of pair)plaqueEnd(w,m,p,sign,kind)
}

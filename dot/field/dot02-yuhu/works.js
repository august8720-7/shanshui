import {TAU,PI,cos,sin,rng,shade,atan2} from '../../src/math.js'
import {add,lerpPt} from '../../src/mesh.js'
import {deckPoint} from '../../src/landscape.js'
import {touch} from './surface.js'
import {conform} from '../../src/paving.js'

const sides=[-1,1],up=[0,1,0]
const lift=(p,h)=>add(p,up,h)
function rod(s,p,q,r,c,n=5){s.tube(p,q,r,r,c,n,false,true)}

// The added courses follow the original mitred path mesh. Top faces are only
// millimetres above the base. They never raise the authored walking layer.
function courses(w,m){
 const r=rng(67265),stone=m.mat('slab'),fine=m.solid
 const entry=w.paths.find(p=>p.type===0&&p.w===4.47&&Math.abs(p.f[0]+1078)<.03)
 const south=w.paths.find(p=>p.type===0&&Math.abs(p.f[0]+1059.69)<.12&&Math.abs(p.f[1]-1757.60)<.17)
 for(const p of [entry,south]){
  if(!p)continue
  const main=p===entry
  for(const e of p.segments){
   if(!main&&(e.z<1840||e.x> -1050))continue
   const start=main&&e.d===0?3.22:0
   const end=e.len-(main&&e===p.segments.at(-1)?1.36:0)
   if(end<start+.31)continue
   const half=p.w*.5
   const point=(x,z,h)=>deckPoint(w,e,z,x,h)
   const panel=(batch,x0,x1,d0,d1,h,c,o=0)=>{
    const a=point(x0,d0,h),b=point(x1,d0,h),q=point(x1,d1,h),u=point(x0,d1,h)
    // Sample one joint-free interior in the supplied slab atlas per stone.
    // Unrestricted UVs would print a second, misaligned grid over our joints.
    const cell=Math.floor(o*3),s=.098+cell/6
    const tx=s+.118,ty=.908-.166*(cell%2)-.018*(o*3-cell),v=ty-.248
    // Clip even the continuous grout strip: the southern approach slopes down
    // over two DEM triangles and a single planar quad would float above it.
    conform(w,batch,[a,b,q,u],[s,ty,s,v,tx,v,tx,ty],c,.06+h)
   }
   for(const side of sides){
    const w1=main?.233:.142,margin=(half-w1*.5)*side
    const n=Math.ceil((end-start)/(main?.86:1.12))
    for(let j=0;j<n;j++){
     const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n
     if(!main){
      // Outside this rectangle the full-map path kit supplies the edging.
      const [x,,z]=point(margin,(a+b)/2,0)
      if(x<=-1095||x>=-1050||z<=1845||z>=1886)continue
     }
     if(!main&&side>0&&e.x+e.dx*a> -1078.35&&e.x+e.dx*a< -1073.48)continue
     panel(fine,margin-w1*.5,margin+w1*.5,a,b,.0053,0x534e43)
     panel(stone,margin-w1*.5+.008,margin+w1*.5-.008,a+.008,b-.008,.011,shade(0xa2a9ab,r(.79,1.06)),r())
    }
    if(main){
     const c=(half-.265)*side
     panel(stone,c-.031,c+.031,start,end,.009,0xb7b8ae)
    }
   }
   if(!main)continue
   // Staggered seams with non-repeating quarry values and a dark inset joint.
   const span=half-.305
   const n=Math.round((end-start)/.576)
   panel(fine,-span,span,start,end,.002,0x777267)
   for(let i=0;i<n;i++){
    const v=start+(end-start)*i/n,t=v+(end-start)/n
    const count=i%2?4:3
    const step=2*span/3
    for(let j=0;j<count;j++){
     const a=Math.max(-span,-span+step*(j-(i%2)*.5))
     const b=Math.min(span,-span+step*(j+1-(i%2)*.5))
     panel(stone,a+.006,b-.006,v+.007,t-.007,.0066,shade(j%3===0?0xc4c5c1:0xc8c9bf,r(.90,1.018)),r())
    }
   }
  }
 }
}

// Wooden posts, main crossbeams, roof, plaque and the Dot01 tile rolls already
// exist. Only add trim and curb work; the central passage remains unobstructed.
export function gate(w,m){
 const X=-1078.72,Z=1870.03,Y=w.ground(X,Z),a=.183
 const p=(u,v,h)=>[X+cos(a)*u-sin(a)*v,Y+h,Z+sin(a)*u+cos(a)*v]
 const s=m.solid,b=m.mat('beam')
 courses(w,m)
 const ridge=u=>p(u*3.58*1.19*.71,0,5.34*1.19+Math.abs(u)**3*.46)
 for(let i=0;i<8;i++){
  const A=ridge((i-4)/4),B=ridge((i-3)/4)
  rod(s,lift(A,.142),lift(B,.142),.084,0x737779,8)
  for(let j=0;j<3;j++){
   const h=lift(lerpPt(A,B,j/3),.149)
   rod(s,add(h,[sin(a),0,-cos(a)],.107),add(h,[-sin(a),0,cos(a)],.107),.045,0x9b998e)
  }
 }
 for(const side of sides){
  const post=2.36*1.19*side
  const [x,,z]=p(post,0,0)
  touch(m,[x,Y+.016,z],1.18,.98,.64,a)
  touch(m,[x,Y+.018,z],2.03,1.53,.24,a)
  // Chiselled upper and lower fillets on the octagonal plinth.
  for(const [h,r,R,c] of [[.027,.564,.553,0x777a70],[.109,.531,.504,0xa39f91],[.51,.462,.468,0x878579],[.56,.473,.417,0xbbb8ab]]){
   s.post(x,Y+h,z,r,.059,c,R,8,true,false)
  }
  const end=ridge(side)
  // The original hip triangles have no tile roll geometry. A fan shortens
  // toward both raised corners and stays on the original three-point plane.
  const lip=v=>p(side*(4.2602+.006),v*1.88615,5.8666)
  for(let j=-8;j<=8;j++){
   const base=lip(j/9),a=lerpPt(lift(end,.016),base,.24),t=lerpPt(lift(end,.016),base,1)
   s.tube(a,t,.017,.048,j%3?0x465055:0x555f61,6)
   const k=add(t,[.069*side*cos(.183),-.033,.069*side*sin(.183)])
   s.tube(t,k,.047,.063,0x50595b,6,true)
  }
  const tail=[end,add(end,[side*.18,.26,side*.025]),add(end,[side*.28,.413,side*.036]),add(end,[side*.216,.577,side*.023])]
  for(let k=0;k<3;k++)s.tube(tail[k],tail[k+1],.153-k*.031,.122-k*.031,0x505d61,7,true,false)
  for(const face of sides){
   const corner=p(4.26*side,1.887*face,5.849)
   // Discrete copper windbells, right under the raised roof corners.
   const q=lift(corner,-.55)
   rod(s,lift(corner,-.12),q,.015,0x755d39)
   s.post(...q,.118,.138,0x8a764e,.065,8,true,true)
   s.post(...lift(q,-.033),.14,.039,0xb29562,.115,8,true)
   s.post(...lift(q,-.172),.011,.15,0x98653b,.011,5)
   s.orb(...lift(q,-.17),.036,.046,.036,0xd1ac66,6,3)
   // Stepped cheek panel with paired bronze key-lines, clear of lettering.
   const mat=(u,v,h,L,H,D,col)=>b.box(...p(u*side,v*face,h),L,H,D,col,a,1.4)
   mat(2.23,.287,4.079,1.06,.431,.094,0x9a5536)
   mat(2.26,.332,4.070,.92,.322,.036,0x563828)
   for(let i=-1;i<=1;i++){
    const Q=(dx,h)=>p(side*(2.235+i*.289+dx),face*.368,4.075+h)
    const pts=[[0,.122],[.111,0],[0,-.122],[-.111,0],[0,.122]]
    for(let k=1;k<pts.length;k++)rod(s,Q(...pts[k-1]),Q(...pts[k]),.018,0xd9ab67,4)
   }
   for(const h of [3.771,4.674])mat(.84,.268,h,1.71,.054,.132,0x8f5632)
   mat(1.695,.268,4.221,.077,.98,.132,0x9d5633)
   for(const h of [3.79,4.654])s.box(...p(side*.842,face*.34,h),1.697,.024,.019,0xc7995a,a)
   s.box(...p(side*1.676,face*.34,4.222),.028,.899,.019,0xc7995a,a)
   const elbow=(u,h)=>p(side*u,face*.262,h)
   const knots=[[2.78,2.86],[2.62,2.97],[2.58,3.17],[2.36,3.22],[2.2,3.415],[2.02,3.456],[1.87,3.632]]
   for(let i=1;i<knots.length;i++)rod(b,elbow(...knots[i-1]),elbow(...knots[i]),.061,0xae6641,7)
   for(const h of [3.61,3.68])rod(s,elbow(1.80,h),elbow(2.78,h),.022,0xb38e53,5)
  }
 }
}

// Six-sided lamp hanging from a short rail projection, outside the central
// head-clearance envelope. Its glow is the same night uniform as the lake.
function eaveLight(m,point,angle,side){
 const s=m.solid,c=m.mat('lantern')
 const [x,y,z]=point,stem=[-sin(angle)*side,0,cos(angle)*side]
 const q=h=>[x,y+h,z]
 const iron=0x44382d,brass=0xaf8a50
 rod(s,q(2.85),add(q(2.85),stem,.48),.028,iron,6)
 rod(s,q(2.85),q(2.705),.014,iron,5)
 const n=6,theta=PI/6-angle
 for(const [h,H,R,r,col] of [[2.194,.057,.157,.188,iron],[2.245,.023,.185,.185,brass],[2.611,.02,.186,.186,brass],[2.628,.047,.214,.177,iron],[2.669,.06,.157,.051,brass]]){
  s.post(...q(h),R,H,col,r,n,true,false,theta)
 }
 c.post(...q(2.263),.17,.353,0xf4c982,.17,n,true,false,theta)
 for(let j=0;j<n;j++){
  const a=theta+j*TAU/n
  const h=(k,u=0)=>[x-.174*cos(a)-sin(a)*u,y+k,z+.174*sin(a)-cos(a)*u]
  rod(s,h(2.249),h(2.622),.012,iron,4)
  rod(s,h(2.516),h(2.568,.04),.0067,brass,4)
  rod(s,h(2.516),h(2.568,-.04),.0067,brass,4)
 }
 for(const h of [2.30,2.566])s.post(...q(h),.176,.014,0x96673e,.176,n,false,false,theta)
 s.post(...q(2.139),.028,.067,brass,.049,6)
 s.post(...q(2.012),.033,.133,0x9e3e24,.016,7,true,true)
 touch(m,lift(point,.018),2.18,1.56,.24,angle,'light')
 touch(m,lift(point,.019),3.61,1.82,.085,angle,'light')
}

export function gallery(w,m){
 const s=m.solid
 for(const [idx,e] of w.ji.segments.entries()){
  const theta=atan2(e.dz,e.dx)
  if(idx===4){
   for(const sign of sides)for(let j=0;j<=32;j++){
    const p=deckPoint(w,e,e.len*j/32,sign*(w.ji.w/2-.125))
    // A narrow contact patch is tolerant of the span's camber.
    touch(m,lift(p,.014),.277,.48,.36,theta)
   }
   continue
  }
  const n=Math.max(2,Math.round(e.len/3.31))
  for(const side of sides){
   for(let k=0;k<=n;k++){
    const p=deckPoint(w,e,e.len*k/n,side*1.52)
    touch(m,lift(p,.013),.82,.68,.55,theta)
    // Thin brass inlay at the bottom of the wooden seat's edge.
    if(k){
     const q=deckPoint(w,e,e.len*(k-1)/n,side*1.52)
     const dx=p[0]-q[0],dz=p[2]-q[2],len=Math.hypot(dx,dz)
     const off=[dz/len*side*.207,.412,-dx/len*side*.207]
     rod(s,add(q,off),add(p,off),.012,0xaa7d47,4)
     touch(m,lift(lerpPt(p,q,.5),.011),len*.82,.74,.307,theta)
    }
   }
   for(const k of (idx===0?[1,3]:idx===5?[1,n-2]:[1])){
    // Parallel offset near the original mitred side rail, independently of
    // its interpolated corner tangent. No edits to Stone02 posts or ceiling.
    const q=deckPoint(w,e,e.len*(k+.5)/n,side*1.52)
    const p=add(q,[sin(theta)*side,0,-cos(theta)*side],.371)
    eaveLight(m,p,theta,side)
   }
  }
 }
}


// 花港 · 红鱼池 | four replaceable carp shapes/patterns, not a photo decal.
// The builder returns the same ordinary Mesh and preserving artist palette
// contract as Park01. Rings go from snout (−Z) to caudal peduncle (+Z).
import {Model,add,lerpPt} from './mesh.js'
import {rng,shade,tint,cos,sin,TAU,clamp,smooth} from './math.js'
const forms=[
 [-.338,.011,.014,-.011],[-.329,.027,.023,-.005],[-.307,.048,.041,.001],
 [-.283,.059,.054,.006],[-.257,.067,.064,.009],[-.228,.075,.076,.009],
 [-.199,.081,.087,.008],[-.187,.083,.088,.008],[-.178,.079,.084,.009],
 [-.16,.085,.091,.009],[-.119,.086,.097,.008],[-.068,.083,.099,.009],
 [-.019,.077,.094,.006],[.04,.067,.082,.004],[.091,.053,.067,.001],
 [.139,.039,.051,0],[.184,.027,.036,-.001],[.218,.023,.031,.001],
 [.251,.018,.024,.002],[.263,.007,.014,.004]
]
function skin(pattern,u,v,z){
 const white=0xe2d3b2,rust=0xcf3616
 const orange=pattern===2?0xda4816:0xd84d24
 const bands=sin(24*z-1.76*u+2.12*v)+.32*sin(63*z-4.1*u+3.75*v)+.31*cos(12*z+7.1*u)
 let c
 if(pattern===0)c=tint(0xc62613,0xf26622,.23+.29*bands+.12*v)
 else if(pattern===1)c=tint(0xeb9d32,0xe7581e,.35+.27*sin(21*z+2.3*v))
 else{
  const red=smooth(-.14,.31,bands+.22*v-.08)
  c=tint(white,orange,red)
  if(pattern===3){
   const ink=.98*sin(38*z+4*u-.81*v)+.28*cos(15*z-7.*u)+.26*v
   c=tint(c,0x2e3a39,smooth(.85,1.17,ink))
  }
  if(z<-.264)c=tint(white,rust,smooth(.37,.74,v+.21*u))
 }
 return tint(c,pattern<2?0xcf8d54:white,(1.-smooth(-.96,-.07,v))*.51)
}
// Each fin is a pleated, non-planar fan with an arched sinew and graded
// pigmentation. A fin ray is part of the silhouette, not a painted stripe.
function fan(b,k0,k1,k2,k3,sweep,col,rows=8,n=3,ray=.0013){
 const pt=(s,t)=>{
  const base=lerpPt(k0,k1,s),edge=add(lerpPt(k2,k3,s),sweep,sin(Math.PI*s))
  return add(lerpPt(base,edge,t),[.004*sin(2.2+s*10),.008*cos(3.2*s),.012],sin(Math.PI*t))
 }
 for(let i=0;i<rows;i++){
  const s=i/rows,u=(i+1)/rows,tint0=shade(col,.87+.113*sin(i*2.5))
  for(let j=0;j<n;j++){
   const t=j/n,v=(j+1)/n
   const a=pt(s,t),c=pt(u,t),e=pt(u,v),f=pt(s,v)
   b.quad(a,c,e,f,shade(tint0,.87+t*.24),1/rows,1/n,null,2+s,t,shade(tint0,.98+v*.17))
   if(i%2===0)b.tube(a,f,ray*(1.-.58*t),ray*(1.-.63*v),shade(col,1.09),4)
  }
 }
}
export function brocadeCarp(mats,pattern=0){
 const m=new Model(),b=m.mat('koi'),r=rng(2713+pattern),n=20
 const fin=pattern===0?0xe76431:pattern===1?0xe4a34e:0xdec6a7
 const full=1+(pattern===1?.068:pattern===2?-.047:.012)
 for(let j=0;j<forms.length;j++){
  const [z,x,y,lift]=forms[j]
  const a=forms[Math.max(0,j-1)],q=forms[Math.min(forms.length-1,j+1)]
  for(let i=0;i<=n;i++){
   const t=i*TAU/n,u=sin(t),v=cos(t)
   const volume=(a[1]-q[1])*u*u+(a[2]-q[2])*v*v
   const unit=clamp(volume/(q[0]-a[0]),-1.42,1.38)
   const bend=.003*v*sin(14.*z+pattern)
   const wash=(j===8?.66:.93)*(.89+.12*v)*r(.953,1.039)
   const k=b.vertex([x*u*full,y*v+lift,z+bend],[u,v,unit],shade(skin(pattern,u,v,z),wash),i/n,(z+.34)/.61)
   if(i&&j)b.ind.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
  }
 }
 // Short, rounded terminal lips and an open dark line; two slender barbels.
 b.orb(0,-.012,-.336,.019,.014,.007,0xb55e3a,10,6)
 b.orb(0,-.012,-.342,.01,.006,.003,0x64382d,8,5)
 for(const side of [-1,1]){
  const x=side*.052
  b.orb(x,.038,-.27,.013,.012,.015,0xda9a51,9,5)
  b.orb(x*1.056,.042,-.273,.01,.009,.012,0x2d2924,9,6)
  b.orb(x*1.134,.047,-.276,.0038,.004,.004,0xede7d9,6,3)
  b.tube([side*.015,-.014,-.324],[side*.042,-.029,-.306],.003,.001,0xb68752,5)
  // Gill arch.
  let prev
  for(let j=0;j<=7;j++){
   const a=.28+j*.297
   const p=[side*.082*sin(a),.086*cos(a)+.008,-.199+.019*sin(a)]
   if(prev)b.tube(prev,p,.0024,.0023,pattern>1?0x9f8867:0x873d22,4)
   prev=p
  }
  // Paired pectoral and ventral fins, offset from the body.
  fan(b,[.067*side,-.016,-.174],[.053*side,-.03,-.085],[.154*side,-.052,-.104],[.128*side,-.058,-.014],[.017*side,.006,.017],fin,7,3)
  fan(b,[.042*side,-.037,-.013],[.037*side,-.034,.063],[.098*side,-.08,.071],[.072*side,-.062,.117],[.008*side,.01,.007],fin,5,2)
  // Double fan around the cleft of the caudal fin.
  fan(b,[0,.0,.247],[0,side*.024,.229],[0,.0,.336],[0,side*.108,.415],[.013*side,.009*side,.006],fin,10,3,.0018)
 }
 fan(b,[0,.092,-.137],[0,.047,.145],[0,.141,-.073],[0,.062,.159],[.004,.003,.001],fin,11,3,.0014)
 return m.build(mats,'花港 · 锦鳞',false).children[0]
}
export const shoalVertex=`
 #ifdef KOI
 // A stable school phase belongs to the animal, not the instance slot.
 // Reordering after culling therefore cannot make a neighbouring tail jump.
 float beat=clockTime*(4.51+xhSchool.y*1.87)+xhSchool.x;
 float zLocal=p.z;
 float flex=smoothstep(-.132,.43,zLocal);
 float pulse=sin(beat-6.85*zLocal);
 p.x+=.105*flex*pulse;
 p.z-=.014*flex*abs(pulse);
 n.z-=n.x*.48*flex*cos(beat-5.8*zLocal);
 float gill=1.-smoothstep(.011,.066,abs(zLocal+.191));
 p.x*=1.+.034*gill*sin(clockTime*3.92+xhSchool.x);
 float flap=smoothstep(.083,.151,abs(position.x))*(1.-smoothstep(.122,.238,abs(zLocal)));
 p.y+=flap*(.021*cos(beat*1.31));
 p.z+=flap*.013*sin(beat*.87);
 vShoal=vec3(0.,zLocal,position.x);
 #endif
`
export const shoalColour=`
 #ifdef KOI
 {
  float depth=clamp(vShoal.x,.022,.68);
  float strength=1.-smoothstep(6.,18.,distanceToEye);
  float facing=pow(1.-abs(view.y),2.8);
  // Rows are offset by half a scale. Fade below pixel size.
  vec2 a=uv*vec2(27.,24.);
  float aa=max(fwidth(a.x),fwidth(a.y));
  a.x+=.5*mod(floor(a.y),2.);
  vec2 r=fract(a)-.5;
  float scales=1.-smoothstep(.012,.085,abs(length(vec2(r.x*.77,r.y))-.366));
  float skin=step(uv.x,1.02)*smoothstep(-.24,-.16,vShoal.y)*(1.-smoothstep(.175,.235,vShoal.y));
  float flash=pow(max(.0,dot(reflect(-lightDir,n),view)),11.);
  float edge=(1.-smoothstep(.22,.92,aa))*scales*strength*skin;
  vec2 ripple=vWorld.xz*vec2(3.9,5.7)+.621*clockTime;
  float bands=sin(ripple.x+.49*sin(2.07*ripple.y))+sin(ripple.y+1.12*sin(ripple.x));
  vec3 intrinsic=col*vec3(1.12,.958,.881)*(.971+.05*bands)+vec3(.036,.033,.024)*strength;
  intrinsic+=vec3(.188,.184,.147)*flash*(.36+edge);
  intrinsic+=vec3(.038,.026,.017)*edge;
  intrinsic=min(intrinsic,vec3(.958,.881,.763));
  float veil=clamp(.102+.51*depth+.403*facing,.117,.715);
  vec3 pool=mix(vec3(.111,.326,.315),vec3(.34,.472,.429),.73*facing+.138);
  col=mix(intrinsic,pool,veil)*(1.-.77*night);
 }
 #endif
`


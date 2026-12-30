// White egret. One instanced model is shared by every inherited flock.
// The wing root, wrist and separate primary quills are articulated in GLSL;
// a persistent flock/bird phase is independent of draw-call instance order.
import * as T from 'three'
import {Model,lerpPt} from './mesh.js'
import {sin,cos,PI,shade,mix,clamp} from './math.js'
function quill(b,a,z,w,side,feather,tint){
 let last
 const ux=z[0]-a[0],uz=z[2]-a[2],len=Math.max(.0001,Math.hypot(ux,uz))
 for(const [t,rise,spread] of [[0,0,.14],[.32,.007,.85],[.78,.004,1],[1,-.003,.107]]){
  const p=lerpPt(a,z,t),l=b.pos.length/3
  const h=rise-.021*t*t*feather+.009*sin(PI*t)
  const v=[-uz/len*w*spread,0,ux/len*w*spread]
  for(const j of [-1,0,1]){
   const q=[p[0]+v[0]*j,p[1]+h-.006*Math.abs(j),p[2]+v[2]*j]
   const n=[side*.24-.122*j,.901,.132]
   b.vertex(q,n,shade(tint,j===-1?.89:j===1?.971:1.029),(j+1)/2,t)
  }
  if(last!==undefined)for(let j=0;j<2;j++)b.ind.push(last+j,last+j+1,l+j+1,l+j+1,l+j,last+j)
  last=l
 }
}
function flightFeathers(b,side){
 const points=[
  [.038,.028,-.128,.18],[.165,.071,-.139,.151],[.322,.088,-.157,.089],
  [.494,.066,-.166,.064],[.637,.034,-.129,.01],[.704,.014,-.064,-.041]
 ]
 // Leading edge bows in section and tucks into a soft downy shoulder.
 let last
 for(const [x,y,z0,z1] of points){
  const q=b.pos.length/3
  for(const [u,h] of [[0,-.018],[.23,.006],[.64,0],[1,-.031]]){
   const col=shade(0xece8d9,1.02-.124*u)
   b.vertex([x*side,y+h,mix(z0,z1,u)],[side*.094,.91,-.457+.741*u],col,x*1.42,u)
  }
  if(last!==undefined)for(let k=0;k<3;k++)b.ind.push(last+k,last+k+1,q+k+1,q+k+1,q+k,last+k)
  last=q
 }
 for(let i=0;i<11;i++){
  const t=i/10,x=.127+.344*t,y=.067+.018*sin(t*PI)
  const root=[x*side,y-.021,.062-.106*t]
  const dst=[(x+.038+.073*t)*side,y-.066-.026*t,.267-.09*t]
  quill(b,root,dst,.0278,side,t,0xe2e3d7)
 }
 for(let i=0;i<9;i++){
  const t=i/8,x=.42+.182*t,y=.068-.041*t
  const root=[x*side,y-.008,.002-.122*t]
  const dst=[(.552+.263*Math.sin(t*1.658))*side,y-.044-.044*t,.199-.228*t]
  quill(b,root,dst,.033-.014*t,side,t,shade(0xf2efe1,.961+.04*cos(i*1.39)))
 }
 for(let i=0;i<6;i++){
  const t=i/5
  quill(b,[(.142+t*.321)*side,.084,-.099],[(.201+t*.39)*side,.067-.023*t,.095-.043*t],.051,side,.33,0xefeede)
 }
}
export function greatEgret(mats){
 const m=new Model(),b=m.mat('plume')
 const pale=0xeeeade,legs=0x343833
 b.orb(0,.004,.057,.098,.108,.236,pale,10,7)
 b.orb(0,-.018,-.066,.085,.084,.116,0xeae8d9,9,5)
 // Folded S neck. The outer seam follows the throat into the shoulder.
 const line=[[0,.015,-.025,.076],[0,.043,-.108,.062],[0,.084,-.169,.057],[0,.098,-.194,.05],
 [0,.079,-.228,.043],[0,.056,-.242,.038],[0,.056,-.27,.036],[0,.085,-.304,.036],[0,.109,-.338,.032]]
 for(let i=1;i<line.length;i++)b.tube(line[i-1],line[i],line[i-1][3],line[i][3],pale,7)
 b.orb(0,.109,-.344,.045,.046,.065,pale,10,7)
 b.tube([0,.109,-.378],[0,.093,-.551],.017,.0016,0xe6ab35,7,true)
 b.tube([0,.095,-.38],[0,.088,-.548],.011,.0012,0xc78c2c,7,true)
 for(const side of [-1,1]){
  b.orb(side*.038,.119,-.373,.007,.009,.008,0xd7aa38,7,4)
  b.orb(side*.041,.12,-.374,.005,.0058,.0052,0x171c17,6,4)
  b.tube([side*.032,.15,-.345],[side*.009,.134,-.192],.0047,.0008,0xf9efde,4)
  for(let j=0;j<4;j++)quill(b,[.03*side,.014,.143],[(.021+j*.019)*side,.027,.448-j*.011],.023,side,.34,0xe1dfd1)
  b.tube([side*.046,-.037,.171],[side*.048,-.046,.401],.013,.009,legs,5)
  b.orb(side*.048,-.046,.401,.011,.011,.019,legs,6,3)
  b.tube([side*.048,-.046,.401],[side*.061,-.052,.604],.009,.005,legs,5)
  for(let i=-1;i<=1;i++)b.tube([side*.061,-.052,.604],[side*(.065+i*.012),-.055+i*.008,.671-.014*Math.abs(i)],.005,.0019,0xe3ae3b,5)
  flightFeathers(b,side)
 }
 return m.build(mats,'白鹭 · 振羽').children[0]
}
export function phaseStore(birds){
 const buffer=new T.InstancedBufferAttribute(new Float32Array(birds.instanceMatrix.count*2),2)
 buffer.setUsage(T.DynamicDrawUsage)
 birds.geometry.setAttribute('xhFlock',buffer)
 return buffer
}
export function flockPhase(group,i){
 return [group*7.166+i*2.243+.214,9.92+.786*sin(group*4.63+i*3.116)]
}
// Same continuous angle field used in the shader; tested on a wing section
// without relying on hard-coded screenshots or the current camera.
export function roll(t,f,x){
 const inner=.063+sin(t*f[1]+f[0])*.648
 const outer=-.169+sin(t*f[1]+f[0]-.752)*.632
 const raw=clamp((sin(t*1.194+f[0]*.71)+.53)/1.27)
 const flap=raw*raw*(3-2*raw)
 const a=mix(.072,inner,flap)
 const b=mix(.022,outer,flap)
 const p=clamp((Math.abs(x)-.27)/.175)
 return mix(a,b,p*p*(3-2*p))
}
export const beat=`
 #ifdef BIRD
 if(xhFlock.y>0.){
  float beat=clockTime*xhFlock.y+xhFlock.x;
  float up=.063+sin(beat)*.648,farWing=-.169+sin(beat-.752)*.632;
  float open=smoothstep(-.53,.74,sin(clockTime*1.194+xhFlock.x*.71));
  float a=mix(.072,up,open),b=mix(.022,farWing,open);
  float s=sign(p.x),u=max(0.,abs(p.x)-.071),v=p.y-.026;
  float weight=smoothstep(.074,.136,abs(p.x));
  float f=min(.243,u),q=max(.0,u-.243);
  float elev=mix(a,b,smoothstep(.27,.445,abs(p.x)));
  float sway=.032*sin(beat-.7+u*2.32)*open;
  vec3 wing=vec3(s*(.071+f*cos(a)+q*cos(b)-v*sin(elev)),
    .026+f*sin(a)+q*sin(b)+v*cos(elev),p.z+sway*u);
  p.xyz=mix(p.xyz,wing,weight);
  float d=s*elev*weight;
  n.xy=mat2(cos(d),sin(d),-sin(d),cos(d))*n.xy;
 }else{
  float phase=clockTime*11.+float(gl_InstanceID)*2.243;
  float lift=sin(phase-abs(p.x)*1.16);
  float flap=smoothstep(-.66,.42,sin(clockTime*1.52+.56*float(gl_InstanceID)));
  p.y+=abs(p.x)*mix(.08,lift*.77,flap);
  p.x*=1.-.23*flap*lift*lift*smoothstep(.04,.36,abs(p.x));
 }
 #endif
`

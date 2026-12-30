// Joinery and stone carving shared by the two principal walks.
import {sin,cos,PI,TAU,min,max,hypot,rng} from './math.js'
import {add,lerpPt} from './mesh.js'
import {beamBetween} from './landscape.js'
export function local(x,y,z,a){
 const c=cos(a),s=sin(a)
 return (u,v,h)=>[x+c*u-s*v,y+h,z+s*u+c*v]
}
// Reserved lower quarter of the sign sheet. The inscription is a contemporary re-lettering.
export const inscriptions=['蘇堤春曉','雙峰插雲','柳浪聞鶯','曲院風荷','花港觀魚','平湖秋月','斷橋殘雪','南屏晚鐘']
export function drawSteles(g){
 const r=rng(4207)
 inscriptions.forEach((label,i)=>{
  const left=256*i,y=1536
  g.save()
  g.translate(left,y)
  g.fillStyle='#484942';g.fillRect(0,0,256,512)
  for(let j=0;j<5300;j++){
   g.fillStyle=r()<.49?'#e6dfcb22':'#0f191b28'
   g.fillRect(r(3,252),r(2,508),r(.5,2.4),r(.4,1.7))
  }
  for(const u of [8,14]){
   g.strokeStyle=u===8?'#b4a877':'#958c68';g.lineWidth=u===8?2.3:1
   g.strokeRect(u,1.21*u,256-2*u,512-2.42*u)
  }
  g.textBaseline='middle';g.textAlign='center'
  g.font='bold 96px "STKaiti","KaiTi","Noto Serif CJK SC","Songti SC",serif'
  for(let k=0;k<label.length;k++){
   const yc=84+k*112
   g.fillStyle='#29291e';g.fillText(label[k],130,yc+2)
   g.fillStyle='#ead28e';g.fillText(label[k],128,yc)
  }
  g.fillStyle='#bd6950';g.fillRect(41,443,25,30)
  g.fillStyle='#eed99a';g.font='19px serif';g.fillText('湖',53,457)
  g.restore()
 })
}
export function stele(m,x,y,z,a,k=0,scale=1){
 const stone=m.mat('marble'),dark=m.mat('wall'),p=local(x,y,z,a)
 const v=(u,d,h)=>p(u*scale,d*scale,h*scale)
 const c=0xc4bfb1,ivory=0xded8c7,edge=0x969589
 const slab=(u,d,h,w,deep,ht,color,batch=stone)=>batch.box(...v(u,d,h),w*scale,ht*scale,deep*scale,color,a,1.5)
 slab(0,0,.083,2.73,1.78,.226,edge)
 slab(0,0,.264,2.42,1.54,.156,ivory)
 slab(0,0,.418,2.04,1.25,.183,c)
 slab(0,0,.584,2.21,1.41,.157,ivory)
 slab(0,0,.693,1.73,.88,.072,edge)
 slab(0,0,1.934,1.6,.58,2.43,0xa7aa9c,dark)
 for(let q of [-1,1]){
  slab(q*.746,0,1.92,.114,.64,2.41,c)
  const face=(u,y)=>v(q*u,q*.298,y)
  m.mat('plaque').quad(face(-.6,.798),face(.6,.798),face(.6,3.088),face(-.6,3.088),0xffffff,.123,.247,null,k/8+.001,.001)
  for(let j=-2;j<=2;j++){
   const tt=j*PI*.175
   const b=v(.39*j,.553*q,.4)
   stone.orb(b[0],b[1],b[2],.216*scale,.11*scale,.074*scale,ivory,9,5,a)
   stone.orb(...v(.648*sin(tt),.015,3.146+.248*cos(tt)),.233*scale,.295*scale,.34*scale,c,10,6,a)
   stone.orb(...v(.638*sin(tt),.315*q,3.146+.248*cos(tt)),.154*scale,.16*scale,.096*scale,ivory,8,4,a)
  }
  for(let j=0;j<11;j++){
   const a0=PI*.19+j*.43,a1=a0+.43
   const f=t=>v(.444*q+.171*cos(t),q*.389,3.34+.141*sin(t))
   stone.tube(f(a0),f(a1),.036*scale,.036*scale,edge,5)
  }
 }
 slab(0,0,3.118,1.712,.725,.116,ivory)
 stone.orb(...v(0,0,3.65),.146*scale,.18*scale,.147*scale,ivory,10,7,a)
}
// A true opening, with a reveal, wooden trim and fretwork, lets the viewer look through to the water.
export function fretWindow(m,A,B,kind=0){
 const s=m.solid,wood=m.mat('beam'),stucco=m.mat('wall')
 const dx=B[0]-A[0],dz=B[2]-A[2],len=hypot(dx,dz),angle=Math.atan2(dz,dx)
 if(len<1.2)return
 const mid=lerpPt(A,B,.5),p=local(...mid,angle),half=len*.5
 const radius=min(.783,half-.17),base=1.696,depth=.103
 const n=kind?8:28
 const outer=(i,d)=>{
  const a=TAU*(i+.5)/n
  return p(cos(a)*radius,d,base+sin(a)*radius)
 }
 for(let face of [-1,1]){
  for(let i=0;i<n;i++){
   const a=TAU*(i+.5)/n,b=TAU*(i+1.5)/n
   const line=t=>p(radius*cos(t),face*depth,sin((a+b)*.5)>=0?2.746:0)
   const u=outer(i,face*depth),v=outer(i+1,face*depth)
   if(Math.abs(u[0]-v[0])+Math.abs(u[2]-v[2])>.0002)stucco.quad(u,v,line(b),line(a),0xfffaed,.15,1.07)
   wood.tube(u,v,.049,.049,0x71422c,7,false)
   if(face===1)s.quad(u,v,outer(i+1,-depth),outer(i,-depth),0x684630)
  }
 }
 const mx=radius*cos(PI/n)
 for(const side of [-1,1]){
  stucco.box(...p(side*(mx+half)*.5,0,1.373),half-mx,2.746,depth*2,0xfffaed,angle,1.58)
 }
 s.box(...p(0,0,.32),len,.64,.235,0x83827b,angle)
 s.box(...p(0,0,.68),len,.09,.3,0x584c3b,angle)
 // Two concentric patterns with radial ties.
 const sides=kind?8:12
 for(let j=0;j<sides;j++){
  const f=(t,r)=>p(cos(TAU*t/sides)*r*radius,0,base+sin(TAU*t/sides)*r*radius)
  for(let d of [.43,.835]){
   s.tube(f(j,d),f(j+1,d),.024,.024,0x5d4234,5)
  }
  s.tube(f(j,.835),f(j,.971),.023,.024,0x473329,5)
  s.tube(f(j,.43),f(j+.5,.826),.017,.018,0x613c2e,5)
  s.tube(f(j+1,.43),f(j+.5,.826),.017,.018,0x613c2e,5)
 }
}
export function galleryBay(m,A,B,side,closed){
 const s=m.solid,wood=m.mat('beam'),metal=m.mat('gold')
 const u=(t,h)=>add(lerpPt(A,B,t),[0,h,0])
 const d=hypot(A[0]-B[0],A[2]-B[2])
 const rail=(t,T,ht,w,h,col)=>beamBetween(wood,u(t,ht),u(T,ht),w,h,col)
 if(closed)fretWindow(m,A,B,closed%2)
 else{
  rail(0,1,.397,.425,.11,0x9f6640)
  rail(0,1,.806,.145,.093,0x774330)
  rail(0,1,.241,.103,.081,0x714431)
  for(let j=1;j<5;j++){
   const t=j/5
   s.tube(u(t,.47),u(t,.85),.04,.04,0x76412b,5)
   if(j%2===1)s.tube(u(t,.04),u(t,.394),.061,.076,0x643a28,5)
  }
 }
 // Repeating beam ends, apron and cloud brackets.
 rail(0,1,2.795,.232,.335,0x68402c)
 rail(0,1,2.773,.245,.042,0xb78347)
 for(let q of [0,1]){
  const a=q===0?1:-1
  const v=(k,y)=>u(q+a*k/max(d,1),y)
  wood.tube(v(.059,2.269),v(.65,2.806),.061,.087,0x774531,7)
  wood.tube(v(.07,2.4),v(.34,2.821),.042,.045,0xb18149,6)
  s.tube(v(.12,2.526),v(.49,2.811),.034,.043,0x643927,6)
  metal.orb(...v(.337,2.592),.059,.067,.059,0xb58452,7,4)
 }
 if(d>1.65&&side===-1){
  const angle=Math.atan2(B[2]-A[2],B[0]-A[0])
  const pos=local(...u(.5,0),angle)
  wood.box(...pos(0,1.51,3.142),.19,.173,3.844,0x553626,angle)
  for(let j=0;j<6;j++){
   const x=j*d/6-d*.5
   for(let sign of [-1,1]){
    wood.tube(pos(x,1.52,4.075),pos(x,1.52+sign*2.32,3.114),.048,.051,0x784e33,5)
   }
  }
 }
}

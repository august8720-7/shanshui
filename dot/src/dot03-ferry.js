// 蘇色畫舫 • reversible decoration keyed only to the inherited craft. Local
// dimensions are the builder's metres. This is an original interpretation,
// not a measurement of a named boat. Never changes a hull or a marine route.
import {Model} from './mesh.js'
import {sin,cos,TAU,shade,mix} from './math.js'
import {oarlock} from './dot03-scull.js'
export const dressing='西湖 · 篷船细木作'
function wire(b,fn,n,r,c,sides=4){
 let p=fn(0)
 for(let i=1;i<=n;i++){
  const q=fn(i/n)
  b.tube(p,q,r,r,c,sides,false,false)
  p=q
 }
}
function bead(g,x,y,z,r,yaxis,ink){
 for(const t of [-1,1]){
  const d=y+t*yaxis*.75
  g.post(x,d-.012,z,r*.76,.026,ink,r*.66,9)
 }
}
function tasselledLamp(m,x,y,z,scale=1){
 const brass=m.mat('gold'),elm=m.solid
 const amber=0xf2b965,ink=0x563721
 bead(brass,x,y,z,.109*scale,.143*scale,amber)
 for(let i=0;i<6;i++){
  const a=i*TAU/6
  wire(elm,f=>{
   const t=(f-.5)*2.11,r=.111*scale*cos(t)
   return [x+r*cos(a),y+.142*scale*sin(t),z+r*sin(a)]
  },4,.0047*scale,ink)
 }
 elm.post(x,y+.115*scale,z,.013*scale,.154*scale,ink,.012,6)
 brass.post(x,y-.205*scale,z,.027*scale,.032*scale,amber,.018*scale,7)
 for(let j=-1;j<=1;j++)elm.tube([x,y-.19*scale,z],[x+j*.019*scale,y-(.31+.024*cos(j*8))*scale,z+j*.007],.011*scale,.004*scale,0x933520,4)
}
function helmShield(m,x,y,z,side){
 // Cross-braced elbow, open work around the socket.
 const brass=m.mat('gold'),wood=m.mat('beam'),s=m.solid
 const p=[x,y,z],wall=side*-.132
 s.post(x,y-.062,z,.073,.138,0x693a24,.071,10)
 for(let i=0;i<4;i++){
  const a=i*TAU/4+.44
  const q=[x+.071*cos(a),y,z+.071*sin(a)]
  brass.orb(...q,.014,.016,.014,0xf3cc82,5,3)
 }
 wood.tube([x,y-.2,z],[x+wall,y,z-.232],.026,.029,0xa17145,6)
 brass.tube(p,[x+wall,y,z],.021,.021,0xc99955,6,true)
}
// Tea tray, spout, crescent handle, bamboo tongs, tiny porcelain rings and
// knotted tea napkin. The original simple pot and cups remain the volumes.
function board(m){
 const s=m.solid,wood=m.mat('beam'),gold=m.mat('gold')
 for(const sign of [-1,1]){
  wood.box(sign*.298,.927,.1,.024,.026,.92,0x8d613b)
  wood.box(0,.927,.1+sign*.441,.585,.026,.031,0x8d613b)
 }
 const glaze=0x9e562d
 wire(s,t=>[.061+.117*sin(t*Math.PI),1.008+.064*cos(t*Math.PI),.14],10,.009,0x64402d,6)
 wire(s,t=>[-.027-.066*t,1.015+.081*t*t,.091-.097*t],7,.017,0x8f5029,6)
 s.orb(-.091,1.094,-.008,.028,.017,.019,glaze,8,4)
 s.post(0,1.106,.14,.018,.021,glaze,.024,9,true)
 s.post(0,1.057,.14,.075,.014,0x89502c,.069,13,true)
 for(let j=0;j<3;j++){
  const z=j*.136-.118
  s.post(-.143,1.009,z,.042,.003,0x734425,.04,12,true)
  s.post(-.143,.984,z,.047,.008,0x5d928e,.047,11)
  s.post(-.143,.929,z,.058,.007,0xb3d3ba,.052,14,true)
 }
 for(const sign of [-1,1])wood.tube([.196,.938,.327+sign*.014],[.224,.937,-.119+sign*.004],.006,.005,0xc98947,6,true)
 gold.box(.22,.933,.218,.079,.015,.016,0xd3a96b,.12)
 s.box(.053,.94,-.204,.202,.022,.135,0x94b7a2,.177)
 for(let j=0;j<4;j++){
  const z=-.248+j*.017
  s.box(.061,.952,z,.185,.005,.003,0xf1eada,.177)
 }
}
function slowSkiff(m,style){
 const beam=m.mat('beam'),s=m.solid,gold=m.mat('gold')
 const bronze=0xab773d,rope=0xbb9557
 const cloth=[0xb99158,0xb3542d,0x95743d,0x42685e][style%4]
 oarlock(m);board(m)
 // Binding seams over each of the five wooden hoops. Bottom ends are
 // staggered to avoid moiré at oblique, low passenger eye level.
 for(let k=0;k<5;k++){
  const z=-1.414+k*.808
  wire(beam,t=>{
   const x=t*1.972-.986
   return [x,2.454-.352*x*x,z]
  },14,.021,0xba8757,5)
  wire(s,t=>{
   const x=t*1.961-.98
   return [x,2.489-.351*x*x,z+.009]
  },16,.008,shade(cloth,.79))
 }
 const aft=[-.72,.731,2.523]
 for(const sign of [-1,1]){
  gold.box(.815*sign,1.162,.22,.106,.023,2.79,0xc58447)
  for(let k=0;k<7;k++){
   const z=-.863+k*.365
   const x=.87*sign
   const points=[[x,.976,z-.139],[x,1.092,z],[x,.976,z+.139],[x,.861,z]]
   for(let j=0;j<4;j++)s.tube(points[j],points[(j+1)%4],.011,.012,0xb37844,4)
   gold.orb(x,.976,z,.019,.023,.023,0xefbc69,6,4)
  }
  for(let z of [-1.18,1.58]){
   const x=.793*sign
   helmShield(m,x,1.9,z,sign)
   bead(gold,x,1.246,z,.065,.18,bronze)
  }
  for(let q of [-1.41,1.8])tasselledLamp(m,.818*sign,1.878,q)
  wire(s,t=>[sign*1.01,2.033,-1.542+3.501*t],2,.012,cloth)
  for(const z of [-2.4,-1.71,1.77,2.298]){
   const d=z/3.85,g=Math.abs(d)**2.22
   const r=(1.-.805*g)*.98,y=.48+g*.4416
   beam.tube([sign*r,y+.012,z],[sign*(r-.033),y+.157,z],.04,.042,0xa67547,7,true)
   gold.tube([sign*(r-.02),y+.153,z-.106],[sign*(r-.02),y+.153,z+.106],.017,.026,0xe2ab5b,7,true)
  }
  for(const z of [-1.637,1.726]){
   const r=.878,high=.62,low=.237
   const x=sign*r
   wire(s,t=>[x+sign*.156*(1-t*t),low+(high-low)*t,z+.046*t],5,.014,rope)
   s.orb(x+sign*.135,.238,z,.094,.191,.091,0xbca891,10,7)
   for(let j=-1;j<=1;j++){
    const radius=.096*Math.sqrt(1.-(.46*j)**2)
    wire(s,t=>[x+sign*.135+radius*cos(t*TAU),.238+j*.087,z+radius*sin(t*TAU)],9,.009,0x544a3d)
   }
  }
 }
 // Hand-laid towline to a stern cleat; each segment follows the deck.
 wire(s,t=>[mix(aft[0],-.13,t),.702-.107*sin(Math.PI*t),mix(aft[2],3.093,t)],10,.015,rope)
 for(let k=0;k<4;k++){
  const r=.134-.018*k
  wire(s,t=>[-.132+cos(t*TAU)*r,.672+.016*k,3.092+sin(t*TAU)*r],15,.012,rope)
 }
}
function deckBay(s,gold,x,z,run,y,sign,ink){
 const p=(d,h)=>[x+sign*.033,y+h,z+d]
 const brass=0xc79546
 // Flush high casement and abbreviated diamond lattice, open at the
 // eye line. Nested, dark kickboards anchor the reflections.
 s.box(x,y+.45,z,.07,.39,run-.076,ink)
 s.box(x+sign*.037,y+.463,z,.018,.21,run-.246,shade(ink,.67))
 for(const v of [-1,1])s.box(x,y+1.276,z+v*run*.22,.059,1.33,.042,ink)
 for(const d of [.69,1.798,2.077])s.box(x,y+d,z,.068,.054,run-.061,ink)
 for(let j=-1;j<=1;j++){
  const c=j*run*.287
  for(const sign0 of [-1,1]){
   const a=p(c,1.877+sign0*.09)
   s.tube(a,p(c+run*.128,1.877),.013,.013,brass,4)
   s.tube(a,p(c-run*.128,1.877),.013,.013,brass,4)
  }
 }
 gold.box(x+sign*.052,y+.687,z,.018,.017,run-.124,0xcc9e52)
}
function flowerBarge(m,style){
 const s=m.solid,beam=m.mat('beam'),gold=m.mat('gold')
 const ink=style?0x18463c:0x6d2918,bamboo=0xc38d53
 for(let level=0;level<2;level++){
  const y=.782+level*2.72,w=level?2.89:3.42,len=level?10.15:13.31
  for(const side of [-1,1]){
   const x=side*(w*.5+.014)
   for(let j=0;j<8;j++){
    const z=((j+.5)/8-.5)*len
    deckBay(s,gold,x,z,len/8,y,side,ink)
    const column=(j/8-.5)*len
    if(!(j%2))tasselledLamp(m,side*w*.55,y+1.956,column,1.301)
   }
   const z=side*(len*.5+.015)
   for(let j=-2;j<=2;j++)s.box(j*w/5,y+1.178,z,.087,1.975,.075,ink)
   for(const d of [.343,.698,1.763,2.076])s.box(0,y+d,z,w,.075,.073,ink)
   for(let j=-2;j<=2;j++)s.box(j*w*.19,y+.504,z+side*.044,w*.17,.242,.036,shade(ink,1.26))
   for(let j=0;j<11;j++){
    const x=(j/10-.5)*(w+.899)
    s.post(x,y,z+side*.614,.039,.89,ink,.046,6)
    if(!(j%2))gold.post(x,y+.856,z+side*.614,.059,.089,0xd5a861,.049,7)
   }
   for(const d of [.27,.869])beam.box(0,y+d,z+side*.614,w+.974,.09,.108,d>.3?0xdbac68:ink)
   // Compact hanging braces just below the horizontal beam.
   for(let j=0;j<9;j++){
    const z=(j/8-.5)*len
    s.box(x,y+2.127,z,.276,.078,.268,ink)
    s.box(x+side*.052,y+2.182,z,.368,.073,.32,shade(ink,1.36))
    if(j%2===0)gold.box(x+side*.087,y+2.041,z,.218,.022,.216,bamboo)
   }
   beam.box(x+side*.364,y+.114,.021,.295,.088,len+1.23,0xbd835a)
  }
 }
 for(const sign of [-1,1]){
  const n=10
  for(let j=0;j<n;j++){
   const z=sign*(6.593+2.467*j/n),u=z/9.605,g=Math.abs(u)**5
   const x=(1.-.47*g)*2.47,y=.923+.396*g
   for(const t of [-1,1]){
    const p=[x*t,y,z]
    s.post(...p,.041,.747,ink,.039,5)
    if(j>0){
     const b=sign*(6.593+2.467*(j-1)/n),v=Math.abs(b/9.605)**5
     gold.tube([x*t,y+.754,z],[(1-.47*v)*2.47*t,.923+.396*v+.754,b],.034,.037,0xd0a165,5)
     s.tube([x*t,y+.326,z],[(1-.47*v)*2.47*t,.923+.396*v+.326,b],.024,.024,ink,4)
    }
   }
  }
  for(const t of [-1,1])beam.box(t*.87,1.115,8.343*sign,.082,.48,.088,0xb97845)
  beam.box(0,1.297,8.343*sign,1.913,.123,.097,0xad7547)
 }
}
export function outfitBoat(mats,style=0,big=false){
 const m=new Model()
 if(big)flowerBarge(m,style)
 else slowSkiff(m,style)
 const group=m.build(mats,dressing)
 group.userData.brief=big?'画舫 · 花格与艏栏':'手划 · 篷骨、茶器和橹架'
 return group
}

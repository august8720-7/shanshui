// West Lake coffer painting, an original study rather than restoration.
// No words, religious emblems, borrowed maps or paintings. All vector cuts
// are real facets a few mm below the reveal, reusing the painted-timber
// batch. The coarsest tint survives in the old beam when this tier drops.
import {PI,TAU,sin,cos,abs,min,max,hypot,mix,shade} from '../../src/math.js'
import {lathePt,lerpPt} from '../../src/mesh.js'

const codes=[
 ['water',[-224.5,1437.29,945,-60.99,-797.6]],
 ['lotus',[-1402,-568,-508,-174.71,-112.68,-117.5]],
 ['plume',[-1031.94,-943.85,-994.8,-657.34,-1001]],
 ['hills',[-2308.37,-845,-51.47,-2003,-661,156]]
]
export function subject(x){
 for(const [key,list]of codes)if(list.some(X=>Math.abs(x-X)<.01))return key
 return 'hills'
}
const pigments={
 water:[0x597b74,0x3c5f5a,0x799084,0xb2a077,0xd2b577],
 lotus:[0x426258,0x2e4d47,0x869574,0xb39170,0xd0ad72],
 plume:[0x67837d,0x3d605f,0x998864,0xb7ab86,0xcead6c],
 hills:[0x567169,0x344f4e,0x988363,0xab9773,0xc7a364]
}

// Width is measured perpendicular to the line in the true tangent plane.
// A narrow return links segments without sharp protruding miter corners.
function line(s,q,pts,w,c,depth=.009,scale=3){
 const offsets=[]
 for(let i=0;i<pts.length;i++){
  const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)]
  const x=(b[0]-a[0])*scale,y=b[1]-a[1],r=w/max(.0001,hypot(x,y))
  offsets.push([-y*r/scale,x*r])
 }
 const edge=(i,sign)=>q(pts[i][0]+offsets[i][0]*sign,pts[i][1]+offsets[i][1]*sign,depth)
 for(let i=1;i<pts.length;i++)s.quad(edge(i-1,-1),edge(i,-1),edge(i,1),edge(i-1,1),c)
}
function leaf(s,q,x0,y0,x1,y1,w,col,vein,level=.011){
 const X=(x1-x0)*3,Y=y1-y0,L=hypot(X,Y)
 const edge=(t,u)=>{
  const v=sin(PI*t)*u*w/L
  return q(mix(x0,x1,t)-v*Y/3,mix(y0,y1,t)+v*X,level)
 }
 const A=edge(0,0),B=edge(1,0)
 s.tri(A,edge(.3,1),edge(.3,-1),col)
 s.quad(edge(.3,-1),edge(.3,1),edge(.67,1),edge(.67,-1),col)
 s.tri(B,edge(.67,-1),edge(.67,1),col)
 if(vein)line(s,q,[[x0,y0],[mix(x0,x1,.63),mix(y0,y1,.63)]],.011,vein,level+.004)
}
function jewel(s,q,x,y,r,col,inner=null,level=.014){
 const pt=i=>q(x+cos(i*PI/3)*r/3,y+sin(i*PI/3)*r,level)
 for(let i=0;i<6;i++){
  const c=i%3===0?shade(col,.86):i%3===1?shade(col,1.1):col
  s.tri(q(x,y,level+.004),pt(i),pt(i+1),c)
 }
 if(inner)jewel(s,q,x,y,r*.42,inner,null,level+.007)
}

// Flat cloudy green, washed bronze, a muted leaf edge. The broad dark
// timber remains unpainted around each little motif.
function panel(s,q,key,light){
 const [jade,deep,tea,ivory,gold]=pigments[key]
 const mark=(a,w=.021,c=gold,h=.011)=>line(s,q,a,w,c,h)
 for(const side of [-1,1]){
  const pane=(u,v,h)=>q(side*u,v,h)
  const band=(u,v,U,V,c,d)=>s.quad(pane(u,v,d),pane(U,v,d),pane(U,V,d),pane(u,V,d),c)
  band(.051,.12,.406,.146,tea,.008)
  band(.116,.857,.401,.889,deep,.007)
  band(.169,.864,.352,.887,gold,.011)
  line(s,pane,[[.347,.239],[.381,.239],[.381,.352],[.420,.352],[.420,.709],[.381,.709],[.381,.782]],.015,tea)
 }
 if(key==='water'){
  // Alternating wave crests and a sheltered moon.
  for(const j of [-1,1]){
   const Q=(x,y,h)=>q(x*j,y,h)
   const curve=[[.015,.689],[.092,.627],[.127,.474],[.182,.361],[.251,.335],[.304,.409],[.304,.531],[.269,.565],[.247,.544],[.257,.481]]
   line(s,Q,curve,.055,deep,.009)
   line(s,Q,curve,.027,jade,.012)
   line(s,Q,curve.slice(1,7).map(([u,v])=>[u-.012,v-.053]),.011,ivory,.016)
   leaf(s,Q,.133,.728,.337,.619,.054,tea,gold)
   if(!light)jewel(s,Q,.338,.269,.032,ivory)
  }
  jewel(s,q,0,.406,.126,ivory,gold)
 }else if(key==='lotus'){
  for(const j of [-1,1]){
   const Q=(x,y,h)=>q(j*x,y,h)
   leaf(s,Q,.018,.685,.312,.645,.091,jade,j<0?tea:gold,.009)
   leaf(s,Q,.022,.657,.216,.347,.103,tea,ivory,.014)
   leaf(s,Q,.01,.667,.10,.273,.119,jade,gold,.018)
   line(s,Q,[[.066,.757],[.204,.773],[.302,.723],[.339,.61],[.337,.471]],.012,ivory,.016)
  }
  leaf(s,q,0,.686,0,.204,.11,ivory,gold,.022)
  jewel(s,q,0,.688,.058,gold,null,.025)
 }else if(key==='plume'){
  // One tilted feather and the two moving ripples behind its shaft.
  mark([[-.318,.712],[-.139,.607],[.028,.513],[.191,.402],[.317,.222]],.021,ivory,.016)
  for(let i=0;i<4;i++){
   const x=-.251+.105*i,y=.678-.069*i
   leaf(s,q,x,y-.021,x+.055,y-.239+i*.012,.044,i%2?tea:jade,gold)
   leaf(s,q,x+.043,y,x+.184,y+.035,.045,i%2?jade:tea,null)
  }
  leaf(s,q,.157,.406,.34,.171,.066,ivory,tea)
  mark([[-.298,.329],[-.275,.253],[-.198,.226],[-.116,.275]],.019,tea)
  mark([[.151,.729],[.227,.742],[.294,.693],[.312,.603]],.017,jade)
 }else{
  const A=[[-.354,.718],[-.214,.471],[-.157,.536],[-.029,.269],[.048,.397],[.099,.367],[.268,.683]]
  const B=[[-.321,.724],[-.13,.652],[-.075,.559],[.028,.606],[.211,.428],[.349,.678]]
  const fill=(pts,c,d)=>{for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[X,Y]=pts[i]
   s.quad(q(x,y,d),q(X,Y,d),q(X,.746,d),q(x,.746,d),c)
  }}
  fill(A,deep,.007);fill(B,jade,.012)
  mark(A,.015,tea,.011);mark(B,.012,ivory,.016)
  jewel(s,q,.137,.268,.05,gold)
  if(!light)mark([[-.16,.788],[.147,.788]],.013,tea,.01)
 }
}
export function paint(m,x,y,z,r,n,a,sectors,light=false){
 const s=(m.within?.(light?45:68)??m).solid
 const key=subject(x)
 const point=(i,radius,h)=>lathePt(x,y+h,z,radius,a+i*TAU/n)
 for(let i=0;i<sectors;i++){
  const L=point(i,r*.61,-.119),R=point(i+1,r*.61,-.119)
  const U=point(i,r*.439,-.095),V=point(i+1,r*.439,-.095)
  const q=(u,v,d=0)=>{
   const source=lerpPt(L,R,.50+u)
   const target=lerpPt(U,V,.50+u)
   const p=lerpPt(source,target,v)
   p[1]-=d
   return p
  }
  panel(s,q,key,light)
  if(!light){
   const [jade,deep,tea,ivory,gold]=pigments[key]
   const J=point(i,r*.268,-.071),K=point(i+1,r*.268,-.071)
   const stone=(u,d=.008)=>{
    const p=lerpPt(lerpPt(U,V,.5+u),lerpPt(J,K,.5+u),.59)
    p[1]-=d
    return p
   }
   for(const sign of [-1,1]){
    const A=stone(sign*.09),B=stone(sign*.372)
    s.quad(A,B,stone(sign*.372,.019),stone(sign*.09,.019),deep)
    const L=(u,v,d)=>{
     const p=lerpPt(lerpPt(U,V,.5+u*sign),lerpPt(J,K,.5+u*sign),v);p[1]-=d;return p
    }
    const pts=[[.11,.724],[.132,.646],[.227,.646],[.269,.558],[.317,.566],[.345,.665]]
    line(s,L,pts,.014,tea)
    jewel(s,L,.104,.73,.057,jade,gold)
   }
  }
 }
}

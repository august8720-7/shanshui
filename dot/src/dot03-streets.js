import {parapet,arcade,gateCourt} from './dot03-roofline.js'
// 湖与城 | style and reversible visual bas-relief for ordinary city footprints.
// Architectural interpretations, not a claim that a shop or cornice exists
// at a particular address. Never modify the footprint, collision or terrain.
import {rng,cos,sin,atan2,hypot,clamp,min,max,shade,pointIn} from './math.js'
const coats=[0xd0c7b4,0xc8c9ba,0xb2b8b1,0xc2b5a0,0xd9d3c2,0xb8bdb2,0xa6b5b2,0x9dadac,0xb3b7a8]
const render=(r,list)=>list[Math.floor(r(0,list.length))]
function signedArea(f){
 let s=0
 for(let j=0;j<f.length;j+=2)s+=f[j]*f[(j+3)%f.length]-f[j+1]*f[(j+2)%f.length]
 return s*.5
}
function anchor(house,slots){
 const f=house.f
 let facing=-1,span=-1
 for(let j=0;j<f.length;j+=2){
  const dx=f[(j+2)%f.length]-f[j],dz=f[(j+3)%f.length]-f[j+1],d=hypot(dx,dz)
  if(d>span){span=d;facing=j}
 }
 // Never attach a deep portal to a tiny wall.
 return {facing,span,sign:signedArea(f)>=0?1:-1,slots}
}
export function streetStyle(house,small=false){
 const {x,z,h,role}=house
 const seed=(Math.round(x*100)*17479+Math.round(z*100)*92683+role*509)|0
 const r=rng(seed^0x547fec)
 const hall=role===2,east=x>1175&&z<640&&z>-1720
 const hit=anchor(house,hall?5:3)
 const long=role===3&&east&&h>8&&h<31&&hit.span>48&&!house.arcade
 const family=long?6:small?hall?8:7:h>30?render(r,[2,2,5,1,4]):role===3&&east?render(r,[3,0,4,3,1,0]):render(r,[0,0,1,2,3,4,5,5])
 const pitch=small?3.64:[3.88,3.58,4.03,3.97,3.71,3.68,3.99][family]*r(.93,1.08)
 const bay=small?r(3.03,4.08):[3.53,4.04,3.25,4.1,4.41,3.68,4.23][family]*r(.85,1.24)
 const coat=long?shade(render(r,[0x9baba6,0xa3afa7,0xa49d90]),r(.88,1.019)):shade(render(r,coats),r(.93,1.043))
 const tone=small?hall?0x7a3526:render(r,[0x774633,0x633926,0x75412b,0x49342a]):coat
 return {...hit,family,tone,bay,pitch,seed,variant:Math.floor(r(0,17)),east}
}
function facade(A,B,style){
 const dx=B[0]-A[0],dz=B[2]-A[2],span=hypot(dx,dz)
 const u=dx/span,v=dz/span
 const s=style.sign,a=atan2(v,u)
 const p=(t,h,o=0)=>[A[0]+u*t+s*v*o,h,A[2]+v*t-s*u*o]
 return {p,a,span}
}
// Keep the footprint UV buffer compatible with Park01's model pipeline.
// Encode a family once per uninterrupted face, not via random per-pixel
// noise. UV spans remain monotonic and small enough for WebGL highp.
export function frontPanels(mesh,start,end,tr,tl,style,side,top,base){
 const span=hypot(end[0]-start[0],end[2]-start[2])
 const u=clamp(Math.round(span/style.bay),1,126)
 const v=clamp(Math.round((top-base)/style.pitch),1,61)
 const s=(style.family+1)*128,t=(style.variant+1)*64
 const mixUp=side===style.facing?1.032:.982
 mesh.quad(start,end,tr,tl,shade(style.tone,.76*mixUp),u,v,null,s,t,shade(style.tone,mixUp))
}
function desk(m,shape,start,w,d,h,k,i,c){
 const {x,z,a}=shape
 const u=cos(a),v=sin(a)
 const xx=x+k*u-i*v,zz=z+k*v+i*u
 m.solid.box(xx,start+h*.5,zz,w,h,d,c,a,2.4,shade(c,1.17))
}
// Roof silhouette and recesses on non-landmark structures. The broad
// footprint stays the original; the roof objects never reach a path.
export function roofProfile(m,house,shape,style,top,onTour){
 if(style.family===6){
  const {f}=house,i=style.facing
  const w=facade([f[i],top,f[i+1]],[f[(i+2)%f.length],top,f[(i+3)%f.length]],style)
  return parapet(m,house,style,w,top)
 }
 if(!shape||shape.d<6.1||shape.w<7.5)return 0
 const {x,z,a,w,d}=shape
 const high=house.h>29,r=rng(style.seed+0x7bf2),u=cos(a),v=sin(a)
 const sh=style.family,occupied=high?1.9:0
 if(!high&&(house.h<10||!onTour&&!(style.east&&house.h>12)))return 0
 if(!pointIn(house.f,x,z))return 0
 const p=(t,o)=>[x+t*u-o*v,z+t*v+o*u]
 const safe=(t,o)=>pointIn(house.f,...p(t,o))
 const shapeWidth=high?w*.42:w*.84,shapeDepth=high?d*.38:d*.77
 const width=min(shapeWidth,r(3.1,high?10.18:8.92)),depth=min(shapeDepth,r(2.1,4.61))
 const k=high?0:clamp(r(-.2,.18)*w,-(w-width)*.43,(w-width)*.43)
 const i=high?0:r(-.08,.08)*d
 for(const t of [-1,1])for(const o of [-1,1])if(!safe(k+t*width*.54,i+o*depth*.54))return 0
 const c=shade(style.tone,.62),height=high?r(.52,1.72):r(.7,1.58)
 desk(m,shape,top+occupied-.07,width,depth,height+.07,k,i,c)
 desk(m,shape,top+occupied+height-.018,width+.29,depth+.29,.149,k,i,shade(c,1.22))
 // A low service screen, setback pair or stepped lantern over the core.
 if(sh===2||sh===4||style.variant%3===0){
  desk(m,shape,top+occupied+height+.12,width*.73,depth*.69,r(.29,.89),k-.08*width,i,shade(c,.81))
 }else if(high&&style.variant%2===0){
  const [xx,zz]=p(k+width*.12,i)
  m.solid.post(xx,top+occupied+height,zz,.122,r(1.27,3.48),0x777975,.073,5)
 }
 return 1
}
// Additional depth for cornices and ground-level arcades. Never generate
// an unwalkable staircase or create a new doorway in the navigation model.
export function modernTrim(m,A,B,base,top,st,j){
 const {p,span,a}=facade(A,B,st)
 const h=top-base
 if(h<4.76||span<4.41||span>166)return 0
 if(st.family===6&&span>23){arcade(m,st,{p,span,a},base,top);return 1}
 const stone=shade(st.tone,.82),ink=0x46565a
 const ledge=(d,y,length,thickness,outset,depth,col)=>m.solid.box(...p(d,y,outset),length,thickness,depth,col,a)
 const n=Math.max(1,Math.round(span/st.bay)),l=span/n
 const rows=max(1,Math.round(h/st.pitch)),step=h/rows
 const storefront=st.east||j===st.facing
 if(st.family===1||st.family===3||st.family===4){
  ledge(span*.5,top-.116,span,.143,.079,.36,stone)
  ledge(span*.5,top+.074,span,.161,.055,.254,st.tone)
 }else ledge(span*.5,top-.089,span,.25,.073,.203,ink)
 if(storefront&&rows>1){
  const y=base+step-.15
  ledge(span*.5,y-.16,span,.067,.326,.85,ink)
  ledge(span*.5,y-.035,span,.146,.352,.846,stone)
  if(n<=26)for(let i=0;i<=n;i++){
   const c=i%4?stone:shade(st.tone,1.073)
   ledge(i*l,base+.45*step,.132,.89*step,.084,.25,c)
   if(st.family===3&&i<n&&i%4===0){
    ledge((i+.5)*l,y-.31,l*.89,.17,.27,.731,0x384a4b)
    ledge((i+.5)*l,y-.42,l*.83,.055,.501,.28,0xb69c74)
   }
  }
 }
 if(rows>2&&(st.family===0||st.family===4)){
  const count=min(10,Math.floor(n/2))
  for(let i=1;i<count;i++)ledge(i/count*span,base+(step+h)*.5,.32,h-step,.089,.255,shade(st.tone,.97))
 }
 return 1
}
// Whitewashed walls, dark tiled coping, warm lattice panels, stone plinth
// and a single framed closed door. Stays against existing facades only.
export function courtyardTrim(m,w,A,B,base,t,top,st,j){
 const {p,span,a}=facade(A,B,st)
 if(span<3.63||t-base<1.18||span>125)return 0
 if(st.seed===-1240484363&&j===0)gateCourt(m,st,{p,span,a},base,t,top)
 const hall=st.family===8,c=st.tone
 const n=min(22,Math.ceil(span/4.5)),step=span/n
 const band=(batch,s,y,l,h,o,d,col)=>batch.box(...p(s,y,o),l,h,d,col,a)
 const timber=m.mat('beam'),pane=m.mat('window'),stone=m.mat('stone')
 const face=(batch,s,y,l,h,o,col,scale=1,rows=1,tag=0)=>{
  const x=s-l*.5,b=s+l*.5
  batch.quad(p(x,y,o),p(b,y,o),p(b,y+h,o),p(x,y+h,o),col,scale,rows,null,tag)
 }
 const eave=hall?0x543224:0x624530,lintel=shade(c,1.19)
 band(timber,span*.5,t+.01,span+.071,.126,.073,.142,eave)
 band(timber,span*.5,top-.38,span+.08,.092,.077,.154,shade(eave,.75))
 const garden=j===st.facing||span>7.9
 for(let i=0;i<n;i++){
  const q=(i+.5)*step
  const k=p(q,0)
  const ground=max(base+.23,w.ground(k[0],k[2])+.043)
  const clear=t-ground
  if(clear<.85)continue
  const door=j===st.facing&&i===Math.floor(n/2)&&step>2.1&&clear>1.92
  const pale=hall?0x9b6c4d:0xaba796
  const minY=ground-.012
  face(stone,q,minY-.112,step,.47,.025,pale,step/2.2,.219)
  if(door){
   const lift=min(2.77,clear-.083),width=min(2.31,step*.727)
   face(timber,q,minY,width,lift,.041,shade(c,.64),2,1.3)
   face(pane,q,minY+lift*.34,width*.884,lift*.58,.067,c,2,1,128)
   for(const side of [-1,1]){
    band(timber,q+side*width*.49,minY+lift*.5,.137,lift+.07,.07,.142,c)
    const b=p(q+side*.11,minY+lift*.424,.102)
    m.solid.orb(...b,.039,.052,.038,0xb59852,6,3)
   }
   band(timber,q,minY+lift+.045,width+.33,.172,.092,.214,lintel)
   band(m.solid,q,minY+lift+.176,width+.612,.112,.112,.473,0x464642)
  }else if(garden&&clear>1.79&&step>2.4){
   const width=min(step*.66,2.76)
   const low=minY+min(1.074,clear*.36),height=min(1.59,clear-(low-minY)-.18)
   face(pane,q,low,width,height,.034,shade(c,.96),2,1,(i+st.variant)%4===0?256:128)
   band(timber,q,low,width+.176,.114,.047,.184,c)
   band(timber,q,low+height,width+.135,.077,.042,.121,lintel)
   for(const s of [-1,1])band(timber,q+width*.5*s,low+.5*height,.082,height+.162,.041,.095,c)
  }else if(garden&&step>2.1&&(st.variant+i)%3!==0){
   const width=min(step*.69,2.63)
   face(pane,q,minY+.481,width,min(.51,clear-.543),.037,c,3,1,256)
  }
  if(i%2===0&&step>2&&span<47){
   const tip=p(i*step+.16,top-.338,.149)
   timber.tube(tip,p(i*step+.16,top-.038,.483),.086,.062,shade(c,1.03),5,true)
  }
 }
 return 1
}


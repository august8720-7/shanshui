// Low eastern roofline, and one row of tilework facing the south gate.
// These are stage-dressed interpretations, not a survey or a new landmark.
// They run on the existing metre-space frontage. No external floor is added.
import {rng,cos,sin,shade,pointIn} from './math.js'

// Run a physical setback on the inside of the long footprint. Test not just
// the four corners but all four edge midpoints and the centre as well. The
// result is safe on the concave outlines in this particular scene build.
export function parapet(m,house,style,wall,top,validate=null){
 if(style.family!==6)return 0
 const {p,a,span}=wall
 const r=rng(style.seed+98415)
 const central=style.seed===111692505
 const count=central?6:Math.max(2,Math.floor(span/20))
 let placed=0
 const run=span/count
 const stone=shade(style.tone,.85),slate=0x59605d
 const houseClear=(x,z,l,d)=>{
  for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
   const q=p(x+(i-2)*l*.25,0,-z+(j-2)*d*.25)
   if(!pointIn(house.f,q[0],q[2]))return false
  }
  return true
 }
 for(let bay=0;bay<count;bay++){
  const type=central?[1,2,0,3,1,0][bay]:(r(0,4)|0)
  const width=run*r(type===0?.42:.59,.92)
  const t=run*(bay+.5),depth=type===1?6.8:type===2?3.8:4.9
  const set=r(.98,3.87)+depth*.5
  const h=type===3?2.46:type===0?.69:type===1?1.47:1.11
  if(!houseClear(t,set,width+1,depth+.83))continue
  validate?.(t,set,width+1,depth+.83)
  placed++
  const blocks=m.solid
  function shelf(u,offset,foot,l,d,H,col){
   const c=p(t+u,top+foot+H*.5,-set+offset)
   blocks.box(...c,l,H,d,col,a,3.2,shade(col,1.15))
  }
  shelf(0,0,-.068,width,depth,.224,slate)
  if(type===2){
   // A staggered, low planter, not another storey.
   shelf(0,0,.103,width-.11,depth-.18,.46,stone)
   const n=Math.max(4,width*.49|0)
   for(let j=0;j<n;j++){
    const d=width/n,W=r(.43,.77)*d
    const C=p(t-width*.45+(j+.12)*.91*d,top+r(.53,.79),-set+r(-.54,.54))
    blocks.orb(...C,W,r(.31,.96),r(.6,1.03),shade(0x526040,r(.71,1.16)),7,4)
   }
   continue
  }
  const screen=type===0?0x70756e:type===3?0x6d7875:0x89938b
  shelf(0,0,.137,width-.211,depth-.22,h,screen)
  shelf(0,0,.137+h,width+.181,depth+.183,.17,shade(stone,1.09))
  if(type!==0){
   const n=Math.ceil(width/3.27)
   for(let i=0;i<=n;i++){
    shelf((i/n-.5)*(width-.27),depth*.5-.083,.11,.217,.23,h+.121,stone)
   }
   for(const j of [.16,.78])shelf(0,depth*.5-.05,.15+h*j,width-.11,.167,.107,slate)
   if(type===3){
    shelf(width*.113,-depth*.101,.276+h,width*.57,depth*.469,.56,stone)
    shelf(width*.113,-depth*.101,.81+h,width*.584,depth*.482,.121,slate)
   }
  }
 }
 return placed
}

// Vary bays by groups, not independent white window bars. Balconies are
// above pedestrian head height and remain within the pre-existing frontage.
export function arcade(m,st,{p,span,a},base,top){
 const count=Math.max(2,Math.round(span/st.bay)),step=span/count
 const rows=Math.max(2,Math.round((top-base)/st.pitch)),lift=(top-base)/rows
 const stone=shade(st.tone,.87),warm=0x8a7560,slate=0x505d5c
 const shelf=(s,y,l,h,out,d,c)=>m.solid.box(...p(s,y,out),l,h,d,c,a)
 shelf(span*.5,top-.116,span,.274,.12,.412,stone)
 shelf(span*.5,base+lift-.163,span,.29,.31,.703,slate)
 for(let i=0;i<count;){
  const phase=i%12
  const type=phase<3?0:phase<5?1:phase<9?2:3
  const bays=Math.min(count-i,[3,2,4,3][type]),length=bays*step
  const s=i*step+length*.5
  const bottom=base+lift+.015,up=top-.11,H=up-bottom
  if(type===0||type===2){
   const t=type===2?slate:stone
   const thick=type===2?.611:.412
   shelf(s,top-.367,length-.08,.278,.254,thick,t)
   for(const d of [-1,1])shelf(s+d*(length-.273)*.5,bottom+H*.5,.44,H,.174,.479,t)
   for(let j=0;j<bays;j++){
    const k=s-length*.5+step*(j+.5)
    shelf(k-.36*step,bottom+H*.5,.093,H,.128,.274,warm)
   }
   if(type===2)for(let j=1;j<rows-1;j++){
    const level=bottom+lift*j
    shelf(s,level-.086,length,.184,.187,.479,t)
    shelf(s,level+.362,length,.075,.181,.474,stone)
   }
  }else if(type===1){
   shelf(s,up-.061,length-.23,.141,.264,.712,stone)
   for(let k=-1;k<=1;k++)shelf(s+length*.33*k,bottom+H*.5,.263,H,.155,.38,stone)
  }else {
   shelf(s,top-.859,length,.167,.261,.58,warm)
   if(lift>2.45)shelf(s,base+lift-.27,length,.084,.402,.89,warm)
  }
  i+=bays
 }
}

// Door-bay drip edges and a shallow covered lattice on the entrance-facing
// side of the existing courtyard. Keep the viewer's horizon free of signs.
export function gateCourt(m,st,{p,span,a},base,upper,top){
 const H=upper-base
 if(H<2.35||span<18)return false
 const wood=m.mat('beam'),tile=m.mat('tile')
 const deep=shade(st.tone,1.04),rail=shade(st.tone,1.29)
 const beam=(s,y,l,h,out,d,c)=>wood.box(...p(s,y,out),l,h,d,c,a)
 const groups=Math.ceil(span/6.2),w=span/groups
 const cap=(s,L,y,d)=>{
  const A=p(s-L/2,y+.126,.077),B=p(s+L/2,y+.126,.077)
  const C=p(s+L/2,y-.143,d),D=p(s-L/2,y-.143,d)
  tile.quad(A,B,C,D,0x525e61,L*.75,d)
  beam(s,y-.15,L,.137,d-.037,.137,deep)
  const n=Math.ceil(L/.17)
  for(let i=0;i<=n;i++){
   const k=s-L*.5+i*L/n
   tile.tube(p(k,y+.137,.08),p(k,y-.122,d+.047),.047,.056,0x596567,5,true)
  }
 }
 for(let j=0;j<groups;j++){
  const s=w*(j+.5)
  const portal=j===Math.floor(groups/2)
  if(portal||j%3===0)cap(s,w*(portal?.91:.73),upper-.175,portal?.88:.63)
  for(const d of [-1,1]){
   const x=s+(w*.5-.13)*d
   beam(x,upper+(top-upper)*.5,.092,top-upper,.075,.12,deep)
   wood.tube(p(x,upper-.41,.12),p(x,upper+.012,.3),.062,.05,rail,5)
  }
  if(j%3===2){
   beam(s,upper+.322,w-.656,.085,.177,.147,rail)
   const n=Math.floor(w/.391)
   for(let k=0;k<=n;k++){
    beam(s+(k/n-.5)*(w-.684),upper+.194,.048,.369,.177,.051,deep)
   }
  }
 }
 beam(span*.5,upper+.05,span-.21,.127,.124,.27,rail)
 const u=cos(a),v=sin(a)
 for(const d of [-1,1]){
  const P=p(span*.5+d*(span*.5-.48),0,.062)
  const site=[P[0]-d*u*.32,P[2]-d*v*.32]
  m.solid.post(site[0],base,site[1],.086,H-.17,0x656b6b,.085,7)
 }
 return true
}

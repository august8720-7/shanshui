import {shoeAO,gathering,updateWalker} from './dot03-people.js'
import * as T from 'three'
import {traveller} from './dot03-person.js'
import {garment} from './dot03-tailor.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Model,place} from './mesh.js'
import {rng,shade,clamp,sin,cos,mix,smooth,max,min,hypot,TAU,PI} from './math.js'

const looks=[
 [0xeae7dc,0x385165,0x233139,0xaf7250,0x243538],
 [0xae5742,0xe8ddd0,0x24202b,0xa54f2d,0xe5d0a8],
 [0x395c69,0xb2a58d,0x1d2023,0x404b3c,0x30413e],
 [0xc69855,0x4f6777,0x382820,0xc9b698,0xe3ceaa],
 [0x6a8e9d,0x302c30,0x272027,0x33404a,0xf1e5cc],
 [0xead4cf,0x8c6854,0x221821,0x936541,0x978568],
 [0xc7cbbd,0x37464a,0x251915,0x474f4a,0x4d665d]
]
function loft(b,rings,c,n=12){
 let index=b.pos.length/3
 for(let i=0;i<rings.length;i++){
  const [y,rx,rz,ox=0,oz=0]=rings[i]
  const prev=rings[Math.max(0,i-1)],next=rings[Math.min(rings.length-1,i+1)]
  for(let j=0;j<=n;j++){
   const a=j*TAU/n,x=sin(a),z=cos(a)
   const rise=(prev[1]-next[1])/(next[0]-prev[0]+.0001)
   const u=b.vertex([ox+x*rx,y,oz+z*rz],[x,rise,z],c,j/n,i/rings.length)
   if(i&&j)b.ind.push(u-n-2,u-n-1,u,u-n-2,u,u-1)
  }
 }
}
function part(mats,name,build){
 const m=new Model();build(m.solid)
 return m.build(mats,name)
}
export const strideLength=run=>1.36+1.04*run
// A stance advances backwards by one body displacement. Solve hip and knee angles
// from the target ankle using two anatomical segments, then stabilise the sole.
export function groundSlope(w,x,z,yaw){
 const dx=.39*sin(yaw),dz=-.39*cos(yaw)
 return clamp((w.floor(x+dx,z+dz)-w.floor(x-dx,z-dz))/.78,-.28,.28)
}
export function motion(phase,strength=1,run=0,side=1,grade=0){
 const f=phase/TAU+(side<0?.5:0),t=f-Math.floor(f),contact=.54-run*.21
 const swing=clamp((t-contact)/(1-contact)),lift=sin(swing*PI)
 const stride=strideLength(run)
 const front=stride*(t<contact?contact*.5-t:contact*(smooth(0,1,swing)-.5)+.051*sin(swing*TAU))
 // During running the centre of mass is lowest over the supporting foot.
 // During walking it rises as the leg passes vertical. Both feet share one hip.
 const step=phase/TAU-Math.floor(2*phase/TAU)*.5
 const walking=.803+.043*(1.-cos(phase*2))
 const running=step<.33?.741+.037*(step/.165-1)**2:.778+.079*sin(PI*(step-.33)/.17)**1.61
 const overlap=min(contact*.5,step+.5-contact*.5)*(1.-smooth(contact,contact+.073,step+.5))
 const entering=contact*.5*smooth(.415,.5,step)
 const support=min(contact*.5,max(overlap,entering,Math.abs(step-contact*.5)))*stride
 const release=step>contact?.118*smooth(.028,.16,.5-contact)*sin(PI*(step-contact)/(.5-contact))**2:0
 const reach=.061+Math.sqrt(.831**2-support**2)-Math.abs(grade*support)+release
 const hip=mix(.895,min(reach,mix(walking,running,run)),strength)
 const rise=smooth(contact*.65,contact*1.02,t)*(1.-smooth(contact,.74,t))
 const tilt=strength*(.094*(1.-smooth(0,.095,t)+smooth(.893,1,t))-.331*rise-.168*run*lift)
 const toe=max(0,-sin(tilt))*.17+max(0,sin(tilt))*.07
 const y=.061+strength*((.128+.207*run)*lift*lift+grade*front)+toe
 const x=front*strength
 const a=.421,b=.411,r=clamp(hypot(x,hip-y),.015,a+b-.00002)
 const knee=-Math.acos(clamp((r*r-a*a-b*b)/(2*a*b),-1,1))
 const carry=Math.atan2(x,hip-y)+Math.acos(clamp((r*r+a*a-b*b)/(2*r*a),-1,1))
 return {hip,knee,thigh:carry,ankle:tilt+Math.atan(grade)-carry-knee}
}
// Joint origins follow the hip, knee, ankle, shoulder and elbow. The same rig can walk, sit or row.
export function visitor(mats,index=0,options={}){
 if(options.player&&!options.classic)return traveller(mats,motion)
 const root=new T.Group(),legs=[],arms=[]
 root.name=options.player?'游客 · 角色':'游客'
 const [shirt,pants,hair,bag,hat]=options.pilot?[0xcb8150,0x344950,0x242b26,0x47615d,0xeee7ce]:looks[index%looks.length]
 const skin=[0xe7ae85,0xf2be9a,0xd59b74,0xe9b492][index%4],shoes=index%3?0xedece4:0x433832
 const woman=index%2===1,pack=options.player||!options.rower&&!options.seat&&index%3!==1
 const torso=part(mats,'衣装',s=>{
  loft(s,[[.796,.142,.115],[.929,.182,.117],[1.08,.16,.105],[1.24,.185,.129,0,-.007],[1.367,.202,.12],[1.429,.157,.087],[1.455,.08,.074]],shirt)
  s.post(0,1.403,0,.062,.154,skin,.065,9)
  s.post(0,1.417,0,.103,.053,shade(shirt,.75),.081,10)
  if(options.pilot){
   s.tube([0,1.41,-.094],[0,.955,-.118],.008,.009,0x63503c,5)
   for(const side of [-1,1])s.tube([side*.053,1.014,-.115],[side*.149,1.097,-.081],.011,.011,0x815f42,5)
  }
  s.orb(0,.866,.005,.161,.123,.118,pants,10,6)
  s.orb(0,1.591,-.014,.092,.125,.098,skin,13,9)
  s.orb(0,1.55,-.043,.074,.08,.069,skin,12,6)
  s.orb(0,1.576,-.111,.016,.022,.014,skin,7,4)
  s.orb(0,1.539,-.11,.023,.005,.004,0x9d584d,7,3)
  for(let side of [-1,1]){
   s.orb(.089*side,1.572,-.003,.013,.026,.013,skin,6,5)
   s.orb(.038*side,1.594,-.104,.009,.0055,.005,0x312424,7,4)
   s.orb(.039*side,1.61,-.101,.019,.004,.006,hair,8,4)
  }
  s.orb(0,1.657,.001,.103,.087,.112,hair,12,6)
  s.orb(0,1.593,.033,.098,.128,.084,hair,12,6)
  if(woman){
   s.orb(0,1.486,.078,.099,.176,.077,hair,10,7)
   s.orb(.073,1.42,.079,.044,.155,.052,hair,8,5)
  }
  if(options.rower){
   s.post(0,1.695,.0,.243,.142,0xb38544,.023,18,true,true)
   s.post(0,1.684,0,.247,.022,0xcdad63,.241,18)
  }else if(woman||options.player){
   s.post(0,1.662,-.01,.182,.027,hat,.184,16,true,true)
   s.post(0,1.686,-.009,.116,.088,hat,.102,14,true,true)
   s.post(0,1.684,-.009,.119,.027,shade(bag,.76),.118,14)
   s.orb(0,1.771,-.008,.104,.019,.103,hat,12,4)
   if(options.pilot){
    // Rolled brim binding, canvas crown and twin eyelets.
    s.post(0,1.661,-.01,.184,.008,0x946d46,.185,24,true,true)
    s.post(0,1.699,-.009,.119,.009,0xc89549,.118,20)
    for(let side of [-1,1])s.orb(side*.108,1.735,-.014,.006,.008,.009,0x846442,8,5)
   }
  }else if(index%4===2){
   s.orb(0,1.678,0,.11,.084,.119,hat)
   s.orb(0,1.654,-.095,.109,.014,.112,hat,12,4)
  }
  if(pack){
   s.orb(0,1.191,.147,.156,.231,.1,bag,12,8)
   s.box(0,1.159,.161,.261,.275,.137,bag)
   s.orb(0,1.12,.225,.132,.105,.052,shade(bag,.86),10,6)
   s.box(0,1.116,.275,.082,.038,.012,0xd6b87e)
   if(options.pilot){
    s.box(0,1.311,.233,.241,.085,.026,0x628076)
    for(let side of [-1,1]){
     const x=side*.081
     s.box(x,1.266,.257,.029,.036,.009,0xc1a872)
     s.box(x,1.266,.263,.017,.02,.008,0x715444)
     s.tube([x,1.349,.256],[x,1.265,.26],.008,.009,0x7d5539,7)
    }
    s.post(.153,1.04,.144,.041,.17,0x8a9f9e,.042,10,true,true)
    s.post(.153,1.206,.144,.033,.025,0xc1934a,.033,9,true,true)
   }
   for(let side of [-1,1]){
    const x=.127*side
    s.tube([x,1.44,-.046],[x,1.427,.12],.026,.032,shade(bag,.78),6)
    s.tube([x,1.44,-.048],[x,1.183,-.108],.026,.022,shade(bag,.78),6)
    s.tube([x,1.183,-.108],[x+.028*side,1.043,.114],.023,.028,shade(bag,.78),6)
    s.box(.081*side,1.25,.24,.016,.107,.024,0x785334)
   }
  }
 })
 root.add(torso)
 for(const side of [-1,1]){
  const leg=part(mats,'裤腿',s=>{
   loft(s,[[-.462,.066,.065],[-.398,.069,.072],[-.194,.082,.087],[-.063,.093,.097],[.074,.081,.081]],pants,9)
   s.orb(0,-.415,0,.066,.089,.067,pants,8,5)
  })
  const shin=part(mats,'小腿',s=>{
   loft(s,[[-.388,.053,.061],[-.2,.067,.071,0,.009],[-.089,.072,.066],[0,.066,.063]],pants,9)
  })
  const shoe=part(mats,'鞋',s=>{
   s.orb(0,0,-.037,.063,.061,.129,shoes,10,6)
   s.orb(0,-.04,-.049,.066,.019,.134,0xecebe2,9,4)
   s.orb(0,.031,-.014,.054,.07,.073,shoes,8,5)
   if(options.pilot){
    for(let i=0;i<3;i++){
     const y=.053-i*.007,z=-.081-.016*i
     s.tube([-.032,y,z],[.032,y,z-.008],.005,.004,0xe6ddbd,5)
    }
   }
  })
  shin.add(place(shoe,0,-.411,0))
  leg.add(place(shin,0,-.421,0));root.add(place(leg,side*.091,.892,0))
  legs.push({leg,shin,shoe,side})
  const upper=part(mats,'衣袖',s=>{
   s.orb(0,-.026,0,.073,.087,.077,shirt,9,6)
   s.tube([0,0,0],[0,-.215,0],.074,.062,shirt,9,true)
   s.tube([0,-.16,0],[0,-.312,0],.05,.043,skin,8,true)
   s.orb(0,-.31,0,.044,.05,.044,skin,7,5)
  })
  const forearm=part(mats,'手',s=>{
   s.tube([0,0,0],[0,-.24,0],.047,.031,skin,8)
   s.orb(0,-.28,-.009,.035,.069,.046,skin,9,6)
   s.orb(-side*.019,-.264,-.042,.017,.037,.028,skin,7,4)
  })
  upper.add(place(forearm,0,-.31,0));root.add(place(upper,.195*side,1.361,0))
  upper.rotation.z=side*.1
  arms.push({upper,forearm,side})
 }
 // Keep a lightweight tag on the base mesh. The wardrobe builds optional
 // sleeves and scarves once on first use, shared by all copies in the fleet.
 const mark=(node,part)=>{node.children[0].geometry.userData.outfit={part,index:index%looks.length,seat:!!options.seat,rower:!!options.rower}}
 mark(torso,'torso')
 for(const {upper,forearm} of arms){mark(upper,'upper');mark(forearm,'lower')}
 const scale=options.scale||1
 root.scale.setScalar(scale)
 function pose(phase,strength=0,running=0,slope=0){
  const seated=options.seat
  const q=options.rower?sin(phase):cos(phase+(running*.32-.17))
  let bounce=0
  for(const {leg,shin,shoe,side} of legs){
   const curve=motion(phase,strength,running,side,slope)
   bounce=seated||options.rower?0:curve.hip-.895
   leg.position.y=.895+bounce
   leg.rotation.x=seated?1.44:curve.thigh
   shin.rotation.x=seated?-1.48:curve.knee
   shoe.rotation.x=seated?.04:curve.ankle
   if(options.rower){leg.rotation.z=side*.13;leg.rotation.x=side*.114+.12;shin.rotation.x=-.14;shoe.rotation.x=0}
  }
  torso.rotation.y=.082*q*strength;torso.position.y=bounce;torso.rotation.x=-(.021+.083*running)*strength
  if(options.rower){torso.rotation.x=-.061+.05*q}
  for(const {upper,forearm,side} of arms){
   upper.position.y=1.362+bounce
   upper.rotation.x=seated?.44:-side*q*strength*(.367+.17*running)-.06
   forearm.rotation.x=seated?.96:.19+strength*(.16+.43*running)
   if(options.rower){
    upper.rotation.x=.61+.26*q+.1*side
    forearm.rotation.x=.64-.16*q
   }
  }
 }
 pose(0)
 return {root,pose,legs,arms,torso}
}
export class Walkers{
 constructor(w,mats){
  this.w=w;this.root=new T.Group();this.root.name='步行游客'
  this.pool=[];this.routes=[]
  this.shadow=shoeAO();this.root.add(this.shadow)
  for(let i=0;i<21;i++){
   const h=visitor(mats,i%7,{scale:1-(i%4)*.038})
   this.pool.push(h);this.root.add(h.root);h.root.visible=false
  }
  const rng1=rng(11235)
  const group=(path,num,offset,period,range)=>{
   if(!path?.length)return
   let n=path[0].total
   for(let i=0;i<num;i++){
    const sign=rng1()<.5?-1:1,home=n*(i+.2+rng1(0,.55))/num
    this.routes.push({path,sign,offset:offset*sign*rng1(.48,1.14),center:home,range:min(home-1,n-1-home,range),period:rng1(.9,1.2)*period,t:rng1(0,TAU),id:this.routes.length})
   }
  }
  group(w.routes.su,79,2.08,33,32)
  group(w.routes.yuhu,7,.87,28,17)
  group(w.routes.bai,62,2.3,34,32)
  for(let p of w.paths)if(p.name==='双投桥'){
   group(p.segments,4,.876,15,12)
   this.routes.at(-4).center=18.7;this.routes.at(-4).range=5;this.routes.at(-4).t=.732
  }else if(p.type<=1&&p.len>97&&p.w>=2.2&&p.f[0]>-2400&&p.f[0]<1610&&absBound(p.f[1]))group(p.segments,Math.ceil(p.len/88),p.w*.23,22,23)
  function absBound(z){return z>-2020&&z<1890}
 }
 update(position,t,person=null){
  this.root.visible=position.y<210
  if(!this.root.visible)return
  for(const h of this.pool)h.root.visible=false
  const group=gathering(this.w,this.routes,position,t,person)
  this.occupied=group
  for(let i=0;i<group.length;i++){
   const e=group[i]
   updateWalker(this.pool[e.slot],e,this.w,t,this.shadow,i,groundSlope,strideLength)
  }
  this.shadow.count=group.length
  if(group.length)this.shadow.instanceMatrix.needsUpdate=true
 }
}

// Clothing follows the same joint angles as the base figures. Baking static
// parts together avoids extra per-character draw calls in the winter scene.
const coats=[0x304e68,0xa44537,0x526759,0xc49855,0x3f495d,0xbd8574,0x62554e]
const wool=[0xb94a31,0xe6bb95,0x79a7a1,0x7c3741,0xce9545,0xe4d5b7,0x6e8892]
function wrap(base,winter){
 const {part,index,seat}=base.userData.outfit
 const c=winter?coats[index]:looks[index][0],scarf=wool[index],b=new Model().solid
 if(part==='upper'){
  // Crown easing and cloth folds follow the deltoid instead of the
  // straight outer face of a cylinder. The old bone spans stay fixed.
  const wt=winter?1.105:1
  const rows=[[-.364,.015,.014],[-.343,.048,.052],[-.314,.063,.061],[-.292,.063,.063],
    [-.273,.065,.06],[-.256,.063,.064],[-.235,.068,.07],[-.207,.068,.069],
    [-.13,.072,.073],[-.081,.082,.082],[-.024,.084,.088],[.01,.079,.076],
    [.04,.064,.062],[.059,.043,.042],[.068,.018,.017],[.07,.001,.001]]
  loft(b,rows.map(([y,x,z])=>[y,x*wt,z*wt]),c,13)
 }else if(part==='lower'){
  const wt=winter?1.116:1
  const rows=[[-.247,.038,.04],[-.231,.049,.05],[-.213,.052,.054],
   [-.197,.054,.054],[-.178,.052,.056],[-.15,.061,.058],[-.102,.061,.061],
   [-.077,.068,.066],[-.026,.064,.063],[.01,.058,.062],[.02,.047,.041]]
  loft(b,rows.map(([y,x,z])=>[y,x*wt,z*wt,0,y*.029]),c,11)
  b.tube([0,-.212,-.006],[0,-.224,-.006],.055*wt,.054*wt,shade(c,.68),12,true)
 }else{
  if(winter){
   loft(b,[[seat?.8:.73,.179,.141],[.934,.194,.135],[1.08,.188,.14],[1.24,.207,.149,0,-.007],[1.38,.219,.143],[1.448,.155,.103],[1.466,.091,.085]],c)
   b.tube([0,.831,-.142],[0,1.414,-.15],.009,.007,shade(c,.55),5)
   b.post(0,1.41,-.009,.145,.093,scarf,.114,10,true,true)
   b.post(0,1.43,-.018,.149,.048,shade(scarf,.81),.128,11,true)
   b.tube([-.093,1.455,-.102],[-.046,1.182,-.167],.055,.044,scarf,7,true)
   b.tube([.072,1.46,-.097],[-.013,1.247,-.169],.046,.036,shade(scarf,.91),6,true)
  }else{
   b.post(0,1.416,-.007,.104,.052,shade(c,.86),.09,10,true,true)
  }
 }
 return mergeGeometries([base,b.geometry()],false)
}
export class Wardrobe{
 constructor(scene){
  this.pieces=[]
  this.cache=new Map()
  scene.traverse(o=>{if(o.geometry?.userData.outfit)this.pieces.push([o,o.geometry])})
 }
 wear(season){
  const type=season==='winter'?'coat':'jumper'
  for(const [obj,base] of this.pieces){
   if(season==='summer'){obj.geometry=base;continue}
   if(!this.cache.has(base))this.cache.set(base,{})
   const cache=this.cache.get(base)
   const asset=base.userData.outfit
   if(asset.part==='traveller'){
    obj.geometry=cache[season]??(cache[season]=garment(asset.piece,season,asset.side))
   }else obj.geometry=cache[type]??(cache[type]=wrap(base,type==='coat'))
  }
 }
}

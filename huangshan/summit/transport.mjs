import {visitor} from '../../dot/src/visitors.js'
import {T,Model,finish,caption,shade,blot} from './craft.mjs'
import {gap,clamp,bearing,turn,smooth,mix,wirePoint} from './routes.mjs'
import {pathPoint,axlePose} from './journey.mjs'
const black=0x203035,dark=0x1a262b,bright=0xe4e2d3,steel=0x818b86,blue=0x0887ae
const top=3.54
// Rounded cross sections of the blue and smoked-glass Donghai gondola.
// All heights refer to the walking deck, not to the cable.
function carShell(parent,mats,accent,full){
 const model=new Model(),shell=model.mat('bronze'),glass=model.mat(full?'window':'glass'),glow=model.mat('light')
 function ring(w,y,d){
   const pts=[],n=full?4:2,r=w*.395
   for(let i=0;i<4;i++){
     const x=i===1||i===2?-w+r:w-r,z=i>1?-d+r:d-r
     for(let j=0;j<=n;j++){
       const a=(i+j/n)*Math.PI/2
       pts.push([x+r*Math.cos(a),y,z+r*Math.sin(a)])
     }
   }
   return pts
 }
 function panel(a,b,c,k,i){
   for(let j=0;j<a.length;j++){
     if(full&&(j===9||j===19)&&i>=4&&i<=10)continue
     k.quad(a[j],b[j],b[(j+1)%b.length],a[(j+1)%a.length],shade(c,.97+.03*Math.cos(j*4)))
   }
 }
 const list=[
   [.94,-.31,.96,dark],[1.03,-.25,1.03,black],[1.15,-.07,1.13,accent],[1.16,.07,1.15,0x175e71],
   [1.17,.13,1.16,bright],[1.17,.17,1.16,0x233035],[1.175,.49,1.175,accent],
   [1.16,.56,1.16,black],[1.175,1.6,1.17,0x375767],[1.026,1.964,1.02,0x293c44],
   [1.05,2.014,1.044,0x19313b],[1.02,2.079,1.04,0xbcbfb4],[.91,2.133,.96,bright]]
 const rings=list.map(a=>ring(...a))
 for(let i=1;i<list.length;i++)panel(rings[i-1],rings[i],list[i][3],i===8||i===9?glass:shell,i)
 for(let k of [0,rings.length-1]){
   const rim=rings[k],p=[0,rim[0][1],0]
   for(let j=0;j<rim.length;j++)shell.tri(rim[j],rim[(j+1)%rim.length],p,k?bright:dark)
 }
 for(const s of [-1,1]){
   for(const l of [-1,1]){
     const a=[s*.987,.55,l*1.072],b=[s*.986,1.63,l*1.072],c=[s*.846,1.97,l*.934]
     shell.tube(a,b,.066,.067,dark,6);shell.tube(b,c,.067,.059,dark,6)
   }
   if(!full)shell.tube([1.187*s,.54,0],[1.19*s,1.62,0],.035,.036,dark,6)
   if(!full)shell.tube([1.19*s,1.62,0],[s*1.05,1.96,0],.036,.038,dark,6)
   shell.box(0,.288,s*1.188,1.08,.065,.027,0x8fdedb)
   if(!full)shell.box(s*1.19,.405,0,.032,.046,.38,0xabc4bd)
   for(let j=0;j<3;j++)shell.box(-.57+j*.57,.228,1.19,.4,.019,.021,0xd4c59f)
 }
 shell.box(0,2.165,0,.78,.144,.63,black)
 shell.tube([0,2.22,0],[.396,2.85,.03],.09,.074,black,6)
 shell.tube([.396,2.85,.03],[.36,top-.14,.05],.074,.07,dark,6)
 shell.tube([.36,top-.14,.05],[0,top,.05],.075,.068,dark,6)
 shell.box(.005,top-.038,.0,.212,.182,.89,dark)
 if(full){
   for(let j=0;j<9;j++){
     const z=-.45+j*.113
     shell.box(.022,top-.11,z,.207,.046,.094,0x4b5556)
   }
   for(let j=0;j<5;j++)shell.post(.397-j*.009,2.879+.09*j,.036,.095,.028,0x61706c,undefined,9)
   for(const s of [-1,1]){
     shell.tube([.212,2.172,s*.214],[.401,2.792,s*.042],.043,.039,0x616d6e,8,true)
     shell.tube([.356,3.311,s*.031],[.029,3.527,s*.312],.036,.027,steel,6)
     shell.tube([.362,2.842,s*.128],[.362,2.842,s*.094],.121,.121,0x5d686a,11,true)
     shell.box(-.134,2.137,s*.521,.37,.05,.373,black)
   }
   for(const t of [-1,1]){
     for(const s of [-1,1])shell.box(t*.07,top+.059,s*.246,.07,.061,.154,steel)
     glow.box(t*.76,.21,1.125,.124,.054,.07,0xffcf88)
     shell.box(0,.45,t*.86,1.67,.116,.38,0x244453)
     shell.box(0,.721,t*1.015,1.68,.538,.132,0x22373f)
     for(let j=-3;j<=3;j++)shell.box(t*.956,1.981,j*.141,.14,.055,.046,dark)
   }
 }
 const object=finish(model,mats,parent,'东海 · 吊厢')
 if(full){
   caption(object,'黄　山',[0,.37,1.208],.84,.172,0,{font:'SimSun',weight:700,fg:'#feeed5',size:60})
   const leaves=[]
   const sill=new Model()
   sill.mat('bronze').box(0,.001,0,2.29,.043,1.688,0x555d5a)
   finish(sill,mats,object,'轿厢底板')
   for(const s of [-1,1])for(const t of [-1,1]){
      const m=new Model(),base=m.mat('bronze')
      base.box(s*1.18,.224,t*.355,.055,.416,.712,accent)
      base.box(s*1.184,.508,t*.355,.054,.141,.709,black)
      base.box(s*1.19,.137,t*.355,.057,.037,.709,bright)
      m.mat('window').box(s*1.18,1.213,t*.355,.029,1.316,.701,0x3a5a63)
      for(const z of [.026,.682])base.box(s*1.19,1.24,t*z,.072,1.468,.045,dark)
      base.box(s*1.188,1.918,t*.354,.094,.148,.71,black)
      base.box(s*1.206,.478,t*.176,.039,.036,.239,steel)
      const panel=finish(m,mats,object,'滑门')
      leaves.push({s,t,panel})
   }
   object.open=(value,side)=>{
     for(const {s,t,panel} of leaves){
       const dx=s===side?smooth(value):0
       panel.position.set(s*dx*.102,0,dx*t*.648)
     }
   }
 }
 return object
}
function shuttle(parent,mats){
 const model=new Model(),body=model.mat('plain'),glass=model.mat('window'),metal=model.mat('bronze'),lamp=model.mat('light')
 const jade=0x20796a
 for(const t of [-1,1]){
   const z=t*2.399
   body.box(0,.635,z,2.44,.656,3.508,0xe6e6da)
   body.box(0,1.033,z,2.454,.23,3.508,0xf8f4e8)
   body.box(0,2.58,z,2.358,.155,3.526,dark)
   body.box(0,1.176,z,2.409,.154,3.513,dark)
   for(const x of [-1.157,1.157])for(let j=0;j<=3;j++)metal.box(x,1.871,t*(.664+j*1.161),.094,1.395,.086,black)
   body.box(.04,.684,z,.615,.07,3.55,0x877f6c)
   for(const side of [-1,1]){
     body.box(side*1.178,1.302,z,.101,.039,3.519,0x6b7f6d)
     metal.box(side*.946,2.362,z,.035,.038,3.46,0x81827d)
   }
 }
 // Clear 1.25 m between the two halves. The passenger actually walks
 // through the sliding leaves and onto a continuous non-slip floor.
 metal.box(0,.163,0,2.42,.109,1.377,0x58544f)
 body.box(0,2.51,0,2.406,.277,1.355,0x213334)
 for(const s of [-1,1]){
   for(const x of [-1.19,1.19])metal.box(x,1.27,.625*s,.11,2.308,.089,0x323839)
   for(const x of [-.625,.625])metal.post(x,.121,s*.521,.024,2.241,0xeeb75d,.023,6)
   metal.box(s*1.197,2.524,.021,.068,.195,8.143,0x354341)
 }
 for(const side of [-1,1]){
   metal.box(side*1.086,.206,.01,.289,.082,1.237,0xc3a756)
   for(const x of [.024,.21,.394,.59,.787])metal.box(side*x,.218,0,.04,.007,1.074,0x9b9588)
 }
 metal.box(0,2.75,0,2.428,.237,8.35,bright)
 body.box(0,2.936,.18,1.78,.194,4.99,0xd3d0bb)
 for(let j=-6;j<=7;j++)metal.box(0,3.039,.18+j*.265,1.36,.05,.107,0x868985)
 for(let i=0;i<2;i++){
   const s=i===1?1:-1
   glass.box(0,1.86,s*4.157,2.2,1.35,.11,0x214345)
   body.box(0,.86,s*4.17,2.41,.41,.09,jade)
   metal.box(0,1.191,s*4.211,2.212,.102,.082,0x20363d)
   metal.box(0,1.793,s*4.204,.046,1.32,.052,0x283531)
   body.box(0,.34,s*4.208,2.1,.19,.091,0xd7d5bd)
   body.box(0,.63,s*4.228,.42,.16,.046,0xffc760)
   metal.box(0,2.46,s*4.24,1.44,.266,.017,black)
   for(let j=-1;j<2;j++)metal.box(0,.823+.068*j,4.228,.99,.023,.07,dark)
   for(let v=0;v<6;v++)glass.box(s*1.192,1.861,(v<3?-1:1)*(1.183+1.18*(v%3)),.07,1.31,1.096,0x2b5052)
   for(let v=0;v<3;v++)for(const t of [-1,1])body.box(s*1.234,.655+v*.137,t*2.364,.012,.113,3.516,[jade,0x50aba4,0xb4cc74][v])
   for(const z of [-2.635,2.538]){
     for(let n=0;n<13;n++){
       const a=n*Math.PI/13,b=(n+1)*Math.PI/13
       const p=v=>[s*1.251,.492+.518*Math.sin(v),z+.518*Math.cos(v)]
       metal.tube(p(a),p(b),.035,.035,0x3a4647,5)
     }
   }
   for(const t of [-1,1]){
     metal.box(s*.941,.724,t*4.249,.342,.228,.058,0x303a3c)
     if(t>0){
       body.box(s*1.018,.725,t*4.286,.127,.149,.028,0xd44531)
       body.box(s*.879,.725,t*4.286,.118,.144,.028,0xff9344)
     }else{
       lamp.box(s*.905,.731,t*4.285,.197,.11,.018,0xfff3d5)
       body.box(s*1.062,.739,t*4.285,.06,.132,.024,0xffae46)
     }
     metal.tube([s*1.17,2.55,-3.74],[s*1.44,2.44,-4.23],.035,.035,dark,5)
     metal.box(s*1.44,2.31,-4.23,.16,.34,.15,black)
   }
 }
 for(const x of [-.575,.575]){
   metal.tube([x-.296,1.307,-4.236],[x+.083,1.629,-4.236],.019,.017,black,6)
   metal.tube([x-.189,1.562,-4.253],[x+.411,1.684,-4.253],.026,.026,black,5)
   for(const z of [-4.226,4.226])metal.box(x,.356,z,.34,.049,.033,0x454e50)
   for(let k=0;k<5;k++)metal.box(x,.721+.065*k,-4.23,.606,.024,.054,0x243e3d)
 }
 for(const end of [-1,1]){
   metal.box(0,.352,end*4.251,2.338,.092,.063,steel)
   metal.box(0,1.071,end*4.236,2.31,.037,.055,0x5fb0a1)
 }
 const bus=finish(model,mats,parent,'景交车')
 // A soft contact term stays under the tyres when the mountain shadow
 // camera is following a wider view.
 const footprint=blot(bus,1,.584)
 footprint.scale.set(4.083,10.88,1)
 footprint.position.set(0,.024,0)
 for(const side of [-1,1])for(const z of [-2.635,2.538]){
   const contact=footprint.clone()
   contact.scale.set(.948,1.743,1)
   contact.position.set(side*1.109,.019,z)
   bus.add(contact)
 }
 const wheels=[]
 for(const z of [-2.635,2.538]){
   const wheel=new Model(),rim=wheel.mat('bronze')
   for(const s of [-1,1]){
     rim.tube([s*.915,0,0],[s*1.274,0,0],.49,.49,0x242422,24,true)
     rim.tube([s*1.27,0,0],[s*1.297,0,0],.344,.317,0x404446,18,true)
     rim.tube([s*1.292,0,0],[s*1.31,0,0],.294,.259,0xb9bab2,20,true)
     rim.tube([s*1.302,0,0],[s*1.346,0,0],.126,.114,steel,14,true)
     for(let k=0;k<8;k++){
       const a=k*Math.PI*.25
       const y=Math.cos(a)*.187,d=Math.sin(a)*.187
       rim.tube([s*1.299,y,d],[s*1.319,y,d],.045,.039,0x343b3b,6,true)
     }
   }
   const axle=finish(wheel,mats,bus,'车轮')
   axle.position.set(0,.476,z)
   wheels.push(axle)
 }
 bus.roll=m=>{for(const wheel of wheels)wheel.rotation.x=(wheel.rotation.x-m/.49)%(2*Math.PI)}
 for(const s of [-1,1]){
   caption(bus,'黄山 · 景区交通',[0,2.46,s*4.26],1.33,.223,s===1?0:Math.PI,{fg:'#ffd374',size:56})
   caption(bus,'黄 山 风 景 区',[s*1.248,1.06,2.193],2.04,.188,s*Math.PI/2,{fg:'#204f44',size:56})
 }
 // Seats, passengers and driver sit behind the tinted glass.
 const inside=new Model(),chairs=inside.mat('plain')
 for(const [j,z] of [-3.14,-2.03,-.941,1.33,2.441,3.46].entries())for(const t of [-1,1]){
   chairs.box(t*.771,.871,z,.688,.124,.595,0x344b50)
   chairs.box(t*.771,1.228,z+.26,.684,.855,.123,0x2f4449)
   chairs.box(t*.771,1.61,z+.26,.558,.197,.135,0xdddac6)
   if((t===-1&&j===0)||((j+(t>0?1:0))%3===0&&j)){
     const seated=visitor(mats,j+1,{seat:true})
     seated.root.position.set(.771*t,.117,z)
     seated.root.scale.setScalar(.97)
     bus.add(seated.root)
   }
 }
 inside.mat('bronze').box(0,1.298,-3.76,2.32,.157,.719,0x1d2c31)
 finish(inside,mats,bus,'座椅与驾驶台')
  const doors=[]
 // 【推断】Use a centre-door shuttle with access on either side.
 // Only the platform side opens on a return trip.
 for(const s of [-1,1])for(const t of [-1,1]){
   const leaf=new Model(),border=leaf.mat('bronze')
   border.box(s*1.22,.507,.301*t,.082,.752,.601,jade)
   leaf.mat('window').box(s*1.224,1.593,.301*t,.036,1.48,.596,0x315a65)
   for(const z of [.027,.57])border.box(s*1.233,1.276,z*t,.085,2.257,.052,black)
   doors.push({s,t,part:finish(leaf,mats,bus,'中门')})
 }
 bus.open=(value,side=1)=>{
   for(const {part,t,s} of doors){
     const shift=s===side?smooth(value):0
     part.position.set(s*.112*shift,0,.589*t*shift)
   }
 }
 return bus
}
function lineKit(root,mats,e,height){
 const m=new Model(),steelwork=m.mat('bronze')
 const shift=4.8
 const bolts=[e.pts,e.returnLine]
 for(const path of bolts)for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i]
   steelwork.tube([a.x,a.y+top,a.z],[b.x,b.y+top,b.z],.029,.029,0x303632,7)
 }
 // Transfer sheaves straddle the bend and both linear guides. The cable
 // line itself and the hanger jaw share exact X, Y, Z at every sample.
 for(const [d,half] of [[0,11.42],[e.length,11.42],...(e.corner?[[e.corner,17.73]]:[])]){
   const guide=new Model(),b=guide.mat('bronze'),sheave=guide.mat('plain')
   const a=Math.max(0,d-half),z=Math.min(e.length,d+half)
   for(const other of [false,true]){
     const u=(s,w,h=0)=>{
       const p=wirePoint(e,s,other)
       return [p.x+w*Math.cos(p.heading),p.y+top+h,p.z+w*Math.sin(p.heading)]
     }
     const count=Math.ceil((z-a)/.644)
     for(let i=0;i<=count;i++){
       const s=mix(a,z,i/count)
       sheave.tube(u(s,-.127,.178),u(s,.127,.178),.168,.168,0x394341,11,true)
       for(const t of [-1,1]){
         b.tube(u(s,t*.133,.178),u(s,t*.208,.178),.083,.084,0xabaf9f,9,true)
         if(i<count){
           const l=mix(a,z,(i+1)/count)
           b.tube(u(s,t*.192,.294),u(l,t*.192,.294),.085,.085,0x637067,6,true)
         }
       }
       if(i%3===1){
         b.tube(u(s,0,.32),u(s,0,.879),.109,.113,0x656965,6)
         if(e.corner===d&&Math.abs(s-d)<12.5){
           b.tube(u(s,0,.774),u(s,0,2.89),.113,.113,0x63756f,7)
           b.tube(u(s,-4.83,2.774),u(s,4.33,2.774),.138,.139,0x5d6865,6)
         }
       }
     }
     for(const t of [-1,1]){
       for(let i=0;i<12;i++){
         const s=mix(a,z,i/12),l=mix(a,z,(i+1)/12)
         b.tube(u(s,t*.457,.657),u(l,t*.457,.657),.116,.116,0x84918a,7)
       }
     }
   }
   finish(guide,mats,root,e.label+' · 站内导轨')
 }
 const structures=finish(m,mats,root,e.label+' · 钢索',false)
 for(let j=1;j<e.anchors.length-1;j++){
   if(e.id==='east'&&j===11)continue
   const p=e.anchors[j],yaw=bearing(e.anchors[j-1],e.anchors[j+1])
   const bottom=height(p.x,p.z)-1,h=p.y-bottom+top-.7
   const slope=Math.atan2(e.anchors[j+1].y-e.anchors[j-1].y,gap(e.anchors[j-1],e.anchors[j+1]))
   const tower=new Model(),batch=tower.mat('bronze'),plate=tower.mat('stone'),metal=0x71817a
   const t=shift*.5
   const level=height(p.x+t*Math.cos(yaw),p.z+t*Math.sin(yaw))-(p.y+top)
   plate.box(t,level-.48,0,3.11,5.54,3.29,0x8c8b81)
   batch.post(t,level-1,0,.975,2.278-level,metal,.49,12)
   for(let y=-5;y>-h+1;y-=5)batch.post(t,y,0,.58-.46*y/h,.094,0x465653,.58-.46*y/h,12)
   batch.box(t,1.24,0,6.74,.28,.82,0x5f706a)
   for(const x of [0,shift]){
     batch.tube([x,1.14,0],[t,.413,0],.136,.115,metal,7)
     batch.tube([x,.262,0],[x,1.16,0],.116,.114,metal,7)
     batch.box(x,.404,0,.52,.28,1.84,0x4b5351)
     for(let i=-2;i<=2;i++){
       const z=i*.388
       batch.tube([x-.19,.18-z*Math.tan(slope),z],[x+.18,.18-z*Math.tan(slope),z],.147,.147,0x313538,10,true)
     }
   }
   const obj=finish(tower,mats,root,'索道支架')
   obj.position.set(p.x,p.y+top,p.z);obj.rotation.y=-yaw
 }
 return structures
}

export function transport(scene,mats,trip,land,works){
 const root=new T.Group();root.name='山中交通';scene.add(root)
 const lifts=trip.graph.opened.filter(e=>e.mode==='lift')
 for(const e of lifts)lineKit(root,works,e,land.height)
 const gondola=carShell(root,mats,blue,true),bus=shuttle(root,mats)
 const parked=carShell(root,mats,blue,false)
 parked.visible=false
 const others=Array.from({length:16},()=>parked.clone())
 others.forEach(o=>root.add(o))
 let last=null,direction=null,atKerb=null,doorSide=1
 function frame(p,dt,time,mode){
   const {edge,d,sign}=trip.current
   const ride=edge.mode==='lift',drive=edge.mode==='bus',seen=!mode||mode==='over'
   const nearby=trip.graph.docks.find(s=>s.edge.mode==='bus'&&Math.hypot(s.center[0]-p.x,s.center[2]-p.z)<97)
   bus.visible=seen&&(drive||!!nearby);gondola.visible=ride&&seen
   if(drive){
     const q=pathPoint(edge,d,sign)
     let yaw=q.heading
     const next=trip.queue[1]
     if(next?.edge.mode==='bus'){
       const left=sign>0?edge.length-d:d
       if(left<8.82){
         const look=pathPoint(next.edge,next.start+next.sign*6.2,next.sign)
         yaw+=turn(yaw,look.heading)*smooth(1-left/8.82)*.61
       }
     }
     const berth=edge.lower&&d<10?edge.lower:edge.upper&&edge.length-d<10?edge.upper:null
     if(berth){
       const t=smooth(1-(berth.high?edge.length-d:d)/10)
       yaw+=turn(yaw,berth.yaw+(sign<0?Math.PI:0))*t
     }
     const {angle,height}=axlePose(edge,d,sign)
     // Turning around explicitly changes the direction of the ride. A
     // halfway blend through 90° would swing the tail through a guardrail.
     const rolling=last?.mode==='bus'&&(edge!==last||doorSide===sign)&&
       Math.hypot(bus.position.x-p.x,bus.position.z-p.z)<3.32
     if(!rolling)direction=yaw
     else {
       direction+=clamp(turn(direction,yaw)*(1-Math.exp(-16*dt)),-2.45*dt,2.45*dt)
       const ds=(p.x-bus.position.x)*Math.sin(direction)-(p.z-bus.position.z)*Math.cos(direction)
       bus.roll(ds/Math.cos(angle))
     }
     bus.position.set(p.x,height,p.z)
     bus.rotation.set(angle,-direction,0,'YXZ')
     atKerb=berth
     doorSide=sign
     bus.open(trip.doors,doorSide)
   }else if(nearby){
     if(nearby!==atKerb){atKerb=nearby;doorSide=nearby.high?-1:1}
     bus.position.fromArray(nearby.center);bus.position.y+=.017
     bus.rotation.set(0,-nearby.yaw-(doorSide<0?Math.PI:0),0,'YXZ');bus.open(1,doorSide)
   }
   last=edge
   const place=(obj,e,metres,other=0)=>{
     const q=wirePoint(e,metres,!!other)
     obj.position.set(q.x,q.y,q.z)
     const tilt=Math.sin(time*.841+metres*.004)*.011*smooth(Math.min(metres,e.length-metres)/15)
     obj.position.y+=top*(1-Math.cos(tilt));obj.position.x+=Math.sin(tilt)*top*Math.cos(q.heading);obj.position.z+=Math.sin(tilt)*top*Math.sin(q.heading)
     obj.rotation.set(0,-q.heading,tilt,'YXZ')
     obj.visible=true
   }
   parked.visible=false
   for(const o of others)o.visible=false
   if(!seen)return
   for(const e of lifts){
     if(ride&&edge===e){place(gondola,e,d);gondola.open(trip.doors,d<e.length*.5?-1:1)}
     const bottom=e.pts[0],topStation=e.pts.at(-1)
     const nearLo=gap(p,bottom),nearHi=gap(p,topStation)
     if(!ride&&Math.min(nearLo,nearHi)<113&&seen){
       place(gondola,e,nearLo<nearHi?0:e.length)
       gondola.open(1,nearLo<nearHi?-1:1)
     }
     if(ride&&edge===e||Math.min(nearLo,nearHi)<330){
       const inc=Math.min(163,e.length/20)
       const center=ride&&edge===e?d:nearLo<nearHi?0:e.length
       const drift=time*4.7
       const quadrant=Math.floor((center+drift)/inc)
       others.forEach((car,i)=>{
         const meter=(quadrant+i-7)*inc-drift
         if(meter>22&&meter<e.length-22)place(car,e,meter,4.8)
       })
     }
   }
 }
 return {root,gondola,bus,parked,frame}
}

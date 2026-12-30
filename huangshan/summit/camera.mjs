import {vec} from './craft.mjs'
import {turn,clamp,mix,smooth,locations,bearing,walkable,gap} from './routes.mjs'
const arrivals=new Map([
 ['石笋矼',[-1.037,.147,13.81,41]],
 ['始信峰',[-.683,.212,14.3,48]],
 ['迎客松',[1.923,.092,17.1,52]],
 ['光明顶',[-.237,.156,21,53]],
 ['排云亭',[-1.58,.26,13.2,44]],
 ['北海宾馆',[-2.438,.106,24.53,53]],
 ['排云型旅',[-1.234,.247,11.76,48]]
])
const views=[
 ['光明顶 · 云海','光明顶',[-21,48,0],1.916,.21,54,'dawn'],
 ['迎客松 · 岩台','迎客松',[-14.32,7.61,-6.5],2.064,.146,46,'day'],
 ['西海 · 峰林','西海大峡谷',[-31,35,73],.606,.118,50,'day'],
 ['西海 · 步仙桥','步仙桥',[-42,24,-20],2.21,.28,51,'day'],
 ['石笋矼 · 东海初阳','石笋矼',[-20,12,-22],-.704,.067,43,'dawn'],
 ['始信峰 · 崖松','始信峰',[-17,13,13],.112,.148,43,'day'],
 ['光明顶 · 山巅','光明顶',[-91,21,33],1.333,.13,41,'dawn']
]
const damping=(value,goal,dt)=>mix(value,goal,1-Math.exp(-dt))
const direction=(a,p)=>vec(Math.sin(a)*Math.cos(p),-Math.sin(p),-Math.cos(a)*Math.cos(p))
export function lens({camera,renderer,target,land,trip,frost,scene,avoid}){
 const calm=matchMedia('(prefers-reduced-motion:reduce)')
 let heading=0,tilt=0,range=0,offset=0,angle=0,zoomLevel=1
 let chosen=0,mode='',weather='day',quality='auto',hold=null,previous=null
 let panX=0,panZ=0
 let wideTurn=0,widePitch=0,wideZoom=1,immediate=true,manual=null
 const center=vec(),scratch=vec()
 let lastSweep='',swing=0,clearance=0
 const pivot=vec(),lowerPivot=vec()
 let shift=.13,terrainPitch=0,boom=0,fov=42
 // Sample both sides of the cursor, including the previous and following
 // paths. Only follow an unambiguous branch or the player's planned turn.
 function along(current,span){
   const {edge,d,sign}=current
   const at=d+sign*span
   if(at>=0&&at<=edge.length)return edge.at(at)
   const node=trip.graph.at(at<0?edge.a:edge.b)
   const ways=node.links.filter(q=>q.edge!==edge)
   const next=span>0&&trip.queue[1]?.edge
   const path=ways.length===1?ways[0]:ways.find(q=>q.edge===next)
   if(!path||walkable(edge)!==walkable(path.edge))return edge.at(at)
   const s=at<0?-at:at-edge.length
   return path.edge.at(path.sign===1?s:path.edge.length-s)
 }
 function floorPitch(point,dx,dz,distance){
   let limit=0
   const sample=Math.max(.56,distance/27)
   for(let s=.85;s<distance;s+=sample){
     const x=point.x-dx*s,z=point.z-dz*s
     let y=land.height(x,z)-point.y+.62
     // Include the uphill flight behind the walker at tight reversals.
     // A terrain-only probe can put the lens inside its outer handrail.
     if(trip.current.edge.mode==='trail'&&s>1.42){
       const route=trip.graph.nearest(x,z,2.87,true)
       if(route?.edge.mode==='trail'&&route.y+.75>point.y){
         const outside=route.gap-route.edge.width*.5
         const step=route.y-point.y+1.511
         const amount=1-smooth((outside+.013)/1.4)
         y=Math.max(y,step*amount)
       }
     }
     if(y>0&&s*s+y*y<distance*distance*1.34)limit=Math.max(limit,Math.atan2(y,s))
   }
   return limit
 }
 // When turning across an uphill flight, frame the feet above the
 // near tread before the boom reaches its riser. Use the actual
 // neighbouring paths at landings rather than the coarser elevation grid.
 function stairPitch(c,p,dx,dz){
   let need=0
   for(const length of [-1.54,1.54]){
     const a=along(c,length)
     const rise=a.y-p.y,span=gap(a,p)
     if(rise<.312||span<.16)continue
     const up=-((a.x-p.x)*dx+(a.z-p.z)*dz)/span
     const full=Math.atan2(rise+.072,span)
     need=Math.max(need,full*smooth((up+.619)/1.27)*smooth((rise-.312)/.542))
   }
   return need
 }
 function shoulder(p,yaw,pitch,range){
   const reach=clamp(range,3.4,7.09)
   const key=[Math.round(p.x*1.93),Math.round(p.z*1.93),Math.round(p.y*1.93),
     Math.round(yaw*17),Math.round(pitch*14),Math.round(reach*2)].join('/')
   if(key===lastSweep)return
   lastSweep=key
   pivot.set(p.x,p.y+1.119,p.z)
   lowerPivot.set(p.x,p.y+.581,p.z)
   function free(a,t){
     const v=direction(a,t)
     const chest=avoid(pivot,v,reach,false)
     if(chest<3.46)return chest
     const ankle=avoid(lowerPivot,v,reach,false)
     return Math.min(chest,ankle+.21)
   }
   const rating=free(yaw,pitch)
   let yawOffset=0,angle=pitch
   if(rating<Math.min(reach*.86,5.46)){
     let rank=-1e9
     for(const c of [0,-.27,.27,-.50,.50,-.861,.861]){
       for(const add of [0,.29,.642,1.006]){
         const t=Math.min(1.354,pitch+add)
         const d=free(yaw+c,t)
         const cost=Math.min(6.22,d)-Math.abs(c)*1.14-add*.936
         if(cost>rank){rank=cost;yawOffset=c;angle=t}
         if(d>reach-.02)break
       }
       if(rank>6.0)break
     }
   }
   swing=yawOffset;clearance=angle
 }
 function resize(){
   const base=quality==='low'?.8:quality==='high'?Math.min(2,devicePixelRatio):Math.min(1.5,devicePixelRatio)
   renderer.setPixelRatio(base);renderer.setSize(innerWidth,innerHeight,false)
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 function sky(value){
   weather=value
   frost.apply(value==='winter')
   const day=value==='day'||value==='winter'
   land.sunDisplay(day?null:value==='dawn'?{azimuth:110,elevation:7.4}:{azimuth:254,elevation:10})
   if(day){
     land.solar.set(.475,.69,.545).normalize()
     const sun=scene.children.find(o=>o.isDirectionalLight),fill=scene.children.find(o=>o.isHemisphereLight)
     sun.intensity=2.82;sun.color.setHex(0xffebcd)
     fill.intensity=1.47;fill.color.setHex(0xe4f2ff);fill.groundColor.setHex(0xc1a78f)
   }
   land.clouds.visible=mode==='vista'?(chosen===0||(!day&&['光明顶','石笋矼','始信峰'].includes(views[chosen][1]))):!day&&trip.position().y>=1290
   renderer.shadowMap.needsUpdate=true
 }
 const state={names:views.map(q=>q[0]),index:name=>views.findIndex(q=>q[1]===name),
   sky,frame,drag,zoom,reset,tap,cycle,panorama,overview,leave,resize,aerial,pan,
   all(){panX=1752;panZ=218;widePitch=.353;wideTurn=0;wideZoom=Math.max(11870,16150/Math.max(.5,camera.aspect))/292},
   get mode(){return mode},get over(){return mode==='over'},get chosen(){return chosen},get weather(){return weather},
   get heading(){return heading},get range(){return range},get tilt(){return tilt},
   quality(v){quality=v;resize()},
   look(y,p,r){manual=[y,p,r];immediate=true},
   save:()=>({heading,tilt,range,offset,angle,zoomLevel,weather,quality}),
   restore(v){
     if(!v||![v.heading,v.tilt,v.range,v.offset,v.angle,v.zoomLevel].every(Number.isFinite))return
     heading=v.heading;tilt=v.tilt;range=v.range;offset=v.offset;angle=clamp(v.angle,-1,1);zoomLevel=clamp(v.zoomLevel,.3,5)
     if(['day','dawn','winter','dusk'].includes(v.weather))sky(v.weather)
     if(['auto','high','low'].includes(v.quality)&&quality!==v.quality)state.quality(v.quality)
     immediate=true
   }}
 addEventListener('resize',resize)
 resize();sky('day')
 function reset(cut=false){
   wideTurn=widePitch=0;wideZoom=1;manual=null
   lastSweep=''
   if(!mode){offset=angle=0;zoomLevel=1}
   if(mode==='over'){const q=trip.position();panX=q.x;panZ=q.z}
   immediate=cut===true||calm.matches
 }
 function begin(which){
   if(mode)return false
   hold={weather,target:target.clone(),center:center.clone(),position:camera.position.clone(),quaternion:camera.quaternion.clone(),fov:camera.fov,
     view:camera.view?{...camera.view}:null}
   mode=which;wideTurn=widePitch=0;wideZoom=1
   return true
 }
 function panorama(i=0){if(!begin('vista'))return false;chosen=i;sky(views[i][6]);return true}
 function cycle(step){
   if(mode!=='vista')return
   chosen=(chosen+step+views.length)%views.length
   wideTurn=widePitch=0;wideZoom=1;sky(views[chosen][6])
 }
 function overview(){
   if(!begin('over'))return false
   const p=trip.position();panX=p.x;panZ=p.z
   return true
 }
 function aerial(){
   const w=innerWidth,h=innerHeight,scale=h/(Math.tan(camera.fov*Math.PI/360)*2*camera.position.distanceTo(target))
   const screen=(x,z,y=land.height(x,z)+2.44)=>{
     scratch.set(x,y,z).project(camera)
     return {x:(scratch.x+1)*w*.5,y:(1-scratch.y)*h*.5,behind:scratch.z>1||scratch.z<0}
   }
   const key=[panX,panZ,wideTurn,widePitch,wideZoom,w,h].join('/')
   return {x:panX,z:panZ,w,h,scale,screen,bearing:wideTurn,key}
 }
 function pan(dx,dy){
   const k=aerial().scale
   const u=dx/k,v=dy/(k*Math.sin(clamp(1.18+widePitch,.57,1.55)))
   const c=Math.cos(wideTurn),s=Math.sin(wideTurn)
   panX=clamp(panX-c*u+s*v,-6840,9210)
   panZ=clamp(panZ-s*u-c*v,-5820,5860)
 }
 function leave(){
   if(!mode)return
   mode='';sky(hold.weather)
   camera.position.copy(hold.position);camera.quaternion.copy(hold.quaternion)
   target.copy(hold.target);center.copy(hold.center)
   camera.view=hold.view;camera.fov=hold.fov
   camera.updateProjectionMatrix();camera.updateMatrixWorld();hold=null
 }
 function drag(dx,dy){
   manual=null
   if(mode){wideTurn-=dx*.004;widePitch=clamp(widePitch+dy*.0032,-.95,1);return}
   offset-=dx*.005
   angle=clamp(angle+dy*.0036,-.73,1.12)
 }
 function zoom(delta){
   manual=null
   if(mode)wideZoom=clamp(wideZoom*Math.exp(delta*.187),mode==='over'?.26:.38,mode==='over'?71:1.7)
   else zoomLevel=clamp(zoomLevel*Math.exp(delta*.148),.29,4.4)
 }
 function tap(x,y){
   if(mode)return
   const p=trip.position(),c=trip.current
   if(!walkable(c.edge))return
   let best=null,score=80
   for(const e of trip.graph.opened){
     if(!walkable(e))continue
     const reach=range*2.2
     for(let i=1;i<e.pts.length;i++){
       const a=e.pts[i-1],b=e.pts[i]
       if(Math.abs(p.x-a.x)>reach||Math.abs(p.z-a.z)>reach)continue
       const pixel=v=>{
         scratch.set(v.x,v.y,v.z).project(camera)
         return [(scratch.x+1)*innerWidth*.5,(1-scratch.y)*innerHeight*.5,scratch.z]
       }
       const [u,v,z]=pixel(a),[U,V]=pixel(b)
       if(z>1||z<0)continue
       const dx=U-u,dy=V-v
       const t=clamp(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1))
       const delta=Math.hypot(u+dx*t-x,v+dy*t-y)
       if(delta<score){score=delta;best={edge:e,d:mix(a.d,b.d,t),name:'前方步道'}}
     }
   }
   if(best){
     const route=trip.plan(best)
     if(route?.length>.02&&route.length<range*3.5)trip.go(best)
   }
 }
 function vista(){
   const [,name,delta,yaw,p,fov]=views[chosen],q=locations.get(name==='步仙桥'?'西海大峡谷':name)
   const [x,z]=q.xz,y=land.height(x,z)
   camera.clearViewOffset()
   camera.fov=clamp(fov*wideZoom,22,82);camera.updateProjectionMatrix()
   camera.position.set(x+delta[0],y+delta[1],z+delta[2])
   target.copy(camera.position).addScaledVector(direction(yaw+wideTurn,clamp(p+widePitch,-.86,1.34)),29)
   camera.lookAt(target);camera.updateMatrixWorld()
 }
 function frame(p,dt){
   if(mode==='vista'){vista();return}
   if(mode==='over'){
     const r=312*wideZoom
     target.set(panX,land.height(panX,panZ)+1,panZ)
     camera.clearViewOffset();camera.fov=50;camera.updateProjectionMatrix()
     camera.position.copy(target).addScaledVector(direction(wideTurn,clamp(1.18+widePitch,.57,1.55)),-r)
     camera.lookAt(target);camera.updateMatrixWorld();return
   }
   const {edge,d,sign}=trip.current,rail=edge.mode==='lift',bus=edge.mode==='bus',walk=walkable(edge)
   const entrance=edge.id==='court',colonnade=edge.id==='arcade'
   const open=entrance?smooth((d-4.5)/10):0
   const bend=entrance?smooth((d-12)/10):0
   const turnOut=colonnade?smooth((d-94)/19):0
   const look=rail?72:bus?18:entrance?5.2:colonnade?8:6.8
   const ahead=along(trip.current,look),back=along(trip.current,-look*.65)
   const dir=bearing(back,ahead)
   const station=edge.mode==='platform'
   const local=rail?1-smooth(Math.min(d,edge.length-d)/62):0
   const climb=walk&&edge.mode==='trail'?clamp((ahead.y-back.y)/(gap(ahead,back)||1),-.84,.79):0
   const cliff=edge.type==='cliff'
   const angleRoad=entrance?mix(.103,.561,open):colonnade?.328+turnOut*.097:rail?.208+local*.24:bus?.514:station?.39:edge.mode==='trail'?.365-climb*.361:.534
   const distance=entrance?mix(23.4,14.7,open):colonnade?16.45:rail?13.4:bus?24.8:station?11.2:cliff?10.36:edge.mode==='trail'?12.8:15.83
   const bank=entrance?mix(.034,.097,bend):colonnade?.12+turnOut*.093:rail?.787-local*.23:bus?.244:cliff?-.656*sign:edge.mode==='trail'?.442:.183
   let aim=dir+offset+bank
   let pitch=clamp(angleRoad+angle,.084,1.46)
   let dist=distance*zoomLevel
   let normalFov=cliff?48:edge.mode==='trail'?44:42
   const directAt=(yaw,level,span,t=1,spanFov=48)=>{
     aim+=t*turn(aim,yaw+offset)
     dist=mix(dist,span*zoomLevel,t)
     pitch=mix(pitch,clamp(level+angle,.076,1.466),t)
     normalFov=mix(normalFov,spanFov,t)
   }
   if(edge.id==='forest'){
     directAt(dir+.03,.168,10.45,smooth((d-edge.length+23)/21))
   }
   if(station&&!edge.stop){
     const prior=along(trip.current,-7.1)
     const tangent=bearing(prior,p)
     const curved=gap(prior,p)>1?tangent:dir
     directAt(curved+.026,.178,edge.id==='entry'?8.63:8.81)
     const start=edge.id==='entry'?edge.length-d:d
     const other=trip.graph.at(edge.id==='entry'?edge.b:edge.a).links.find(x=>x.edge.stop)
     if(other&&sign>0)directAt(other.edge.stop.yaw+(other.edge.stop.high?-.17:.421),.174,6.94,smooth(1-start/15.8))
   }
   if(edge.stop){
     const dock=edge.stop
     if(dock.edge.mode==='bus'){
       directAt(dock.yaw-(dock.high?2.186:.432),dock.high?.303:.188,dock.high?8.04:9.73)
       if(!dock.high)directAt(dock.yaw+(dock.id==='north-stop'?.377:.689),.328,13.57,1-smooth(d/3.23),44.5)
     }else{
       // Look along the boarding platform and into the door. Following
       // the last three metres sideways would put the eye inside a wall.
       directAt(dock.yaw+(dock.high?-.55:.422),.204,6.92)
     }
   }
   if(rail){
     const end=Math.min(d,edge.length-d,Math.abs(d-(edge.corner||Infinity)))
     const near=1-smooth((end-21)/62)
     const passage=edge.corner&&Math.abs(d-edge.corner)<96
     const yaw=passage?dir:(d<edge.length/2?edge.lower:edge.upper).yaw+(sign<0?Math.PI:0)
     const slope=clamp((ahead.y-back.y)/(gap(ahead,back)||1),-.58,.58)
     directAt(dir+.916,.158-.156*slope,12.58,1,43)
     directAt(yaw+(passage?.043:(d<edge.length*.5?1:-1)*.513),passage?.079:.164,passage?6.42:6.713,near,49.5)
   }
   if(bus){
     const start=Math.min(edge.lower?d:Infinity,edge.upper?edge.length-d:Infinity)
     if(start<45)directAt(dir-.301,.229,12.98,1-smooth((start-6)/39))
   }
   if(edge.mode==='approach'){
     const dock=trip.graph.at(edge.b).links.find(q=>q.edge.stop)?.edge.stop
     if(dock?.edge.mode==='lift'){
       const left=edge.length-d
       directAt(dock.yaw+(sign===1?.358:Math.PI-.265),.177,6.67,smooth(1-left/23))
     }
     const stop=trip.graph.at(edge.a).links.find(q=>q.edge.stop)?.edge.stop
     if(stop?.edge.mode==='bus')directAt(stop.yaw-1.657,.284,8.2,smooth(1-d/16.91))
   }

   let overShoulder=.132
   if(cliff){
     // The uphill side can reverse at a switchback. Aim across the
     // contour from the valley; keep a component of the along-path
     // direction so both arms of the bend are legible in either direction.
     const h=land.height
     const gradeAt=(point,n)=>[h(point.x+n,point.z)-h(point.x-n,point.z),
       h(point.x,point.z-n)-h(point.x,point.z+n)]
     const [x,z]=gradeAt(p,14)
     const [a,b]=gradeAt(ahead,10)
     const east=x+a*.52,north=z+b*.52
     const hillside=Math.atan2(east,north)
     const weight=smooth((Math.hypot(east,north)-3.82)/9.7)
     const bearing=hillside+.775*Math.sin(dir-hillside)+.142*Math.cos(dir-hillside)
     const towards=smooth((.24-Math.cos(bearing-dir))/.885)
     overShoulder-=weight*towards*.212
     const dip=.347-climb*.258
     directAt(bearing,dip,10.744,weight,47.2)
   }
   if(edge.mode==='trail'){
     const nearA=d<edge.length-d
     const node=nearA?edge.a:edge.b
     const focus=arrivals.get(node)
     if(focus){
       const s=nearA?d:edge.length-d
       const towards=sign===(nearA?-1:1)
       const strength=smooth(1-s/(towards?21:8))
       if(strength>.01){
         const [yaw,level,span,angle]=focus
         directAt(yaw,level,span,strength,angle)
       }
     }
     const next=trip.queue.at(-1)
     if(next&&trip.queue.length<=3&&trip.remaining()<21&&next.edge!==edge){
       const cfg=arrivals.get(next.to)
       if(cfg)directAt(cfg[0],cfg[1],cfg[2],smooth(1-trip.remaining()/21),cfg[3])
     }
   }
   if(edge.stop&&!manual){
     const dock=edge.stop
     const side=dock.side
     const distanceToCab=dock.high?d:edge.length-d
     // An orbit through the roof of the bus loses both the door and the
     // visitor. Keep the close boarding shot on the passenger's side.
     const turnOn=1-smooth((distanceToCab-1.8)/1.659)
     const relative=-side*turn(dock.yaw,aim)
     const free=clamp(relative,.483,2.658)
     aim+=turnOn*turn(aim,dock.yaw-side*free)
   }
   if(manual)[aim,pitch,dist]=manual
   else if(edge.mode==='trail'){
     shoulder(p,aim,pitch,dist)
     aim+=swing;pitch=Math.max(pitch,clearance)
   }
   // Start lifting before a drag crosses the projected corner of a
   // parked coach. The principal ray alone is too late for a front window.
   if(edge.stop?.edge.mode==='bus'&&!manual){
     const berth=edge.stop
     const x=(berth.high?d:edge.length-d)-1.316
     if(x>.34){
       const lift=a=>{
         const rel=turn(berth.yaw,a)
         const h=Math.sin(rel),v=Math.abs(Math.cos(rel))
         const cross=4.53*h-x*v
         const ramp=smooth((cross+2.13)/2.47)
         return Math.atan2(2.392*Math.max(0,h),x)*ramp
       }
       const predicted=heading+turn(heading,aim)*.72
       pitch=Math.max(pitch,lift(aim),lift(predicted),lift(heading))
     }
   }
   const jump=immediate||!previous||gap(p,previous)>28
   const follow=jump?100:dt*(calm.matches?17:7.4)
   const spin=turn(heading,aim)
   heading+=jump?spin:clamp(spin*(1-Math.exp(-follow*.76)),-dt*2.38,dt*2.38)
   range=damping(range,dist,follow)
   const walking=walk?1:0
   shift=damping(shift,walk?overShoulder:bus?.094:.046,follow)
   // The cabin already has a continuous vertical trajectory. Filtering
   // its height separately from XZ produces alternating catch-up frames.
   const targetY=p.y+(walking?1.075:bus?1.25:1.24)
   center.set(p.x,targetY,p.z)
   target.copy(center)
   const dx=Math.sin(heading),dz=-Math.cos(heading)
   let floor=floorPitch(target,dx,dz,range)
   if(edge.mode==='trail'){
     const lead=heading+.68*turn(heading,aim)
     floor=Math.max(floor,stairPitch(trip.current,p,dx,dz),
       stairPitch(trip.current,p,Math.sin(lead),-Math.cos(lead)))
   }
   // Lift the boom rather than plunging the lens down a steep hillside.
   // Ease it back out more slowly than it can rise, even through a hairpin.
   terrainPitch=damping(terrainPitch,floor,follow*(floor>terrainPitch?1.18:.491))
   const guard=Math.min(1.493,Math.max(pitch,terrainPitch+.08))
   tilt=jump?guard:tilt+clamp((guard-tilt)*(1-Math.exp(-follow)),-dt*1.34,dt*1.51)
   const vertical=tilt
   const v=direction(heading,vertical)
   let arm=avoid(target,v,range,!walk)
   for(let s=1.1;s<=arm;s+=Math.max(.6,range/24)){
     const y=land.height(p.x-v.x*s,p.z-v.z*s)
     if(y>targetY-v.y*s-.21){arm=Math.max(2.9,s-.75);break}
   }
   // Rate-limit lens travel in both directions. A one-frame tangency
   // with a thin post must not enlarge the player by half the frame.
   if(jump||!boom)boom=arm
   else{
     const pace=rail?1.05:1.34
     const desired=damping(boom,arm,follow*(arm<boom?1.65:.581))
     boom+=clamp(desired-boom,-dt*pace*boom,dt*pace*boom)
   }
   camera.position.copy(target).addScaledVector(v,-boom)
   fov=damping(fov,normalFov+15*smooth((5.8-boom)/3.1),follow*1.4)
   camera.fov=fov
   camera.setViewOffset(innerWidth,innerHeight,0,-innerHeight*shift,innerWidth,innerHeight)
   camera.lookAt(target);camera.updateMatrixWorld()
   previous=p;immediate=false
 }
 return state
}

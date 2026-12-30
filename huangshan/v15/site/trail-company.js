// A handful of ambient walkers on existing paths. They are not telemetry,
// attendance data or evidence that any particular path/station is open.
import {roadFrame,terrain,ease} from './motion-v14.js'
import {buildings} from './models-geometry.js'
const {sin,cos,PI,min,max,hypot,atan2,abs}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const smooth=(d,a,b)=>{let u=clamp((d-a)/(b-a));return u*u*(3-2*u)}
const squared=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2
const walls=Object.values(buildings).map(r=>{
 let x=r.map(a=>a[0]),z=r.map(a=>a[1])
 return {r,left:min(...x)-3,right:max(...x)+3,top:min(...z)-3,bottom:max(...z)+3}
})
// Conservative horizontal guard. The West Sea building/footpath overlap is
// not a corridor for decorative characters, even with a section lens active.
export function facadeGap(x,z){
 let clearance=9
 for(let {r,left,right,top,bottom} of walls){
    if(x<left||x>right||z<top||z>bottom)continue
    let inside=false
    for(let j=0;j<r.length;j++){
      let [u,v]=r[j],[U,V]=r[(j+1)%r.length]
      if((v>z)!=(V>z)&&x<u+(z-v)*(U-u)/(V-v))inside=!inside
      let dx=U-u,dz=V-v
      let t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1))
      clearance=min(clearance,(x-u-t*dx)**2+(z-v-t*dz)**2)
    }
    if(inside)return 0
 }
 return Math.sqrt(clearance)
}
// The road's own normal is the shared coordinate frame, even on a reverse
// itinerary. A passing avatar never teleports to the other side when the
// user changes direction, drags the timeline or pauses on the staircase.
export const passingOffset=r=>r.width<1.70?0:r.width<1.8?.372:r.width<2?.402:.467

// Pads where *both* people fit inside the paved cross-section. A tight
// hairpin, an entry fan or a reduced building shoulder is not a passing bay.
// Allocate a patrol *within* each usable span, not a hidden actor underneath
// the deck and not an attempt to move a walker into the mountainside.
const shifted=(p,w)=>{
 if(p.port){
   const c=w<0?p.port.minus:p.port.plus,k=abs(w)/p.port.w
   return {x:p.x+k*c.x,z:p.z+k*c.z}
 }
 if(w<0)w*=p.taper??1
 return {x:p.x+p.nx*w,z:p.z+p.nz*w}
}
function pointDistance2(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,x=p.x-a.x,z=p.z-a.z
 const f=clamp((x*dx+z*dz)/(dx*dx+dz*dz||1))
 return (x-f*dx)**2+(z-f*dz)**2
}
function cross(a,b,p){return (b.x-a.x)*(p.z-a.z)-(p.x-a.x)*(b.z-a.z)}
function gap2(a,b,c,d){
 if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0
 return min(pointDistance2(a,c,d),pointDistance2(b,c,d),pointDistance2(c,a,b),pointDistance2(d,a,b))
}
// A rail can fold back toward a different part of the same hairpin. Test
// full segments (not just width * angle or an occasional sample); otherwise
// a bend may put an elbow through a post one or two tessellation spans away.
function shoulderFits(pts,i,rails,w){
 const p=pts[i],q=pts[i+1]
 for(const side of [-w,w]){
   const a=shifted(p,side),b=shifted(q,side)
   let begin=i
   while(begin>0&&p.d-pts[begin].d<4.8)begin--
   for(let j=begin;j+1<pts.length&&pts[j].d-q.d<4.8;j++){
     for(const strip of rails)if(gap2(a,b,strip[j],strip[j+1])<.391**2)return false
   }
 }
 return true
}
function passingBays(r){
 const span=[],w=passingOffset(r)
 if(!w)return span
 const {pts}=r
 const edge=r.width*.5-.07,rails=[-edge,edge].map(s=>pts.map(p=>shifted(p,s)))
 let tail=null
 for(let i=0;i<pts.length-1;i++){
   const p=pts[i],q=pts[i+1],dx=q.x-p.x,dz=q.z-p.z,run=hypot(dx,dz)
   const angle=min(p.nx*dz-p.nz*dx,q.nx*dz-q.nz*dx)/(run||1)
   const half=(r.width*.5-.07-w)*angle
   let safe=half>.383&&angle>.89&&(p.taper??1)>.99&&(q.taper??1)>.99&&!p.port&&!q.port
   if(safe){
     const gap=min(facadeGap(p.x,p.z),facadeGap(q.x,q.z),facadeGap((p.x+q.x)/2,(p.z+q.z)/2))
     safe=gap>1.64+run*.25&&shoulderFits(pts,i,rails,w)
   }
   if(!safe){tail=null;continue}
   if(!tail){tail={a:p.d,b:q.d};span.push(tail)}
   tail.b=q.d
 }
 return span
}
export function lanes(r,id){
 if(r.length<=25||r.e.closed)return []
 let state=(Math.imul(id+1,4815762)^Math.imul(r.e.way|0,5779))>>>0
 const rnd=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)*2.3283064365386963e-10
 const n=max(1,Math.round(r.length/(r.e.type==='steps'?79:94)))
 const range=(r.length-8.4)/n,grade=(r.up+r.down)/r.length
 const bays=passingBays(r),side=passingOffset(r),list=[]
 for(let j=0;j<n;j++){
    const start=max(4.2+j*range+min(8,range*.105)*rnd(),(list.at(-1)?.b??0)+3.75)
    const end=4.2+(j+1)*range-min(6,range*.115)*rnd()
    const k=r.e.type==='steps'?.81:r.e.type==='cliff'?.76:.97
    const speed=(.827+.267*rnd())*k*clamp(1.12-grade,.4,1)
    const wait=3.6+rnd()*5.7,seed=rnd(),drift=rnd()
    const sway=-min(r.e.way===1504804512?.106:side*.67,r.width*(.056+.048*rnd())),tone=Math.floor(4*rnd())
    let a=0,b=0,bay=null
    for(const item of bays){
      const u=max(start,item.a+3.22),v=min(end,item.b-3.22)
      if(v-u>b-a){a=u;b=v;bay=item}
    }
    if(b-a<6.2)continue
    const time=(b-a)/speed+1.2,offset=seed*(time+wait)*2
    const middle=roadFrame(r,(a+b)*.5)
    // Conservative path-length bound; a long valley edge can carry several
    // dozen patrols, but only the nearby ones need joint/pose evaluation.
    const radius=66+.5*(b-a)
    list.push({r,id:id*512+j,a,b,bay,speed,time,wait,offset,sway,drift,side,tone,
       cx:middle.x,cz:middle.z,range2:radius*radius})
 }
 return list
}
// A step uses an actual locomotion distance, not browser frames. Slow down at
// the far side of a viewing stop, turn once, and take the same paved lane back.
export function stage(c,t){
 const {time,wait,speed,offset}=c,half=time+wait
 const phase=((t+offset)%(half*2)+2*half)%(2*half),sign=phase>=half?-1:1,f=phase%half
 const acceleration=1.2
 const v=min(1,max(0,(time-f)/acceleration),max(0,f/acceleration))
 const s=f<acceleration?.5*f*f/acceleration:f>time-acceleration?time-acceleration-.5*max(0,time-f)**2/acceleration:f-.5*acceleration
 const d=sign===1?c.a+s*speed:c.b-s*speed
 const spin=PI*ease((f-time-.56*wait)/(.376*wait))
 const rest=1-v,lean=.77+.23*cos(t*.166+c.id)
 return {d:clamp(d,c.a,c.b),turn:(sign<0?PI:0)+spin,sign,walk:v,beat:s*speed*6.6,look:rest*lean*(.18+.44*sin(t*.82+c.id)),time:t+c.id}
}
export function localSample(c,t,along,indexAt,action=null){
 const a=action?.sample??stage(c,t),{d}=a,r=c.r,pts=r.pts
 const at=roadFrame(r,d)
 const to=along(pts,d),dir=along(pts,d+.56).sub(along(pts,d-.56))
 const k=action?.pressure??0
 const sway=c.sway*(1+.085*sin(.24*d+c.drift*20))
 const bias=sway*(1-k)-c.side*k
 to.y=at.y;to.x+=at.nx*bias;to.z+=at.nz*bias
 const gap=facadeGap(to.x,to.z)
 const weight=smooth(gap,.713,1.952)
 const rate=action?.rate??1,glance=action?.glance??0
 return {...a,c,to,bias,gap,weight,heading:atan2(dir.x,dir.z)+a.turn,
   walk:a.walk*rate,look:a.look*(1-k)+a.sign*.39*glance,nod:.052*glance,
   passing:k,holding:!!action?.holding}
}

// Only when a visitor is literally inside the camera or occluding the
// controlled player's chest. Ordinary face-to-face encounters stay opaque,
// including in the eye view. Optical clipping is not a collision response.
function lineOfSight(a,hero,pos,active){
 const x=a.to.x-pos.x,z=a.to.z-pos.z
 const dy=max(0,a.to.y-pos.y,pos.y-a.to.y-1.76)
 let opacity=smooth(hypot(x,dy,z),.275,.59)
 // The two travellers on a reserved passing shoulder must look solid,
 // even when an oblique drag briefly aligns their projections. Do not turn
 // a perfectly valid near encounter into a screen-door silhouette.
 if(active&&(a.passing>.001||a.gapToHero<3.55)&&hypot(x,dy,z)>.30)return 1
 if(!active||!hero.visible)return opacity
 const u=hero.position.x-pos.x,v=hero.position.z-pos.z,len=hypot(u,v)
 const f=(u*x+v*z)/(len*len||1)
 if(f<=0||f>=1)return opacity
 const rayY=pos.y+f*(hero.position.y+.985-pos.y)
 const gap=hypot(x-u*f,z-v*f,max(0,a.to.y-rayY,rayY-a.to.y-1.72))
 return opacity*(1-(1-smooth(gap,.275,.644))*smooth((1-f)*len,.16,.76))
}
export function walkCompany({roads,along,indexAt,blocked,walkers}){
 const available=new Map(roads.map((r,i)=>[r,lanes(r,i)]))
 const slots=walkers.map((actor,i)=>({actor,i,item:null}))
 const clock=new WeakMap(),frame=new Map()
 // Reserve a lateral corridor in *advance*. Each visitor has a private
 // clock, so giving way slows their legs and their displacement together.
 // There is no pause to the user's route. If the user stops to look around,
 // the visitor resumes a cautious pass rather than waiting indefinitely.
 function prepare(h,t,dt,speed,closed,seek=false){
   frame.clear()
   const idle={x:0,z:0,pressure:0,yielding:false,holding:false,glance:0,nod:0}
   const {r,d,dir}=h,list=available.get(r)
   if(!list?.length||blocked(r.e,closed))return idle
   const at=roadFrame(r,d)
   let pressure=0,holding=false,glance=0
   const narrow=r.width<1.90
   for(const c of list){
     if(d<c.a-26||d>c.b+26)continue
     const state=clock.get(c)??{lag:0,rate:1,radius:5.5,stamp:-20}
     if(seek||t-state.stamp>.5||t<state.stamp){state.rate=1;state.radius=5.5}
     const elapsed=seek?0:clamp(t-state.stamp,0,min(.15,dt))
     const {a,b}=c.bay
     const width=ease(min(d-a,b-d)/1.93)
     const radius=state.radius=max(5.5,min(24,4.06+.62*speed),state.radius-elapsed*6.3)
     const strength=gap=>width*(1-ease((gap-1.36)/(radius-1.36)))
     const predicted=stage(c,t-state.lag)
     const intent=strength(abs(predicted.d-d))
     const target=1-intent*(narrow?.47+.53*smooth(speed,.05,.19):.44)
     const previous=state.rate
     state.rate=seek?target:state.rate+(target-state.rate)*(1-Math.exp(-elapsed*8.7))
     if(state.rate<.008)state.rate=0
     state.lag+=elapsed*(1-(previous+state.rate)*.5);state.stamp=t
     clock.set(c,state)
     const sample=stage(c,t-state.lag),gap=abs(sample.d-d),k=strength(gap)
     const pause=k>.9&&state.rate<.09,look=(1-ease((gap-.53)/2.7))*width
     if(k>pressure){pressure=k;glance=look}
     holding||=pause
     frame.set(c,{sample,pressure:k,holding:pause,glance:look,rate:state.rate})
   }
   const bias=passingOffset(r)*pressure
   return {x:at.nx*bias,z:at.nz*bias,pressure,yielding:pressure>.03,holding,
      glance:-.185*dir*glance,nod:.025*glance}
 }
 function update(near,t,camera,hero,active,closed,visible){
   const candidates=[],pos=camera.position
   for(let r of near){
     if(!visible||blocked(r.e,closed))continue
     for(let c of available.get(r)){
       if((c.cx-pos.x)**2+(c.cz-pos.z)**2>c.range2)continue
       const action=active&&frame.get(c),clockTime=t-(clock.get(c)?.lag??0)
       const a=localSample(c,clockTime,along,indexAt,action),d=Math.sqrt(squared(a.to,pos))
       let density=(1-smooth(d,45,65))*a.weight
       if(density<.038)continue
       if(active){
          const dx=a.to.x-hero.position.x,dz=a.to.z-hero.position.z
          const gap=hypot(dx,dz),floor=abs(a.to.y-hero.position.y)
          a.gapToHero=gap
          // A last-resort *cross-road* guard for two closely folded decks
          // or a teleport. Ordinary passes use the two measured offsets.
          if(floor<1.85){
             if(gap<.697)continue
             if(!action)density*=smooth(gap,.71,1.57)
          }
       }
       density*=lineOfSight(a,hero,pos,active)
       if(density<.038)continue
       a.density=density
       a.rank=d-(slots.some(s=>s.item?.c===c)?5:0)-a.passing*7
       candidates.push(a)
     }
   }
   const selected=[]
   for(let a of candidates.sort((a,b)=>a.rank-b.rank)){
      if(selected.some(k=>squared(k.to,a.to)<1.89**2))continue
      selected.push(a);if(selected.length>=slots.length)break
   }
   const remaining=new Set(slots)
   function choose(a,s){s.item=a;remaining.delete(s);a.slot=s}
   for(let a of selected){let s=slots.find(s=>s.item?.c===a.c);if(s)choose(a,s)}
   for(let a of selected)if(!a.slot){
      let s=slots[a.c.tone]
      choose(a,remaining.has(s)?s:remaining.values().next().value)
   }
   for(let s of remaining){s.item=null;s.actor.visible=false}
   for(let a of selected){
      const npc=a.slot.actor
      npc.position.copy(a.to);npc.rotation.y=a.heading;npc.visible=true
      const scale=npc.scale.y
      const ground=terrain(a.c.r,a.d,a.sign,scale,a.to.y)
      npc.userData.pose(a.beat,.952*a.walk,ground,a)
   }
   frame.clear()
   return selected
 }
 update.prepare=prepare
 update.reset=()=>frame.clear()
 return update
}

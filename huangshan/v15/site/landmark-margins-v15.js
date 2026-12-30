// Local ground dressing; does not move any landmark, camera, path, entrance,
// barrier, collision boundary or point on the copied terrain surface.
import {naturalKit} from './landmark-nature.js'
import {landmarkViews} from './landmark-views.js'
import {buildings} from './models-geometry.js'
import {footprints} from './landmark-footprints.js'
import {rng} from './models-kit.js'

const {min,max,abs,floor,atan2,hypot,cos,sin,PI,imul}=Math, turn=2*PI
const themes=[
 // rock colours are intentionally quiet. Low plants emerge only below 0.7 m.
 {name:'花岗岩峰脊',stones:[0x8e8b84,0xa19d91,0xaaa398,0x898a85],r:1.03,b:.8,green:.51},
 {name:'背风松根',stones:[0x8a8678,0x969184,0xa59887,0x888478],r:.86,b:1.09,green:.8},
 {name:'山溪岩脚',stones:[0x777970,0x89877f,0x849189,0x746f68],r:.98,b:.65,green:.94},
 {name:'建筑外缘',stones:[0xa19988,0xa29f93,0x9d9684,0x868175],r:.66,b:.92,green:.65}
]
const villages=[
 // Multiple zones, not a rectangular uniform scatter. Place counts are
 // maxima, not a survey; individual pieces may reject every seeded site.
 ['迎客松',0,16,96],['玉屏楼',3,11,106],['慈光阁',3,13,125],['半山寺',3,11,115],
 ['黑虎松',1,15,118],['团结松',1,11,109],['始信峰',0,11,135],['猴子观海',0,9,129],
 ['光明顶',0,12,104],['天海',3,11,104],['海心亭',1,10,115],['鳌鱼洞',0,7,96],
 ['飞来石',0,11,108],['排云亭',1,10,95],['丹霞峰',0,11,106],
 ['石笋矼',0,11,140],['白鹅岭',1,9,126],['云谷寺站',3,10,139],
 ['松谷站',3,12,132],['三溪口',2,12,123],['步仙桥',2,8,108],['西海大峡谷北口',2,8,123],
 ['黄山北大门',3,10,150],['黄山南大门',3,10,150],['黄山西大门',2,10,144],['东门游客中心',3,12,143]
]
const yard=10.0
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const sig=a=>floor(a/yard)
const code=(a,b)=>a+':'+b
const sq=(a,b)=>a*a+b*b
function distance(px,pz,a,b){
 const x=b[0]-a[0],z=b[1]-a[1]
 const d=clamp(((px-a[0])*x+(pz-a[1])*z)/max(.00001,sq(x,z)))
 return hypot(px-a[0]-d*x,pz-a[1]-d*z)
}
function contains(px,pz,area){
 let inside=false
 for(let i=0,j=area.length-1;i<area.length;j=i++){
    const a=area[i],b=area[j]
    if((a[1]>pz)!==(b[1]>pz)&&px<(b[0]-a[0])*(pz-a[1])/(b[1]-a[1])+a[0])inside=!inside
 }
 return inside
}
function meterIndex(edges,geo,places){
 const set=new Map(),polys=[]
 const add=(a,b,pad,path=true)=>{
    const r={a,b,pad,path},d=6+pad
    for(let x=sig(min(a[0],b[0])-d);x<=sig(max(a[0],b[0])+d);x++)
    for(let z=sig(min(a[1],b[1])-d);z<=sig(max(a[1],b[1])+d);z++){
      const k=code(x,z)
      if(!set.has(k))set.set(k,[])
      set.get(k).push(r)
    }
 }
 for(const e of edges){
    const line=e.points.map(p=>{const {x,z}=geo(...p);return [x,z]})
    // Greater than half the widest actual deck (plus all current shoulders)
    // and retains every closed/uncertain way in the same clear-tread mask.
    const border=e.type==='bridge'?2.6:e.type==='cliff'?2.3:2.09
    for(let i=1;i<line.length;i++)add(line[i-1],line[i],border)
 }
 for(const p of [...Object.values(buildings),...Object.entries(footprints)
    .filter(([n,v])=>v.xy?.length>=4&&!n.includes('线')&&!n.includes('平台')).map(([,v])=>v.xy)]){
    if(!Array.isArray(p)||p.length<3)continue
    polys.push(p)
    for(let i=0;i<p.length;i++)add(p[i],p[(i+1)%p.length],1.45,false)
 }
 const halls=places.filter(p=>p.kind==='hotel'||p.kind==='station').map(p=>({...geo(p.lon,p.lat),r:p.kind==='station'?13:8.7}))
 const slack=(x,z,r,p)=>{
    let t=Infinity
    for(let a of set.get(code(sig(x),sig(z)))||[]){
       t=min(t,distance(x,z,a.a,a.b)-a.pad-r)
    }
    if(t<.025)return t
    for(let y of polys)if(contains(x,z,y))return -99
    for(let a of halls)if(hypot(a.x-x,a.z-z)<a.r+r)return -99
    if(p.kind==='gate'&&hypot(x-p.x,z-p.z)<5.35+r)return -99
    return t
 }
 return {slack}
}
export function marginPlan({geo,places,height,edges}){
 const at=new Map(places.map(p=>[p.name,{...p,...geo(p.lon,p.lat)}]))
 const guard=meterIndex(edges,geo,places)
 return villages.flatMap(([name,look,count,vis],site)=>{
   const p=at.get(name)
   if(!p)return []
   const {r,b,green}=themes[look],cfg=landmarkViews[name]
   const cam=cfg?.detail??[8,2,12],camDist=hypot(cam[0],cam[2])
   const scaled=clamp(camDist*.385,6.4,13.9)
   const heading=atan2(cam[2],cam[0]),chars=[...name].reduce((s,t)=>(imul(31,s)+t.codePointAt(0))>>>0,33018)
   const R=rng(chars+1843*site)
   const ribs=[],assets=[]
   // Three asymmetric pockets framed along the side of the same official
   // authored viewpoint. The open band in front of the main pin stays clear.
   for(let i=0;i<5;i++){
      let angle=heading+[-.41,.688,1.67,-1.5,2.21][i]+(R()-.5)*.37
      let range=scaled*(i===0?1.26:i===1?1.18:.69)+(.44+R())*2.5
      let X=(cfg?.target?.[0]??p.x)+cos(angle)*range,Z=(cfg?.target?.[2]??p.z)+sin(angle)*range
      ribs.push([X,Z,angle])
   }
   for(let i=0;i<8*count&&assets.length<count;i++){
      let [a,b0,h0]=ribs[i%5],side=R()*turn,dist=1.2+R()**.77*(1.75+scaled*.84),x=a+cos(side)*dist,z=b0+sin(side)*dist
      let stretch=(.39+.64*R())*r,r0=.73+R()*.81,
         w=stretch*(1.25+.518*R()),dep=stretch*(.5+.68*R()),h=stretch*(look===0?.6+.5*R():.37+.37*R())
      if(i%3===0){w*=.73;dep*=.77;h*=.83}
      const envelope=hypot(w,dep)*.75+.185
      const slack=guard.slack(x,z,envelope,p)
      if(slack<.095||assets.some(a=>hypot(a.x-x,a.z-z)<.64*(a.envelope+envelope)))continue
      let y=height(x,z),ux=height(x+.48,z)-height(x-.48,z),uz=height(x,z+.48)-height(x,z-.48)
      if(!Number.isFinite(y+ux+uz))continue
      const s=hypot(ux,uz),roll=atan2(uz,ux)+PI*.54+(R()-.5)*.55
      if(s>1.24||s>.86&&look===3||s<.068&&look===0&&R()>.28)continue
      // Sink small asymmetrical skirts just into the ground. This is
      // terrain contact by the actual sampled slope rather than a flat plate.
      h*=.84+.42*s
      const base=y+(.125-.15*s)*h
      const size=clamp((.17+.35*R())*b,.13,.51)
      assets.push({x,z,base,w,dep,h,roll,flaw:R(),palette:floor(4*R()),kind:R()>green?0:R()<.62?1:2,
         margin:Number.isFinite(slack)?slack:99,envelope,branch:side,folio:size,rib:h0,cap:r0})
   }
   return assets.length?[{name,p,look,vis,assets}]:[]
 })
}
export function scenicMargins(opts,parent,register){
 const N=naturalKit(opts,parent,register)
 const batch=marginPlan(opts)
 for(let s of batch){
  const {look,assets}=s,{name,stones}=themes[look]
  N.seed(677991+s.name.length*941)
  for(let j=0;j<assets.length;j++){
   const {x,z,base,w,dep,h,roll,palette,flaw,kind,envelope,branch,folio,cap}=assets[j]
   const c=stones[palette]
   N.local(x,base,z,roll)
   // A short side with a fault plane, another with a slumped rim. Capstones
   // do not recur at even spacing or read as steps along a path.
   N.rock(0,0,0,[
     [-h*.55,w*.48,dep*.49,-.007,-.073],
     [-h*.11,w*.5,dep*.51,-w*.071,-.045,.10,.14],
     [h*(.27+.14*flaw),w*.414,dep*.392,-w*.099,dep*.047,.092,.065],
     [h*(.46+.28*flaw),w*.236,dep*.258,w*.08,dep*.032,.049,.065],
     [h*(.51+.29*flaw),w*.091,dep*.115,w*.153,-dep*.125,.06,.027]
   ],{power:.69,ring:11,steps:2,rough:.093,fracture:.075,shade:c,bury:true})
   if(kind===1){
     N.lump(.21*w,-.123*h,-.24*dep,w*(.58+.22*flaw),h*.47,dep*.56,c,-.46,.045)
     if(j%3)N.brush(-.173*w,.17*h,.179*dep,min(folio,.37*envelope),5,look===2?.57:.73)
   }
   if(kind===2){
     N.brush(.06*w,.32*h,.051*dep,min(folio,.45*envelope),5,look===2?.65:.8)
     if(j%3===2)N.brush(-.182*w,-.053*h,-.16*dep,min(.29*envelope,folio*.71),3,.78)
   }
   if(j%3===0&&look===1){
     // Worn fragment caught in the root bed, never planted in a rail/deck.
     const L=.29*w
     N.limb([[-L,-.047*h,dep*.07,.032],[-.16*w,.07*h,-.11*dep,.028],
      [.027*w,.127*h,-.091*dep,.017],[.14*w,.046*h,-.24*dep,.01]],0x5d503d,5,1)
   }
  }
  const render=N.flush('V15 ' +s.name+' · '+name,s.vis,s.vis*.71)
  for(const o of render)if(o){
      // Unselectable environmental details, not a new place, route or hidden
      // destination. No extra close-range scene picking or section cutouts.
      delete o.userData.landmark
      o.userData.illustrativeMargin=true
      o.castShadow=false
  }
 }
 return batch
}

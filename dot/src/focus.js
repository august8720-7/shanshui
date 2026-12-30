import * as T from 'three'
import {Model,Tiles,place,add,lerpPt} from './mesh.js'
import {beamBetween,deckPoint} from './landscape.js'
import {gable} from './city.js'
import {prepareDistricts} from './districts.js'
import {galleryBay,local,fretWindow,stele} from './craft.js'
import {pavilion} from './architecture.js'
import {bush} from './trees.js'
import {TAU,PI,cos,sin,hypot,shade,min,max,mix,rng,atan2,pathPoints,onLine,clamp,edgeDist} from './math.js'
import {circuit} from './circuit.js'
import {plaque,bench,gardenLamp} from './fixtures.js'
export {labels,plaque,bench} from './fixtures.js'
import {fitSuBridges} from './masonry.js'
import {suBridges} from './bridgeNames.js'
export {suBridges}
function pathFrom(p,rev=false){
 let pairs=[]
 for(let i=0;i<p.f.length;i+=2)pairs.push(p.f.slice(i,i+2))
 if(rev)pairs.reverse()
 return pairs
}
function join(pairs){
 const points=[]
 for(const p of pairs)if(!points.length||hypot(points.at(-1)[0]-p[0],points.at(-1)[1]-p[1])>.013)points.push(p)
 return pathPoints(points.flat())
}
export function prepareFocus(w){
 // Water and OSM way 161451430 describe this unusual sequence of right-angle turns.
 let ji=w.paths.find(p=>p.type===5&&Math.abs(p.f[0]+1027.16)<.12&&Math.abs(p.f[1]-1773.57)<.1)
 ji.name='霁虹桥';ji.w=3.74;ji.rise=2.55
 const western=w.paths.find(p=>Math.abs(p.f[0]+1059.69)<.1&&p.type===3)
 western.w=3.24;western.rise=1.4
 const islet=w.paths.find(p=>Math.abs(p.f[0]+1036.85)<.1&&p.type===0)
 islet.w=3.3
 const fromWest=w.paths.find(p=>Math.abs(p.f[0]+1059.69)<.1&&p.type===0)
 const toEast=w.paths.find(p=>Math.abs(p.f[0]+942.47)<.1&&p.type===0)
 const yuhu=join([...pathFrom(fromWest,true),...pathFrom(western),...pathFrom(islet),...pathFrom(ji),...pathFrom(toEast).slice(0,5)])
 const suPaths=w.paths.filter(p=>suBridges.includes(p.name)||p.name==='苏堤').sort((a,b)=>b.f[1]-a.f[1])
 fitSuBridges(w,suPaths)
 const su=join(suPaths.flatMap(p=>pathFrom(p,true)))
 const baiPaths=w.paths.filter(p=>['白堤','断桥','锦带桥'].includes(p.name)).sort((a,b)=>b.f[0]-a.f[0])
 const bai=join(baiPaths.flatMap(p=>pathFrom(p,true)))
 w.routes={su,yuhu,bai,loop:pathPoints(circuit)};w.ji=ji;w.suPaths=suPaths
 // Entrance clearings, sightlines and two small viewing pads at the cove.
 const cuts=[...prepareDistricts(w),[792,1022,8],[-1031,1771,6.5],[-942,1738,5],[-843,-128,7.3],[-837,-130,3.5],[-995,-759,5.1],[-657.3,504.2,4.37],[-1079.17,1732,6],[-1084,1739,4],[-1078,1759.9,4],[-1079,1860,7],[-1071.6,1755.3,4.51],[-1000,1865,6],[-1080,1871,7],[-225,-397,11],[1442,-895,7],[-1452,-732,5],[-1019,1759,2]]
 w.trees=w.trees.filter(t=>{
  const remove=cuts.some(([x,z,d])=>(x-t.x)**2+(z-t.z)**2<d*d)
  if(remove){
   t.hidden=true
   for(const block of w.obstacles.at(t.x,t.z))if(block.x===t.x&&block.z===t.z)block.removed=true
  }
  return !remove
 })
 // These matching path sections give visitors a place from which to turn to the water.
 w.addPath(0,3.8,0,[-1005.93,1864.32,-1000.6,1866.39,-988.44,1871.2])
 w.addPath(4,5.3,0,[-1000.5,1866.86,-998.1,1859.43],'浴鹄湾')
 w.addPath(0,4.5,0,[297,1265,301,1278,312,1294,312,1314,294,1350,287,1372,280,1401,260,1429])
 w.addPath(0,3.4,0,[-830.86,-131.38,-833.51,-129.91,-844.26,-128.13])
 w.addPath(0,2.48,0,[-1005.04,-756.21,-994.8,-758.8])
 w.addPath(0,2.95,0,[-663.9,505.8,-657.34,504.2])
 w.addPath(0,4.47,0,[-1078,1877.72,-1078.72,1870.03,-1077.07,1857.54,-1075.8,1848])
 w.addPath(0,2.66,0,[-1073.35,1756.83,-1069.68,1751.84,-1068.42,1742.7,-1073.21,1737.19,-1079.17,1732])

 // OSM maps a pavilion roof on this pier. Preserve the walkable landing below it.
 w.addPath(5,3.15,0,[1443.66,-880.26,1439.21,-890.65],'集贤亭')
 // The hotel behind Jihong Bridge is set in trees, away from the shore.
 for(const b of w.houses)if(b.x>-1085&&b.x<-905&&b.z>1490&&b.z<1690)b.h=Math.min(b.h,9.24)
 let seed=rng(485)
 for(let j=0;j<58;j++){
  const x=seed(-1061,-910),z=seed(1645,1716)
  if(!w.lake(x,z)&&!w.building(x,z)&&!w.path(x,z)&&!w.collision(x,z,false,2.1))w.plant(x,z,seed(9.8,17.34),j%4===2?2:0)
 }
}
function gardenGate(w,m,x,y,z,a,name,scale=1){
 const s=m.solid,stone=m.mat('marble'),ca=cos(a),sa=sin(a)
 const pos=(u,v,h)=>[x+ca*u-sa*v,y+h,z+sa*u+ca*v]
 for(let side of [-1,1]){
  const p=pos(2.36*scale*side,0,0)
  w.block(p[0],p[2],.27*scale)
  stone.post(...p,.45*scale,.52*scale,0xc7c1ac,.35*scale)
  s.post(...p,.235*scale,4.38*scale,0x80422d,.212*scale,10,true,true)
  s.box(...pos(2.3*side*scale,0,3.71*scale),1.5*scale,.2*scale,1.01*scale,0x543127,a)
 }
 s.box(x,y+3.41*scale,z,5.46*scale,.71*scale,.31,0x673629,a)
 s.box(x,y+4.04*scale,z,6.4*scale,.36*scale,.45,0x863821,a)
 for(const side of [-1,1]){
  plaque(m,name,...pos(0,.225*side,3.55*scale),a,2.77*scale)
  for(let j=0;j<5;j++){
   const u=(j-2)*1.265*scale
   s.box(...pos(u,side*.117,4.13*scale),.24,.166,1.68*scale,0x6b432a,a)
   s.box(...pos(u,side*.15,4.01*scale),.32,.114,1.08*scale,0xc39a52,a)
  }
  s.tube(pos(2.32*side*scale,0,2.26*scale),pos(1.48*side*scale,0,3.14*scale),.101,.136,0x73452e,8)
  const t=pos(2.72*side*scale,.56,3.39*scale)
  m.mat('lantern').orb(...t,.226*scale,.31*scale,.226*scale,0xde672e,12,8)
  m.mat('gold').post(t[0],t[1]-.32*scale,t[2],.138*scale,.058,0xbf8a3c,.14*scale,9)
  s.post(t[0],t[1]-.57*scale,t[2],.033,.26,0x9a492c)
 }
 gable(m,x,y+4.14*scale,z,7.16*scale,3.17*scale,1.2*scale,a,true,true)
}
// Jihong Bridge, timber gallery and open central rise.
function bay(w,mats,split=false){
 const root=new T.Group();root.name='浴鹄湾 · 霁虹桥与临水廊'
 let m=new Model()
 const p=w.ji,r=rng(907)
 const stone=m.mat('marble')
 let s=m.solid
 for(const [j,e] of p.segments.entries()){
  const a=atan2(e.dz,e.dx)
  if(j===4){
   for(let side of [-1,1]){
    const n=32
    let prev
    for(let k=0;k<=n;k++){
     let t=k/n,pt=deckPoint(w,e,t*e.len,side*(p.w/2-.125))
     const [x,y,z]=pt
     stone.post(x,y,z,.152,1.04,0xddd8c6,.145,4,true,false,PI/4-a)
     stone.post(x,y+1.032,z,.198,.107,0xe4dfd2,.139,4,true,false,PI/4-a)
     stone.orb(x,y+1.19,z,.115,.133,.115,0xd9d5ca,6,4)
     if(prev){
      const up=(p,h)=>[p[0],p[1]+h,p[2]]
      beamBetween(stone,up(prev,.752),up(pt,.752),.16,.138,0xdedac8)
      beamBetween(stone,up(prev,.114),up(pt,.114),.14,.195,0xd4d2c8)
      let b=lerpPt(prev,pt,.5)
      stone.box(b[0],b[1]+.51,b[2],.103,.48,.106,0xd8d7c8,a)
     }
     prev=pt
    }
   }
   continue
  }
  if(j===5||j<4){
   const n=Math.max(2,Math.round(e.len/3.31))
   let ctr=deckPoint(w,e,e.len*.5)
   const top=3.26
   for(let k=0;k<=n;k++){
    for(let side of [-1,1]){
     const x=deckPoint(w,e,e.len*k/n,side*1.52),a1=x[1]
     w.block(x[0],x[2],.154)
     stone.post(...x,.238,.22,0xb4b6ae,.177,8)
     s.post(...x,.145,top+.13,0x603927,.134,9,false,true)
     s.box(x[0],a1+top-.225,x[2],1.08,.17,.313,0x513526,a)
     s.box(x[0],a1+top-.09,x[2],.422,.139,.89,0x673e29,a)
     if(k){
      const q=deckPoint(w,e,e.len*(k-1)/n,side*1.52)
      const closed=j===5&&side===1&&k%2===1?(k%4===1?2:1):0
      galleryBay(m,q,x,side,closed)
      if(closed){
       for(let i=1;i<8;i++){
        const [a,,b]=lerpPt(q,x,i/8)
        w.block(a,b,.123)
       }
      }
     }
    }
   }
   gable(m,ctr[0],ctr[1]+top,ctr[2],e.len+1.9,4.81,1.04,a,false,true,0x48525a,0x553324)
   if(j===0||j===5){
    const c=deckPoint(w,e,e.len*.51)
    plaque(m,'霁虹桥',c[0],c[1]+2.78,c[2],a+PI/2,2.01)
   }
  }
 }
 if(split){root.add(m.build(mats,'霁虹桥 · 廊桥与望柱'));m=new Model()}
 pavilion(m,-1031.94,1.15,1771.97,5.28,6,.46,true,0)
 if(split){root.add(m.build(mats,'霁虹桥 · 西亭'));m=new Model()}
 pavilion(m,-943.85,1.13,1737.42,4.79,6,.36,false,1)
 if(split){root.add(m.build(mats,'霁虹桥 · 东亭'));m=new Model()}
 s=m.solid
 gardenGate(w,m,-1078.72,w.ground(-1078.72,1870.03),1870.03,.183,'武状元坊',1.19)
 if(split){root.add(m.build(mats,'浴鹄湾 · 武状元坊'));m=new Model();s=m.solid}
 const y=w.ground(-1001.3,1866.52)
 gardenLamp(m,-1003.28,y,1866.14,3.16)
 bench(m,-996.64,y,1868.9,PI+.13)
 if(split){root.add(m.build(mats,'浴鹄湾 · 南岸设施'));m=new Model();s=m.solid}
 // At the garden court a dark-tiled white wall frames the view onto the bridge.
 for(let i=0;i<9;i++){
  let a=-1087.58-.44*i,b=1742.67-2.71*i,h=w.ground(a,b)
  const post=local(a,h,b,1.411)
  if(i%2===1)fretWindow(m,post(-1.42,0,0),post(1.42,0,0),i%4===1?1:0)
  else m.mat('wall').box(a,h+1.25,b,2.907,2.7,.46,0xfffdee,1.411)
  for(let j=-3;j<4;j++){
   const [u,,v]=post(j*.42,0,0)
   w.block(u,v,.268)
  }
  s.box(...post(0,0,.235),2.816,.48,.54,0x787975,1.411)
  gable(m,a,h+2.56,b,3.14,1.21,.34,1.411,false,false)
 }
 pavilion(m,-1079.17,w.ground(-1079.17,1732),1732,4.81,4,.76,false,1)
 gardenGate(w,m,-1077.39,w.ground(-1077.39,1759.9),1759.9,.764,'子久草堂',.85)
 for(let i=0;i<70;i++){
  let a=r(-1094,-1062),b=r(1717,1764)
  if(hypot(a+1079.17,b-1732)<5.1)continue
  if(w.lake(a,b)||w.path(a,b,false,-1)||w.building(a,b))continue
  const y=w.ground(a,b)
  for(let j=0;j<4;j++){
   const ht=r(3.3,6),u=a+r(-.48,.48),v=b+r(-.48,.48)
   s.post(u,y-.19,v,.047,ht,0x687842,.026,5,false)
   bush(m,u,y+ht-1,v,.53,1.47,r,0,6)
  }
 }
 for(const [x,z] of [[-950,1730],[-1009.64,1864.4],[-986,1869.6],[-1059,1764],[-1066,1753],[-934,1728]]){
  if(!w.lake(x,z)&&!w.path(x,z))w.plant(x,z,r(7,10),iKind(x))
 }
 function iKind(x){return x<-1040?3:1}
 root.add(m.build(mats,split?'浴鹄湾 · 苑墙与竹园':'浴鹄湾 · 霁虹桥廊亭'))
 root.traverse(o=>{if(o.geometry)o.userData.range=953})
 return root
}
function embankment(w,mats){
 const root=new T.Group();root.name='苏堤六桥与白堤'
 const tiles=new Tiles(145),r=rng(6794)
 for(let p of w.paths){
  if(p.type===2){
   for(let d=13,j=0;d<p.len-7;d+=28.5,j++){
    const side=j%2?1:-1
    const a=onLine(p.segments,d,(p.w/2+.6)*side)
    const m=tiles.tile(a.x,a.z),angle=atan2(a.e.dz,a.e.dx)
    if(w.lake(a.x,a.z))continue
    gardenLamp(m,a.x,w.ground(a.x,a.z),a.z)
    if(j%2===0)for(let side of [-1,1]){
     const q=onLine(p.segments,d+3.66,(p.w/2+.94)*side)
     if(!w.lake(q.x,q.z)&&!w.collision(q.x,q.z,false,1.1))bench(m,q.x,w.ground(q.x,q.z),q.z,angle+(side<0?0:PI))
    }
   }
   for(let d=2;d<p.len-2;d+=3.18){
    for(let side of [-1,1]){
     const a=onLine(p.segments,d,(p.w/2+r(.86,2.35))*side)
     if(w.lake(a.x,a.z)||w.path(a.x,a.z))continue
     const m=tiles.tile(a.x,a.z)
     if(r()<.63)bush(m,a.x,w.ground(a.x,a.z),a.z,r(.66,1.9),r(.48,1.12),r,r()<.07?3:0,9)
    }
   }
  }
  if(suBridges.includes(p.name)||['断桥','锦带桥','西泠桥'].includes(p.name)){
   const c=onLine(p.segments,p.arch?.c??p.len*.5)
   const m=new Model()
   const angle=atan2(c.e.dz,c.e.dx)
   const name=p.name==='断桥'?'断桥残雪':p.name
   for(let side of [-1,1]){
    const d=side>0?2.01:p.len-2.01
    const t=onLine(p.segments,d,(p.w/2-.32)*side)
    const h=w.floor(t.x,t.z)
    m.mat('marble').box(t.x,h+.646,t.z,1.64,1.3,.31,0xd3d2c8,angle)
    m.mat('marble').box(t.x,h+1.34,t.z,1.77,.13,.42,0xe3e0c9,angle)
    plaque(m,name,t.x+sin(angle)*side*.15,h+.94,t.z-cos(angle)*side*.15,angle,1.25)
    const q=onLine(p.segments,p.arch?.c??p.len*.5,p.w*.5*side)
    plaque(m,name,q.x-sin(angle)*.088*side,w.ground(q.x,q.z)+p.rise-.318,q.z+cos(angle)*.088*side,angle,2.2)
   }
   root.add(m.build(mats,p.name+' · 题名'))
  }
 }
 const m=new Model()
 const y=w.ground(-845,-128)
 pavilion(m,-845,y,-128,5.51,4,PI*.28,true,0)
 stele(m,-845,y+.105,-128,-1.817)
 w.block(-845,-128,1.32)
 const p=local(-845,y,-128,-1.817)
 for(let q of [-1,1]){
  const t=p(q*2.19,3.28,0)
  m.mat('marble').post(...t,.245,.56,0x94978e,.22,8)
  m.mat('marble').post(t[0],t[1]+.56,t[2],.334,.132,0xb8b8af,.29,8)
  w.block(t[0],t[2],.275)
 }
 root.add(m.build(mats,'苏堤春晓 · 御碑亭'))
 for(let [x,z,r,name] of [[-994.8,-758.8,4.3,'仁风亭'],[-657.34,504.2,3.52,'酿叶亭']]){
  const h=w.ground(x,z),a=1.31,angle=1.31+PI/2-PI/6,box=new Model()
  pavilion(box,x,h,z,r,6,angle,false,1)
  const pt=local(x,h,z,a)
  plaque(box,name,...pt(0,r*.647,r*.42+1.64),a,1.71)
  for(let i=0;i<6;i++){
   const b=angle+i*PI/3
   w.block(x+sin(b)*r*.704,z+cos(b)*r*.704,.156)
  }
  root.add(box.build(mats,'苏堤 · '+name))
 }
 root.traverse(o=>{if(o.isMesh)o.userData.range=556})
 tiles.build(mats,root,'堤畔 · 灯与长椅',true,384)
 return root
}
export function focus(w,mats,split=false){
 const root=new T.Group();root.name='重点游览区'
 root.add(bay(w,mats,split),embankment(w,mats))
 return root
}

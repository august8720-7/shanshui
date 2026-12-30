import {cabinLevels} from './ropeway-lod.js'
import {towerBuilder} from './ropeway-mast.js'
import {carDress} from './ropeway-car.js'
import {keepAboveTerrain,orientCar,cycleCars} from './lift-visual.js'
import {cableFacts} from './lift-facts.js'
import {stationBuilder,cabinGeometry,cabinMaterial} from './v13-stations.js'
// Lift network. WGS84 control points, DEM-constrained clearance and illustrative sag.
// Public line descriptions, provenance and restrictions: lifts-sources.md.
import ways from './lifts-ways.js'
const notice='https://www.hstong.com/news/detail/26120310200556437'
const spec=[
 ['东海索道','白亭站','十八罗汉峰站',0x279169,189,'全长 6,638 米，高差 1,197 米。九天峰为中间转角站，未核实可上下客，不作换乘点。东门无步行上山替代线。年检：2027/1/4–23。'],
 ['云谷索道','云谷寺站','白鹅岭站',0x789a52,64,'后山入口，前往白鹅岭、始信峰一带。年检：2027/6/7–29。'],
 ['玉屏索道','慈光阁站','玉屏站',0x488578,68,'前山入口，连接慈光阁与玉屏楼、迎客松方向。年检：2027/2/17–3/5。'],
 ['太平索道','松谷站','丹霞站',0x4087a9,2,'北门方向，往复式大吊厢，跨越峡谷至丹霞峰下。','2026/12/14–29 年检停运'],
 ['西海地轨','排云溪站','天海站',0x8daa49,2,'西海大峡谷谷底至天海的有轨缆车，不是空中索道。','2026/12/1 起峡谷冬季封闭，恢复时间待公告']
]
export function lifts({T,scene,geo,height,places}){
 const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),axis=V(0,0,1),group=new T.Group(),lines=[],timers=[]
 const cube=new T.BoxGeometry(1,1,1),base=new T.MeshStandardMaterial({roughness:.76,metalness:.08}),stat=[],tmp=new T.Object3D()
 const slate=0x394947,wood=0x935f3c,ash=0x797d75,cream=0xe9ddc5,glass=0x2c5054,metal=0x697974,light=0xc4cec7
 scene.add(group); group.name='索道与地轨'
 function block(p,w,h,d,c,q){
   tmp.position.copy(p);tmp.scale.set(w,h,d);tmp.quaternion.copy(q);tmp.updateMatrix()
   stat.push([tmp.matrix.clone(),new T.Color(c)])
 }
 function beam(a,b,w,h,c){const dir=b.clone().sub(a);block(a.clone().lerp(b,.5),w,h,dir.length(),c,new T.Quaternion().setFromUnitVectors(axis,dir.normalize()))}
 function frame(p,dir){
   const q=new T.Quaternion().setFromAxisAngle(up,Math.atan2(dir.x,dir.z))
   const point=(...xyz)=>V(...xyz).applyQuaternion(q).add(p)
   function box(x,y,z,w,h,d,col,roll=0){block(point(x,y,z),w,h,d,col,q.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,roll)))}
   return {point,box}
 }
 const station=stationBuilder(T,group,height)
 const pylon=towerBuilder(T,group,height)
 spec.forEach(([name,a,b,col,n,desc,closed=false],i)=>{
  const train=i===4,wide=i===3,offset=wide?6:3.7,drop=wide?5.6:3.4,pts=ways[i].map(([lon,lat])=>{const {x,z}=geo(lon,lat); return V(x,height(x,z),z)})
  const last=pts.length-1,stationAt=j=>!j||j===last||(!i&&j===11)
  const tangent=(ps,j)=>ps[Math.min(ps.length-1,j+1)].clone().sub(ps[Math.max(j-1,0)]).setY(0).normalize()
  const ground=(v)=>height(v.x,v.z)
  const normal=dir=>V(dir.z,0,-dir.x)
  let samples=[],spans=[]
  function stationHeight(j){
    const dir=tangent(pts,j),side=normal(dir)
    const hw=[16,11,13,16.5,7][i],hd=[19,15,9.5,16,8][i]
    let top=ground(pts[j])
    for(const x of [-hw,0,hw])for(const z of [-hd,0,hd]){
      top=Math.max(top,ground(pts[j].clone().addScaledVector(dir,z).addScaledVector(side,x)))
    }
    return top+(train?1.4:5.65)
  }
  if(train){
    // DEM-constrained inclined guideway, supported above relief.
    const start=pts[0],end=pts[last],dir=tangent(pts,0),side=normal(dir)
    for(let k=0;k<=160;k++){
      const v=start.clone().lerp(end,k/160);v.y=Math.max(v.y+2.3,ground(v)+2.3)
      samples.push(v)
    }
    samples[0].y=stationHeight(0);samples[160].y=stationHeight(last)
    for(let n=0;n<36;n++)for(let k=1;k<160;k++)samples[k].y=Math.max(samples[k].y,(samples[k-1].y+samples[k+1].y)/2)
    samples.forEach((p,k)=>{
      const {box}=frame(p,dir),h=p.y-ground(p)
      if(k%5===0)box(0,-h*.5,0,2,h+1,1.8,ash)
      if(k===0||k===160)station(p,k?dir.clone().negate():dir,i,false,k?b:a,!!k)
      if(!k)return
      const q=samples[k-1]
      beam(p.clone().addScaledVector(up,-.7),q.clone().addScaledVector(up,-.7),2.7,.9,slate)
      for(let s of [-1,1])beam(p.clone().addScaledVector(side,s*.86),q.clone().addScaledVector(side,s*.86),.22,.22,light)
      for(let r=0;r<3;r++) {let v=p.clone().lerp(q,r/3);frame(v,dir).box(0,-.16,0,3.1,.18,.33,wood)}
    })
  }else{
    pts.forEach((p,j)=>{p.y=stationAt(j)?Math.max(p.y+8,stationHeight(j)):p.y+(wide?41:24)})
    for(let j=0;j<last;j++){
      let p=pts[j],q=pts[j+1],length=p.clone().sub(q).setY(0).length(),sag=Math.min(65,length*.037),side=normal(tangent([p,q],0))
      const m=Math.ceil(length/5)
      for(let k=1;k<m;k++){
        let f=k/m,v=p.clone().lerp(q,f)
        let floor=Math.max(ground(v.clone().addScaledVector(side,offset)),ground(v.clone().addScaledVector(side,-offset)),ground(v))
        let lack=floor+drop+3+sag*4*f*(1-f)-v.y
        if(lack>0){
          // Keep station datum fixed: in an unmapped span the clearance envelope is schematic.
          if(stationAt(j)&&f>.06)q.y+=lack/f
          else if(stationAt(j+1)&&f<.94)p.y+=lack/(1-f)
          else if(!stationAt(j)&&!stationAt(j+1)){p.y+=lack;q.y+=lack}
        }
      }
      keepAboveTerrain(height,p,q,sag,tangent([p,q],0),side,offset,drop,wide,stationAt(j),stationAt(j+1))
      spans.push({sag,m:Math.max(12,Math.ceil(length/15))})
    }
    pts.forEach((p,j)=>{
      const dir=tangent(pts,j)
      if(stationAt(j))station(p,j===last?dir.clone().negate():dir,i,j===11&&!i,!j?a:j===last?b:"九天峰站",j===last)
      else {
         const d=pts[j+1].clone().sub(pts[j-1])
         pylon(p,dir,i,j,d.y/Math.max(1,Math.hypot(d.x,d.z)))
      }
      if(j===last)return
      const {sag,m}=spans[j]
      for(let k=0;k<m;k++){
        const t=k/m,v=p.clone().lerp(pts[j+1],t);v.y-=sag*4*t*(1-t)
        samples.push(v)
      }
    })
    samples.push(pts[last])
    for(let s of [-1,1]){
      const rope=samples.map((p,j)=>p.clone().addScaledVector(normal(tangent(samples,j)),s*offset))
      for(let k=1;k<rope.length;k++)beam(rope[k-1],rope[k],.155,.155,slate)
    }
  }
  let lengths=[0],total=0
  for(let j=1;j<samples.length;j++){total+=samples[j-1].distanceTo(samples[j]);lengths.push(total)}
  const headings=samples.map((p,k)=>tangent(samples,k))
  function locate(t,side=1){
    let dist=Math.max(0,Math.min(1,t))*total,lo=0,hi=lengths.length-1
    while(hi-lo>1){let mid=(hi+lo)>>1;if(lengths[mid]<=dist)lo=mid;else hi=mid}
    const k=(dist-lengths[lo])/(lengths[hi]-lengths[lo]),p=samples[lo].clone().lerp(samples[hi],k),dir=samples[hi].clone().sub(samples[lo]).normalize()
    if(train)p.y+=1.65
    else{
       // Same interpolation on each cable as the visible line segments.
       dir.copy(headings[lo]).lerp(headings[hi],k)
       p.addScaledVector(normal(dir),side*offset);dir.normalize();p.y-=drop
    }
    return {p,dir}
  }
  const cars=new T.InstancedMesh(cabinGeometry(T,i,col),cabinMaterial(T),n)
  cars.userData.line=i;cars.castShadow=cars.receiveShadow=true
  cars.frustumCulled=false;cars.name=name
  const levels=cabinLevels(T,group,cars,i,n)
  const embellish=carDress(T,group,i,n)
  const loop=cycleCars(T,{total,offset,train,wide,locate})
  let forced=null,stamp=0,phase=0,oldForced=null
  const line={name,a,b,desc,closed,index:i,facts:cableFacts[i],cars,pose:locate,cycle:loop,source:train?'https://kandian.sina.cn/article_1738344643_679d08c301901yhvl.html':notice,at:t=>locate(t).p,ride:(t,down=false)=>{forced=t===null?null:down?1+loop.at(t):loop.at(t)},length:total,anchors:pts,samples}
  lines.push(line)
  timers.push((time,eye,camera)=>{
    const halted=closed||line.closed||line.sim
    const dt=stamp?Math.min(.35,Math.max(0,time-stamp)):0
    stamp=time
    if(!halted){
       if(forced!=null)phase=forced
       else if(oldForced==null)phase=(phase+dt*(wide?8:5.6)/loop.half)%2
    }
    oldForced=forced
    for(let j=0;j<n;j++){
      const u=(phase+2*j/n)%2,{p,dir}=loop.phase(u)
      tmp.position.copy(p);tmp.scale.setScalar(1)
      orientCar(T,tmp,dir,train)
      tmp.updateMatrix();cars.setMatrixAt(j,tmp.matrix)
    }
    cars.instanceMatrix.needsUpdate=true
    levels(eye,camera)
    embellish(eye,cars)
  })
 })
 const bulk=new T.InstancedMesh(cube,base,stat.length)
 stat.forEach(([m,c],j)=>{bulk.setMatrixAt(j,m);bulk.setColorAt(j,c)})
 bulk.name='站房 · 支架 · 缆绳 · 地轨';group.add(bulk)
 const update=(time,eye,camera)=>{for(const f of timers)f(time,eye,camera)}
 update(0)
 return {group,lines,update}
}


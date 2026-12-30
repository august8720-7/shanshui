// Local axes are those used by the station builder: positive local Z faces
// the open line. Offsets are composition choices, not navigable destinations.
const poses={
 '白亭站':       [[0,-.6,-2,53,31,-65],[0,-.2,1,-51,24,54],[0,-2,-19,-16,7.4,-36]],
 '九天峰站':     [[0,-1,0,46,37,71],[0,-.31,0,-58,26,-43],[0,-.46,0,82,56,3]],
 '十八罗汉峰站': [[0,-2,-2,58,35,56],[0,-2,-8,-42,18,-44],[0,-1,0,25,11,39]],
 '云谷寺站':     [[-9,-.3,-7,60,35,-77],[-5,.2,-3,-57,34,66],[-6,-3,-25,-11,9,-47]],
 '白鹅岭站':     [[0,-2,-3,42,26,56],[0,-1,-7,-37,20,-49],[0,-1,0,-19,19,43]],
 '慈光阁站':     [[3,1,-2,-44,25,-66],[2,.86,0,58,27,53],[5,1,-16,14,12,-44]],
 '玉屏站':       [[0,-1,0,32,20,36],[0,-2,-3,-28,15,-34],[0,-1,0,10,13,34]],
 '松谷站':       [[0,1,-4,-51,22,-78],[0,1,-3,68,29,45],[0,-2,-17,-9,8,-47]],
 '丹霞站':       [[-5,-1,0,50,32,60],[-6,-1,-5,-55,26,-45],[0,-2,2,-20,13,44]],
 '排云溪站':     [[0,2.5,0,44,27,-26],[0,1.9,0,-36,22,37],[1,2.4,0,29,6,-9]],
 '天海站':       [[0,1.9,0,-36,22,28],[0,1.7,0,29,13,-29],[0,2.4,0,22,9,23]]
}
export function stationBasis(line,name){
 const a=line.anchors,index=name===line.b?a.length-1:name===line.a?0:11
 const p=index===0?line.samples[0]:index===a.length-1?line.samples.at(-1):a[index]
 const dir=a[Math.min(index+1,a.length-1)].clone().sub(a[Math.max(index-1,0)]).setY(0).normalize()
 if(index===a.length-1)dir.negate()
 function relative(x,y,z){return p.clone().set(dir.z*x+dir.x*z,y,dir.z*z-dir.x*x)}
 function point(x,y,z){return relative(x,y,z).add(p)}
 return {p,dir,point,relative}
}
export function clearEye(height,at,vector,extra=1.45){
 let offset=vector.clone(),elevation=offset.y
 const steps=Math.ceil(Math.max(8,offset.length()/1.6))
 for(let i=1;i<=steps;i++){
    const t=i/steps,x=at.x+offset.x*t,z=at.z+offset.z*t
    const soft=Math.min(extra,t*offset.length()*.25)
    elevation=Math.max(elevation,(height(x,z)+soft-at.y)/t)
 }
 offset.y=elevation;return offset
}
export function stationFrame(height,line,name,slot=0,bias=1){
 const {point,relative}=stationBasis(line,name),[x,y,z,dx,dy,dz]=poses[name][slot]
 const at=point(x,y,z),base=relative(dx,dy,dz).multiplyScalar(bias)
 let offset=clearEye(height,at,base,3.8)
 // In steep gullies, do not lift the view so high that it degenerates into a
 // roof plan. Try a modest yaw on the same side before accepting the higher arc.
 if(offset.y>Math.abs(base.y)*1.29){
    for(let yaw of [-.29,.29,-.57,.57]){
       const r=base.clone().applyAxisAngle(relative(0,1,0),yaw)
       const test=clearEye(height,at,r,3.8)
       if(test.y+Math.abs(yaw)*2<offset.y)offset=test
       if(offset.y<=base.y*1.08)break
    }
 }
 return {at,offset}
}
// Prevent only illustrative generic trees from clipping the models. The extra
// margin follows the track in plan when the terrain comes near the car.
export function cableClearings(lines,height){
 const store=[]
 for(let line of lines){
   if(line.index===1){
      const {point}=stationBasis(line,line.a)
      for(let z of [-10,-22,-31])for(let x of [-24,-12,0]){const p=point(x,0,z);store.push([p.x,p.z,11])}
   }
   for(let t of line.anchors){
     if(line.index!==4)store.push([t.x,t.z,line.index===3?11:7])
   }
   const end=Math.ceil(line.length/6.8)
   for(let j=0;j<=end;j++){
     let u=j/end,q=line.pose(u,1),other=line.pose(u,-1)
     if(line.index!==4&&Math.min(q.p.y-height(q.p.x,q.p.z),other.p.y-height(other.p.x,other.p.z))>23.6)continue
     const mid=q.p.clone().lerp(other.p,.5)
     store.push([mid.x,mid.z,line.index===4?7:line.index===3?13:9])
   }
 }
 return store
}


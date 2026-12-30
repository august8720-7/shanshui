// Low dark-clay trim below the existing top ridge. A01 added end ornaments;
// matching WebGL frames found duplicate peaks. Keep the older end ornaments.
import {Model} from '../../src/mesh.js'
import {shade,rng} from '../../src/math.js'

export const gateRidges=[
 ['wuzhuang','浴鹄湾 · 武状元坊',-1078.72,1870.03,.183,1.19],
 ['court','浴鹄湾 · 苑墙与竹园',-1077.39,1759.9,.764,.85]
].map(Object.freeze)
export const ridgeByName=new Map(gateRidges.map(x=>[x[1],x]))
const color={base:0x48535a,rim:0x646d6c,shade:0x3c454c,cap:0x5b6569}
export function gateRidge(w,group,mesh,s,mats){
 if(!group||!mesh.isMesh||!mats||group.position.lengthSq()>1e-10||mesh.position.lengthSq()>1e-10)return null
 const [id,,x,z,angle,k]=s
 const a=Math.cos(angle),b=Math.sin(angle),W=7.16*k*.71*.5
 const y=w.ground(x,z)+(1.20+4.14)*k
 const p=mesh.geometry.getAttribute('position'),uv=mesh.geometry.getAttribute('uv')
 if(!p||!uv)return null
 function point(u,side,h){return [x+a*u-b*side,y+h,z+b*u+a*side]}
 const lip=t=>.46*Math.pow(Math.abs(t),3)
 // Read from the indexed source, not just the config: all nine spine
 // samples have to coincide to prevent stale decoration after a rebuild.
 let snap=0
 for(let step=0;step<=8;step++){
  const u=step*.25-1
  const target=point(u*W,0,lip(u))
  let found=Infinity
  for(let i=0;i<p.count;i++){
   if(Math.abs(uv.getY(i))>.0002)continue
   const s=Math.hypot(p.getX(i)-target[0],p.getY(i)-target[1],p.getZ(i)-target[2])
   if(s<found)found=s
  }
  if(found>.004)return null
  snap=Math.max(snap,found)
 }
 function crown(u,r,h){
  const v=u/W,a=Math.min(1,(v+1)*.5)*8,i=Math.min(7,Math.floor(a))
  const dy=lip(i*.25-1)*(1-(a-i))+lip((i+1)*.25-1)*(a-i)
  return point(u,r*k,dy+h*k)
 }
 const kit=new Model(),sleeve=kit.solid,rng01=rng(78412+Math.round(k*931))
 const here=W-.367*k,cuts=Math.round(here*2/.253)
 const height=.179,width=.148
 for(let j=0;j<cuts;j++){
  const u=here*(j/cuts*2-1)+.0018,v=here*((j+1)/cuts*2-1)-.0018
  const d=rng01(.87,1.115),cap=(z,q,h)=>crown(z,q,h+.006*Math.sin(j*.74))
  for(const side of [-1,1]){
   // The base slips around, rather than above, the existing .16 m beam.
   sleeve.quad(cap(u,side*.148,.041),cap(v,side*.148,.041),cap(v,side*.16,.097),cap(u,side*.16,.097),shade(color.base,d))
   sleeve.quad(cap(u,side*.16,.097),cap(v,side*.16,.097),cap(v,side*.141,.152),cap(u,side*.141,.152),shade(color.shade,d*.968))
   sleeve.quad(cap(u,side*.141,.152),cap(v,side*.141,.152),cap(v,side*.142,.169),cap(u,side*.142,.169),shade(color.rim,d))
   sleeve.quad(cap(u,side*.142,.169),cap(v,side*.142,.169),cap(v,0,height),cap(u,0,height),shade(color.cap,d))
   if(j%4===0&&Math.min(j,cuts-1-j)>2){
    // Shallow pressed registers are original geometric marks, no heraldry.
    const h=.118,c=(u+v)*.5,res=((v-u)*.32)
    sleeve.tri(cap(c-res,side*.143,h),cap(c,side*.146,h+.026),
     cap(c+res,side*.143,h),shade(color.rim,d*.763))
   }
  }
 }
 const root=kit.build(mats,'屋脊 · '+id,false)
 root.userData.finish05Overlay=true
 root.traverse(o=>{if(o.isMesh){o.userData.finish05Overlay=true;o.userData.range=142}})
 return {object:root,id,seams:cuts,snap,maxRise:.185*k}
}


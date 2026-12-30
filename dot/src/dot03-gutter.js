// 西泠桥 · A removable bed of small dressed pavers in the exposed seam
// between the original bridge landing, path and hexagonal pavilion base.
// Deliberately recessed below the existing pavement. Not a new deck, path,
// contact or survey. If any of its three hosts change, skip this piece.
import {Batch} from './mesh.js'
import {parallel,shade} from './math.js'
import * as T from 'three'
import {stamp} from '../field/dot03-heritage/anchors.js'
import {known} from '../field/dot03-heritage/hosts.js'

function line([x,z],[u,v]){
 const m=(v-z)/(u-x),c=z-m*x
 return {m,c,at:a=>m*a+c}
}
const joint=(A,B)=>(B.c-A.c)/(A.m-B.m)
const valid=(x,y)=>Math.abs(x-y)<.0001
export function pavingGap(w,R,landings){
 if(!landings)return null
 const arm=w.paths[3496],bridge=w.paths[118],road=w.paths[9]
 if(stamp('p',arm)!=='99265566'||stamp('p',bridge)!=='b0734e37'||stamp('p',road)!=='898869c3')return null
 const host=landings.all.find(a=>a.label==='慕才亭'&&valid(a.x,-797.6)&&valid(a.z,-1018.6))
 if(!host||host.cap.length!==6||!valid(host.y,1.255))return null
 const lineX=Math.max(...host.cap.map(p=>p.x))
 if(!valid(lineX,-795.07813402418))return null
 const a=arm.segments.at(-1),r=road.segments.at(-1),b=bridge.segments[0]
 const upper=line(parallel(a,0,-arm.w*.5),parallel(a,a.len,-arm.w*.5))
 // Match the current bridge threshold, not the 6.8 m asphalt rectangle.
 const lower=line(parallel(r,r.len-2.31,road.w*.5),parallel(b,.062,bridge.w*.5-.089))
 const left=lineX-.014,right=joint(upper,lower),pad=.017
 if(right-left<.425||right-left>.49)return null
 const y=w.ground(left,upper.at(left))
 if(!valid(y,1.12))return null
 const mesh=new Batch(),up=[0,1,0]
 const at=(x,t,height)=>{
  const h=upper.at(x)+pad,l=lower.at(x)-pad
  return [x,y+height,l+(h-l)*t]
 }
 // Dark mineral grout below the five rows, the deepest part of the joint.
 mesh.quad(at(left,0,.014),at(right,0,.014),at(right,1,.014),at(left,1,.014),0x726d62,.52,1.44,up)
 const rows=[5,4,3,2,1],inks=[0xafa89d,0xbcbcb0,0xbaa990,0xc7c3b7,0xaba998]
 for(const [i,n] of rows.entries()){
  const x0=left+(right-left)*i/5+.0018,x1=left+(right-left)*(i+1)/5-.0018
  for(let j=0;j<n;j++){
   const t0=(j+.014)/n,t1=(j+.986)/n
   const color=shade(inks[(i*3+j*2)%5],.985-.03*Math.sin(j+i*1.4))
   const height=.033+.0015*Math.cos(j+i*.72)
   const ring=[at(x0,t0,height),at(x1,t0,height),at(x1,t1,height),at(x0,t1,height)]
   const side=ring.map(([x,_,z])=>[x,y+.014,z])
   const centre=[(x0+x1)/2,0,(ring[0][2]+ring[1][2]+ring[2][2]+ring[3][2])/4]
   const top=ring.map(([x,h,z])=>[.951*x+.049*centre[0],h+.0025,.959*z+.041*centre[2]])
   mesh.quad(...top,color,.144,.283,up,i*.155,j*.255)
   for(let k=0;k<4;k++){
    const t=(k+1)%4
    mesh.quad(side[k],side[t],ring[t],ring[k],shade(color,.55),.13,.041)
    mesh.quad(ring[k],ring[t],top[t],top[k],shade(color,.87),.13,.019)
   }
  }
 }
 for(let i=0;i<mesh.pos.length;i+=3){
  const x=mesh.pos[i],z=mesh.pos[i+2]
  if(Math.abs(w.ground(x,z)-y)>.0001||w.lake(x,z))return null
 }
 const root=new T.Group(),o=new T.Mesh(mesh.geometry(),R.mats.slab)
 root.add(o)
 root.name='慕才亭 · 三角石缝'
 o.userData.key='slab';o.userData.range=42
 const obj={root,host,left,right,upper,lower,
  update(){
   const active=R.refined?.entries?.get('xiling')?.active
   root.visible=!!host.root.parent&&host.root.visible&&(!active||!!known.xiling?.includes(active.sha256))
  },
  dispose(){o.geometry.dispose();root.removeFromParent()}
 }
 obj.update();return obj
}


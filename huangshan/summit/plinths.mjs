import {buildings} from '../v15/site/models-geometry.js'
import {hotelBounds} from '../v15/site/hotel-bounds.js'
import {T,Model,finish,rng,shade} from './craft.mjs'
import {pine} from './pines.mjs'
import {tufts} from './botany.mjs'
import {fragment} from './geology.mjs'

// 【推断】GLO-30 and a horizontal hotel datum leave tall exposed foundation
// walls. Step the lower stone courses up the actual slope. Decorative
// screens and planting stop outside the walking envelope. No new doors.
export function plinths(scene,mats,land,graph){
 const root=new T.Group();root.name='山庄 · 退台、格栅与石根';scene.add(root)
 const {height}=land
 const clear={allowRestricted:true}
 for(const [key,hotel] of Object.entries(hotelBounds)){
   const ring=buildings[key]
   if(!ring||key==='1320213401'||!Number.isFinite(hotel.level))continue
   const mdl=new Model(),r=rng(+key)
   const wall=mdl.mat('tile'),band=mdl.mat('stone'),timber=mdl.mat('timber')
   const dark=mdl.mat('bronze'),scrub=mdl.mat('granite'),platform=hotel.level
   const outward=ring.reduce((sum,[x,z],i)=>sum+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0)<0?1:-1
   function bay(a,b){
     const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
     if(length<2.8)return
     const X=dx/length,Z=dz/length,nx=-Z*outward,nz=X*outward
     const az=Math.atan2(Z,X)
     const at=(t,k)=>[a[0]+X*t+nx*k,a[1]+Z*t+nz*k]
     const n=Math.max(1,Math.round(length/3.21)),w=length/n
     const elevation=3.176
     function block(mat,t,y,d,width,high,thick,col,scale=2.88){
       const [x,z]=at(t,d)
       mat.box(x,y,z,width,high,thick,col,az,scale)
     }
     for(let j=0;j<n;j++){
       const along=(j+.5)*w,[x,z]=at(along,.37)
       const y=height(x,z),exposed=platform-y
       const near=graph.nearest(x,z,6.21,true)
       const room=near?near.gap-near.edge.width*.5:7
       if(exposed<2.792||room<.488)continue
       const levels=Math.min(7,Math.ceil(exposed/elevation))
       const grey=shade(0xb7ac98,r(.861,1.044))
       for(let i=0;i<levels;i++){
         const high=platform-i*elevation-.097,mid=high-elevation*.5
         const d=Math.min(.109+i*.084,room*.42)
         const damp=i>=levels-2
         const stone=damp?shade(grey,.721):grey
         block(wall,along,mid,d-.097,w-.009,elevation+.023,.52,stone)
         block(band,along,high-.101,d+.164,w+.036,.183,.656,0x62605c)
         block(band,along,high-.232,d+.313,w+.021,.069,.31,0x8f8171)
         if(!damp&&i%3!==1&&room>.75){
           block(dark,along,mid,d+.222,w*.679,1.711,.103,0x303f3d)
           for(let l=-4;l<=4;l++){
             const a=along+l*w*.073
             block(timber,a,mid+.023,d+.294,.092,1.831,.121,0x805b3a)
           }
           block(band,along,mid-.939,d+.347,w*.738,.142,.31,0x918674)
           block(dark,along,mid+.954,d+.344,w*.746,.129,.429,0x343c3c)
         }
         if(i%2&&room>1.31&&j%3!==1&&mid>y+1.7){
           block(band,along,mid-.82,d+.52,w*.877,.649,.83,0x7e7465)
           block(dark,along,mid-.501,d+.528,w*.825,.067,.764,0x5f5138)
           for(let l=0;l<6;l++){
             const [px,pz]=at(along+w*r(-.393,.393),d+r(.56,.976))
             tufts(mdl,px,mid-.551,pz,r(.42,.972),~~r(1,876453))
           }
         }
         block(band,along-w*.5,mid,d+.269,.289,elevation+.081,.281,damp?0x706853:0x91826b)
       }
       if(room<1.85)continue
       const [u,v]=at(along,1.129)
       const bed=height(u,v)
       const size=r(.773,1.68)
       fragment(scrub,u,bed-.19,v,size,~~r(1,93607),r(1.239,2.121))
       if(room>3.1&&j%3===0){
         const [a,b]=at(along,1.81)
         pine(mdl,a,height(a,b),b,r(3.996,7.893),~~r(1,99392),az+outward*1.223)
       }
       for(let l=0;l<8;l++){
         const [a,b]=at(along+r(-1.3,1.307),r(.86,2.185))
         if(graph.look(a,b,1.75,clear))continue
         tufts(mdl,a,height(a,b)-.11,b,r(.663,1.52),~~r(1,75631))
       }
     }
   }
   for(let j=0;j<ring.length;j++)bay(ring[j],ring[(j+1)%ring.length])
   if(mdl.sheets.tile.ind.length)finish(mdl,mats,root,hotel.name+' · 石台基')
 }
 return root
}

// Decorative tower silhouettes at imported OSM anchors. Shape, height,
// lattice, components and material are artistic, never surveyed structures.
import {kit,finish} from './models-kit.js'
const {iron,ashlar,paving,granite}=finish
const signs=[-1,1]
export function towerBuilder(T,group,height){
 const K=kit(T),{V,local,box:B,beam,transform,lathe,post}=K
 const beam2=(a,b,s,col,n=4)=>beam(a,b,s,s,col,iron,n)
 return function mast(p,dir,index,location,tangent){
  const angle=-Math.atan2(dir.x,dir.z),wide=index===3
  local(p.x,p.y,p.z,angle)
  const r=wide?6:3.7
  const stone=0xa9a493,body=[0x718987,0x6c838a,0x778a79,0x438677][index],rim=0xa7b6b2
  const shoe=[0x485859,0x445c65,0x58655c,0x296153][index],edge=0x344747,rail=0xb2bcb4
  const floor=(x,z)=>{let a=transform(x,0,z);return height(a.x,a.z)-p.y}
  function foot(x,z,r){
    let lo=Infinity,hi=-Infinity
    for(let s of signs)for(let t of signs){let y=floor(x+r*s,z+r*t);lo=Math.min(lo,y);hi=Math.max(hi,y)}
    const y=hi+.38,b=lo-1
    B(x,(y+b)*.5,z,r*1.90,y-b,r*1.90,stone,ashlar)
    B(x,y-.05,z,r*2,.23,r*2,0xb6b5ab,paving)
    B(x,y+.12,z,r*1.43,.11,r*1.43,shoe,iron)
    return y+.15
  }
  if(wide){
    // The two large reciprocating cars use a taller open, green lattice.
    const spread=Math.min(5.2,2.4-.043*floor(0,0))
    const bases=new Map()
    for(let sx of signs)for(let sz of signs)bases.set(sx*3+sz,V(sx*spread,foot(sx*spread,sz*spread,1.1),sz*spread))
    for(let sx of signs)for(let sz of signs){
       const a=bases.get(sx*3+sz),b=V(sx*1.34,-1.08,sz*1.34)
       beam(a,b,.31,.22,body,iron,4)
       const k=Math.max(5,Math.floor(-a.y/4.3))
       // Each bend is anchored to the paired main struts, not a floating box.
       for(let axis of ['x','z']){
          const other=bases.get(axis==='x'?-3*sx+sz:3*sx-sz)
          const tip=b.clone();tip[axis]*=-1
          for(let n=0;n<k;n++){
             const A=a.clone().lerp(b,n/k),B=other.clone().lerp(tip,(n+1)/k)
             beam2(A,B,.103,body)
             if((axis==='x'?sx:sz)>0)
                beam2(a.clone().lerp(b,(n+1)/k),B,.106,shoe)
          }
       }
    }
    B(0,-1.05,0,3.78,.58,3.61,shoe,iron)
    B(0,1.292,0,r*2+1.34,1.042,1.24,body,iron)
    for(let sx of signs)for(let sz of signs){
       beam2(V(sx*1.487,-4,sz*.51),V(sx*2.48,1.14,sz*.51),.18,shoe)
       beam2(V(sx*2.41,1.17,sz*.51),V(sx*1.03,2.87,sz*.51),.115,body)
    }
    B(0,2.81,0,2.93,.278,1.47,body,iron)
  }else{
    const y=foot(0,0,1.72),w=Math.min(1.21,.54-.013*y)
    lathe(0,0,0,[[y,w+.091],[y+.38,w+.091],[y+.43,w],[y*.56,.55+(w-.55)*.56],[-1.04,.569],[-.558,.617]],[shoe,rim,body,body,shoe],iron,14,.962)
    for(let n of [.16,.52,.86]){
       const Y=y*(1-n)-.92*n,d=w*(1-n)+.57*n+.034
       lathe(0,Y,0,[[0,d],[.063,d+.018],[.124,d],[.182,d]],[edge,rim,shoe],iron,14)
    }
    // Recessed face with a run of narrow, brushed aluminium rungs.
    for(let sx of signs)beam2(V(sx*.255,y,w+.07),V(sx*.255,.98,.638),.044,rim)
    let k=Math.floor(-y/.516)
    for(let n=0;n<k;n++){
       const v=(n+.65)/k
       B(0,y*(1-v)+.98*v,(w+.07)*(1-v)+.638*v,.564,.041,.046,rail,iron)
    }
    for(let j=0;j<9;j++){
       let phi=j*2*Math.PI/9
       post(w*.916*Math.cos(phi),y+.234,w*.916*Math.sin(phi),.068,.45,edge,iron,6)
    }
    B(0,-.979,0,2.48,.698,1.221,shoe,iron)
    B(0,-.254,0,2.318,.813,1.025,body,iron)
    B(0,.393,0,r*2+.945,.598,.908,body,iron)
    B(0,.687,0,r*2+1.028,.104,.973,rail,iron)
    for(let sx of signs)for(let sz of signs)
       beam2(V(sx*.346,-2.982,sz*.398),V(sx*2.531,.363,sz*.398),.154,body)
  }
  const y=wide?1.843:.818
  for(let s of signs){
     const t=s*(r-(wide?2.453:1.055))
     B(t,y,0,.873,.112,5.79,edge,iron)
     for(let z of [-2.647,-.933,.9,2.647]){
       B(t+s*.391,y+.513,z,.064,1.033,.064,rail,iron)
       beam2(V(t,y-.26,z),V(t,y+.01,z*.51),.077,body)
     }
     for(let h of [.576,1.01])
       B(t+s*.391,y+h,0,.069,.067,5.366,rail,iron)
     // A row of dark discs hints at a cradle, lightly pitched to the local line.
     const slope=Math.max(-.95,Math.min(.95,tangent))
     const x=s*r
     for(const end of [-1,1]){
        const a=V(x-s*.4,y*.544-.028,0),b=V(x-s*.4,y*.544-.028+end*slope*2.37,2.37*end)
        beam2(a,b,.121,body,6)
     }
     for(let j=-3;j<=3;j++){
       const z=j*.739,sl=wide?.31:.263
       const Y=(wide?.675:.263)+z*slope
       beam(V(x-.18,Y,z),V(x+.18,Y,z),sl,sl,edge,iron,9,true)
       beam(V(x-.208,Y,z),V(x+.208,Y,z),sl*.61,sl*.61,rim,iron,8,true)
     }
  }
  const mesh=K.flush(group,'索道支架 · '+index+' / '+location,'mast:'+index+':'+location)
  mesh.userData.line=index;mesh.userData.role='tower'
  mesh.geometry.computeBoundingSphere()
 }
}


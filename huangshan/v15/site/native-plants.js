// Illustrative alpine forms in local metres. Live in mesh batches, never add
// new points to routing. The same seed produces the same silhouette at any LOD.
import {finish,rng} from './models-kit.js'
const {timber,foliage,wildStone,leaf}=finish
const tau=2*Math.PI,golden=Math.PI*(3-Math.sqrt(5))
const material=[
 [0x294437,0x365337,0x4a632f,0x73833f,0x969748],
 [0x2e4638,0x365b41,0x586d3e,0x687c50,0x928747],
 [0x383e23,0x505729,0x627038,0x8b8841,0xb49a60],
 [0x294a44,0x2d5142,0x3c664a,0x5c794b,0x8c904b]
]
const granite=[0x928f87,0x827f74,0x69685e,0x9e998c,0x7f7d71,0x8a8e80,0x737371]
export function nursery(K,seed=120301){
 const {V,quad,tri,beam,oval}=K,r=rng(seed)
 const unit=(a,e=0)=>V(Math.cos(a),e,Math.sin(a))
 const wobble=x=>(r()-.5)*x
 function blade(o,unit,w,l,col,light=1,curve=true,arch=.28){
    const across=V(-unit.z,wobble(.36),unit.x).normalize()
    const root=o.clone(),mid=o.clone().addScaledVector(unit,l*.505),tip=o.clone().addScaledVector(unit,l)
    mid.y+=l*arch*.41
    tip.y-=l*r()*.128
    const A=mid.clone().addScaledVector(across,-w),B=mid.clone().addScaledVector(across,w)
    if(curve){
       const N=root.clone().lerp(A,.21),Q=root.clone().lerp(B,.21),T=tip.clone().lerp(A,.12),U=tip.clone().lerp(B,.12)
       quad(N,Q,B,A,col,foliage,[0,.4,0,.6,.51,1,.51,0],[.49*light,.56*light,.96*light,.83*light])
       quad(A,B,U,T,col,foliage,[.51,0,.51,1,1,.57,1,.43],[.83*light,.96*light,1.24*light,1.1*light])
    }else quad(root,B,tip,A,col,foliage,[0,.5,.53,1,1,.5,.38,0],[.48*light,.87*light,1.22*light,.95*light])
 }
 function shrub(x,y,z,w,h,berry=false,rich=true){
    const colors=material[Math.floor(r()*material.length)],dir=tau*r()
    const stems=rich?9:6,shrub=V(x,y,z)
    const slope=wobble(.125),rise=wobble(.115)
    // Bent winter twigs branch from a low, dark rosette. Each branch ends in
    // lighter clusters. No opaque sphere or crossed alpha quad underneath.
    for(let j=0;j<stems;j++){
       const a=dir+golden*j+wobble(.39),u=unit(a),inner=j<2,rho=inner?.12+.19*r():.39+.267*r()
       const tip=shrub.clone().addScaledVector(u,rho*w)
       tip.y+=h*((inner?.78:.63)+wobble(.355)+slope*u.x+rise*u.z)
       const base=shrub.clone().addScaledVector(u,w*.113);base.y-=Math.min(.145,h*.26)
       const elbow=base.clone().lerp(tip,.51).addScaledVector(unit(a-.49),w*.075)
       beam(base,elbow,w*.034,w*.016,0x3d382b,timber,4)
       beam(elbow,tip,w*.017,.0035,0x5a4732,timber,3)
       for(let b=0;b<(rich?4:3);b++){
          const top=b===0
          const v=a+(top?wobble(.35):(b%2?1:-1)*(.58+r()*1.1))
          const bud=top?tip:elbow.clone().lerp(tip,.86-b*.29)
          const fork=top?tip.clone().addScaledVector(unit(v,.45),w*.059):bud.clone().addScaledVector(unit(v,.25+r()*.64),w*(.107+r()*.185))
          if(!top){
             if(rich)beam(bud,fork,w*.009,w*.005,0x624731,timber,3)
             else{
                let e=V(w*.014,w*.011,w*.014)
                quad(bud,bud.clone().add(e),fork.clone().addScaledVector(e,.25),fork,0x605635,timber)
             }
          }
          const n=top?7:5
          for(let k=0;k<n;k++){
             const d=v+k*golden+wobble(.35),ang=(top?.14:-.084)+r()*.86
             const off=unit(d,ang).normalize().addScaledVector(u,.325).normalize()
             const org=bud.clone().lerp(fork,.35+.65*r())
             const len=w*((rich?.174:.235)+r()*(rich?.24:.256))
             const ix=Math.max(0,Math.min(4,Math.floor((top?1.4:.31)+r()*2.7+(k===0?.58:0))))
             blade(org,off,len*(.12+r()*.134),len,colors[ix],.68+.51*ang+(top?.19:0),rich&&(top||k===1))
          }
       }
       if(berry&&(j===1||r()>.73)){
          for(let i=0;i<3+(j%3);i++){
             const a=i*golden,p=tip.clone().addScaledVector(unit(a,.76+r()),w*.073)
             const b=w*(.027+r()*.013)
             oval(p.x,p.y,p.z,b,b*1.08,b,i%2?0xb34c27:0x892f24,leaf,5,3)
          }
       }
    }
 }
 // A jointed rock consists of planar flanks with worn chamfers and one
 // slanted, partially exfoliated crown. Adjacent slabs intersect underground.
 function boulder(x,z,s,h,id=0,y=0){
   const n=8+id%3,c=granite[id%granite.length],a0=r()*tau
   const leafBase=V(x,y,z),squash=.615+r()*.261,tilt=wobble(.376),dip=wobble(.242)
   const az=unit(a0),ac=unit(a0+Math.PI/2),p=2.65+r()*2.81,signed=v=>Math.sign(v)*Math.pow(Math.abs(v),2/p)
   const lean=.064+r()*.132,wind=wobble(.113),side=.11+r()*.235
   const profile=Array.from({length:n},(_,k)=>{
      let a=tau*(k+.12+wobble(.45))/n
      let u=signed(Math.cos(a))*(.669+r()*.206)
      let v=signed(Math.sin(a))*squash*(.777+r()*.181)
      let broken=(k===1||k===2?side:0)
      return {u,v,broken,lip:.67+r()*.246,cap:.44+u*tilt+v*dip+wobble(.095)-broken}
   })
   let prev
   const veins=s<.23?[[0,-.89,.82,.33],[.16,-.032,1,.68],[.8,.093,.87,1],[1,.12,.732,1.04]]:
     [[0,-.982,.75,.31],[.105,-.073,1,.61],[.524,.024,.922,.79],[.81,.044,.82,.95],[1,.065,.647,1.114]]
   for(let j=0;j<veins.length;j++){
      const [f,Y,W,light]=veins[j]
      const ring=profile.map(({u,v,broken,lip,cap})=>{
         const a=j>1?W*(.882+.24*lip):W
         const pt=leafBase.clone().addScaledVector(az,(u*a+f*lean)*s).addScaledVector(ac,(v*a+f*wind)*s)
         pt.y+=h*(Y+cap*f+(j===2?-broken:0))
         return pt
      })
      if(prev)for(let k=0;k<n;k++){
         const jn=(k+1)%n,lit=veins[j-1][3]
         quad(prev[k],ring[k],ring[jn],prev[jn],c,wildStone,null,[lit,light,light*(.98+profile[k].broken*.3),lit])
      }
      prev=ring
   }
   const top=leafBase.clone().addScaledVector(az,s*lean).addScaledVector(ac,s*wind)
   top.y+=h*(.551+wobble(.052))
   for(let k=0;k<n;k++)tri(prev[k],top,prev[(k+1)%n],c,wildStone,.98+.11*r())
 }
 function pine(x,y,z,s,a){
   const off=(dx,dy,dz)=>V(x+s*(dx*Math.cos(a)-dz*Math.sin(a)),y+s*dy,z+s*(dx*Math.sin(a)+dz*Math.cos(a)))
   const bark=0x493a2d,khaki=0x614d39
   const axis=[off(.04,-.39,.03),off(.08,.86,.092),off(-.173,1.68,.12),off(-.042,2.34,.14),off(.19,2.87,.157),off(.32,3.293,.216)]
   for(let i=0;i<axis.length-1;i++){
     const t=s*(.124-.019*i);beam(axis[i],axis[i+1],t,t-.018*s,bark,timber,9)
   }
   for(let i=0;i<14;i++){
      const j=Math.min(5,1+(i/3|0)),h=axis[j],u=i*2.399+a
      const length=s*(1.41-i*.077),tip=h.clone().add(V(length*Math.sin(u),s*(.23+r()*.46),length*Math.cos(u)))
      const elbow=h.clone().lerp(tip,.57);elbow.y-=s*.216
      beam(h,elbow,.06*s,.031*s,khaki,timber,6);beam(elbow,tip,.037*s,.014*s,khaki,timber,5)
      // Umbrellas are arranged like real fans: upward cups with pale needle
      // tips, irregular edges, and negative gaps between the branches.
      for(let j=0;j<6;j++){
         const d=j*golden+a+i,rim=.319+r()*.216
         let hub=tip.clone().addScaledVector(unit(d,wobble(.41)),rim*s)
         beam(elbow,hub,.021*s,.0067*s,bark,timber,4)
         for(let k=0;k<12;k++){
           const A=k*golden+u+wobble(.45),q=unit(A,.215+r()*.64)
           let len=s*(.156+r()*.226),t=hub.clone().addScaledVector(q,len*.46)
           t.y+=wobble(.112)*s
           const col=[0x244332,0x345331,0x4f6339,0x284739,0x688146][(j+k)%5]
           blade(hub,q,len*.29,len,col,1.02,false,.46)
           for(let l of [-1,1]){
             const dir=unit(A+.59*l,.503+r()*.51)
             blade(t,dir,len*.166,len*(.534+r()*.333),col,.924+r()*.332,false,.56)
           }
         }
      }
   }
 }
 return {pine,shrub,blade,boulder}
}


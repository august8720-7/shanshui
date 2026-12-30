import {instanceWindow} from './instance-window.js'
// Short-distance enrichment. All decorative plants stay outside the existing
// walk network. A shared seed for each road chunk avoids changing distant scenes.
import {roadsideFinish,outcropNormals} from './alpine-finish.js'
import {kit,rng} from './models-kit.js'
import {brush} from './alpine-garden.js'
import {buildings} from './models-geometry.js'
import {landmarkClearings} from './landmark-views.js'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),tau=Math.PI*2
export function roadside({T,height,group,roads,places,geo,soil}){
 const roots=new T.Group();roots.name='近景 · 岩隙、松针与山蕨';group.add(roots)
 const lite=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4||matchMedia('(max-width:620px)').matches
 const K=kit(T),{V}=K,random=rng(975031),mat=roadsideFinish(T,lite)
 const {boulder,wisps,fern,shrub,meadow}=brush(K,975031)
 let meshes=[],radii=[]
 function pool(label,cap){
   let m=new T.InstancedMesh(outcropNormals(T,K.geometry()),mat,cap)
   m.name=label;m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=true
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3)
   m.instanceColor.setUsage(T.DynamicDrawUsage)
   // Exact horizontal support radius, including off-centre stems and stones.
   let r=0,attr=m.geometry.attributes.position
   for(let j=0;j<attr.count;j++)r=Math.max(r,Math.hypot(attr.getX(j),attr.getZ(j)))
   roots.add(m);meshes.push(m);radii.push(r)
 }
 for(let j=0;j<3;j++){
   boulder(0,0,.872,.825+j*.266,j)
   boulder(.61,-.47,.432,.417,j+1)
   wisps(-.334,.409,.48,j===0)
   for(let u=0;u<7;u++){
      const angle=.66*j+2.39996*u,r=.486+.246*random()
      const s=.072+random()*.139,px=Math.cos(angle)*r,pz=Math.sin(angle)*r*.961
      boulder(px,pz,s,s*(.723+random()*.628),u+j,-.038)
      if(u%2===1)wisps(px,pz,.125+random()*.179,j===0,5)
   }
   pool('斜坡花岗岩 '+(j+1),190)
 }
 for(let j=0;j<2;j++){
   for(let i=0;i<4;i++)fern(0,0,.458+random()*.427,i*2.38+j*2.154,4+i%2)
   wisps(-.165,.165,.33,j===0,6);pool('山蕨 '+(j+1),168)
 }
 for(let k=0;k<2;k++){
   wisps(0,0,.53,k===0,14)
   wisps(.145,-.141,.366,k===1,8)
   pool('草丛 '+(k+1),500)
 }
 shrub(0,0,0,.529,.712,false,false);pool('草木萌芽',160)
 for(let i=0;i<5;i++)boulder(Math.sin(i*2.399)*.41,Math.cos(i*2.399)*.36,.062+random()*.114,.064+random()*.136,3+i)
 pool('碎石堆',150)
 for(let k=0;k<3;k++){
    boulder(.025,.065,.85,1.62+k*.43,3+k,-.15)
    boulder(-.42,-.23,.583,1.19+k*.243,k,-.114)
    boulder(.527,.121,.417,.858,k+2,-.047)
    for(let i=0;i<6;i++){
      let a=i*2.399+.23*k
      boulder(Math.sin(a)*.825,Math.cos(a)*.718,.156+random()*.151,.28+random()*.367,i,.036)
    }
    pool('山径岩脊 '+(k+1),48)
 }
 for(let k=0;k<2;k++){
    for(let i=0;i<14;i++){
       const x=Math.cos(i*2.399+k)*(.12+random()*.31),z=Math.sin(i*2.399+k)*(.12+random()*.31)
       boulder(x,z,.062+random()*.11,.057+random()*.086,1+i,-.024)
       if(i%4===0)wisps(x,z,.29+random()*.139,k>0,5)
    }
    pool('落岩与草根 '+(k+1),58)
 }
 for(let i=0;i<3;i++){
   meadow(0,0,.37+.038*i,i)
   pool('冬草与落叶 '+(i+1),190)
 }
 // Spatial hashing keeps growth out of all corridors, not just the active edge.
 const index=new Map(),key=(i,j)=>i*65536+j,entry=(i,j)=>index.get(key(i,j))
 function insert(x,z,X,Z,w){
   const dx=X-x,dz=Z-z,f=1/Math.max(.00001,dx*dx+dz*dz)
   const seg={x,z,dx,dz,f,w},ext=w+3.05
   for(let i=Math.floor((Math.min(x,X)-ext)/16);i<=Math.floor((Math.max(x,X)+ext)/16);i++)
   for(let j=Math.floor((Math.min(z,Z)-ext)/16);j<=Math.floor((Math.max(z,Z)+ext)/16);j++){
      let k=key(i,j)
      if(!index.has(k))index.set(k,[])
      index.get(k).push(seg)
   }
 }
 const seeds=[]
 for(let r of roads){
   const pts=r.pts
   for(let k=0;k<pts.length-1;k++){
     const p=pts[k],q=pts[k+1]
     insert(p.x,p.z,q.x,q.z,r.width/2)
   }
   for(let k=0;k<pts.length-1;){
     let j=k+1
     while(j<pts.length-1&&pts[j].d-pts[k].d<14)j++
     let p=pts[(k+j)>>1];seeds.push({r,k,j,p,plants:null});k=j
   }
 }
 for(let poly of Object.values(buildings))for(let j=0;j<poly.length;j++)insert(...poly[j],...poly[(j+1)%poly.length],.55)
 const noGrow=places.filter(p=>p.kind==='station'||p.kind==='hotel').map(p=>{let {x,z}=geo(p.lon,p.lat);return [x,z,p.kind==='station'?15:7]})
 noGrow.push(...landmarkClearings)
 function clear(x,z,r){
   if(x>-202&&x<-184&&z>-311&&z<-288)return false
   for(let q of noGrow)if((q[0]-x)**2+(q[1]-z)**2<(q[2]+r)**2)return false
   let layer=entry(Math.floor(x/16),Math.floor(z/16))
   if(layer)for(let o of layer){
     let a=x-o.x,b=z-o.z,t=clamp((a*o.dx+b*o.dz)*o.f)
     if((a-o.dx*t)**2+(b-o.dz*t)**2<(o.w+r)**2)return false
   }
   return true
 }
 function scatter({r,k,j}){
   const list=[],a=r.pts[k],seed=rng((Math.round(a.x*371+a.z*139)*733)>>>0)
   const cliff=r.e.type==='cliff'
   for(let i=k;i<j;i++){
     const a=r.pts[i],b=r.pts[i+1],ds=b.d-a.d
     if(ds<.15||r.e.type==='bridge')continue
     const density=seed()*.45+.85
     for(let side of [-1,1]){
       const n=Math.ceil(ds*(lite?1.33:2.22)*density)
       for(let m=0;m<n;m++){
         const f=(m+seed())/n
         const o=seed(),kind=o<.143?Math.floor(seed()*3):o<.334?3+Math.floor(seed()*2):o<.771?5+Math.floor(seed()*2):o<.861?7:8
         const base=kind<3?.39+.73*seed():kind===7?.47+seed()*.82:.4+.674*seed()
         const half=base*radii[kind]
         const offset=r.width*.5+half+.068+(kind===7||kind<3?seed()*2.73:Math.pow(seed(),2)*1.83)
         const x=a.x+(b.x-a.x)*f+side*(a.nx+(b.nx-a.nx)*f)*offset
         const z=a.z+(b.z-a.z)*f+side*(a.nz+(b.nz-a.nz)*f)*offset
         let turn=seed()*tau,color=.78+seed()*.4,h=base*(.66+seed()*.64)
         if(!clear(x,z,half+.061))continue
         const y=height(x,z)
         const slope=Math.hypot(height(x+.49,z)-height(x-.49,z),height(x,z+.49)-height(x,z-.49))
         if(slope>(kind<3?1.83:kind===8?.66:1.21))continue
         if((cliff&&slope>.84&&kind>=3)||slope>1.4&&kind>=3)continue
         if(kind<3){h=Math.max(h,slope*base*.91);color*=.98}
         list.push({k:kind,x,y:y-(kind<3?.076:.012)-.056*half*slope,z,base,h,turn,color})
       }
     }
   }
   // A coarser band of weathered, fractured blocks only on the high side
   // of steep graded trails. The decorative rocks never change route height.
   if(r.e.type!=='bridge'){
      const mineral=rng((Math.round(a.x*95-a.z*181)*231107)>>>0)
      for(let u=0;u<j-k;u++){
         const A=r.pts[k+u],B=r.pts[k+u+1],run=B.d-A.d
         if(run<.125)continue
         for(let side of [-1,1]){
            const granite=side*(.45*Math.sin(A.x*.097+A.z*.205)+.38*Math.sin(A.x*.141-A.z*.083))
            const n=Math.ceil(run/2)
            for(let q=0;q<n;q++){
               const f=(q+mineral())/n,nx=side*(A.nx+f*(B.nx-A.nx)),nz=side*(A.nz+f*(B.nz-A.nz))
               const c=A.x+(B.x-A.x)*f,d=A.z+(B.z-A.z)*f
               const lift=height(c+nx*3,d+nz*3)-height(c,d)
               const large=lift>1.48 && mineral()<.45+.27*granite
               if(!large&&mineral()>.35+.16*granite)continue
               const kind=large?9+Math.floor(mineral()*3):12+Math.floor(mineral()*2)
               const base=large?.873+mineral()*1.126:.71+mineral()*.732,rad=base*radii[kind]
               const off=r.width*.5+rad+(large?.33+mineral()*3.53:.17+mineral()*1.716)
               const x=c+nx*off,z=d+nz*off
               if(rad>3||!clear(x,z,rad+.06))continue
               const y=height(x,z),slope=Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))
               if(large&&slope<.48||!large&&slope>.56)continue
               const h=base*(large?.63+slope*.547+mineral()*.653:.56+slope*.947)
               list.push({k:kind,x,y:y-.041-slope*rad*(large?.116:.047),z,base,h,turn:Math.atan2(nz,-nx)+.34*mineral(),color:.85+.21*mineral()})
            }
         }
      }
   }
   // The strip is defined in the same local tangent as the other plants.
   // Independent RNG: never displaces a primary rock or a survey anchor.
   if(r.e.type!=='bridge'&&r.e.type!=='cliff'){
     const draw=rng((Math.round(a.z*93-a.x*149)*195337)>>>0)
     for(let i=k;i<j;i++){
        let A=r.pts[i],B=r.pts[i+1],length=B.d-A.d
        if(length<.19)continue
        for(let side of [-1,1]){
          let n=Math.ceil(length*(lite?1.61:3.62))
          for(let m=0;m<n;m++){
             let f=(m+draw())/n,nx=side*(A.nx+f*(B.nx-A.nx)),nz=side*(A.nz+f*(B.nz-A.nz))
             let p=A.x+f*(B.x-A.x),q=A.z+f*(B.z-A.z)
             let wave=.5+.268*Math.sin(p*.672+q*.428+side*2.9)+.19*Math.sin(q*1.402-p*1.79+side*1.1)
             if(draw()>wave+.27)continue
             const k=14+Math.floor(draw()*3),base=.47+draw()*.854
             const r0=radii[k]*base,offset=r.width*.5+.053+r0+draw()**2*(.3+1.9*wave)
             const x=p+offset*nx,z=q+offset*nz
             if(!clear(x,z,r0+.052))continue
             const y=height(x,z),slope=Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5))
             if(slope>.86)continue
             list.push({k,x,z,y:y-.012-r0*slope*.048,base,h:base*(.51+draw()*.866),turn:draw()*tau,color:.617+.51*draw()})
          }
        }
     }
   }

   // Offset each root by the local DSM tangent instead of planting small
   // satellites in a horizontal plane above the downhill shoulder.
   for(let p of list){
      const f=p.k<3?.796:p.k>=9&&p.k<12?.762:.967
      p.sx=(height(p.x+.5,p.z)-height(p.x-.5,p.z))*f
      p.sz=(height(p.x,p.z+.5)-height(p.x,p.z-.5))*f
   }
   return list
 }
 let mark=V(1e6,1e6,1e6),M=new T.Matrix4(),C=new T.Color()
 const range=lite?24:37,grass=lite?13:23
 // Keep the camera's immediate shadow casters even beyond the screen.
 // Other pools are clipped by a conservative sphere before drawing.
 const cull=instanceWindow(T,meshes,{preserve:lite?7.5:10.2})
 return function update(pos,camera){
   roots.visible=group.visible&&pos.y-height(pos.x,pos.z)<range+20
   if(!roots.visible){soil?.reset();mark.x=1e6;return}
   if(mark.distanceToSquared(pos)<3.3**2){cull(camera);return}
   mark.copy(pos);soil?.begin(pos)
   for(let m of meshes)m.count=0
   for(let s of seeds){
     const dist=(pos.x-s.p.x)**2+(pos.y-s.p.y)**2+(pos.z-s.p.z)**2
     if(dist>(range+15)**2)continue
     if(!s.plants)s.plants=scatter(s)
     for(let p of s.plants){
       const D=(p.x-pos.x)**2+(p.y-pos.y)**2+(p.z-pos.z)**2
       const m=meshes[p.k]
       const reach=p.k>13?grass:range
       if(D>reach**2||m.count>=m.instanceMatrix.count)continue
       const fade=1-T.MathUtils.smoothstep(Math.sqrt(D),reach*.66,reach)
       const c=Math.cos(p.turn)*p.base*fade,u=Math.sin(p.turn)*p.base*fade
       M.set(c,0,u,p.x,c*p.sx-u*p.sz,p.h*fade,u*p.sx+c*p.sz,p.y,-u,0,c,p.z,0,0,0,1)
       if(soil){
          const rock=p.k<3||p.k>8&&p.k<12,gravel=p.k===8||p.k===12||p.k===13
          const root=rock?1.703:gravel?1.39:p.k===7?1.23:.994
          const a=radii[p.k]*p.base*fade
          soil.paint(p.x,p.z,root*a,(rock?.71:gravel?.423:p.k===7?.49:.278)*fade)
          if(rock||gravel){
             const push=(rock?.41:.17)*a
             soil.paint(p.x-.274*push,p.z-.962*push,a*1.04,(rock?.47:.213)*fade)
          }
       }
       m.setMatrixAt(m.count,M);m.setColorAt(m.count,C.setRGB(p.color,p.color,p.color*.985));m.count++
     }
   }
   soil?.end()
   cull(camera,true)
 }
}


// Dot03 · a band of small branch models between each full tree and the
// horizon atlas. Same tree ids, heights and ground anchors as the artist map.
// No sapling creates an obstacle and the terrain/height map is not mutated.
import * as T from 'three'
import {Model,add,lerpPt} from './mesh.js'
import {rng,shade,tint,sin,cos} from './math.js'
import {splitWillow05,crownStretch05} from './dot05-silhouette.js'

export function canopyRadius(near){
 return near<=36?near:near<=40?108:near<=56?143:near<=74?179:238
}

export function bindBotany(geometry,kind){
 const a=new Uint8Array(geometry.getAttribute('position').count).fill(kind)
 geometry.setAttribute('xhBotany',new T.Uint8BufferAttribute(a,1,false))
}
function spray(batch,base,width,rise,angle,lean,c){
 const u=cos(angle),v=sin(angle)
 const cross=[-v*width*.5,0,u*width*.5],tip=add(base,[u*lean,rise,v*lean])
 batch.quad(add(base,cross,-1),add(base,cross),add(tip,cross),add(tip,cross,-1),
   shade(c,.73),1,1,[u*.64,.73,v*.64],0,0,shade(c,1.12))
}

// The strand bends twice inside the same UV rectangle. Uniform top anchors
// and talon-like tips keep the lower fringe loose even from across the lake.
export function willowCurtain(batch,top,base,side,ang,c,bend=1,segments=3){
 const x=cos(ang),z=sin(ang)
 const length=Math.max(.02,Math.hypot(side[0],side[2]))
 const phase=top[0]*13.7+top[2]*5.93
 const flipped=sin(phase)<0?1:0
 const broad=segments>2
 const n=broad?5:segments
 let prev
 for(let i=0;i<=n;i++){
  const t=i/n,fall=sin(t*Math.PI),delta=fall*bend
  const q=lerpPt(top,base,t)
  const flick=sin(phase+5.2*t)*.031
  const az=fall*.49+t*.391*cos(phase)-t*.148
  const width=length*(.934+.19*fall+.11*t)
  const tx=(side[0]*cos(az)+side[2]*sin(az))/length
  const tz=(side[2]*cos(az)-side[0]*sin(az))/length
  q[0]+=delta*x*.294+tx*t*flick;q[2]+=delta*z*.294+tz*t*flick
  const drift=[tx*width,fall*.053*sin(phase),tz*width]
  const col=shade(c,.78+.153*fall+.18*t)
  const a=batch.vertex(add(q,drift,-1),[x*.83-.25*tx,.532-.317*t,z*.83-.25*tz],shade(col,.95),flipped,1-t)
  batch.vertex(add(q,drift),[x*.83+.25*tx,.48-.26*t,z*.83+.25*tz],shade(col,1.043),1-flipped,1-t)
  if(i)batch.ind.push(prev,prev+1,a+1,prev,a+1,a)
  prev=a
 }
}

export function mediumTree(kind,variant=0,art05=false){
 const m=new Model(),r=rng(85225+kind*11249+variant*997)
 const trunk=m.mat('bark'),l=m.mat(kind===2?'needles':'foliage')
 const pine=kind===2,willow=kind===1
 const grey=shade(pine?0xb5937d:0xbfa98e,r(.72,.98))
 const tint0=[0xc6d5a4,0xcbda93,0x91ae8c,0xfbc69a][kind]
 const p=[r(-.41,.42),pine?6.4:3.49,r(-.32,.42)]
 const u=[r(-.71,.73),pine?9.15:6.18,r(-.75,.79)]
 trunk.tube([0,-.23,0],p,pine?.25:.35,pine?.14:.23,grey,5)
 trunk.tube(p,u,pine?.14:.23,.06,grey,4)
 const n=pine?15:10
 for(let i=0;i<n;i++){
  const t=i/n,a=i*2.39996+r(-.25,.26),dx=cos(a),dz=sin(a)
  const reach=pine?r(.9,1.92)*(1-t)+.16:r(2.22,3.78)*(1-t*.8)
  const root=pine?[p[0]*t,1.97+t*6.91,p[2]*t]:lerpPt(p,u,t*.8)
  const tip=add(root,[dx*reach,pine?r(.36,1.09):r(.78,1.68)+t*1.11,dz*reach])
  const color=shade(tint0,r(.79,1.08)*(.71+.29*t))
  if(!pine||i%3===0)trunk.tube(root,tip,.124-.073*t,.031,grey,3)
  const width=pine?1.23+2.52*(1-t):r(2.61,4.17)
  const height=pine?r(1.95,2.62):r(1.86,2.92)
  const count=pine?4:willow?3:4
  for(let s=0;s<count;s++){
   const b=a+2.39996*s
   const offset=add(lerpPt(root,tip,r(.57,.98)),[cos(b)*.58,r(-.34,.18),sin(b)*.58])
   spray(l,offset,width*r(.87,1.2),height*r(.74,1.24),b,pine?r(.21,.98):r(.54,1.99),shade(color,r(.84,1.17)))
  }
  if(willow){
   const bunch=m.mat('spray')
   for(let k=0;k<3;k++){
    const b=a+k*2.12
    const top=add(tip,[cos(b)*1.16,.94,sin(b)*1.16])
    const base=[top[0]+.45*dx,r(1.08,2.6)+2.6*t,top[2]+.47*dz]
    const side=[cos(b)*1.35,0,sin(b)*1.35]
    const tint=shade(0xcace88,r(.65,.95))
    if(art05)splitWillow05(willowCurtain,bunch,top,base,side,a,tint,1,2)
    else willowCurtain(bunch,top,base,side,a,tint,1,2)
   }
  }
 }
 return m
}

export class Cadence{
 constructor(root,mats,art05=false){
  this.art05=art05
  this.types=[]
  this.pose=new T.Object3D()
  for(let k=0;k<4;k++){
   const variants=[]
   for(let j=0;j<(k<2?2:1);j++){
    const model=mediumTree(k,j,this.art05).build(mats,'中景树冠',false)
    const meshes=[]
    for(const obj of model.children){
     bindBotany(obj.geometry,k)
     const mesh=new T.InstancedMesh(obj.geometry,obj.material,1080)
     mesh.userData.key=obj.name
     mesh.userData.species=k
     mesh.userData.band='mid'
     mesh.name='中景 · '+['樟','柳','杉','桃'][k]+' '+obj.name
     mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.visible=false
     meshes.push(mesh);root.add(mesh)
    }
    variants.push({meshes,count:0})
   }
   this.types.push(variants)
  }
 }
 begin(){
  for(const variants of this.types)for(const p of variants)p.count=0
 }
 plant(t){
  const arr=this.types[t.kind],group=arr[t.key%arr.length]
  if(group.count>=1080)return
  const pose=this.pose,v=t.h*.101
  pose.position.set(t.x,t.y,t.z);pose.rotation.y=t.key*1.6141
  const f=this.art05?crownStretch05(t):[1,1,1]
  pose.scale.set(v*f[0]*(1+.16*sin(t.key)),v*f[1],v*f[2]*(1+.14*cos(t.key*.78)))
  pose.updateMatrix()
  for(const mesh of group.meshes)mesh.setMatrixAt(group.count,pose.matrix)
  group.count++
 }
 end(){
  let total=0
  for(const variants of this.types)for(const p of variants){
   for(const mesh of p.meshes){
    mesh.count=p.count;mesh.visible=p.count>0
    if(mesh.count){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}
   }
   total+=p.count
  }
  this.total=total
 }
}

// Material profile in the handoff's existing vertex-colour convention.
// Gold sits on scattered deciduous crowns rather than an orange wash.
// Species id 2 retains its evergreen shadow.
export const maple=`
 float specimen=climate.x;
 float fleck=texture2D(grainTex,vec2(vWorld.x+vWorld.y*.31,vWorld.z)*.162).g;
 float leafAge=clamp(.84*specimen+.25*fleck,.0,1.);
 vec3 ochre=mix(vec3(1.033,.586,.241),vec3(1.176,.933,.403),smoothstep(.52,.797,leafAge));
 float copper=smoothstep(.82,.955,specimen);
 ochre=mix(ochre,vec3(1.12,.442,.228),copper*.96);
 vec3 retained=mix(albedo*vec3(1.11,.957,.841),vec3(1.044,.96,.633)*lightness,.173);
 float fraction=smoothstep(.36,.72,leafAge);
 #ifdef WILLOW
 ochre=vec3(1.035,.904,.442);
 fraction*=.65;
 #endif
 if(climate.y>1.5&&climate.y<2.5)fraction*=.18;
 #if !defined(TREE_SPRITE) && !defined(USE_INSTANCING)
 fraction*=.287;
 #endif
 vec3 autumn=ochre*(.019+lightness*1.209);
 albedo=mix(retained,autumn,fraction*.918);
`


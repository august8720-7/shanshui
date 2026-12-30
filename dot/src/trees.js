import {crownStretch05} from './dot05-silhouette.js'
import {broadShoot} from './dot03-shrubs.js'
import {treeAt} from './dot03-nursery.js'
import {canopyRadius,bindBotany,Cadence,willowCurtain} from './dot03-canopy.js'
import {gardenSprigs as cutLeafCrown,archedSpray} from './dot03-botany.js'
import * as T from 'three'
import {Model,Tiles,add,lerpPt,lathePt} from './mesh.js'
import {PI,TAU,rng,shade,tint,hypot,min,max,sin,cos,abs,clamp} from './math.js'
function card(batch,a,w,h,angle,tilt,col,normal=null){
 const u=[cos(angle)*w*.5,0,sin(angle)*w*.5]
 const v=[-sin(angle)*sin(tilt)*h,cos(tilt)*h,cos(angle)*sin(tilt)*h]
 batch.quad(add(a,u,-1),add(a,u),add(add(a,u),v),add(add(a,u,-1),v),col,1,1,normal||[-sin(angle)*.6,.7,cos(angle)*.6])
}
export function bush(m,x,y,z,r,height,random,kind=0,count=14,sprig=broadShoot){
 const leaf=m.mat('foliage'),tips=m.mat('leaves')
 const cuts=[leaf.ind.length,0,tips.ind.length,0]
 cutLeafCrown(m,x,y,z,r,height,kind)
 ;(leaf.sprouts??=[]).push({x,y,z,r,height,kind,cuts})
 for(let i=0;i<count;i++){
  const a=i*2.39996+random(-.4,.4),d=Math.sqrt(i/count)*r
  const q=[x+cos(a)*d*.5,y-.02,z+sin(a)*d*.5]
  const k=kind===3?0xffa89b:kind===1?0xf6e375:0xbde09c
  const b=shade(k,random(.63,.98))
  ;(sprig||archedSpray)(leaf,q,r*random(1.04,1.71),height*random(.97,1.43),a-PI*.5,random(.16,.54)+i/count*.53,b,i,tips)
 }
 cuts[1]=leaf.ind.length;cuts[3]=tips.ind.length
}
export function tree(kind,seed){
 const m=new Model(),r=rng(482+seed*517+kind*1044),bark=m.mat('bark'),leaf=m.mat('foliage'),spray=m.mat('spray')
 const willow=kind===1,pine=kind===2
 const grey=willow?0xb2a189:pine?0xa48066:0xc3b394
 const trunkColor=shade(grey,r(.88,1.12))
 let centre=[0,-.2,0]
 const wild=rng(seed*137+kind*367+782)
 const trunkRadius=pine?.176:r(.215,.336)
 let joints=[]
 const lean=r(.3,.84)*(willow?1.24:.66),a0=r(0,TAU)
 for(let j=0;j<6;j++){
  const t=j/5
  const branch=[cos(a0)*lean*t+r(-.095,.095),.21+t*(pine?8.95:4.7),sin(a0)*lean*t+r(-.095,.095)]
  const prevR=trunkRadius*(j===0?1.92:1-(j-1)*.14)
  bark.tube(centre,branch,prevR,trunkRadius*(1-j*.14),trunkColor,9,false,true,2.15)
  centre=branch;joints.push(centre)
 }
 for(let j=0;j<6;j++){
  const a=j*TAU/6
  bark.tube([cos(a)*trunkRadius*.47,r(.44,.87),sin(a)*trunkRadius*.47],[cos(a)*r(.4,1.13),-.104,sin(a)*r(.42,.84)],trunkRadius*.68,.068,grey,5,false,true,1.5)
 }
 const leafTint=kind===1?0xcddba1:kind===3?0xffd09a:kind===2?0x78997c:0xb4c89d
 function cluster(center,radius,color,amount=13){
  for(let k=0;k<amount;k++){
   const a=r(0,TAU),q=r(.11,1.83)
   const off=[cos(a)*sin(q),cos(q),sin(a)*sin(q)]
   const pt=add(center,off,r(-.01,.49)*radius)
   card(leaf,pt,radius*r(1.12,1.96),radius*r(.87,1.54),a-PI/2,q,shade(color,r(.72,1.06)),[off[0],.6+off[1]*.54,off[2]])
  }
 }
 if(pine){
  for(let j=0;j<29;j++){
   const h=j/29,t=h*5,base=lerpPt(joints[Math.floor(t)],joints[Math.floor(t)+1],t%1)
   if(h<.23)continue
   const a=j*2.4,l=(1-h)*r(2.5,4.3)+.34
   const pt=add(base,[cos(a)*l,.45,sin(a)*l])
   bark.tube(base,pt,.09,.026,trunkColor,5,false,true,1.7)
   cluster(lerpPt(base,pt,.65),.65+l*.34,leafTint,7)
  }
  cluster(centre,.94,leafTint)
  return m
 }
 const branches=willow?7:8
 for(let j=0;j<branches;j++){
  const t=j/(branches-1),az=j*2.39996+r(-.3,.3)
  const horizontal=r(2.64,3.92)*(1-.68*t)
  const base=joints[2+Math.floor(t*2.99)]
  const elbow=add(base,[cos(az)*horizontal*.57,r(.47,1.84),sin(az)*horizontal*.57])
  const top=[base[0]+cos(az)*horizontal,willow?5.2+2.9*t+r(-.58,.63):5.72+2.3*t+r(-.8,.66),base[2]+sin(az)*horizontal]
  // Break the old ruler-straight fork into offset, tapering joints. A
  // separate stream keeps the parent canopy and trunk placement untouched.
  const girth=r(.121,.182)
  const knuckle=add(lerpPt(base,elbow,.49),[sin(az)*.16,wild(-.1,.21),-cos(az)*.16])
  bark.tube(base,knuckle,girth,.136,trunkColor,7,false,true,1.8)
  bark.tube(knuckle,elbow,.136,.111,trunkColor,7,false,true,1.6)
  bark.orb(...knuckle,.138,.145,.138,shade(trunkColor,.81),6,3)
  const twig=add(elbow,[sin(az)*wild(.41,.82),wild(.25,1.06),-cos(az)*wild(.47,.91)])
  bark.tube(lerpPt(knuckle,elbow,.72),twig,.063,.025,trunkColor,5,false,true,1.3)
  for(let tip=0;tip<3;tip++){
   const q=add(twig,[wild(-.33,.31),wild(.11,.39),wild(-.33,.31)])
   bark.tube(twig,q,.025,.009,trunkColor,4)
   card(leaf,q,wild(.38,.74),wild(.44,.81),az+tip*1.81,wild(-.3,1.12),shade(leafTint,wild(.66,.92)))
  }
  bark.tube(elbow,top,.115,.06,trunkColor,6,false,true,1.62)
  for(let i=-1;i<=1;i++){
   const a=az+i*.97+r(-.46,.46),len=r(.7,1.65)
   const from=lerpPt(elbow,top,i===0?1:r(.34,.86))
   const to=add(top,[cos(a)*len,r(.21,1.21),sin(a)*len])
   bark.tube(from,to,.061,.023,grey,5,false,true,1.2)
   const col=shade(leafTint,.78+t*.24)
   cluster(lerpPt(from,to,.67),willow?r(.94,1.58):r(1.24,2.1),col,willow?7:12)
   if(willow){
    for(let l=0;l<4;l++){
     const a1=a+l*1.21
     let root=add(to,[cos(a1)*r(.06,.86),r(-.27,.42),sin(a1)*r(.1,.88)])
     const droop=add(root,[cos(a)*r(.21,.69),r(-.4,-.01),sin(a)*r(.21,.69)])
     const length=min(droop[1]-r(1.02,1.79),r(2.43,5.68)*(1-.34*t))
     bark.tube(root,droop,.027,.014,0xb4ac77,4,false)
     const end=add(droop,[cos(a)*.376,-length,sin(a)*.376])
     const width=r(.77,1.41),ang=a+r(-1.7,1.7)
     const side=[cos(ang)*width*.5,0,sin(ang)*width*.5]
     willowCurtain(spray,droop,end,side,a,shade(0xd5dfaa,r(.68,1.08)),wild(.47,1.12),3)
    }
   }
  }
 }
 return m
}
export function forest(w,mats){
 const root=new T.Group();root.name='远景林冠'
 const tiles=new Tiles(528)
 const r=rng(58594)
 for(const t of w.trees){
  const {x,y,z,kind,h}=t
  const b=tiles.tile(x,z).mat('sprites'),C=shade(kind===3?0xffc19c:0xd9e8e7,r(.73,1.16))
  const factor=kind===1?1.21:kind===2?.67:1.286
  const n=[h*1.08,r(.86,1.23)*factor,kind+4*Math.floor(r(0,4))],p=[x,y-.039,z]
  const i=b.vertex(p,n,shade(C,.56),0,0)
  b.vertex(p,n,shade(C,.56),1,0)
  b.vertex(p,n,C,1,1);b.vertex(p,n,C,0,1)
  b.ind.push(i,i+1,i+2,i,i+2,i+3)
  // Lower canopy and forest understory extend the wooded ridges into the haze.
  if(y>4||x<1100&&z<2000&&z>-2000&&r()<.73){
   const reps=y>6?2:1
   for(let q=0;q<reps;q++){
    const X=x+r(-5.4,5.4),Z=z+r(-5.4,5.4),Y=w.ground(X,Z)
    if(y<5&&(w.lake(X,Z)||w.path(X,Z)))continue
    const ht=y>4?r(6,16):r(2,6.4)
    const n2=[ht,r(1.16,1.76),16+4*Math.floor(r(0,4))],p2=[X,Y-ht*.14,Z],c=shade(0xc7e0de,r(.45,.91))
    const u=b.vertex(p2,n2,shade(c,.57),0,0)
    b.vertex(p2,n2,shade(c,.57),1,0)
    b.vertex(p2,n2,c,1,1);b.vertex(p2,n2,c,0,1)
    b.ind.push(u,u+1,u+2,u,u+2,u+3)
   }
  }
 }
 tiles.build(mats,root,'植被',false,3500)
 root.traverse(o=>{if(o.geometry)o.geometry.boundingSphere.radius+=20})
 return root
}
// GPU instances of local 3D trees replace the distant canopy as the visitor approaches.
export class Groves{
 constructor(w,mats,options={}){
  this.world=w;this.art05=!!options.art05;this.root=new T.Group();this.root.name='近景 · 柳杉香樟'
  this.pools=[];this.mx=new T.Object3D()
  for(let kind=0;kind<4;kind++){
   const count=kind<2?4:2
   let pool=[]
   for(let j=0;j<count;j++){
    const plant=options.classic?{body:tree(kind,j)}:(options.factory||treeAt)(kind,j,this.art05)
    const layer=(source,capacity,fine)=>{
     if(!source)return null
     const items=[]
     const model=source.build(mats,'乔木')
     for(const obj of model.children){
      bindBotany(obj.geometry,kind)
      const mesh=new T.InstancedMesh(obj.geometry,obj.material,capacity)
      mesh.name=(fine?'枝尖 · ':'')+['香樟','垂柳','水杉','花木'][kind]+' '+obj.name
      mesh.userData.key=obj.name;mesh.userData.species=kind
      if(fine)mesh.userData.band='twig'
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=true;mesh.layers.enable(1);mesh.count=0
      this.root.add(mesh);items.push(mesh)
     }
     return {items,used:0}
    }
    const plant0=layer(plant.body,195,false)
    plant0.fine=layer(plant.close,64,true)
    pool.push(plant0)
   }
   this.pools.push(pool)
  }
  this.mid=new Cadence(this.root,mats,this.art05)
 }
 update(pos,rad,skip=false,force=false){
  if(!force&&this.last&&this.skip===skip&&this.last.distanceToSquared(pos)<.84&&this.radius===rad)return
  this.last=pos.clone();this.skip=skip;this.radius=rad
  this.root.visible=!skip
  if(skip)return
  for(const pool of this.pools)for(const a of pool){a.used=0;if(a.fine)a.fine.used=0}
  const mid=canopyRadius(rad)
  this.mid.begin()
  this.world.treeIndex.nearby(pos.x,pos.z,mid+2,t=>{
   let d2=(t.x-pos.x)**2+(t.z-pos.z)**2+(t.y-pos.y)**2
   if(t.hidden||d2>(mid+1.16)**2)return
   if(d2>(rad+1.16)**2){this.mid.plant(t);return}
   const pool=this.pools[t.kind],a=pool[t.key%pool.length]
   if(a.used>=195)return
   const v=t.h*.101
   this.mx.position.set(t.x,t.y,t.z)
   this.mx.rotation.y=t.key*1.6141
   const f=this.art05?crownStretch05(t):[1,1,1]
   this.mx.scale.set(v*f[0]*(1+.16*sin(t.key)),v*f[1],v*f[2]*(1+.14*cos(t.key*.78)))
   this.mx.updateMatrix()
   for(const mesh of a.items)mesh.setMatrixAt(a.used,this.mx.matrix)
   a.used++
   const reach=rad>=90?24:rad>=72?16:rad>=54?9:0
   if(a.fine&&a.fine.used<64&&d2<reach*reach){
    for(const m of a.fine.items)m.setMatrixAt(a.fine.used,this.mx.matrix)
    a.fine.used++
   }
  })
  this.mid.end()
  for(const pool of this.pools)for(const group of pool)for(const a of group.fine?[group,group.fine]:[group])for(const mesh of a.items){
   mesh.count=a.used;mesh.visible=a.used>0
   if(a.used){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}
  }
 }
}

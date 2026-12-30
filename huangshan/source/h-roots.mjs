// 【推断】迎客松的盘根顺着已有岩面起伏。岩体和主干都用原件，
// 不在通行几何里添加新的障碍。枝的方位来自原景点的局部坐标系。
import {staticSurface} from './h-collision-index.mjs'
import {catalog} from './h-catalog.mjs'
export function exposedRoots({T,sites,scene,graph,height}){
  const trunk=sites.group.getObjectByName('迎客松 · 山石与树干')
  if(!trunk?.geometry?.attributes.lmData)return
  const [x,z]=catalog.find(p=>p.name==='迎客松').xz
  const y=height(x,z),rock=trunk.geometry.attributes.lmData
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,6)
  trunk.updateWorldMatrix(true,false)
  const hits=[],pointOnStone=new T.Vector3()
  const index=trunk.material.side===T.DoubleSide?staticSurface(T,trunk):null
  const surface=(a,b,c)=>rock.getZ(a)<.5&&rock.getZ(b)<.5&&rock.getZ(c)<.5
  function floor(u,v){
    const h=height(u,v)
    ray.ray.origin.set(u,y+2.64,v)
    if(index)return index.nearest(ray.ray,ray.far,surface,pointOnStone)?Math.max(pointOnStone.y,h):h
    hits.length=0
    ray.intersectObject(trunk,false,hits)
    const base=hits.find(t=>surface(t.face.a,t.face.b,t.face.c))
    return base?Math.max(base.point.y,h):h
  }
  const xyz=[],indices=[],colors=[],uv=[]
  const near=new T.Vector3(x,y,z)
  const tangent=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3()
  const point=new T.Vector3(),tint=new T.Color(0x694c37)
  const ring=9
  for(let j=0;j<9;j++){
    const heading=2.006+j*2.399963+.179*Math.sin(11*j)
    const length=.93+.72*(.5+.5*Math.sin(j*1.514+2.14))
    const width=.121+.077*(.5+.5*Math.cos(7.31*j))
    const chain=[]
    for(let i=0;i<=12;i++){
      const t=i/12,r=.176+t*length,a=heading+.106*Math.sin(4.39*t+j)+.105*t
      const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
      if(graph.look(u,v,1.63,{allowRestricted:true}))break
      const h=floor(u,v)
      const top=Math.max(h-.094*t*t*t,y+1.62-2.74*t)
      if(!Number.isFinite(top)||chain.length&&Math.abs(top-chain.at(-1).y)>.36)break
      chain.push(new T.Vector3(u,top,v))
    }
    if(chain.length<6)continue
    chain.at(-1).y-=.116
    let prev=-1,arc=0
    for(let i=0;i<chain.length;i++){
      const p=chain[i],n=xyz.length/3,t=i/(chain.length-1)
      if(i)arc+=p.distanceTo(chain[i-1])
      tangent.subVectors(chain[Math.min(chain.length-1,i+1)],chain[Math.max(0,i-1)]).normalize()
      across.set(-tangent.z,0,tangent.x).normalize()
      up.crossVectors(across,tangent).normalize()
      const radius=width*(1.-t*.86)*(1.+.14*Math.sin(j*3.+t*8.2))
      for(let k=0;k<=ring;k++){
        const theta=2*Math.PI*k/ring+j*.633
        const R=radius*(1.+.14*Math.cos(theta*4+t))
        point.copy(p).addScaledVector(across,R*Math.cos(theta)).addScaledVector(up,.82*R*Math.sin(theta))
        xyz.push(point.x,point.y,point.z)
        const shade=.74+.19*Math.sin(theta)+.13*Math.cos(3*theta+t*7.2)
        colors.push(tint.r*shade,tint.g*shade,tint.b*shade)
        uv.push(k/ring*width*6.28,arc,.54+.46*Math.sin(Math.PI*k/ring))
        if(k&&i)indices.push(prev+k-1,prev+k,n+k-1,n+k-1,prev+k,n+k)
      }
      prev=n
    }
  }
  if(!indices.length)return
  const g=new T.BufferGeometry()
  for(const [key,values] of Object.entries({position:xyz,color:colors,lmData:uv}))g.setAttribute(key,new T.Float32BufferAttribute(values,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const roots=new T.Mesh(g,trunk.material)
  roots.name='迎客松 · 岩面盘根示意'
  roots.castShadow=roots.receiveShadow=true
  roots.userData.cosmetic=true
  roots.raycast=()=>{}
  scene.add(roots)
  return camera=>{roots.visible=trunk.visible&&camera.position.distanceToSquared(near)<190**2}
}

// 【推断】在 V15 的左侧残枝上接出细杈与零星针芽。残枝和主轮廓保留。
// All joins start at a real bark vertex near the corresponding control
// point. These are secondary details and do not change crown extent.
export function pineDetail({T,sites,height},maker,rng,foliage){
  const parent=sites.group.getObjectByName('迎客松 · 山石与树干')
  const p=parent?.geometry?.attributes.position,rock=parent?.geometry?.attributes.lmData
  if(!p||!rock)return
  const [x,z]=catalog.find(q=>q.name==='迎客松').xz,y=height(x,z)
  const c=Math.cos(2.006),s=Math.sin(2.006)
  const {v,tri,limb,finish}=maker(T),r=rng(317702)
  const at=(u,h,w)=>v(x+u*c-w*s,y+h,z+u*s+w*c)
  const attachment=(u,h,w)=>{
    const anchor=at(u,h,w),pt=new T.Vector3()
    let best=.118**2,chosen
    for(let i=0;i<p.count;i++){
      if(rock.getZ(i)<.5)continue
      pt.fromBufferAttribute(p,i)
      const d=pt.distanceToSquared(anchor)
      if(d<best){best=d;chosen=pt.clone()}
    }
    return chosen
  }
  const bark=new T.Color(0x594533)
  function bud(base,theta,size){
    const color=new T.Color([0x475e2a,0x607736,0x344f2a,0x7a834f][Math.floor(r()*4)])
    const weight=.64+.28*r()
    for(let j=0;j<46;j++){
      const a=theta+2.4*j,reach=(.42+.64*r())*size
      const tip=base.clone().add(v(Math.cos(a)*reach,(.25+.81*r())*size,Math.sin(a)*reach))
      const edge=tip.clone().add(v(Math.sin(a)*size*.125,-.02*size,-Math.cos(a)*size*.125))
      const ink=color.clone().multiplyScalar(weight*(.74+.56*r()))
      tri(base,tip,edge,ink,.36)
    }
  }
  const tip=attachment(-.95,4.77,.39)
  const crook=attachment(-.68,4.88,.27)
  if(!tip||!crook)return
  const elbow=at(-1.126,4.89,.42),left=at(-1.26,4.85,.39)
  limb(tip,elbow,.021,.014,bark);limb(elbow,left,.015,.006,bark)
  for(const [i,[from,u,h,w]] of [
    [elbow,-1.22,5.05,.41],[left,-1.39,4.932,.367],
    [elbow,-1.169,4.971,.57],[crook,-.789,5.04,.20],[tip,-.982,4.91,.13]
  ].entries()){
    const point=at(u,h,w)
    limb(from,point,.012,.006,bark,6)
    for(let b=0;b<3;b++){
      const q=i*1.5+b*2.4
      const twig=point.clone().add(v(.089*Math.cos(q),.05+.09*r(),.09*Math.sin(q)))
      limb(point,twig,.006,.002,bark,4)
      bud(twig,q,.093+r()*.059)
    }
  }
  const mesh=new T.Mesh(finish(),foliage)
  mesh.name='迎客松 · 残枝细杈示意'
  mesh.castShadow=mesh.receiveShadow=true
  mesh.userData.cosmetic=true;mesh.raycast=()=>{}
  parent.add(mesh)
}

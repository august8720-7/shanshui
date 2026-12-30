// 【推断】沿既有花岗岩网格和高程坡面刻出片理、断面与附生植被。
// 没有修改实测地形、路网、管制、碰撞或地标原件。
import {catalog} from './h-catalog.mjs'

export function granite({T,sites,graph,height,scene,land},maker,rng,rockMat,leafMat){
  const crag=maker(T),growth=maker(T)
  const {tri,v}=crag
  const r=rng(117394)
  const up=v(0,1,0)
  const mount=new T.Group()
  mount.name='峰肩与岩隙 · 示意'
  scene.add(mount)
  let splitCount=0
  // Follow the original cliff normals with partially exposed sheets. The
  // bottom two rings are buried in the parent or the DEM, and the crowns
  // break at different heights but below the source summit.
  const splits=rng(52939)
  function flank(p,normal,grade,cap){
    const n=v(normal.x,0,normal.z).normalize(),side=v(-n.z,0,n.x)
    const lower=Math.min(grade+1.85,17),rise=Math.max(1,Math.min(cap-p.y-.38,3+splits()*6))
    const reach=1.18+splits()*1.75
    const tilt=.14+.29*splits(),cant=splits()*.87-.46
    const levels=[[-lower,.44,-.11],[-lower*.67,1,.28],[-lower*.15,.97,.33],
      [.1,.96,.29],[rise*.53,.74,.21],[rise*.94,.43,-.19]]
    const plane=[[-1,-.97],[-.82,.43],[-.36,.71],[.43,.69],[.63,.48],[.85,-.65]]
    const stone=new T.Color([0xbfb2a1,0xb1a396,0x998b7c,0xa39e96][Math.floor(4*splits())])
    const rings=levels.map(([y,s,d],i)=>plane.map(([x,z])=>{
      const pinch=i===5?x*.22*reach:0
      const a=p.clone().addScaledVector(side,x*s*reach+y*cant*.27)
        .addScaledVector(n,(z*s+d)*reach-y*tilt*.52).addScaledVector(up,y+pinch+.17*splits())
      if(!i)a.y=Math.min(a.y,height(a.x,a.z)-.31)
      a.y=Math.min(a.y,cap-.21)
      return a
    }))
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<plane.length;j++){
      const k=(j+1)%plane.length,a=rings[i][j],b=rings[i][k],c=rings[i+1][k],d=rings[i+1][j]
      const col=stone.clone().multiplyScalar((.44+.13*i)*[.62,.83,1.12,.94,.8,.59][j])
      tri(a,b,c,col,.81);tri(a,c,d,col,.75)
    }
    const last=rings.at(-1),crest=last[1].clone().lerp(last[4],.58)
    crest.y+=.19
    for(let i=0;i<6;i++)tri(last[i],last[(i+1)%6],crest,stone)
  }
  function conifer(p,normal,length){
    const angle=Math.atan2(normal.z,normal.x)+r()-.5
    const u=v(Math.cos(angle),0,Math.sin(angle)),side=v(-u.z,0,u.x)
    const start=p.clone().addScaledVector(normal,-.22*length)
    const knee=p.clone().addScaledVector(u,.49*length).addScaledVector(up,.24*length)
    const trunk=knee.clone().addScaledVector(up,length*.74).addScaledVector(side,(r()-.5)*.27*length)
    const c=new T.Color(0x514439)
    const wood=(a,b,s,t)=>growth.limb(a,b,s*length,t*length,c,5)
    wood(start,knee,.076,.043);wood(knee,trunk,.047,.019)
    const type=r(),tint=new T.Color(type>.6?0x4c6439:type>.26?0x324e31:0x66703a)
    for(let n=0;n<5;n++){
      const a=trunk.clone().lerp(knee,n*.19)
      const b=a.clone().addScaledVector(side,(n%2?-.41:.5)*(.42+.75*r())*length)
        .addScaledVector(u,(.08+r()*.31)*length).addScaledVector(up,(.02+r()*.09)*length)
      wood(a,b,.024,.011)
      for(let i=0;i<12;i++){
        const t=i*2.39996,len=(.12+r()*.18)*length
        const tip=b.clone().addScaledVector(side,len*Math.cos(t)).addScaledVector(u,len*Math.sin(t)*.7).addScaledVector(up,len*(.21+r()*.42))
        const rim=tip.clone().addScaledVector(side,-.075*length*Math.sin(t)).addScaledVector(u,.1*length*Math.cos(t)).addScaledVector(up,-.044*length)
        const shade=tint.clone().multiplyScalar(.56+r()*.9)
        growth.tri(b,tip,rim,shade,.27)
        growth.tri(tip,rim,tip.clone().addScaledVector(up,.067*length),shade,.88)
      }
    }
  }
  function shard(center,normal,extent){
    // Create a split tapered buttress, with an inner face embedded in the
    // original surface. Lean and erosion are correlated along a single joint.
    const n=v(normal.x,0,normal.z).normalize()
    const side=v(-n.z,0,n.x)
    const radius=(.23+r()*.74)*extent
    const high=(2.52+r()*2.85)*extent,lower=high*(.79+r()*.62)
    const tilt=(r()-.5)*.41
    const c=new T.Color([0x988f81,0x8e897f,0xa89a88,0x898278,0xaaa297][Math.floor(5*r())])
    const base=center.clone().addScaledVector(n,-radius*.39)
    const axis=(dx,h,dz)=>base.clone().addScaledVector(side,radius*dx+tilt*h*.34).addScaledVector(n,dz*radius).addScaledVector(up,h)
    const shape=[[-.92,-.82],[-.73,.42],[-.45,.94],[.34,1.18],[.75,.67],[.84,-.71]]
    const levels=[[-lower,.25,-.63],[-lower*.43,.92,-.18],[0,1,0],[high*.42,.81,-.05],[high*.53,.64,-.17],[high*.73,.42,-.51]]
    const crest=axis(-.17,high*.71,-.15)
    const rings=levels.map(([h,q,b],i)=>shape.map(([a,z],j)=>
      axis(a*q,h+radius*(tilt*a+(i===5?z*.24:0)+.095*(r()-.5)),z*q+b+.094*(r()-.5))))
    for(let i=0;i<rings.length-1;i++){
      for(let j=0;j<shape.length;j++){
        const k=(j+1)%shape.length,a=rings[i][j],b=rings[i][k],d=rings[i+1][j],e=rings[i+1][k]
        const tone=c.clone().multiplyScalar((.78+.05*i)*[.58,.95,1.11,.86,.68,.66][j])
        tri(a,b,e,tone,.72);tri(a,e,d,tone,.69)
        if(i===4)tri(d,e,crest,c,.88)
      }
    }
    if(r()<.54){
      const anchor=rings[3][2].clone().lerp(rings[3][3],.5)
      conifer(anchor,n,(.66+r()*1.83)*Math.min(1,extent))
    }
    splitCount++
  }
  function study(mesh){
    const geo=mesh.geometry,{position:p,lmData:lm}=geo.attributes
    if(!lm)return
    const ix=geo.index?.array
    if(!ix)return
    const a=v(),b=v(),c=v(),edge=v(),normal=v()
    const candidates=[],peaks=[]
    const tops=[]
    for(let j=0;j<p.count;j++){
      if(lm.getZ(j)>=.5||lm.getX(j)>.25)continue
      const y=p.getY(j),x=p.getX(j),z=p.getZ(j)
      if(y-height(x,z)>6.8)tops.push(v(x,y,z))
    }
    tops.sort((a,b)=>b.y-a.y)
    for(const high of tops){
      if(!peaks.some(p=>(p.x-high.x)**2+(p.z-high.z)**2<72))peaks.push(high)
      if(peaks.length>=14)break
    }
    for(let k=0;k<ix.length;k+=3){
      if(lm.getZ(ix[k])>=.5||lm.getX(ix[k])>.25)continue
      a.fromBufferAttribute(p,ix[k]);b.fromBufferAttribute(p,ix[k+1]);c.fromBufferAttribute(p,ix[k+2])
      normal.crossVectors(edge.subVectors(b,a),c.sub(a))
      const area=normal.length()*.5
      if(area<.48||area>115)continue
      normal.normalize()
      if(Math.abs(normal.y)>.65)continue
      c.add(a)
      const center=v().addVectors(a,b).add(c).multiplyScalar(1/3)
      const ground=height(center.x,center.z)
      if(center.y<ground+1.45||!Number.isFinite(ground))continue
      candidates.push({p:center,n:normal.clone(),area,score:r()*Math.sqrt(area)})
    }
    candidates.sort((a,b)=>b.score-a.score)
    const ridges=[]
    for(const top of peaks){
      let count=0
      for(const {p,n} of candidates){
        const d=p.clone().sub(top),span=Math.hypot(d.x,d.z),grade=p.y-height(p.x,p.z)
        if(grade<3.5||span<1.38||span>6.1||d.y>-.9||d.y< -11||d.x*n.x+d.z*n.z<span*.46)continue
        if(graph.look(p.x,p.z,6.1,{allowRestricted:true})||ridges.some(a=>a.distanceToSquared(p)<13))continue
        flank(p,n,grade,top.y)
        ridges.push(p)
        if(++count>=3)break
      }
    }
    const used=[]
    for(const {p,n,area} of candidates){
      if(used.length>=112)break
      if(used.some(o=>o.distanceToSquared(p)<6.25))continue
      if(graph.look(p.x,p.z,3.2,{allowRestricted:true}))continue
      used.push(p)
      const reach=.66+Math.min(1.58,Math.sqrt(area)*.41)
      shard(p,n,reach)
      if(area>2&&r()<.52)shard(p.clone().add(v(n.z*.72,.42,-n.x*.72)),n,reach*.7)
    }
  }
  sites.group.traverse(o=>{
    if(!o.isMesh||!o.geometry?.attributes.lmData)return
    if(o.name.startsWith('西海大峡谷 · 山石')||o.name.startsWith('步仙桥 · 山石'))study(o)
  })
  // Tie the base of an outcrop into the hillside. Axes are the local fall
  // line and contour. For a tilted plate, every buried corner samples the
  // actual height field. No surface or tree is added to a route or a POI.
  const [cx,cz]=catalog.find(p=>p.name==='西海大峡谷').xz
  const protectedSites=catalog.filter(p=>p.xz&&p.name!=='西海大峡谷'&&
    Math.hypot(cx-p.xz[0],cz-p.xz[1])<193)
  const apron=rng(629104),forests=[[],[],[]],cells=new Map()
  const clear=(x,z,d)=>!protectedSites.some(p=>Math.hypot(x-p.xz[0],z-p.xz[1])<d+6)&&
    !graph.look(x,z,d,{allowRestricted:true})
  const dim=512,shadow=new Uint8Array(dim*dim)
  const contact=(x,z,r,opacity)=>{
    const u=(x-cx)*dim/320+dim*.5,v=(z-cz)*dim/320+dim*.5
    const span=r*dim/320
    for(let j=Math.max(0,Math.floor(v-span));j<=Math.min(dim-1,v+span);j++){
      for(let i=Math.max(0,Math.floor(u-span));i<=Math.min(dim-1,u+span);i++){
        const a=Math.max(0,1-((i-u)**2+(j-v)**2)/(span*span))
        const k=j*dim+i
        shadow[k]+=(255-shadow[k])*opacity*a*a
      }
    }
  }
  function pine(x,z,k){
    if(!clear(x,z,2.3+2.3*k))return
    const a=Math.floor(x/2.8),b=Math.floor(z/2.8)
    for(let u=a-1;u<=a+1;u++)for(let v=b-1;v<=b+1;v++){
      const p=cells.get(u*20000+v)
      if(p&&Math.hypot(p.x-x,p.z-z)<1.04+.91*(p.k+k))return
    }
    const y=height(x,z)
    if(!Number.isFinite(y))return
    const q={x,y,z,k}
    cells.set(a*20000+b,q)
    forests[Math.floor(apron()*3)].push(q)
    contact(x,z,5.6*k+.62,.87)
  }
  function plate(x,z,u,w,width,exposed,damp){
    const r=apron
    const run=width*(.66+r()*.43)
    const lean=(r()-.5)*.65,angle=r()*.66-.33
    const tint=new T.Color(damp?0x787968:[0xaa9386,0xbdac9a,0x9f9790,0xb9a699][Math.floor(r()*4)])
    const y=height(x,z)
    const ring=[[-.86,-.69],[-1.,.26],[-.65,.87],[.34,.95],[.83,.54],[.91,-.42],[.33,-.82]]
    const path=ring.map(([s,t])=>{
      const a=(s+(r()-.5)*.21)*width,b=(t+angle*s)*run
      const dx=-w*a+u*b,dz=u*a+w*b
      const base=height(x+dx,z+dz)
      const h=exposed*(1.+lean*s-.31*t+.22*(r()-.5))
      const level=(f,shrink,slide)=>{
        const X=x+dx*shrink+u*slide*run,Z=z+dz*shrink+w*slide*run
        return v(X,Math.min(y,base)+.18*(base-y)+f*h,Z)
      }
      return [v(x+dx,Math.min(base,y)-.83,z+dz),level(.26,1.,.03),level(.81,.84,-.08),level(1.,.49,-.23)]
    })
    const crown=v(x-.25*u*run,y+exposed*1.04,z-.25*w*run)
    contact(x,z,1.65*width+.75,.95)
    for(let i=0;i<ring.length;i++){
      const a=path[i],b=path[(i+1)%path.length]
      const col=tint.clone().multiplyScalar(.67+.35*apron())
      for(let j=0;j<3;j++){
        const tone=col.clone().multiplyScalar([.39,.82,1.16][j])
        tri(a[j],b[j],b[j+1],tone,.75);tri(a[j],b[j+1],a[j+1],tone,.81)
      }
      tri(a[3],b[3],crown,tint)
    }
  }
  let plates=0
  for(let i=0;i<2360;i++){
    const a=apron()*Math.PI*2,d=138*Math.sqrt(apron())
    const x=cx+d*Math.cos(a),z=cz+d*Math.sin(a)
    const dx=(height(x-2,z)-height(x+2,z))*.25,dz=(height(x,z-2)-height(x,z+2))*.25
    const slope=Math.hypot(dx,dz)
    if(!Number.isFinite(slope)||slope<.17||slope>1.55)continue
    const u=dx/slope,w=dz/slope
    const pocket=.46+.21*Math.sin(x*.12+z*.13)+.16*Math.cos(z*.21-x*.04)+.13*Math.sin(x*.43-z*.096)
    const fade=1-T.MathUtils.smoothstep(d,94,138)
    if(apron()>fade)continue
    if(slope>.5&&pocket<.36&&clear(x,z,6.5)){
      const size=(.79+2.51*apron())*(.63+.63*slope)
      const extent=Math.min(5.8,size*(.41+slope*1.09))
      const count=3+Math.floor(apron()*4)
      for(let j=0;j<count;j++){
        const side=(j-.5*(count-1))*.68*size,offset=(apron()-.5)*size*1.48
        const X=x+u*offset-w*side,Z=z+w*offset+u*side
        if(!clear(X,Z,size+2.2))continue
        plate(X,Z,u,w,size*(.69+.42*apron()),extent*(.24+.86*apron()),pocket>.28)
        pine(X+u*size,Z+w*size,.22+.39*apron())
        plates++
      }
    }else if(slope<1.14&&pocket>.16&&apron()<pocket+.3){
      const count=4+Math.floor(apron()*7)
      for(let j=0;j<count;j++){
        const r=5.7*Math.sqrt(apron()),a=apron()*6.283
        const k=(.28+.69*apron())*(1.08-.28*slope)
        pine(x+r*Math.cos(a),z+r*Math.sin(a),k)
      }
    }
  }
  const matrix=new T.Matrix4(),tint=new T.Color()
  for(const [n,rows] of forests.entries()){
    const source=land.forest.getObjectByName('松林｜林缘'+(n+1))
    if(!source||!rows.length)continue
    const mesh=new T.InstancedMesh(source.geometry,source.material,rows.length)
    mesh.name='峡谷岩台 · 伴生松林 '+n
    for(const [i,{x,y,z,k}] of rows.entries()){
      const a=apron()*6.283,c=Math.cos(a)*k,s=Math.sin(a)*k
      matrix.set(c,0,s,x,0,k*(.71+.43*apron()),0,y-.12,-s,0,c,z,0,0,0,1)
      mesh.setMatrixAt(i,matrix)
      const value=.77+.62*apron(),hue=.88+.26*apron()
      mesh.setColorAt(i,tint.setRGB(value*hue,value,value*(1.87-hue)))
    }
    mount.add(mesh)
  }
  const granite=sites.group.getObjectByName('西海大峡谷 · 山石与树干')?.material
  for(const [part,material,name] of [[crag,granite||rockMat,'风化岩肩'],[growth,leafMat,'岩隙矮松']]){
    const g=part.finish()
    if(material===granite)g.setAttribute('lmData',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3))
    const mesh=new T.Mesh(g,material)
    mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true
    mount.add(mesh)
  }
  mount.userData.facets=splitCount
  mount.userData.plates=plates
  mount.userData.pines=forests.reduce((n,a)=>n+a.length,0)
  const ao=new T.DataTexture(shadow,dim,dim,T.RedFormat)
  ao.magFilter=ao.minFilter=T.LinearFilter
  ao.needsUpdate=true
  land.ground.material.uniforms.hsBasin.value=ao
  land.ground.material.uniforms.hsBasinAt.value.set(cx,cz)
  mount.visible=false
  return mount
}

// 【推断】保留林缘每棵松的原根位，取近景同株的枝条、针叶轮廓和纹理。
// The authored geometry consists of independent tubes and folded sprays.
// Reuse its vertex attributes and make only a new element buffer. This also
// keeps every mid-range branch aligned with the corresponding close one.
function canopy(T,source){
  const {hsRadial,position}=source.attributes
  const src=source.index?.array
  if(!src||!hsRadial||!position)return null
  const out=[]
  for(let j=0;j<src.length;){
    const first=src[j]
    let last=first
    do{
      last=Math.max(last,src[j],src[j+1],src[j+2])
      j+=3
    }while(j<src.length&&Math.min(src[j],src[j+1],src[j+2])<=last)
    const count=last-first+1
    if(Math.abs(hsRadial.getX(first))+Math.abs(hsRadial.getY(first))+Math.abs(hsRadial.getZ(first))<.1){
      if(count!==4&&count!==5)return null
      // Each crown contains multiple angled sprays, many metres apart.
      // At distance omit each individual spray's raised centre vertex.
      out.push(first,first+1,first+2,first,first+2,first+3)
    }else{
      const sides=count/2-1
      if(!Number.isInteger(sides)||sides<3)return null
      if(sides>4){
        // Closed triangular trunk, drawn with the original bark and light.
        for(let n=0;n<3;n++){
          const a=first+2*Math.round(sides*n/3),b=first+2*Math.round(sides*(n+1)/3)
          out.push(a,a+1,b,b,a+1,b+1)
        }
      }else{
        // Two little facets meeting at the branch tip. Retain both sides
        // of the fork rather than drawing every twig as a cylinder.
        const end=first+1+2*Math.floor(sides/2)
        out.push(first,end,first+2,first+2,end,first+4)
      }
    }
  }
  if(!out.length||out.length>=src.length)return null
  const g=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(source.attributes))g.setAttribute(name,attribute)
  g.setIndex(out);g.computeBoundingSphere();g.computeBoundingBox()
  return g
}

export const breeze=`
  uniform float hsWindTime;
  float hsBreeze(vec2 xz){
    vec2 p=mat2(.935,.354,-.354,.935)*xz;
    return (.61+.23*sin(.47*p.y-.79*hsWindTime)+.16*cos(.75*p.x-.97*hsWindTime))
      *(.35+.65*sin(.55*p.x+.28*p.y-1.23*hsWindTime));
  }
`

// One continuous profile for the trunk, branches, fine needles and their
// depth pass. Nothing is seeded by screen position, frame, or instance id.
const shape=breeze+`
  vec2 hsDrift(vec2 xz){return sin(xz*vec2(.863,1.263)+xz.yx*vec2(.311,.573));}
  float hsShelter(vec2 xz){return .48+.32*sin(xz.x*.068+xz.y*.052)+.19*cos(xz.y*.124-xz.x*.081);}
  vec3 hsTree(vec3 p,vec2 root,vec2 drift,float shelter){
    float reach=smoothstep(.14,1.15,p.y);
    float crown=smoothstep(.91,5.61,p.y);
    // Vary crown width, which side opens, and the curve of the trunk.
    float lee=dot(p.xz,drift)*inversesqrt(.57+dot(p.xz,p.xz));
    p.xz*=1.+reach*(.144*drift+vec2(.16*shelter-.074+.17*lee));
    p.xz+=p.y*vec2(.128,.092)*drift*reach;
    p.xz+=vec2(.43,-.26)*crown*(shelter-.42);
    p.y*=1.+reach*(.114*drift.x+.097*drift.y+.21*shelter-.127);
    p.y+=reach*(.155*lee+.10*drift.y*lee);
    p.xz+=vec2(.354,.935)*hsBreeze(root)*max(0.,p.y)*.009;
    return p;
  }
`

export function grove({T,land},wind){
  const {forest}=land,shaders=new Set(),casters=new Set()
  for(const mesh of forest.children){
    const key=mesh.name.match(/^松林｜林缘(\d+)$/)
    if(key){
      const close=forest.getObjectByName('松林｜枝干'+key[1])
      const canopyModel=close&&canopy(T,close.geometry)
      if(!canopyModel)throw Error('黄山松近景枝序已变化 '+mesh.name)
      const cards=mesh.geometry
      mesh.geometry=canopyModel
      cards.dispose()
    }
    const caster=mesh.customDepthMaterial
    if(caster?.isMeshDepthMaterial&&!casters.has(caster)){
      casters.add(caster)
      const prev=caster.onBeforeCompile,cache=caster.customProgramCacheKey()
      caster.customProgramCacheKey=()=>cache+'-pine-wind'
      caster.onBeforeCompile=(s,r)=>{
        prev.call(caster,s,r)
        s.uniforms.hsWindTime=wind
        s.vertexShader='attribute float light;\n'+shape+s.vertexShader.replace('#include <project_vertex>',`
          vec3 root=instanceMatrix[3].xyz;
          vec3 limb=mat3(instanceMatrix)*transformed;
          if(light>=0.)limb=hsTree(limb,root.xz,hsDrift(root.xz),hsShelter(root.xz));
          vec4 mvPosition=modelViewMatrix*vec4(root+limb,1.);
          gl_Position=projectionMatrix*mvPosition;
        `)
      }
      caster.needsUpdate=true
    }
    const m=mesh.material
    if(!m?.vertexShader?.includes('vGrove=foot+pt;')||shaders.has(m))continue
    shaders.add(m)
    m.uniforms.hsWindTime=wind
    m.vertexShader=shape+m.vertexShader.replace('vGrove=foot+pt;',`
      vec2 drift=hsDrift(foot.xz);
      float shelter=hsShelter(foot.xz);
      if(light>=0.){
        pt=hsTree(pt,foot.xz,drift,shelter);
        float sunSide=clamp(shelter+.26*drift.y,0.,1.);
        tint*=mix(vec3(.69,.82,.91),vec3(1.087,1.017,.846),sunSide);
        tint*=mix(.88,1.08,smoothstep(.25,.91,top));
      }
      vGrove=foot+pt;`)
    m.needsUpdate=true
  }
}

// 【推断】保留 V15 手工松的主干、长枝与支撑杆。沿每束松针自己的枝脚收细叶片。
// Each authored spray has two base vertices, two tips and one folded ridge.
// Retain the source object and UVs, and never process the low brush atlas tiles.
function openCrown(T,mesh){
  const hero=mesh.name.startsWith('迎客松'),g=mesh.geometry
  const {position:p,uv,color}=g.attributes
  if(!p||!uv||!color||p.count%5||g.index?.count!==p.count/5*12)return
  const top=g.boundingSphere?.center.y||0
  let cap=-Infinity,touched=false
  for(let i=0;i<p.count;i++)cap=Math.max(cap,p.getY(i))
  for(let i=0;i<p.count;i+=5){
    const tile=Math.floor(uv.getX(i)*3)+(1-Math.floor(uv.getY(i)*2))*3
    if(tile>=4)continue
    touched=true
    const x=(p.getX(i)+p.getX(i+1))*.5,y=(p.getY(i)+p.getY(i+1))*.5,z=(p.getZ(i)+p.getZ(i+1))*.5
    const s=(hero?.71:.783)+.14*Math.cos(x*14+z*8)+.092*Math.sin(x*2.66-y*.415+z*4.51)
    const sun=.5+.5*Math.sin(x*3.7-z*5.3+y)
    const slope=.25*Math.sin(x*1.58+z*3.07-y*1.54)
    const twist=.17*Math.cos(x*1.41-z*1.53+y)
    const fx=(p.getX(i+2)+p.getX(i+3))*.5-x,fz=(p.getZ(i+2)+p.getZ(i+3))*.5-z
    const norm=1/Math.max(.001,Math.hypot(fx,fz))
    for(let j=i;j<i+5;j++){
      const tip=j>i+1?.047*Math.cos(z*24.4+x*9.1):0
      const u=p.getX(j)-x,v=p.getZ(j)-z
      const lift=norm*((u*fx+v*fz)*slope+(v*fx-u*fz)*twist)
      const h=y+(.72+.19*sun)*(p.getY(j)-y)+tip+lift
      p.setXYZ(j,x+(s+tip)*u,Math.min(cap,h),z+s*v)
      const tint=((j===i||j===i+1?.92:1.31)+sun*.49+.17*Math.max(0,Math.min(1,(y-top)/4)))*(hero?1:.759)
      color.setXYZ(j,color.getX(j)*tint*.94,color.getY(j)*tint,color.getZ(j)*(tint*.92+.17))
    }
  }
  if(!touched)return
  forkTips(T,g,cap)
  g.computeVertexNormals();g.computeBoundingSphere()
  if(g.boundingBox)g.computeBoundingBox()
}

// The longest original pine sprays span almost ten metres. Below that
// scale, several related fans can share a twig while exposing a little
// sky between their ends. Leave small sprays and the understorey intact.
function forkTips(T,g,cap){
  const {position:p,color:c,uv}=g.attributes
  const fans=new Uint8Array(p.count/5)
  let count=0
  for(let i=0;i<p.count;i+=5){
    const tile=Math.floor(uv.getX(i)*3)+(1-Math.floor(uv.getY(i)*2))*3
    const w=Math.hypot(p.getX(i)-p.getX(i+1),p.getZ(i)-p.getZ(i+1))
    const n=tile>=4||w<1.4?1:w<2.1?3:w<3.5?4:w<5?5:7
    count+=n;fans[i/5]=n
  }
  if(count===fans.length)return
  const pos=new Float32Array(count*15),color=new Float32Array(count*15),coords=new Float32Array(count*10)
  const index=new (count*5<65536?Uint16Array:Uint32Array)(count*12)
  const a=new T.Vector3(),b=a.clone(),base=a.clone(),axis=a.clone(),across=a.clone(),v=a.clone()
  let k=0
  for(let i=0;i<p.count;i+=5){
    const n=fans[i/5]
    if(n>1){
      a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1)
      across.subVectors(b,a);base.lerpVectors(a,b,.5)
      a.fromBufferAttribute(p,i+2);b.fromBufferAttribute(p,i+3)
      axis.lerpVectors(a,b,.5).sub(base)
    }
    const width=n>1?across.length():0
    for(let j=0;j<n;j++,k++){
      const f=n===1?0:j/(n-1)*2-1
      const hash=Math.sin(i*2.783+j*8.18),curl=Math.cos(i*5.19+j*3.43)
      const size=1.87/(n+.68)*(.95+.16*curl)
      const depth=1.03-.24*f*f+.142*hash
      const side=.411*f+.041*hash
      for(let q=0;q<5;q++){
        const at=i+q,d=k*5+q
        if(n===1)v.fromBufferAttribute(p,at)
        else{
          const x=q===4?0:q===0||q===3?-.5:.5
          const t=q===4?.58:q<2?0:1
          // Fan texture stems meet at 22% of the height. All forks
          // start there. Only the free ends spread apart and roll.
          v.copy(base).addScaledVector(axis,.22+(t-.22)*depth-x*f*size*.35)
            .addScaledVector(across,(t-.22)*side+x*size)
          v.y+=width*((t-.22)*(.091*curl-.039*f*f)+x*size*hash*.23+(q===4?size*.133:0))
        }
        v.y=Math.min(cap,v.y)
        v.toArray(pos,3*d)
        const value=n===1?1:.91+.24*curl+.14*hash+.14*(1-f*f)
        color[d*3]=c.getX(at)*value;color[d*3+1]=c.getY(at)*value;color[d*3+2]=c.getZ(at)*value
        coords[d*2]=uv.getX(at);coords[d*2+1]=uv.getY(at)
        if(q<4){
          const idx=k*12+q*3
          index[idx]=d;index[idx+1]=5*k+(q+1)%4;index[idx+2]=5*k+4
        }
      }
    }
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('uv',new T.BufferAttribute(coords,2))
  g.setAttribute('color',new T.BufferAttribute(color,3))
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(pos.length),3))
  g.setIndex(new T.BufferAttribute(index,1))
}

// Close, authored trees share the travelling breeze with the forest.
// Their stems and the base of each spray remain fixed. The depth pass
// bends by the same amount as the visible tip, including at dawn.
export function boughs({T,sites},wind){
  const materials=new Map()
  function sway(material){
    const before=material.onBeforeCompile,key=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-bent-tips'
    material.onBeforeCompile=(shader,r)=>{
      before.call(material,shader,r)
      shader.uniforms.hsWindTime=wind
      shader.vertexShader=breeze+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float hsTip=smoothstep(.25,.98,fract(uv.y*2.));
        float hsStem=hsBreeze(position.xz);
        transformed.xz+=vec2(.354,.935)*hsTip*hsStem*.039;
        transformed.y+=hsTip*hsStem*.008;
      `)
    }
    material.needsUpdate=true
  }
  sites.group.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.name.endsWith(' · 松针与林下')||!mesh.material.map)return
    openCrown(T,mesh)
    const m=mesh.material
    if(!materials.has(m)){
      const depth=new T.MeshDepthMaterial({map:m.map,alphaTest:m.alphaTest,side:m.side,depthPacking:T.RGBADepthPacking})
      materials.set(m,depth)
      sway(m);sway(depth)
    }
    mesh.customDepthMaterial=materials.get(m)
  })
}

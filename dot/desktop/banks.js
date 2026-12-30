// 【推断】岸草、树下矮枝和风感为布景，不影响道路、树位、岸线和通行范围。
import * as T from 'three'
import {Batch} from '../src/mesh.js'
import {rng,shade} from '../src/math.js'
import {isPaved} from '../src/dot03-soil.js'
import {coverts} from './islets.js'
import {atPlatform} from './sight.js'

// Gusts travel along the same world axis as the lake's short waves.
export function plantFinish(R){
  const marker='vWorld=p.xyz;vNormal=n;'
  for(const k of ['foliage','needles','spray','leaves']){
    const m=R.mats[k]
    if(m.vertexShader.split(marker).length!==2)throw Error('西湖树木材质版本不匹配')
    m.vertexShader=m.vertexShader.replace(marker,`
      vec2 windAxis=vec2(.354,.935);
      float breeze=dot(p.xz,windAxis);
      float gust=.58+.26*sin(breeze*.53-clockTime*.87)+.16*cos(.76*breeze-clockTime*1.39);
      float tremor=sin(dot(p.xz,vec2(.77,1.18))-clockTime*1.27+p.y*.38);
      #ifdef WILLOW
        p.xz+=windAxis*(1.-uv.y)*gust*(.076+.092*tremor);
      #elif defined(FOLIAGE)
        p.xz+=windAxis*uv.y*gust*(.045+.042*tremor);
      #elif defined(USE_INSTANCING)
        if(xhBotany>3.5){
          p.xz+=windAxis*uv.y*gust*(.028+.021*tremor);
          p.y-=position.y*smoothstep(47.,63.,vDist)*instanceMatrix[1].y;
        }
      #endif
      `+marker)
  }
  // Three scales of open lawn and leaf litter, masked by the existing
  // paving and land cover. Keep the original season and sky responses.
  const ground=R.mats.land
  const anchor='albedo=mix(albedo,albedo*glade05,trueGrass05*.71);'
  if(ground.fragmentShader.split(anchor).length!==2)throw Error('西湖地表材质版本不匹配')
  ground.fragmentShader=ground.fragmentShader.replace(anchor,anchor+`
    vec2 terrace=mat2(.631,-.776,.776,.631)*vWorld.xz;
    vec3 field=texture2D(grainTex,terrace*.0058).rgb;
    vec3 grassLight=texture2D(grainTex,terrace*.043+.12*field.rg).rgb;
    float fall=smoothstep(.19,.78,.57*field.r+.43*grassLight.g);
    float spots=smoothstep(.38,.82,field.b*.51+grassLight.r*.49);
    vec3 tea=mix(vec3(.62,.81,.80),vec3(1.17,1.06,.84),fall);
    tea=mix(tea,vec3(.75,.84,.61),spots*.57);
    float winter=smoothstep(2.2,2.9,season);
    albedo*=mix(vec3(1.),tea,trueGrass05*.87*(1.-winter));
    // 【推断】东岸开阔草坪与岛上荫湿的林地，在同一地表有过渡。
    float orchard=1.-smoothstep(26.,68.,length((vWorld.xz-vec2(746.68,326.59))*vec2(1.15,.79)));
    float island=1.-smoothstep(26.,53.,length(vWorld.xz-vec2(-501.,-422.)));
    vec3 lawn=mix(vec3(.206,.375,.176),vec3(.399,.514,.196),fall);
    float dry=clamp(.61*grassLight.b+.44*field.b,0.,1.);
    lawn*=.87+.21*dry;
    vec3 litter=mix(vec3(.153,.298,.135),vec3(.422,.362,.182),smoothstep(.31,.74,dry));
    albedo=mix(albedo,lawn,orchard*.52*trueGrass05*(1.-winter));
    albedo=mix(albedo,litter,island*.61*trueGrass05*(1.-winter));
  `)
}

function tuft(id) {
  const b=new Batch(),r=rng(769+id*731)
  const reeds=id===0
  const inks=reeds?[0x7e8940,0x667332,0xabb457,0x929357]:
    id===1?[0x425b34,0x798941,0x567139,0x758e4f]:[0x395834,0x597949,0x687b3d,0x486336]
  // The centre shoots rise higher. Older blades bow outwards, turn about
  // the midrib and eventually droop. The two edges receive different light.
  for(let i=0;i<(reeds?29:36);i++){
    const a=i*2.39996+r(-.24,.24),x=Math.cos(a),z=Math.sin(a),d=Math.sqrt(r())
    const l=d*(reeds?.386:.456)*r(.84,1.2),w=r(.64,1.24)*(reeds?.014:id===1?.016:.026)
    const h=(reeds?r(.51,.887):r(.237,.569))*(1.1-.48*d)
    const sag=(.42+.47*d)*r(.19,.58)*(reeds?.48:1),twist=r(-.92,.94),c=inks[i%4]
    let last
    for(const [t,width] of [[0,.23],[.42,.94],[.78,.74],[1,.035]]){
      const run=l*(.29+.71*t*t)
      const y=-.061*(1.-t)+h*(t*1.59-t*t*.59-sag*t*t*t)
      const cos=Math.cos(t*twist),sin=Math.sin(t*twist)
      const dx=-z*w*width*cos,dz=x*w*width*cos,dy=w*width*sin
      const lean=Math.min(.93,(1-t)*.91+sag*(.5-t))
      const normal=[x*lean,.31+.5*t,z*lean]
      const light=.35+.78*t
      const k=b.vertex([x*run-dx,y-dy,z*run-dz],normal,shade(c,light),0,t)
      b.vertex([x*run+dx,y+dy,z*run+dz],normal,shade(c,light*.81),1,t)
      if(t)b.ind.push(last,last+1,k+1,last,k+1,k)
      last=k
    }
  }
  const g=b.geometry()
  g.setAttribute('xhBotany',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count).fill(4),1))
  return g
}

const key=(i,j)=>Math.imul(i,116911)^Math.imul(j,71933)
function makeCell(w,i,j){
  const plants=[],r=rng(key(i,j)),x0=i*20,z0=j*20
  function put(x,z,s,k){
    if(w.path(x,z,false,-s*.72)||w.lake(x,z)||w.hardscape(x,z)||w.building(x,z)||isPaved(w,x,z))return
    const y=w.ground(x,z)
    if(!Number.isFinite(y)||y<.16||Math.abs(w.ground(x+.3,z+.3)-y)>.27)return
    const angle=r(0,6.283),t=r(.61,1.29)
    if(!atPlatform(x,z,.4+s*.69))plants.push({x,y,z,s,k,angle,t})
  }
  for(let n=0;n<15;n++){
    const x=x0+r(0,20),z=z0+r(0,20)
    if(w.lake(x,z))continue
    const shore=w.bankDist(x,z)<3.4
    const mass=.48+.27*Math.sin(.18*x+.11*z)+.25*Math.cos(.34*z-.15*x)
    if(!shore&&r()>.39*mass)continue
    for(let u=0;u<(shore?6:3);u++){
      const dx=x+r(-1.44,1.44),dz=z+r(-.86,.86)
      put(dx,dz,r(.46,1.38)*(shore?1:.69),shore?0:1+(r()>.52))
    }
  }
  w.treeIndex.nearby(x0+10,z0+10,15,t=>{
    if(t.hidden||t.x<x0||t.z<z0||t.x>=x0+20||t.z>=z0+20||r()<.32)return
    const angle=r(0,6.283)
    for(let k=0;k<5;k++){
      const a=angle+k*.82,d=r(.34,1.73)
      put(t.x+d*Math.sin(a),t.z+d*Math.cos(a),r(.49,1.56),1+(r()>.45))
    }
  })
  return plants
}

export function banks({R,w}){
  let islet
  const groups=[0,1,2].map(id=>{
    const mesh=new T.InstancedMesh(tuft(id),R.mats.leaves,1500)
    mesh.name=['水岸 · 菖蒲与莎草','林下 · 细叶','林下 · 常绿'][id]
    mesh.count=0;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.layers.enable(1);R.scene.add(mesh)
    return mesh
  })
  let lastX=NaN,lastZ=NaN,revision=-1
  const cells=new Map(),model=new T.Object3D()
  const scatter=[]
  function refresh(x,z){
    const keep=new Set()
    for(const mesh of groups)mesh.count=0
    scatter.length=0
    for(let i=x-3;i<=x+3;i++)for(let j=z-3;j<=z+3;j++){
      const id=i*32768+j
      keep.add(id)
      if(!cells.has(id))cells.set(id,makeCell(w,i,j))
      for(const p of cells.get(id)){
        const mesh=groups[p.k]
        if(mesh.count>=mesh.instanceMatrix.count)continue
        model.position.set(p.x,p.y-.014,p.z)
        model.rotation.y=p.angle
        model.scale.set(p.s,p.s*p.t*(p.k===0?1:.72),p.s)
        model.updateMatrix()
        mesh.setMatrixAt(mesh.count++,model.matrix)
        scatter.push(p)
      }
    }
    for(const id of cells.keys())if(!keep.has(id))cells.delete(id)
    for(const mesh of groups){
      mesh.instanceMatrix.clearUpdateRanges()
      if(mesh.count)mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  return function update(eye){
    const near=(eye.x+501)**2+(eye.z+422)**2<275**2&&eye.y<132
    if(near&&!islet)islet=coverts(R,w)
    if(islet)islet.group.visible=near
    const visible=eye.y<160
    for(const mesh of groups)mesh.visible=visible
    if(!visible)return
    const x=Math.floor(eye.x/20),z=Math.floor(eye.z/20)
    if(x!==lastX||z!==lastZ){
      refresh(x,z);lastX=x;lastZ=z;revision=-1
    }
    const mould=R.mulch
    if(mould.rect.w&&revision!==mould.updates){
      if(near)for(const [x,z,s] of islet.roots)mould.stamp(x,z,s*1.12,.68)
      for(const p of scatter)mould.stamp(p.x,p.z,p.s*.79,.64)
      revision=mould.updates
    }
  }
}

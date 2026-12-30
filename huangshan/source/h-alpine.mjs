import {passageCut} from './h-section.mjs'
import {thicket,timberline} from './h-copse.mjs'
import {daylight,aerialLines} from './h-weather.mjs'
// 【推断】林下植物、浮石、日照与季节是美术示意，不改变高程、路网或可通行范围。
import {catalog} from './h-catalog.mjs'
import {grove,boughs,breeze as skyMotion} from './h-grove.mjs'
import {granite} from './h-granite.mjs'
import {shelter} from './h-shelter.mjs'
import {exposedRoots,pineDetail} from './h-roots.mjs'
const tau=2*Math.PI
function rng(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
const seed=(i,j)=>Math.imul(i,73856093)^Math.imul(j,19349663)^18273
const south=catalog.find(p=>p.name==='黄山南大门').xz
const gate=catalog.find(p=>p.name==='黄山东大门').xz
function replaceOnce(source,anchor,value){
  if(!source.includes(anchor)||source.indexOf(anchor)!==source.lastIndexOf(anchor)){
    throw Error('黄山材质接口未唯一命中 '+anchor)
  }
  return source.replace(anchor,()=>value)
}

// Keep a CPU staging buffer per variant. Build new cells offscreen and swap
// only after every instance, including the eastern edge, has been generated.
function batch(T,root,name,geometry,material,capacity,shadow){
  let mesh,matrices=new Float32Array(16*capacity),colors=new Float32Array(3*capacity),size=0
  function append(matrix,color){
    if(size===capacity){
      capacity*=2
      const next=new Float32Array(capacity*16),tint=new Float32Array(capacity*3)
      next.set(matrices);tint.set(colors);matrices=next;colors=tint
    }
    matrix.toArray(matrices,size*16);color.toArray(colors,size*3);size++
  }
  function upload(attribute,data){
    const length=size*attribute.itemSize
    attribute.array.set(data.subarray(0,length))
    attribute.clearUpdateRanges()
    if(length){attribute.addUpdateRange(0,length);attribute.needsUpdate=true}
  }
  function commit(){
    if(!mesh||mesh.instanceMatrix.count<capacity){
      if(mesh){root.remove(mesh);mesh.dispose()}
      mesh=new T.InstancedMesh(geometry,material,capacity)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
      mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=shadow;mesh.receiveShadow=true
      root.add(mesh)
    }
    mesh.count=size
    upload(mesh.instanceMatrix,matrices);upload(mesh.instanceColor,colors)
    mesh.boundingSphere=null
    size=0
  }
  // Keep immutable snapshots only for a bounded set of revisited points.
  // A saved group was already committed, so its capacity is always valid.
  function snapshot(){return {poses:matrices.slice(0,size*16),tints:colors.slice(0,size*3)}}
  function reuse({poses,tints}){
    size=poses.length/16
    matrices.set(poses);colors.set(tints)
    commit()
  }
  return {append,commit,snapshot,reuse,reset(){size=0}}
}
// All coordinates are in the original east/south local frame.

// A deterministic, mipmapped field shared by the ground and stone surfaces.
function noise(T){
  const n=512,r=rng(12345),pixels=new Uint8Array(n*n*4)
  for(let c=0;c<4;c++){
    const k=[8,32,128,512][c],grid=Float32Array.from({length:k*k},()=>r()*255)
    const at=(x,y)=>grid[(x%k)+(y%k)*k]
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i*k/n,y=j*k/n,u=x|0,v=y|0,a=x-u,b=y-v
      pixels[(j*n+i)*4+c]=(1-b)*((1-a)*at(u,v)+a*at(u+1,v))+b*((1-a)*at(u,v+1)+a*at(u+1,v+1))
    }
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
  return tex
}
function surface({T,land},ao,center){
  const mat=land.ground.material
  // ANGLE can report an uninitialized result when translating an early
  // return in a derivative-dependent shader. Keep the two air models separate.
  mat.fragmentShader=replaceOnce(mat.fragmentShader,'if(uLayer>.5)return originalAir(col,d,r);',
    'vec3 result=col; if(uLayer>.5){result=originalAir(col,d,r);}else{')
  mat.fragmentShader=replaceOnce(mat.fragmentShader,'return lit;\n }\n void main(){',
    'result=lit;} return result;\n }\n void main(){')
  const strata='strata=mix(texture2D(uRock,cliffV/128.).r,texture2D(uRock,cliffU/104.).r,smoothstep(.21,.79,w))-.5;'
  mat.fragmentShader=replaceOnce(mat.fragmentShader,strata,`
      float turn=smoothstep(.21,.79,w);
      // The two samples meet on ridge corners in 3D, with unrelated
      // periods and directions. Keep the real DEM silhouette unchanged.
      vec2 rockA=cliffV/129.,rockB=cliffU/105.;
      mat2 cleave=mat2(.821,-.571,.571,.821);
      vec2 grain0=texture2D(uRock,(p.xz+vec2(.618,.223)*p.y)/171.).ga-.5;
      rockA+=grain0*.162;
      rockB-=grain0.yx*.137;
      vec4 axisA=texture2D(uRock,rockA);
      vec4 axisB=texture2D(uRock,rockB);
      vec4 cutsA=texture2D(uRock,cleave*rockA*1.63+.128*axisA.ga);
      vec4 cutsB=texture2D(uRock,cleave*rockB*1.47+.122*axisB.ga);
      vec4 cut=mix(cutsA,cutsB,turn);
      vec4 axis=mix(axisA,axisB,turn);
      float face=axis.r*.38+cut.r*.42+axis.g*.20;
      float seams=1.-smoothstep(.014,.047+fwidth(face),abs(face+.1*cut.g-.532));
      float zone=smoothstep(.36,.64,axis.a*.6+cut.a*.54);
      float runoff=texture2D(uRock,vec2((p.x*.67-p.z*.41+p.y*.092)*.032,p.y*.00196)+.19*grain0).r;
      strata=(face-.5)*1.21-.14*seams*zone-.135*smoothstep(.48,.82,runoff)+.04;
    `)
  const needles='vec3 needles=vec3(.289+.711*ink,.371+.629*ink,.453+.547*ink);'
  mat.fragmentShader=replaceOnce(mat.fragmentShader,needles,`
    // The spruce mask comes from the existing crown positions. At the
    // edge of the dense floor layer it still marks a tree's shaded root.
    vec4 bedrock=texture2D(uRock,(p.xz+p.y*vec2(.22,-.36))/18.7);
    float group=smoothstep(.27,.68,.43*bedrock.r+.39*bedrock.b+.18*bedrock.g);
    float base=(1.-ink)*(.81+.41*group);
    float shelf=smoothstep(19.,65.,r)*(1.-smoothstep(147.,231.,r));
    float green=(1.-hsRime)*(1.-uLayer)*(1.-uDawn*.78);
    float deposit=smoothstep(.16,.63,.25*group+base+.24*bedrock.g);
    vec3 duff=mix(vec3(.244,.197,.145),vec3(.161,.244,.139),group);
    float damp=smoothstep(.29,.66,.44*bedrock.r+.27*bedrock.a+.29*bedrock.g);
    col=mix(col,duff*(.53+.86*damp),shelf*green*deposit*.47);
    float bed=clamp(1.-base*1.11,0.,1.);
    vec3 needles=vec3(.244+.756*bed,.338+.662*bed,.42+.58*bed);
  `)
  const before='col=mix(col,observed,uLayer*smoothstep(95.,434.,r)*valid);'
  if(!mat.fragmentShader.includes(before))throw Error('地表材质版本和 L2 不一致')
  Object.assign(mat.uniforms,{hsTouch:{value:ao},hsTile:{value:center}})
  mat.fragmentShader='uniform sampler2D hsTouch,hsBasin;uniform vec2 hsTile,hsBasinAt;\n'+mat.fragmentShader.replaceAll('texture2D(uCrowns,','texture2D(uScales,').replace(before,`
    if(r<180.&&uLayer<.01){
      vec3 weight=pow(abs(n),vec3(4.));weight/=max(.001,dot(weight,vec3(1.)));
      vec4 patch0=texture2D(uRock,p.zy/14.)*weight.x+
                  texture2D(uRock,p.xz/14.)*weight.y+
                  texture2D(uRock,p.xy/14.)*weight.z;
      vec4 grain=texture2D(uRock,p.zy/3.07)*weight.x+
                 texture2D(uRock,p.xz/3.07)*weight.y+
                 texture2D(uRock,p.xy/3.07)*weight.z;
      float moss=smoothstep(.11,.86,patch0.r*.69+patch0.g*.37+.19*(grain.r-.5));
      float bed=smoothstep(.11,.39,slope+.13*(patch0.g-.55)+.062*(grain.r-.5));
      float altitude=smoothstep(910.,1650.,p.y);
      vec4 regional=texture2D(uRock,(p.xz+vec2(.43,-.37)*p.y)/37.6);
      float shelf=smoothstep(.48,.78,patch0.g*.28+regional.b*.45+grain.g*.26+.04*slope);
      bed=max(bed,altitude*shelf*.55);
      vec3 meadow=mix(vec3(.292,.221,.151),vec3(.204,.278,.157),moss);
      float glade=smoothstep(.27,.68,regional.g*.59+regional.b*.28+.12*patch0.r);
      meadow*=mix(vec3(.89,.98,1.065),vec3(1.143,1.069,.968),glade);
      meadow*=mix(vec3(.94,.94,.91),vec3(.89,.99,1.049),patch0.a);
      vec3 slab=mix(vec3(.264,.244,.224),vec3(.554,.518,.451),patch0.g*.39+patch0.b*.31+regional.r*.3);
      // Two mineral fracture directions, with finite width at grazing angles.
      vec2 strata=vec2(dot(p,vec3(.58,-.18,.47)),dot(p,vec3(-.08,.71,.14)));
      strata+=.56*patch0.gr+.088*grain.rg;
      vec2 px=clamp(fwidth(strata),.004,.17);
      vec2 seam=(1.-smoothstep(vec2(.002),.016+px,abs(fract(strata)-.5)))*(.018/(.018+px));
      slab*=1.-(.47*seam.x+.22*seam.y)*smoothstep(.29,.64,patch0.b);
      slab*=.82+.30*smoothstep(-.51,.85,dot(n,uSun));
      float pores=dot(grain-.5,vec4(.26,.23,.25,.29))+dot(patch0-.5,vec4(.12,.21,.21,.23));
      float value=clamp(dot(col,vec3(.3,.56,.14)),.065,.76);
      vec3 soil=mix(meadow,slab,bed)*(.58+value*1.28+pores*.71);
      float f=1.-smoothstep(80.,180.,r);
      float stems=smoothstep(.36,.74,regional.g*.57+patch0.r*.43);
      vec3 needle=mix(vec3(.124,.177,.135),vec3(.31,.377,.193),.28*glade+.72*stems);
      soil=mix(soil,needle*(.65+value*.99+pores*.45),.49*altitude*(1.-bed));
      col=mix(col,soil,.81*f*(1.-hsRime)*(1.-uDawn*.7));
      float litter=smoothstep(.42,.661,.4*grain.r+.34*grain.b+.26*patch0.a);
      vec3 humus=mix(vec3(.39,.24,.116),vec3(.153,.198,.109),patch0.b);
      float forest=f*(1.-hsRime)*(1.-bed)*(1.-uDawn*.7);
      col=mix(col,humus*(.55+value*1.72),forest*litter*.285);
      col*=1.+.33*f*pores;
      vec2 touch=(p.xz-hsTile)/80.+.5;
      if(all(lessThan(abs(touch-.5),vec2(.499)))){
        float edge=1.-smoothstep(.405,.499,max(abs(touch.x-.5),abs(touch.y-.5)));
        col*=1.-edge*texture2D(hsTouch,touch).r*vec3(.62,.57,.49);
      }
    }
    // Rounded shoulders of the distant DEM should retain the local
    // direction of the rock. Use two irregular, intersecting joint sets.
    // Runoff and vegetation follow sheltered seams, never screen space.
    float escarpment=smoothstep(.077,.235,slope)*smoothstep(94.,245.,r)*
      (1.-smoothstep(2100.,4420.,r))*(1.-hsRime)*(1.-uLayer);
    if(escarpment>.001){
      float flank=abs(n.x)/(abs(n.z)+abs(n.x)+.01);
      vec2 planeA=vec2(p.z-.175*p.x,p.y-.13*p.x);
      vec2 planeB=vec2(p.x+.124*p.z,p.y+.064*p.z);
      vec2 shear=vec2(dot(p,vec3(.367,.326,.787)),dot(p,vec3(.884,.314,-.492)));
      vec4 wash=texture2D(uRock,shear/301.);
      vec4 curl=texture2D(uRock,shear/62.+wash.rb*.214);
      vec2 movement=(wash.gb-.5)*.232+(curl.rg-.51)*.087;
      vec3 a=texture2D(uJoints,planeA/vec2(184.,276.)+movement).rgb;
      vec3 b=texture2D(uJoints,planeB/vec2(207.,311.)-.94*movement.yx).rgb;
      vec3 face=mix(b,a,smoothstep(.37,.62,flank));
      vec2 rain=vec2((p.x*.697+p.z*.546+p.y*.072)/92.,p.y/382.);
      vec4 flow=texture2D(uRock,rain+.071*wash.ar+.027*curl.ba);
      float jointH=wash.g*.52+face.b*.18+curl.b*.27;
      float px=min(.14,fwidth(jointH));
      float fracture=1.-smoothstep(.005,.012+px,abs(jointH-.473));
      float scar=1.-smoothstep(.0,.022+px,abs(jointH-.454));
      float water=smoothstep(.39,.71,flow.r*.58+wash.r*.29+.16*face.r);
      float ledge=smoothstep(.17,.79,.37*flow.g+face.b*.47+curl.r*.4);
      float gully=(.235*scar-.31*fracture)*ledge*.014/(.016+px);
      float folds=.64*(face.b-.47)+.39*(wash.b-.51)+.32*(curl.r-.46);
      float illumination=clamp(.21+.72*dot(uSun,n)+.61*folds+.24*(face.r-.49),0.,1.);
      vec3 slab=mix(vec3(.213,.255,.286),vec3(.679,.635,.541),illumination);
      slab+=.12*folds+gully;
      slab*=1.-water*.239;
      vec3 wet=mix(vec3(.81,.94,.89),vec3(.78,.87,.68),wash.r);
      slab*=mix(vec3(1.),wet,water*.75);
      slab*=mix(vec3(.87,.93,1.006),vec3(1.01,1.01,1.),sun.y);
      float age=smoothstep(.121,.33,slope+.17*(wash.r-.5)+.16*(curl.b-.5));
      float strength=stone*escarpment*(.32+.55*age)*(.99-uDawn*.46);
      col=mix(col,slab,strength);
    }
    vec2 basin=(p.xz-hsBasinAt)/320.+.5;
    if(all(lessThan(abs(basin-.5),vec2(.5)))){
      float shelter=texture2D(hsBasin,basin).r;
      col*=1.-shelter*vec3(.61,.54,.46)*(1.-uLayer);
    }
    `+before)
  mat.needsUpdate=true
}

// 【推断】山岚按正交镜头中景物相对游人所在平面的纵深调色。
// 用现有材质最后写出的颜色，不另画全屏遮片。拉近时山岚仍停在景物之间。
function mountainAir({T,scene,camera,ctrl,land,canvas}){
  const scale={value:new T.Vector4()},hue={value:new T.Vector3()}
  const ravine={value:new T.Vector4()},axes={value:new T.Matrix4()},eye={value:new T.Vector3()}
  const canyon=catalog.find(p=>p.name==='西海大峡谷').xz
  const patched=new WeakSet()
  function veil(m){
    if(!m||patched.has(m)||m.depthTest===false||m.userData.walkerTrace)return
    patched.add(m)
    const apply=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-aerial-depth'
    m.onBeforeCompile=(shader,renderer)=>{
      apply.call(m,shader,renderer)
      shader.uniforms.hsAirDepth=scale
      shader.uniforms.hsAirTint=hue
      shader.uniforms.hsGorge=ravine
      shader.uniforms.hsWindAxes=axes
      shader.uniforms.hsMountainEye=eye
      const main=/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/
      if(!main.test(shader.fragmentShader))throw Error('未找到山岚材质入口 '+m.name)
      shader.fragmentShader=shader.fragmentShader.replace(main,'void hsAirSurface(){')+`
        uniform vec4 hsAirDepth;
        uniform vec3 hsAirTint;
        uniform vec4 hsGorge;
        uniform mat4 hsWindAxes;
        uniform vec3 hsMountainEye;
        float hsCloudCell(vec2 k){
          vec3 h=fract(k.xyx*vec3(.1031,.103,.0973));
          h+=dot(h,h.yzx+33.33);
          return fract((h.x+h.y)*h.z);
        }
        float hsCloud(vec2 x){
          vec2 i=floor(x),f=fract(x);
          f=f*f*(3.-2.*f);
          return mix(mix(hsCloudCell(i),hsCloudCell(i+vec2(1.,0.)),f.x),
            mix(hsCloudCell(i+vec2(0.,1.)),hsCloudCell(i+vec2(1.)),f.x),f.y);
        }
        void main(){
          hsAirSurface();
          float behind=max(0.,gl_FragCoord.z*hsAirDepth.x+hsAirDepth.y);
          if(hsAirDepth.x<0.){
            behind=max(0.,1./max(1.e-6,gl_FragCoord.w)-32.);
          }
          float veil=(1.-exp2(-behind*hsAirDepth.z))*hsAirDepth.w;
          // The original horizon already converges on its sky colour at
          // the survey boundary. Avoid drawing a second band over it.
          if(hsAirDepth.x<0.)veil*=1.-smoothstep(1450.,9510.,behind);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,hsAirTint,veil);
          if(hsGorge.w>.001){
            // Perspective depth from reciprocal w avoids fog crawling on
            // distant faces of the 94 km projection. Work relative to the
            // gorge, moving the vapour field independently of the view.
            vec2 screen=gl_FragCoord.xy*hsGorge.xy-1.;
            vec3 sampleAt=hsAirDepth.x<0.?vec3(screen,1.)/max(1.e-6,gl_FragCoord.w):
              vec3(screen,gl_FragCoord.z*2.-1.);
            vec3 xyz=(hsWindAxes*vec4(sampleAt,1.)).xyz-hsMountainEye;
            vec3 origin=cameraPosition-hsMountainEye;
            vec3 ray=normalize(xyz-origin);
            if(hsAirDepth.x>=0.){
              ray=normalize(hsWindAxes[2].xyz);
              origin=xyz-ray*dot(xyz-origin,ray);
            }
            // Integrate only the part of a low cloud between the visible
            // rock and the lens. A thin wisp can cross a nearer ridge,
            // whereas a distant cliff is seen through many more metres.
            float through=max(0.,dot(xyz-origin,ray));
            float optical=0.,lit=0.,begin=4.;
            for(int l=0;l<7;l++){
              float stop=begin+9.+6.*float(l);
              float span=min(stop,through)-begin;
              if(span<=0.)break;
              vec3 air=origin+ray*(begin+.48*span);
              vec2 p=air.xz+vec2(.15,-.34)*air.y-vec2(.126,.288)*hsGorge.z;
              float roll=hsCloud(p*.022+.93);
              float curl=hsCloud(mat2(.67,.742,-.742,.67)*p*.061+.46*roll);
              float folds=roll*.67+curl*.33;
              float bed=air.y-(folds-.48)*36.;
              float mist=1.-smoothstep(-12.,11.,bed);
              float bank=smoothstep(.42,.78,folds)*(1.-smoothstep(2.,16.,abs(bed-4.)));
              float tau=span*(mist*.0087+bank*.019);
              optical+=tau;
              lit+=tau*clamp(.53+folds*.63+air.y*.014,.21,1.);
              begin=stop;
            }
            float amount=hsGorge.w*(1.-exp(-optical))*.76;
            vec3 haze=mix(vec3(.286,.447,.607),vec3(.701,.811,.884),lit/max(.001,optical));
            float shelter=(1.-smoothstep(74.,205.,length(xyz.xz)))*(1.-smoothstep(-19.,18.,xyz.y));
            gl_FragColor.rgb*=mix(vec3(1.),vec3(.58,.71,.86),hsGorge.w*shelter);
            gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,amount);
          }
        }`
    }
    m.needsUpdate=true
  }
  function visit(o){
    if(!o.isMesh&&!o.isPoints)return
    if(Array.isArray(o.material))o.material.forEach(veil);else veil(o.material)
  }
  for(const group of [land.ground,land.forest])group.traverse(visit)
  scene.traverse(o=>{
    if(o.isPoints&&o.name.startsWith('林冠带'))visit(o)
    const sky=o.material
    const anchor='float angle=length(d-sun);'
    if(!sky?.fragmentShader?.includes(anchor))return
    sky.fragmentShader=replaceOnce(sky.fragmentShader,anchor,`
      // Daytime cirrus. Fixed to a direction in the same sky dome and
      // sampled from the existing weather field; never a screen overlay.
      if(uDawn<.02&&d.y>.006){
        float altitude=smoothstep(.012,.39,d.y);
        vec2 layer=d.xz/(d.y+.146);
        layer=mat2(.871,.492,-.492,.871)*layer;
        vec2 filaments=layer*vec2(.094,.433)+vec2(.00023,.00012)*uTime;
        float plume=texture2D(uRock,filaments+vec2(.17,.54)).a;
        float flow=texture2D(uRock,filaments*2.26+.041*plume).a;
        float veil=smoothstep(.444,.72,plume*.46+flow*.32+.22*puff);
        base*=mix(vec3(1.),vec3(.79,.92,.999),altitude);
        base=mix(base,vec3(.931,.957,.985),veil*.437*smoothstep(.04,.19,d.y));
      }
      `+anchor)
    sky.needsUpdate=true
  })
  daylight(scene,scale)
  function apply(kind,now){
    const m=camera.projectionMatrix.elements
    ravine.value.w=0
    if(m[11]!==0&&kind!=='horizon'||kind==='overlook'||kind==='rail'){
      scale.value.set(0,0,0,0);return
    }
    const weather=scene.userData.sky, radius=1/m[5]
    const gap=Math.hypot(ctrl.target.x-canyon[0],ctrl.target.z-canyon[1])
    if(gap<175&&(kind==='place'||kind==='horizon')){
      const heightAtCanyon=land.height(canyon[0],canyon[1])
      const strength=Math.min(1,(175-gap)/90)
      const screen=canvas
      if(screen?.width){
        ravine.value.set(2/screen.width,2/screen.height,now*.001,strength)
        if(kind==='horizon'){
          axes.value.copy(camera.matrixWorld).scale(eye.value.set(1/m[0],1/m[5],-1))
        }else axes.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
        eye.value.set(canyon[0],heightAtCanyon+4.8,canyon[1])
      }
    }
    const depth=camera.position.distanceTo(ctrl.target)
    const opening=kind==='place'?Math.max(7,radius*.52):6
    if(kind==='horizon')scale.value.set(-1,0,.00225,land.clouds.visible?.13:.53)
    else scale.value.set(-2/m[10],(1+m[14])/m[10]-depth-opening,
      .030/Math.max(1,radius/24),kind==='place'?.61:.39)
    if(kind==='horizon')hue.value.set(.612,.728,.796)
    else if(weather===1)hue.value.set(.88,.67,.52)
    else if(weather===2)hue.value.set(.83,.89,.93)
    else hue.value.set(.66,.755,.79)
  }
  return {apply,visit,veil}
}

// Build explicitly folded leaf sprays instead of rotating crossed cards toward the camera.
function maker(T){
  const xyz=[],rgb=[],v=(x,y,z)=>new T.Vector3(x,y,z)
  function tri(a,b,c,col,f=.72){
    xyz.push(...a.toArray(),...b.toArray(),...c.toArray())
    for(const k of [f,1,.89])rgb.push(col.r*k,col.g*k,col.b*k)
  }
  function limb(a,b,r,s,col,k=7){
    const d=b.clone().sub(a).normalize(),u=d.clone().cross(Math.abs(d.y)<.9?v(0,1,0):v(1,0,0)).normalize(),w=d.clone().cross(u)
    const ray=i=>u.clone().multiplyScalar(Math.cos(i*tau/k)).addScaledVector(w,Math.sin(i*tau/k))
    for(let i=0;i<k;i++){
      const x=ray(i),z=ray(i+1),p=a.clone().addScaledVector(x,r),q=a.clone().addScaledVector(z,r),t=b.clone().addScaledVector(x,s)
      const color=col.clone().multiplyScalar(i%2?.74:1)
      tri(p,q,t,color);tri(q,b.clone().addScaledVector(z,s),t,color)
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.computeVertexNormals();return g
  }
  return {tri,limb,finish,v}
}
// 【推断】林下按枝生成叶簇。枝端抬起，叶缘下垂，基部留暗面。
function plant(T,type,id){
  const {tri,finish,v}=maker(T),rand=rng(id+511),flower=type==='bloom'
  const choose=colors=>new T.Color(colors[Math.floor(rand()*colors.length)])
  if(type==='grass'){
    const palette=[0x83783e,0x909449,0x637437,0xb89b5d]
    for(let i=0;i<16;i++){
      const a=i*2.4+.34*rand(),l=Math.sqrt(rand()),x=Math.cos(a),z=Math.sin(a)
      const base=v(x*l*.13,-.05,z*l*.13)
      const tip=v(x*l*.31+.052,.13+rand()*.2+(1-l)*.25,z*l*.31)
      const w=.009+rand()*.018,mid=base.clone().lerp(tip,.56)
      mid.y+=.042
      const c=choose(palette).multiplyScalar(.73+.46*rand())
      const b=base.clone().add(v(z*w,0,-x*w))
      tri(base,b,mid,c,.23)
      tri(b,mid,tip,c,.65)
    }
    return finish()
  }
  const palette=[[0x344d29,0x65763d,0x92a451],[0x244930,0x44603a,0x799252],
                 [0x485727,0x6b7535,0xa39f58]][id]
  const stem=new T.Color(0x655536)
  for(let i=0;i<8;i++){
    const a=i*2.39996+.33*rand(),x=Math.cos(a),z=Math.sin(a)
    const radius=.1+.32*rand(),height=.32+.25*rand()+(.3-radius)*.48
    const base=v(.065*x,-.06,.065*z),top=v(radius*x,height,radius*z)
    tri(base,v(base.x+.025,base.y,base.z+.022),top,stem,.2)
    for(let j=0;j<7;j++){
      const k=.19+j*.117,origin=base.clone().lerp(top,k)
      const yaw=a+(j%2?1:-1)*(.68+rand()*.85),u=Math.cos(yaw),w=Math.sin(yaw)
      const l=.124+.125*rand(),width=l*(.19+.18*rand()),rise=(rand()-.12)*.17
      const tip=origin.clone().add(v(l*u,rise,l*w))
      const spine=origin.clone().lerp(tip,.56)
      spine.y+=.046
      const c=new T.Color(palette[j<2?0:j<5?1:2]).multiplyScalar(.58+.53*rand())
      for(const sign of [-1,1]){
        const rim=spine.clone().add(v(w*sign*width,-.016-rand()*.017,-u*sign*width))
        tri(origin,rim,spine,c,.42)
        tri(spine,rim,tip,c,.88)
      }
    }
    if(flower&&i%2===0){
      const petal=choose([0xffe5b2,0xfff4d3,0xefbb91])
      for(let j=0;j<5;j++){
        const u=Math.cos(j*tau/5)*.048,w=Math.sin(j*tau/5)*.048
        tri(top,top.clone().add(v(u,.033,w)),top.clone().add(v(-w,.028,u)),petal)
      }
    }
  }
  return finish()
}
// 【推断】风折小松。沿用地形高度、用原路网留空，主景迎客松仍用 V15 原件。
function ridgePine(T,id){
  const {v,limb,tri,finish}=maker(T),r=rng(8552+id),bark=new T.Color(0x654734)
  const trunk=[v(0,-.57,0),v(.19,1.25,0),v(.12,2.1,.1),v(.54,3.5,.11),v(.43,4.3,.18),v(1,5.4,.26)]
  for(let i=1;i<trunk.length;i++)limb(trunk[i-1],trunk[i],.27-i*.041,.24-i*.041,bark,9)
  // Dense staggered fans with woody forks and fine lifted tips.
  for(let i=0;i<10;i++){
    const start=trunk[2+Math.floor(i/3)],a=i*2.391+r()*.4,dx=Math.cos(a),dz=Math.sin(a)
    const length=(1-i*.069)*(1.67+r()*1.11)
    const fork=start.clone().add(v(dx*length*.53,.4+r()*.49,dz*length*.53))
    limb(start,fork,.087,.04,bark)
    for(let j=-1;j<2;j++){
      const end=fork.clone().add(v(dx*length*.52-j*dz*.56,j===0?.17:.06,dz*length*.52+j*dx*.56))
      limb(fork,end,.049,.018,bark,5)
      for(let l=0;l<6;l++){
        const t=l*2.4,tip=end.clone().add(v(.49*Math.cos(t),.13+r()*.31,.52*Math.sin(t)))
        limb(end,tip,.024,.007,bark,4)
        const color=new T.Color([0x3b552d,0x536334,0x2e4a32,0x64733e][l%4])
        for(let n=0;n<19;n++){
          const angle=t+n*2.4,u=Math.cos(angle),w=Math.sin(angle),rad=.19+.38*r()
          const tuft=tip.clone().add(v(u*rad,r()*.16+.05,w*rad))
          const edge=tuft.clone().add(v(-w*.162,.036,u*.162))
          const shade=color.clone().multiplyScalar(.72+r()*.68)
          tri(tip,tuft,edge,shade,.26)
          tri(edge,tuft,tuft.clone().add(v(u*.16,.065+r()*.09,w*.16)),shade,.76)
        }
      }
    }
  }
  return finish()
}
function rock(T,id){
  const g=new T.DodecahedronGeometry(1,1),p=g.attributes.position,colors=[]
  const c=new T.Color([0x77766b,0x9a917e,0x888378][id%3])
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const k=1+.16*Math.sin(x*7+z*3+id*2.64)
    const angle=[.21,-.25,.1][id]
    const plane=Math.min(.61+angle*x,y*(.8-.079*id),.72-z*.34)
    p.setXYZ(i,(x*k+y*.18)*(1+.16*id),plane+.061*Math.sin(z*5+y+id),z*(.98-.14*id)*k)
    const m=c.clone().multiplyScalar(.61+.39*y+.11*Math.sin(19*x+8*z))
    if(y>.44&&z>0)m.lerp(new T.Color(0x687041),.59)
    colors.push(...m.toArray())
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  return g
}
const surfaces=new WeakMap()
export function palette(kit){
  const {T,land}=kit
  if(surfaces.has(land))return surfaces.get(land)
  const wind={value:0}
  grove(kit,wind)
  // Only the red channel is sampled. Keep 1024² detail with a 1 MiB upload.
  const side=1024,stamps=new Uint8Array(side*side)
  const shadow=new T.DataTexture(stamps,side,side,T.RedFormat)
  shadow.magFilter=shadow.minFilter=T.LinearFilter
  const center=new T.Vector2(999999,999999)
  surface(kit,shadow,center)
  land.ground.material.uniforms.hsBasin={value:null}
  land.ground.material.uniforms.hsBasinAt={value:new T.Vector2()}
  const state={wind,side,stamps,shadow,center,air:mountainAir(kit)}
  surfaces.set(land,state)
  return state
}
export function alpine(kit){
  const {T,graph,scene,land,height,network,ctrl}=kit
  const {wind,side,stamps,shadow,center,air}=palette(kit)
  const root=new T.Group();root.name='林下 · 地被和风化岩（示意）';scene.add(root)
  const nextCenter=new T.Vector2()
  // The ground layer shares a rooted near / middle profile with the forest.
  const grain=noise(T)
  const treated=new WeakSet()
  function cliffs(m){
    if(treated.has(m))return
    treated.add(m)
    const old=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-joint-depth'
    m.onBeforeCompile=(s,r)=>{
      old.call(m,s,r)
      // V15 already distinguishes bark, carved stone and granite. Restrict weathering
      // to the last one. Use its world-aligned vein layers and derivative filter.
      s.fragmentShader=replaceOnce(s.fragmentShader,'diffuseColor.rgb=tone;',`
        float erode=(1.-wornFace)*lod;
        float veinStep=ca*.58+curl*.52+fold*.17;
        float cut=lmFissure(veinStep,.023)*smoothstep(.29,.59,detail.g);
        float ridge=lmFissure(veinStep-.036,.013);
        float relief=(.17*ridge-.43*cut-.16*split)*erode;
        lmHeight+=relief*.038;
        tone*=1.+relief;
        float film=erode*smoothstep(.31,.68,humid*.47+chip.r*.38+seep);
        float floorWater=texture2D(lmVein,vec2(b.x*.121+.052*fold+p.y*.0043,p.y*.013)).r;
        float splitPhase=a.x*.283-b.x*.217+.092*fold-.031*p.y+.062*floorWater;
        float facet=lmFissure(splitPhase,.022);
        float ledge=lmFissure(splitPhase-.052,.026);
        float wetLine=smoothstep(.41,.76,floorWater+.42*seep+.15*humid);
        float worn=erode*(1.-smoothstep(.34,.85,abs(lmOrient.y)));
        float sideLight=smoothstep(-.43,.61,dot(lmOrient,normalize(vec3(.76,.53,.31))));
        float edge=.25*ledge-.66*facet*min(.97,wetLine+.48);
        tone*=1.+worn*(edge-.34*wetLine);
        lmHeight+=worn*.061*edge;
        tone*=mix(vec3(1.),mix(vec3(.68,.76,.97),vec3(1.056,1.017,1.014),sideLight),erode);
        diffuseColor.rgb=mix(tone,tone*vec3(.63,.78,.52),film*.62);
      `)
    }
    m.needsUpdate=true
  }
  function stone(m,kind){
    if(!m||treated.has(m))return
    treated.add(m)
    const old=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-relief-'+kind
    m.onBeforeCompile=(s,r)=>{
      old.call(m,s,r)
      s.uniforms.hsWeathering={value:grain}
      s.vertexShader='varying vec3 hsStone;\n'+replaceOnce(s.vertexShader,'#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          hsStone=(instanceMatrix*vec4(position,1.)).xyz;
        #else
          hsStone=position;
        #endif
      `)
      s.fragmentShader='varying vec3 hsStone; uniform sampler2D hsWeathering;\n'+replaceOnce(s.fragmentShader,'#include <opaque_fragment>',`
        vec2 coord=hsStone.xz+hsStone.y*vec2(.29,-.65);
        vec4 stoneVein=texture2D(hsWeathering,coord/4.87);
        vec4 stoneChip=texture2D(hsWeathering,coord/1.32);
        float grit=dot(stoneChip-.5,vec4(.21,.25,.26,.34))+dot(stoneVein-.5,vec4(.18,.14,.12,.14));
        float joint=1.-smoothstep(.007,.049,abs(stoneVein.r-.42+.14*(stoneVein.g-.5)));
        float moss=smoothstep(.56,.86,stoneVein.r*.6+stoneVein.g*.41+.12*(stoneChip.b-.5));
        ${kind==='gate'?`if(hsStageKind<.5){
          outgoingLight=mix(outgoingLight,vec3(.243,.236,.211)*clamp(outgoingLight.g*3.2,.37,1.24),.53);
          outgoingLight*=.99+grit*1.19-.19*joint;
          outgoingLight*=mix(vec3(1.),vec3(.67,.75,.46),moss*.38);
        }`:kind==='stone'?`
          outgoingLight*=.93+1.79*grit-.29*joint;
          outgoingLight=mix(outgoingLight,vec3(.074,.089,.028),moss*.69);
        `:`
          // The actual trail stays visible, also on the far mountain.
          // Grazing rays lose the intense ochre of the timber at distance.
          // An orthographic view has w=1 and keeps full material colour.
          float farStep=1.-smoothstep(.0021,.009,gl_FragCoord.w);
          float weather=clamp(.55+2.7*dot(outgoingLight,vec3(.27,.57,.16))+.29*grit,.46,1.46);
          outgoingLight=mix(outgoingLight,vec3(.108,.135,.144)*weather,farStep*.873);
          outgoingLight*=.955+grit*.79-.16*joint;
          outgoingLight*=mix(vec3(1.),vec3(.63,.69,.43),moss*.7);
        `}
        #include <opaque_fragment>
      `)
    }
    m.needsUpdate=true
  }
  boughs(kit,wind)
  // The RC03 mineral band repeats visibly along the threshold. Keep the bevels.
  scene.traverse(obj=>{
    if(obj.geometry?.attributes.lmData&&obj.material?.name?.includes('花岗岩'))cliffs(obj.material)
    if(obj.geometry?.attributes.hsCourt){
      const m=obj.material,apply=m.onBeforeCompile
      m.onBeforeCompile=(s,r)=>{
        apply.call(m,s,r)
        s.fragmentShader=replaceOnce(s.fragmentShader,'.14*micro*crystal+.092*band','.012*micro*crystal+.007*band')
        s.fragmentShader=replaceOnce(s.fragmentShader,'.063*vec3(.916,.859,.728)*mica','.009*vec3(.916,.859,.728)*mica')
      }
      stone(m,'gate')
    }
  })
  const stoneMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  stone(stoneMat,'stone')
  const groups={},mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  // 【推断】南门交通点与三个已绘路端的小片铺地，不接通缺口，不参与寻路。
  const pads=maker(T)
  function landing(x,z,rx,rz,base){
    const r=rng(seed(x*10,z*10)),col=new T.Color(0xaaa18a)
    for(let j=-9;j<=9;j++)for(let i=-7;i<=7;i++){
      const a=(i+(j%2)*.5)*.71,b=j*.48
      if((a/rx)**2+(b/rz)**2>1)continue
      const top=(u,v)=>{
        const X=x+a+u,Z=z+b+v,H=height(X,Z)
        return pads.v(X,base===null?H+.027:Math.min(base-.028,H+.135),Z)
      }
      const A=top(-.348,-.231),B=top(-.348,.231),C=top(.348,.231),D=top(.348,-.231)
      const c=col.clone().multiplyScalar(.76+.27*r()),dark=c.clone().multiplyScalar(.65)
      pads.tri(A,B,C,c,.89);pads.tri(C,D,A,c,.93)
      for(const [p,q] of [[A,B],[B,C],[C,D],[D,A]]){
        const u=p.clone().setY(p.y-.26),v=q.clone().setY(q.y-.26)
        pads.tri(u,p,q,dark,.41);pads.tri(q,v,u,dark)
      }
    }
  }
  landing(south[0],south[1]+1.9,4.7,3.2,null)
  for(const name of ['迎客松','光明顶','北海']){
    const road=graph.roads.find(q=>(q.e.a===name||q.e.b===name)&&graph.choices(q))
    if(road){
      const p=road.e.a===name?road.pts[0]:road.pts.at(-1)
      landing(p.x,p.z,2.4,1.77,p.y)
    }
  }
  const terrace=new T.Mesh(pads.finish(),stoneMat)
  terrace.name='路端小坪 · 示意';terrace.receiveShadow=true;scene.add(terrace)
  const obj=new T.Object3D(),tone=new T.Color()
  const avatar={value:new T.Vector3(9999,0,0)}
  // Keep foliage around the silhouette without cutting a disc through
  // the crown. On multisampled displays only the very nearest covering
  // leaves thin out over the body. Solid scenery keeps its original depth.
  mat.alphaToCoverage=kit.renderer.getContext().getContextAttributes()?.antialias===true
  const glaze=shader=>{
    shader.uniforms.hsWindTime=wind
    shader.vertexShader=skyMotion+replaceOnce(shader.vertexShader,'#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 hsBase=instanceMatrix[3].xz;
        vec2 hsOffset=vec2(.354,.935)*hsBreeze(hsBase);
        float hsFlex=max(0.,position.y)*(.011+.033*(1.-smoothstep(.58,1.64,position.y)));
        transformed.xz+=(transpose(mat3(instanceMatrix))*vec3(hsOffset.x,0.,hsOffset.y)).xz*hsFlex;
      #endif
    `)
    shader.uniforms.alpineIce=land.ground.material.uniforms.hsRime
    shader.uniforms.hsAvatar=avatar
    shader.fragmentShader='uniform float alpineIce;\n'+replaceOnce(shader.fragmentShader,'#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.71,.78),alpineIce*clamp(vColor.g*3.4,.1,.92));
    `)
    shader.fragmentShader='uniform vec3 hsAvatar;\n'+replaceOnce(shader.fragmentShader,'#include <opaque_fragment>',`
      #include <opaque_fragment>
      vec3 gap=-vViewPosition-hsAvatar;
      float veil=smoothstep(.31,.81,gap.z)*(1.-smoothstep(8.,17.,gap.z));
      vec2 silhouette=vec2(gap.x,max(0.,abs(gap.y)-.39));
      gl_FragColor.a*=1.-.59*veil*(1.-smoothstep(.17,.63,length(silhouette)));
    `)
  }
  mat.onBeforeCompile=glaze
  // 【推断】Reuse the existing positions in the outer forest belt. Between
  // close terrain and fog, the old cross cards become little woody clumps.
  // The moving map keeps its own culling, colours and live instance count.
  const focus={value:new T.Vector2()}
  for(const mesh of land.forest.children)if(mesh.name==='松林｜灌木1'){
    const bush=thicket(T,maker,rng,2)
    const original=mesh.geometry
    mesh.geometry=bush
    original.dispose()
    const mid=mat.clone()
    mid.color.setHex(0xe1e4cf)
    mid.customProgramCacheKey=()=>'hs-woodland-floor'
    mid.onBeforeCompile=s=>{
      glaze(s)
      s.uniforms.hsForestFocus=focus
      s.vertexShader='uniform vec2 hsForestFocus;\n'+replaceOnce(s.vertexShader,'vec2 hsBase=instanceMatrix[3].xz;',`
        vec2 hsBase=instanceMatrix[3].xz;
        float hsDistance=length(hsBase-hsForestFocus);
        float hsCover=smoothstep(19.,39.,hsDistance)*(1.-smoothstep(89.,128.,hsDistance));
        if(hsCover<.005){gl_Position=vec4(2.,2.,2.,1.);return;}
        float hsLow=.49+.27*cos(.097*hsBase.y+.181*hsBase.x)+.21*sin(.199*hsBase.y-.284*hsBase.x);
        float hsBlock=hsCover*(.78+.53*hsLow);
        transformed*=vec3(hsBlock,hsBlock*mix(1.24,1.72,hsLow),hsBlock);
        transformed.y-=.06*(1.-hsCover);
      `)
    }
    mesh.material=mid
    air.veil(mid)
  }
  for(const [name,initial] of Object.entries({pine:16,grass:1800,bloom:160,bush:400,rock:768,copse:640,brush:45})){
    groups[name]=[0,1,2].map(i=>batch(T,root,name+i,
      name==='copse'||name==='brush'?thicket(T,maker,rng,i,name==='brush'):name==='pine'?ridgePine(T,i):name==='rock'?rock(T,i):plant(T,name,i),
      name==='rock'?stoneMat:mat,initial,name!=='grass'))
  }
  const canyon=granite(kit,maker,rng,stoneMat,mat)
  const roots=exposedRoots(kit)
  pineDetail(kit,maker,rng,mat)
  shelter(kit)
  passageCut(kit)
  const vapor=aerialLines(kit)
  if(network.paving)stone(network.paving,'trail')
  for(const group of [kit.sites.group,network.group,root])group.traverse(air.visit)
  for(const m of [mat,stoneMat,network.paving])air.veil(m)
  const gorge=catalog.find(p=>p.name==='西海大峡谷').xz
  const batches=Object.values(groups).flat()
  function stamp(u,v,rad,opacity){
    const right=Math.min(side,Math.ceil(u+rad)),bottom=Math.min(side,Math.ceil(v+rad))
    for(let j=Math.max(0,Math.floor(v-rad));j<bottom;j++){
      const dy=(j+.5-v)/rad
      for(let i=Math.max(0,Math.floor(u-rad));i<right;i++){
        const dx=(i+.5-u)/rad,d2=dx*dx+dy*dy
        if(d2>=1)continue
        const a=j*side+i,r=Math.sqrt(d2)
        stamps[a]+=(255-stamps[a])*opacity*(r<.45?1-.4*r/.45:.6*(1-r)/.55)
      }
    }
  }
  function put(type,r,x,z,s,stretch=1){
    // The panoramic lens can come within a few metres of an otherwise
    // distant bush. Keep its root and seed, unfold its individual leaves.
    if(wide&&type==='bush'){
      const eye=kit.camera.position
      if((x-eye.x)**2+(z-eye.z)**2+(height(x,z)-eye.y)**2<18*18){
        type='brush';s*=.706
      }
    }
    const m=groups[type][Math.floor(r()*3)],y=height(x,z)
    if(!Number.isFinite(y))return
    obj.position.set(x,y-(type==='rock'?.135:.032)*s,z)
    obj.rotation.set(0,tau*r(),0)
    obj.scale.set(s,s*stretch,s*(.72+.36*r()));obj.updateMatrix()
    const l=.68+.58*r()
    m.append(obj.matrix,tone.setRGB(l*(.85+r()*.28),l,l*(.88+.31*r())))
    const dx=x-nextCenter.x,dz=z-nextCenter.y
    if(Math.abs(dx)>41||Math.abs(dz)>41)return
    const f=side/80,rad=s*f*(type==='pine'?1.34:type==='grass'?.34:type==='rock'?1.47:type==='copse'||type==='brush'?1.13:.76)
    stamp(side/2+dx*f,side/2+dz*f,rad,type==='grass'?.39:.88)
  }
  // Keep boulders and plants outside the measured corridor and the gate's walkable pad.
  const aroundGate=(x,z)=>Math.min(Math.hypot(x-gate[0]+.71,z-gate[1]-1.15),Math.hypot(x-south[0],z-south[1]-1.5))
  // 【推断】步道靠土侧少量草、碎砾与地脚暗部。只采样已有路面，
  // 不补缺口或画护栏。相邻路段、桥面和陡坎均须留出净空。
  const margins=new Map()
  for(const r of graph.roads){
    const radius=r.width*.5
    if(!(radius>0&&radius<5))continue
    for(let i=0;i+1<r.pts.length;i++){
      const a=r.pts[i],b=r.pts[i+1],dx=b.x-a.x,dz=b.z-a.z
      const length=Math.hypot(dx,dz)
      if(length<.01)continue
      const steps=Math.ceil(length/.68)
      for(let j=0;j<steps;j++){
        const t=(j+.5)/steps
        const x=a.x+t*dx,z=a.z+t*dz,y=a.y+(b.y-a.y)*t
        const key=Math.floor(x/16)*32768+Math.floor(z/16)
        let group=margins.get(key)
        if(!group)margins.set(key,group=[])
        group.push({x,y,z,ux:-dz/length,uz:dx/length,radius})
      }
    }
  }
  function verge(cx,cz){
    const left=Math.floor((cx-36)/16),east=Math.floor((cx+36)/16)
    const north=Math.floor((cz-36)/16),south=Math.floor((cz+36)/16)
    const f=side/80
    for(let u=left;u<=east;u++)for(let v=north;v<=south;v++){
      const samples=margins.get(u*32768+v)
      if(!samples)continue
      for(const {x,y,z,ux,uz,radius} of samples){
        if((x-cx)**2+(z-cz)**2>35*35||Math.abs(height(x,z)-y)>1.1)continue
        const r=rng(seed(Math.round(x*100),Math.round(z*100)))
        const loam=.61+.18*Math.sin(x*.77+z*.18)+.21*Math.cos(z*1.37-x*.53)
        stamp(side/2+(x-cx)*f,side/2+(z-cz)*f,f*(radius+.54),.74)
        if(r()>.24+.48*loam)continue
        for(const hand of [-1,1]){
          const d=hand*(radius+.23+r()*(.09+loam*.25))
          const X=x+d*ux,Z=z+d*uz
          if(Math.abs(height(X,Z)-y)>.47||aroundGate(X,Z)<6.6)continue
          const near=graph.look(X,Z,radius+1.3,{allowRestricted:true})
          if(!near||near.gap<near.r.width*.5+.193)continue
          const size=.12+.23*loam
          put('grass',r,X,Z,size+r()*.19,.78)
          if(r()<.55)put('rock',r,X-.12*uz,Z+.12*ux,.054+r()*.09,.74)
          if(r()<loam*.33)put('bush',r,X,Z,size*.72,.79)
        }
      }
    }
  }
  const shrubs=timberline(kit,seed,rng,put,aroundGate)
  const saved=new Map()
  function* refresh(cx,cz,scenic,retain){
    nextCenter.set(cx,cz)
    // Only stationary, repeatable views can enter the small cache. Do not
    // retain a new array for each step or arbitrary map coordinate.
    const key=retain?[cx,cz,scenic?kit.camera.position.x:'land',scenic?kit.camera.position.z:''].join('/'):null
    if(key&&saved.has(key)){
      const data=saved.get(key)
      saved.delete(key);saved.set(key,data)
      batches.forEach((b,i)=>b.reuse(data.blocks[i]))
      stamps.set(data.shadow);shadow.needsUpdate=true;center.copy(nextCenter)
      return
    }
    stamps.fill(0)
    for(const b of batches)b.reset()
    verge(cx,cz)
    yield* shrubs(cx,cz,scenic)
    for(const [u,v,s] of [[-6.9,-2.5,1.26],[5.75,-4,1.16],[8.25,-1.29,1.43],[-10.1,4.4,1.34],[7.5,5.75,1.1],[-4.2,-9,1.35],[2,-9.75,1.4]]){
      const x=gate[0]+u*.853-v*.523,z=gate[1]+u*.523+v*.853
      if(Math.hypot(x-cx,z-cz)<33)put('pine',rng(seed(u*100,v*100)),x,z,s)
    }
    // Keep the stone belt in view beyond the centre occupied by a building.
    // Low litter can sit under an overhang. Only tall vegetation requires
    // pedestrian head clearance, tiny stones use their actual height.
    const reach=44
    for(let i=cx-reach;i<cx+reach;i+=2)for(let j=cz-reach;j<cz+reach;j+=2){
      if(j===cz-reach&&i!==cx-reach)yield
      const range2=(i-cx)**2+(j-cz)**2
      if(range2>reach*reach)continue
      const r=rng(seed(i,j));r()
      const x=i+2*r(),z=j+2*r(),e=aroundGate(x,z)
      const close=graph.look(x,z,6,{allowRestricted:true})
      const gap=Math.min(e-5.28,close?close.gap-Math.max(1.14,close.r.width*.5):6)
      if(gap<.22)continue
      if(close&&gap<1.6&&close.r.e.type==='steps'){
        // 【推断】坡脚碎石附着于已有阶面外沿，保留标为无护栏的路段。
        for(let n=0;n<5;n++){
          const t=r()*.65+.22
          put('rock',r,x+(close.at.x-x)*(gap-t)/close.gap,z+(close.at.z-z)*(gap-t)/close.gap,.08+.25*r(),.62)
        }
      }
      const lush=gap<2.5||e<14
      const high=height(x,z)>1200
      const overhang=high&&!kit.clear(x,z)
      if(!overhang&&close&&gap>3.23&&e>28&&r()<.056&&height(x,z)<1750&&Math.hypot(x-996.792,z-1708.891)>17)
        put('pine',r,x,z,.65+.67*r())
      const flowers=.5+.26*Math.sin(.56*x+.25*z)+.24*Math.cos(.4*z-.08*x)
      const mask=.5+.25*Math.sin(x*.52+z*.29)+.25*Math.cos(z*.92-x*.34)
      const big=r()<(high?.128:.047)&&gap>1.5&&e>7.8&&!overhang
      if(big||r()<(lush?.6:.32)){
        const s=Math.min(gap*.68,big?.52+r()*.92:.072+(overhang?.085:.22)*r())
        put('rock',r,x,z,s,.64+.99*r())
        for(let n=0;n<4;n++)put('rock',r,x+(r()-.5)*s*2,z+(r()-.5)*s*2,s*(.09+.31*r()))
      }
      if(overhang||range2>34*34)continue
      if(mask+r()*.56>(high?(lush?.59:.77):(lush?.50:.76))){
        for(let n=0;n<(lush?4:2);n++){
          const reach=Math.min(gap*.7,1.55)
          put(flowers>(high?.91:.66)&&r()<.4?'bloom':'bush',r,x+(r()-.5)*reach,z+(r()-.5)*reach,Math.min(gap*.66,.49+r()*1.37))
        }
      }
      for(let n=0;n<(lush?10:5);n++){
        const range=Math.min(gap,1.94)
        put('grass',r,x+(r()-.5)*range,z+(r()-.5)*range,.28+r()*.82)
      }
    }
    if(key){
      if(saved.size>=6)saved.delete(saved.keys().next().value)
      saved.set(key,{shadow:stamps.slice(),blocks:batches.map(b=>b.snapshot())})
    }
    for(const b of batches)b.commit()
    center.copy(nextCenter)
    shadow.needsUpdate=true
  }
  let last=-1,job=null,wide=false,eyeX=null
  return {frame(dt,now,{kind,actor}){
    roots?.(kit.camera)
    if(actor.visible&&!['rail','overlook','horizon'].includes(kind)){
      avatar.value.copy(actor.position)
      avatar.value.y+=.95
      avatar.value.applyMatrix4(kit.camera.matrixWorldInverse)
    }else avatar.value.set(9999,0,0)
    wind.value=kit.calm.matches?0:now*.001
    canyon.visible=kind!=='overlook'&&Math.hypot(ctrl.target.x-gorge[0],ctrl.target.z-gorge[1])<420
    air.apply(kind,now)
    terrace.visible=kind!=='horizon'&&kind!=='rail'&&kind!=='overlook'
    root.visible=!['rail','overlook'].includes(kind)&&kit.camera.position.distanceTo(ctrl.target)<138
    focus.value.set(ctrl.target.x,ctrl.target.z)
    for(const mesh of land.forest.children){
      if(/林下草木|林缘冬草与碎砾/.test(mesh.name))
        mesh.layers.mask=root.visible?0:1
    }
    if(!root.visible)return
    const a=kind==='walk'?actor.position:ctrl.target
    const scenic=kind==='horizon'
    const swapped=scenic!==wide||scenic&&eyeX!==kit.camera.position.x
    const distance=swapped?Infinity:Math.hypot(a.x-center.x,a.z-center.y)
    if(swapped){wide=scenic;eyeX=kit.camera.position.x;job=null}
    if(job&&Math.hypot(a.x-nextCenter.x,a.z-nextCenter.y)>12)job=null
    if(!job&&distance>9)job=refresh(Math.round(a.x/8)*8,Math.round(a.z/8)*8,scenic,scenic||kind==='gate'||kind==='place')
    if(job){
      // Jumping to a new place must not show the old patch. While walking,
      // continue to draw the complete previous patch until its successor is ready.
      const until=distance>18?Infinity:performance.now()+1.6
      do{if(job.next().done){job=null;break}}while(performance.now()<until)
    }
    for(const mesh of network.group.children)if(mesh.geometry?.attributes.hsTrail){
      stone(mesh.material,'trail')
      vapor(mesh.material)
    }
    const weather=scene.userData.sky||0
    if(weather!==last){mat.color.setHex(weather===2?0xddeaf5:0xffffff);mat.emissive.setHex(weather===2?0x273844:0);last=weather}
  }}
}
